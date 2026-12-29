// The dev server adds this tag. Without it, there is nothing to save to.
const token = document.querySelector('meta[name="radar-token"]')?.content

export const canEdit = Boolean(token)

export async function call(method, path, body) {
  let response
  try {
    response = await fetch(`/__radar${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Radar-Token': token },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error('The dev server is not running')
  }
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error ?? 'Something went wrong')
  return result
}
