// Admin only: write (or rewrite) the social media drafts for a date.
// POST { date?: 'YYYY-MM-DD', account?: 'paperling_japan', force?: boolean }

import { isAdmin } from '../../../lib/admin.mjs'
import { ensureSocialDrafts } from '../../../lib/social/drafts.mjs'
import { SOCIAL_ACCOUNT_BY_ID } from '../../../lib/social/accounts.mjs'
import { createSupabaseServer } from '../../../lib/supabase/server'

export const config = { maxDuration: 300 }

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const { data: { user } } = await createSupabaseServer(req, res).auth.getUser()
  if (!isAdmin(user)) return res.status(404).json({ error: 'Not found' })

  const { date, account, force } = req.body ?? {}
  if (date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'Bad date' })
  if (account !== undefined && !SOCIAL_ACCOUNT_BY_ID[account]) return res.status(400).json({ error: 'Unknown account' })
  try {
    const result = await ensureSocialDrafts({
      ...(date && { date }),
      ...(account && { accounts: [account] }),
      force: Boolean(force),
    })
    return res.status(200).json({ ok: result.failures.length === 0, ...result })
  } catch (err) {
    console.error('Social drafts failed:', err)
    return res.status(500).json({ ok: false, error: err.message })
  }
}
