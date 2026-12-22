import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// ponytail: runs api/blueprint.ts inside `npm run dev` so local work needs no Vercel CLI.
// Single route on purpose; add a router when a second /api file appears.
function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv('development', process.cwd(), ''))
      server.middlewares.use('/api/blueprint', async (req, res) => {
        let body = ''
        for await (const chunk of req) body += chunk
        const { POST } = await server.ssrLoadModule('/api/blueprint.ts')
        const response: Response = await POST(new Request(`http://${req.headers.host}/api/blueprint`, {
          method: 'POST',
          headers: { host: req.headers.host ?? '', origin: req.headers.origin ?? '', 'x-real-ip': req.socket.remoteAddress ?? '' },
          body,
        }))
        res.statusCode = response.status
        response.headers.forEach((value, key) => res.setHeader(key, value))
        // Stream it, so the waiting heartbeat reaches the browser as it does in production.
        for await (const chunk of response.body ?? []) res.write(chunk)
        res.end()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), devApi()],
})
