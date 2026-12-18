import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import seoStatic from './scripts/seo-static.ts'

export default defineConfig({
  base: './',
  plugins: [react(), seoStatic()],
})
