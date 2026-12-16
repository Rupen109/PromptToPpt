import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * The live site refreshes a blog / news / guide page the moment a post changes only when BOTH sides are set up: the API knows the website's refresh address, and the
 * website holds the same secret. On 2026-12-16 neither was set on the live server, so a deleted post stayed on the website from its cache. This test keeps both in the
 * deploy files (infra/compose), where the live settings are written.
 */
const compose = readFileSync(new URL('../../../../infra/compose/docker-compose.yml', import.meta.url), 'utf8')
const renderEnv = readFileSync(new URL('../../../../infra/compose/render-env.sh', import.meta.url), 'utf8')

describe('the live website is told when a post changes', () => {
  it('the API gets the website refresh address', () => {
    expect(renderEnv).toMatch(/echo "WEB_REVALIDATE_URL=http:\/\/web:3000\/api\/revalidate-content"/)
  })
  it('the website container gets the shared secret, and nothing else from the app settings', () => {
    const web = compose.slice(compose.indexOf('\n  web:\n'), compose.indexOf('\nnetworks:'))
    expect(web).toMatch(/REVALIDATE_SECRET: \$\{REVALIDATE_SECRET:-\}/)
    expect(web).not.toMatch(/env_file/) // (the website never gets the whole .env)
  })
})
