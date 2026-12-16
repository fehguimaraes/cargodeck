import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Cloudflare Web Analytics: page views only, no cookies. Added to the published site only, so running
// the app locally or in tests does not count visits.
const CLOUDFLARE_ANALYTICS =
  `<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "9b30e5d6fa7646b4bcb16fc8c269bb35"}'></script><!-- End Cloudflare Web Analytics -->`;

const analytics = (command: string) => ({
  name: 'cloudflare-web-analytics',
  transformIndexHtml: (html: string) => (command === 'build' ? html.replace('</body>', `    ${CLOUDFLARE_ANALYTICS}\n  </body>`) : html),
});

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), analytics(command)],
  base: "/",
  server: {
    hmr: { overlay: false },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    }
  }
}))
