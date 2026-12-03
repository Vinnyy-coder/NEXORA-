const origin = process.env.NEXORA_API_ORIGIN
if (!origin) throw new Error('Set NEXORA_API_ORIGIN to the deployed Nexora FastAPI HTTPS origin.')
const backend = new URL(origin)

if (backend.protocol !== 'https:' || backend.username || backend.password ||
    backend.pathname !== '/' || backend.search || backend.hash) {
  throw new Error('Set NEXORA_API_ORIGIN to the HTTPS origin of the deployed Nexora FastAPI service.')
}

export const config = {
  framework: 'vite',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: [
    {source: '/api/:path*', destination: backend.origin + '/api/:path*'},
    {source: '/assistant', destination: '/index.html'},
    {source: '/admin', destination: '/index.html'},
    {source: '/academy', destination: '/index.html'},
    {source: '/academy/:path*', destination: '/index.html'},
  ],
}
