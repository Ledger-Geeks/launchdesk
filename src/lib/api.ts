import type { Blueprint } from '../types'

export async function generateBlueprint(idea: string): Promise<Blueprint> {
  const res = await fetch('/api/blueprint', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idea }),
  })
  const data = await res.json().catch(() => null)
  // A 200 can still carry an error: the server streams its answer, so it can't change the status at the end.
  if (!res.ok || !data || data.error) throw new Error(data?.error || `Request failed (${res.status})`)
  return data as Blueprint
}
