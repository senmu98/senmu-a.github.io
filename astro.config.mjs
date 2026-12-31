import { defineConfig } from 'astro/config'

// CI passes the actual Pages URL, including a project path when present.
const target = new URL(process.env.SITE_URL || 'https://senmu98.github.io/')
const base = target.pathname.replace(/\/+$/, '') + '/'
export default defineConfig({
  site: target.origin, base, trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  vite: { ssr: { noExternal: ['lucide-astro'] } },
})
