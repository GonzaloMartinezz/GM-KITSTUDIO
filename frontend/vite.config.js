import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
  // Dominio público del sitio. Cuando tengas dominio propio, cargá
  // VITE_SITE_URL=https://tudominio.com.ar en Vercel (Settings → Environment Variables).
  const siteUrl = (env.VITE_SITE_URL || 'https://gm-kitstudio.vercel.app').replace(/\/+$/, '')

  return {
    plugins: [
      react(),
      {
        name: 'seo-files',
        // Reemplaza %SITE_URL% en index.html (canonical, Open Graph, JSON-LD)
        transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl),
        // Genera robots.txt y sitemap.xml con el dominio correcto en cada build
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'robots.txt',
            source: [
              'User-agent: *',
              'Allow: /',
              'Disallow: /admin',
              'Disallow: /login',
              'Disallow: /checkout',
              'Disallow: /pedido',
              'Disallow: /pago',
              '',
              `Sitemap: ${siteUrl}/sitemap.xml`,
              '',
            ].join('\n'),
          })
          this.emitFile({
            type: 'asset',
            fileName: 'sitemap.xml',
            source:
              '<?xml version="1.0" encoding="UTF-8"?>\n' +
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
              `  <url><loc>${siteUrl}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n` +
              '</urlset>\n',
          })
        },
      },
    ],
  }
})
