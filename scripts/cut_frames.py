"""
Turn your AI video into the cut-out frames the site scrubs through.

    pip install rembg onnxruntime pillow numpy scipy
    python scripts/cut_frames.py path/to/video.mp4

Needs ffmpeg and ffprobe on PATH. Writes public/frames/lg, public/frames/sm and
public/frames/manifest.json, replacing the single-photo placeholder.

The video: about 10 s, plain white background, waist-up, 4 shots of about 2.5 s each:
  1. standing, turns to look toward screen-left   (hero, and reversed for contact)
  2. sits down on a chair                          (about)
  3. types on a laptop at a desk                   (work)
  4. stands and smiles at the camera               (journey, toolkit, decisions)
"""
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove
from scipy import ndimage

VW, VH = 1600, 900  # virtual stage the site draws in
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "frames"


def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True)


def extract(video, tmp):
    full = tmp / "full"
    full.mkdir()
    run(["ffmpeg", "-loglevel", "error", "-i", str(video), "-start_number", "0", str(full / "f%03d.png")])
    return sorted(full.glob("f*.png"))


def find_cuts(video, n_frames, shots=4):
    """Frames with the highest scene-change scores are the cuts between shots."""
    r = subprocess.run(
        ["ffmpeg", "-i", str(video), "-vf", "select='gte(scene,0)',metadata=print", "-an", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    scores = [float(x) for x in re.findall(r"lavfi\.scene_score=([0-9.]+)", r.stderr)]
    if len(scores) < n_frames:
        scores += [0.0] * (n_frames - len(scores))
    order = sorted(range(1, n_frames), key=lambda i: -scores[i])
    cuts = sorted(order[: shots - 1])
    bounds = [0] + cuts + [n_frames]
    return [(bounds[i], bounds[i + 1] - 1) for i in range(len(bounds) - 1)]


def cutout(png, session):
    im = Image.open(png).convert("RGB").resize((VW, VH), Image.LANCZOS)
    rgb = np.asarray(im).astype(np.float32)
    person = np.asarray(remove(im, session=session, only_mask=True)).astype(np.float32) / 255

    # props (chair, desk, laptop): anything clearly darker than the white background
    corners = np.concatenate([rgb[:20, :20].reshape(-1, 3), rgb[:20, -20:].reshape(-1, 3)])
    bg = float(np.median(corners))
    dist = np.abs(rgb - bg).max(axis=2)
    props = np.clip((dist - 14) / (40 - 14), 0, 1)
    solid = ndimage.binary_opening(props > 0.5, iterations=3)
    lab, n = ndimage.label(solid)
    if n:
        sizes = ndimage.sum(solid, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 4000])
        keep = ndimage.binary_dilation(keep, iterations=4)
        props = props * keep
    else:
        props = props * 0

    a = np.maximum(person, props)
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255

    # remove the white fringe: un-premultiply, erode, remap, fade bright edges
    m = a > 0.05
    for c in range(3):
        ch = rgb[..., c]
        ch[m] = np.clip((ch[m] - (1 - a[m]) * bg) / a[m], 0, 255)
    amin = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(np.float32) / 255
    a = 0.35 * a + 0.65 * amin
    a = np.clip((a - 0.14) / 0.86, 0, 1) ** 1.4
    lum = rgb.mean(axis=2)
    edge = a < 0.95
    a[edge] *= 1 - 0.8 * np.clip((lum[edge] - 150) / 70, 0, 1)
    return np.dstack([rgb, a * 255]).astype(np.uint8)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    video = Path(sys.argv[1]).resolve()
    session = new_session("u2net_human_seg")
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        pngs = extract(video, tmp)
        n = len(pngs)
        shots = find_cuts(video, n)
        print(f"{n} frames, shots: {shots}")
        frames = []
        for i, p in enumerate(pngs):
            frames.append(cutout(p, session))
            if i % 20 == 0:
                print(f"  cut out {i}/{n}")

    for d in ("lg", "sm"):
        shutil.rmtree(OUT / d, ignore_errors=True)
        (OUT / d).mkdir(parents=True)
    for f in OUT.glob("still-*.webp"):
        f.unlink()

    meta = []
    for si, (a, b) in enumerate(shots):
        alpha = np.maximum.reduce([frames[i][..., 3] for i in range(a, b + 1)])
        ys, xs = np.where(alpha > 6)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        # person's horizontal centre from the top 45% of rows (so a desk doesn't pull it sideways)
        mid = frames[(a + b) // 2]
        top = int(y0 + (y1 - y0) * 0.45)
        w = mid[y0:top, :, 3].astype(np.float32)
        cx = float((w.sum(axis=0) * np.arange(VW)).sum() / max(1.0, w.sum())) / VW
        for i in range(a, b + 1):
            im = Image.fromarray(frames[i], "RGBA").crop((x0, y0, x1, y1))
            im.save(OUT / "lg" / f"f{i:03d}.webp", quality=80, alpha_quality=90)
            im.resize((max(1, im.width // 2), max(1, im.height // 2)), Image.LANCZOS).save(
                OUT / "sm" / f"f{i:03d}.webp", quality=78)
        meta.append({"from": a, "to": b, "box": [int(x0), int(y0), int(x1 - x0), int(y1 - y0)], "cx": round(cx, 4)})

    (OUT / "manifest.json").write_text(json.dumps({"w": VW, "h": VH, "count": n, "shots": meta}))
    print("wrote", OUT / "manifest.json")
    print("Check a few frames over red for white halos, then run: npm run dev")


if __name__ == "__main__":
    main()
