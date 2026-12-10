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

async function getApp(): Promise<FastifyApp> {
  if (!app) {
    const env = loadAppEnv()
    app = await buildApp({
      connectionString: env.DATABASE_URL,
      logger: process.env.NODE_ENV !== 'production',
    })
    await app.ready()
  }
  return app
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  const fastify = await getApp()
  fastify.server.emit(
    'request',
    req as IncomingMessage,
    res as ServerResponse,
  )
}