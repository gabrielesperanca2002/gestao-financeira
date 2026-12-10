import type { IncomingMessage, ServerResponse } from 'node:http'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { buildApp } from '../backend/dist/app/buildApp.js'
import { loadAppEnv } from '../backend/dist/config/env.js'

/** Fastify faz o parse do body; desliga o parser da Vercel. */
export const config = {
  api: {
    bodyParser: false,
  },
}

type FastifyApp = Awaited<ReturnType<typeof buildApp>>

let app: FastifyApp | undefined
let initError: Error | undefined

async function getApp(): Promise<FastifyApp> {
  if (initError) {
    throw initError
  }
  if (!app) {
    try {
      const env = loadAppEnv()
      app = await buildApp({
        connectionString: env.DATABASE_URL,
        logger: process.env.NODE_ENV !== 'production',
      })
      await app.ready()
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