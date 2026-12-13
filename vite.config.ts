import { localNews } from './api/src/handlers/local.ts'

export default {
  plugins: [
    {
      name: 'same-origin-api',
      configureServer(server: { middlewares: { use(handler: typeof localNews): void } }) {
        server.middlewares.use(localNews)
      },
    },
  ],
}
