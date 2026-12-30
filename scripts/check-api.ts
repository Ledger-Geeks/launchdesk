// Security-path check for api/blueprint.ts. Run: npm run check:api (Node 22.18+ / 24, no deps)
// Kept outside api/ because Vercel deploys every file in api/ as a public function.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const valid = { pitch: {}, market: {}, product: {}, roadmap: {}, tech: {}, finance: {}, gtm: {}, website: '<p>hi</p>' }
let modelContent = JSON.stringify(valid)
globalThis.fetch = (async () => Response.json({ choices: [{ message: { content: modelContent } }] })) as typeof fetch
process.env.OPENROUTER_API_KEY = 'test-key'

const { POST } = await import('../api/blueprint.ts')

const call = async (body: unknown, { ip = crypto.randomUUID(), origin = 'http://app.test' } = {}) => {
  const res = await POST(new Request('http://app.test/api/blueprint', {
    method: 'POST',
    headers: { host: 'app.test', origin, 'x-real-ip': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }))
  // Once the AI part starts the response is streamed with status 200, and an error carries its real status in the body.
  const text = await res.text()
  let status = res.status
  try { status = JSON.parse(text).status ?? status } catch { /* not JSON */ }
  return new Response(text, { status, headers: res.headers })
}

const idea = { idea: 'Inventory tracking for independent restaurants' }

assert.equal((await call(idea, { origin: 'https://evil.example' })).status, 403, 'cross-site origin blocked')
assert.equal((await call(idea, { origin: 'null' })).status, 403, 'sandboxed origin blocked')
assert.equal((await call('{not json')).status, 400, 'bad JSON rejected')
assert.equal((await call({ idea: 'short' })).status, 400, 'too-short idea rejected')
assert.equal((await call({ idea: 'x'.repeat(2001) })).status, 400, 'too-long idea rejected')
assert.equal((await call('x'.repeat(10_001))).status, 413, 'oversized body rejected')

const raw = await POST(new Request('http://app.test/api/blueprint', { method: 'POST', headers: { host: 'app.test', origin: 'http://app.test', 'x-real-ip': 'raw' }, body: JSON.stringify(idea) }))
const rawText = await raw.text()
assert.ok(rawText.startsWith(' '), 'first byte is sent at once, before the AI answers')
assert.equal(JSON.parse(rawText).website, '<p>hi</p>', 'heartbeat spaces still parse as JSON')
const ok = await call(idea)
assert.equal(ok.status, 200)
assert.equal((await ok.json()).website, '<p>hi</p>', 'valid blueprint passed through')

modelContent = '{"pitch":{}}'
assert.equal((await call(idea)).status, 502, 'incomplete model output rejected')
modelContent = JSON.stringify(valid)

// Daily quota: 5 per IP per UTC day (AI_DAILY_LIMIT unset). Clock pinned to 20:00 UTC.
const realNow = Date.now
let now = Date.UTC(2026, 0, 1, 20)
Date.now = () => now
for (let i = 0; i < 5; i++) assert.equal((await call(idea, { ip: '1.2.3.4' })).status, 200)
const over = await call(idea, { ip: '1.2.3.4' })
assert.equal(over.status, 429, '6th request in a day refused')
assert.equal(over.headers.get('retry-after'), String(4 * 3600))
assert.deepEqual(await over.json(), { error: 'Daily AI limit reached (5 per day). Try again in 4h.', remaining: 0, resetInSec: 4 * 3600 })
assert.equal((await call(idea, { ip: '5.6.7.8' })).status, 200, 'other IPs keep their own quota')
now += 4 * 3600_000
assert.equal((await call(idea, { ip: '1.2.3.4' })).status, 200, 'quota resets at UTC midnight')
Date.now = realNow

// Nonsense ideas never become a brief.
const okFetch = globalThis.fetch
let aiCalls = 0
globalThis.fetch = (async (...args: Parameters<typeof fetch>) => { aiCalls++; return okFetch(...args) }) as typeof fetch
for (const junk of ['asdfghjklq', '1234567890 123', '!!!!!!!!!!!!']) {
  assert.equal((await call({ idea: junk })).status, 422, `"${junk}" refused`)
}
assert.equal(aiCalls, 0, 'obvious nonsense never reaches the AI')
for (const real of ['Uber for dogs', 'udhaar hisaab on WhatsApp', '面向独立餐厅的库存管理应用程序', 'دکانداروں کے لیے ادھار ایپ']) {
  assert.equal((await call({ idea: real })).status, 200, `"${real}" accepted`)
}
modelContent = '{"error":"not_an_idea"}'
const refused = await call({ idea: 'qwe rty uio asd fgh' })
assert.equal(refused.status, 422, 'model can refuse a non-idea')
assert.match((await refused.json()).error, /doesn't look like a startup idea/)
modelContent = JSON.stringify(valid)

// Retries: temporary failures recover, permanent ones don't repeat. Waits are skipped to keep this fast.
const realSetTimeout = globalThis.setTimeout
globalThis.setTimeout = ((fn: () => void, ms = 0) => realSetTimeout(fn, ms > 60_000 ? ms : 0)) as typeof setTimeout
const realError = console.error
console.error = () => {}
const script = (...steps: (() => Response | Promise<Response>)[]) => {
  aiCalls = 0
  globalThis.fetch = (async (...args: Parameters<typeof fetch>) => (steps[aiCalls++] ?? (() => okFetch(...args)))()) as typeof fetch
}
const drop = () => { throw new TypeError('fetch failed') }
const cutBody = () => new Response(new ReadableStream({ start: c => c.error(new Error('terminated')) }))
script(() => new Response('slow down', { status: 429 }), drop)
assert.equal((await call(idea)).status, 200, 'recovers from a 429 then a dropped connection')
script(cutBody, () => Response.json({ error: { code: 502 } }))
assert.equal((await call(idea)).status, 200, 'recovers from a cut-off body then an error inside a 200')
script(drop, drop, drop)
assert.equal((await call(idea)).status, 504, 'gives up after 3 attempts')
assert.equal(aiCalls, 3)
script(() => new Response('bad key', { status: 401 }))
assert.equal((await call(idea)).status, 502, 'permanent error returned')
assert.equal(aiCalls, 1, 'permanent error not retried')
const budgetBusy = () => Response.json({ error: { code: 402, metadata: { reason: 'in_flight_budget_exhausted' } } }, { status: 402 })
script(budgetBusy, budgetBusy, budgetBusy, budgetBusy)
assert.equal((await call(idea)).status, 200, 'waits while running calls hold the credit')
assert.equal(aiCalls, 5)
script(() => Response.json({ error: { code: 402, message: 'Insufficient credits' } }, { status: 402 }))
assert.equal((await call(idea)).status, 502, 'really out of credit is not retried')
assert.equal(aiCalls, 1)
console.error = realError

// 4 users at once against a provider that refuses more than 2 parallel calls: all 4 get a brief.
let running = 0
let peak = 0
globalThis.fetch = (async (...args: Parameters<typeof fetch>) => {
  peak = Math.max(peak, ++running)
  await new Promise(r => realSetTimeout(r, 20))
  const res = running > 2 ? new Response('busy', { status: 429 }) : await okFetch(...args)
  running--
  return res
}) as typeof fetch
const together = await Promise.all(Array.from({ length: 4 }, () => call(idea)))
assert.deepEqual(together.map(r => r.status), [200, 200, 200, 200], '4 users at once all succeed')
assert.equal(peak, 2, 'never more than 2 AI calls in parallel')

// Low credit: OpenRouter takes only 1 call at a time and refuses the rest with 402 in_flight_budget_exhausted.
// Then 4 users at once must still all get a brief, one after another.
running = 0
globalThis.fetch = (async (...args: Parameters<typeof fetch>) => {
  if (running >= 1) return Response.json({ error: { code: 402, metadata: { reason: 'in_flight_budget_exhausted' } } }, { status: 402 })
  running++
  await new Promise(r => realSetTimeout(r, 30))
  const res = await okFetch(...args)
  running--
  return res
}) as typeof fetch
const errorLog = console.error
console.error = () => {}
const serial = await Promise.all(Array.from({ length: 4 }, () => call(idea)))
console.error = errorLog
assert.deepEqual(serial.map(r => r.status), [200, 200, 200, 200], '4 users all succeed when only 1 brief fits the credit')
globalThis.setTimeout = realSetTimeout
globalThis.fetch = okFetch

// Security headers: the nginx file must send exactly what vercel.json sends.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const vercelHeaders = JSON.parse(read('../vercel.json')).headers[0].headers.map((h: { key: string; value: string }) => [h.key, h.value])
const nginxHeaders = [...read('../deploy/nginx-launchdesk.conf').matchAll(/^add_header (\S+) "(.*)" always;/gm)].map(m => [m[1], m[2]])
assert.equal(nginxHeaders.length, 5)
assert.deepEqual(nginxHeaders, vercelHeaders, 'nginx and vercel.json headers match')

delete process.env.OPENROUTER_API_KEY
assert.equal((await call(idea)).status, 500, 'missing key fails closed')

console.log('api/blueprint.ts: all checks passed')
