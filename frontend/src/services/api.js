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
  const result = await response.json()
  if (!response.ok) throw new ApiError(response.status, result.detail)
  return result
}
