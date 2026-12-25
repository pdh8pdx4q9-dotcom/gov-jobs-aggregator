import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const HOST = 'xn--12clj3d7bc4c0cbcc.com'
const KEY = '8f4c2e9a1b7d4e6f9c3a5b2d8e1f4a7c'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`

async function main() {
  const xml = await readFile(resolve('public/sitemap.xml'), 'utf8')
  const matches = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
  const urlList = matches.slice(0, 500)

  if (urlList.length === 0) {
    console.log('No URLs found in sitemap.xml; skipping IndexNow ping.')
    return
  }

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: HOST,
        key: KEY,
        keyLocation: KEY_LOCATION,
        urlList,
      }),
      signal: AbortSignal.timeout(15000),
    })
    console.log(`IndexNow notified (${urlList.length} URLs) -> HTTP ${res.status}`)
  } catch (err) {
    console.warn('IndexNow notification warning (non-fatal):', err.message)
  }
}

await main()
