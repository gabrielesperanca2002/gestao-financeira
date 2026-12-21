import type { IncomingMessage, ServerResponse } from 'node:http'
import type { VercelRequest, VercelResponse } from '@vercel/node'

/** Fastify faz o parse do body; desliga o parser da Vercel. */
export const config = {
  api: {
    bodyParser: false,
  },
}

type FastifyApp = {
  ready: () => Promise<unknown>
  server: {
    emit: (event: 'request', req: IncomingMessage, res: ServerResponse) => boolean
  }
}

let app: FastifyApp | undefined
let initError: Error | undefined

async function getApp(): Promise<FastifyApp> {
  if (initError) {
    throw initError
  }
  if (!app) {
    try {
      const { loadAppEnv } = await import('../backend/src/config/env.js')
      const { buildApp } = await import('../backend/src/app/buildApp.js')
      const env = loadAppEnv()
      const built = await buildApp({
        connectionString: env.DATABASE_URL,
        logger: process.env.NODE_ENV !== 'production',
      })
      await built.ready()
      app = built
    } catch (err) {
      initError = err instanceof Error ? err : new Error(String(err))
      throw initError
    }
  }
  return app
}

function sendJson(res: VercelResponse, status: number, body: unknown): void {
  if (res.headersSent) return
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  try {
    const fastify = await getApp()
    await new Promise<void>((resolve, reject) => {
      res.on('finish', () => resolve())
      res.on('error', reject)
      fastify.server.emit(
        'request',
        req as IncomingMessage,
        res as ServerResponse,
      )
    })
  } catch (err) {
    console.error('api handler error', err)
    sendJson(res, 500, {
      error: 'internal',
      message: err instanceof Error ? err.message : 'unknown',
    })
  }
}
