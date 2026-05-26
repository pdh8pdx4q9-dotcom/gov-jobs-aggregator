import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { buildSitemapXml } from '../src/utils/sitemap.js'

const outputPath = resolve('public/sitemap.xml')

await writeFile(outputPath, buildSitemapXml(), 'utf8')

console.log(`Generated ${outputPath}`)
