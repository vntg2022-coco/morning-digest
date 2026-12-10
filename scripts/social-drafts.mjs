// Writes today's social media drafts (or a given date's) and prints them.
// Usage: npm run social:drafts                      missing drafts for today
//        npm run social:drafts -- --force           rewrite all of today's
//        npm run social:drafts -- --date 2026-12-10 --account paperling_japan --force
//        add --email to also send them to ADMIN_EMAILS

import { emailSocialDrafts, ensureSocialDrafts, loadSocialDrafts } from '../lib/social/drafts.mjs'

const args = process.argv.slice(2)
const opt = name => {
  const i = args.indexOf(`--${name}`)
  return i === -1 ? undefined : args[i + 1]
}
const date = opt('date')
const account = opt('account')

const result = await ensureSocialDrafts({
  ...(date && { date }),
  ...(account && { accounts: [account] }),
  force: args.includes('--force'),
})
console.log(`Wrote ${result.written} draft(s) for ${result.date}. Estimated cost: $${result.usage.estimatedCostUsd}`)
for (const f of result.failures) console.error(`  ${f.account} failed: ${f.error}`)

const { drafts } = await loadSocialDrafts(result.date)
for (const d of drafts) {
  if (!d.posts) continue
  console.log(`\n━━━ ${d.account} ━━━ (${d.content.reason})\n\n[X]\n${d.posts.x}\n\n[Threads]\n${d.posts.threads}\n\n[Instagram]\n${d.posts.instagram}`)
  if (d.content.review_ja) console.log(`\n[確認メモ] ${d.content.review_ja}`)
}

if (args.includes('--email')) console.log(`\nEmailed to ${await emailSocialDrafts(result.date)} address(es).`)
