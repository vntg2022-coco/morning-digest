// Called once a day by GitHub Actions (.github/workflows/social.yml): writes
// today's social media drafts and emails them to ADMIN_EMAILS.
// The caller sends "Authorization: Bearer <CRON_SECRET>".

import { emailSocialDrafts, ensureSocialDrafts } from '../../../lib/social/drafts.mjs'

export const config = { maxDuration: 300 }

export default async function handler(req, res) {
  if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  try {
    const result = await ensureSocialDrafts()
    if (result.failures.length) console.error('Some social drafts failed:', result.failures)
    // Only when something new was written, so a rerun doesn't send it twice.
    const emailed = result.written > 0 ? await emailSocialDrafts(result.date) : 0
    return res.status(200).json({ ok: true, ...result, emailed })
  } catch (err) {
    console.error('Social drafts failed:', err)
    return res.status(500).json({ ok: false, error: err.message })
  }
}
