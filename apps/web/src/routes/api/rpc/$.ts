import { createFileRoute } from '@tanstack/react-router'
import { env } from '#/env'

async function proxyRpc(request: Request): Promise<Response> {
  const incomingUrl = new URL(request.url)
  const targetBase = env.VITE_API_URL.replace(/\/$/, '')
  const targetUrl = `${targetBase}${incomingUrl.pathname}${incomingUrl.search}`

  const headers = new Headers(request.headers)
  headers.delete('host')
  headers.delete('content-length')

  const hasBody = !['GET', 'HEAD'].includes(request.method)
  const body = hasBody ? await request.arrayBuffer() : undefined

  const upstreamRes = await fetch(targetUrl, {
    method: request.method,
    headers,
    ...(body !== undefined ? { body } : {}),
  })

  const resHeaders = new Headers(upstreamRes.headers)
  resHeaders.delete('content-encoding')
  resHeaders.delete('content-length')

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    statusText: upstreamRes.statusText,
    headers: resHeaders,
  })
}

export const Route = createFileRoute('/api/rpc/$')({
  server: {
    handlers: {
      GET: ({ request }) => proxyRpc(request),
      POST: ({ request }) => proxyRpc(request),
    },
  },
})
