export class ApiError extends Error {
  constructor(status, detail) {
    super(typeof detail === 'string' ? detail : 'Check the highlighted fields and try again.')
    this.status = status
    this.fields = Object.fromEntries(Array.isArray(detail) ? detail.map(error => [error.loc.at(-1), error.msg]) : [])
  }
}

export async function api(path, {method = 'GET', data, signal} = {}) {
  const response = await fetch('/api' + path, {
    method, signal, credentials: 'same-origin',
    headers: data === undefined && method === 'GET' ? {} :
      {'Content-Type': 'application/json', 'X-Nexora-Action': '1'},
    body: data === undefined ? undefined : JSON.stringify(data),
  })
  const result = response.headers.get('content-type')?.includes('application/json')
    ? await response.json().catch(() => null) : null
  if (result === null) {
    if (response.status === 401) throw new ApiError(503, 'The site API is unavailable. Open Nexora using its public production link.')
    throw new ApiError(503, 'The site API is temporarily unavailable. Please try again.')
  }
  if (!response.ok) throw new ApiError(response.status, result.detail)
  return result
}
