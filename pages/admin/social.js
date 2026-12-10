// Admin only: today's social media drafts, ready to copy and post by hand,
// plus how many signups each account has brought in.

import { useState } from 'react'
import { useRouter } from 'next/router'
import AppLayout from '../../components/AppLayout'
import { isAdmin } from '../../lib/admin.mjs'
import { SOCIAL_ACCOUNT_BY_ID, cardCount } from '../../lib/social/accounts.mjs'
import { loadSocialDrafts } from '../../lib/social/drafts.mjs'
import { adminDb } from '../../lib/store.mjs'
import { requireUser } from '../../lib/supabase/server'

// X counts most CJK characters and emoji as 2 and any link as 23.
function xLength(text) {
  let n = 0
  for (const ch of text.replace(/https?:\/\/\S+/g, 'x'.repeat(23))) n += ch.codePointAt(0) <= 0x10ff ? 1 : 2
  return n
}

export async function getServerSideProps(ctx) {
  const auth = await requireUser(ctx)
  if (auth.redirect) return auth
  if (!isAdmin(auth.user)) return { notFound: true }

  const date = /^\d{4}-\d{2}-\d{2}$/.test(ctx.query.date ?? '') ? ctx.query.date : undefined
  const { date: shown, drafts } = await loadSocialDrafts(date)

  const since = new Date(Date.now() - 30 * 864e5).toISOString()
  const { data: signups } = await adminDb()
    .from('profiles')
    .select('signup_source, plan, onboarded_at')
    .not('signup_source', 'is', null)
    .gte('created_at', since)
  const stats = {}
  for (const p of signups ?? []) {
    const [account, platform = '?'] = p.signup_source.split('/')
    const key = `${account} · ${platform}`
    stats[key] ??= { signups: 0, onboarded: 0, paying: 0 }
    stats[key].signups++
    if (p.onboarded_at) stats[key].onboarded++
    if (['trial', 'standard', 'premium'].includes(p.plan)) stats[key].paying++
  }

  return { props: { date: shown, drafts, stats: Object.entries(stats).sort((a, b) => b[1].signups - a[1].signups) } }
}

function CopyBox({ label, text, count }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="copybox">
      <div className="copyhead">
        <strong>{label}</strong>
        {count && <span className={count.over ? 'over' : 'count'}>{count.text}</span>}
        <button type="button" className="btn small" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>{text}</pre>
    </div>
  )
}

function Draft({ draft, date, onWrite, busy }) {
  const account = SOCIAL_ACCOUNT_BY_ID[draft.account]
  const c = draft.content
  if (!c) {
    return (
      <section className="draft">
        <h2>@{draft.account}</h2>
        <p>No draft for this day yet.</p>
        <button type="button" className="btn" disabled={busy} onClick={() => onWrite(draft.account, false)}>
          Write it now
        </button>
      </section>
    )
  }
  const slides = cardCount(c)
  const version = encodeURIComponent(c.hook)
  const cardUrl = i => `/api/social/card?id=${draft.id}&slide=${i}&v=${version}`
  const xCount = t => ({ text: `${xLength(t)} / 280`, over: xLength(t) > 280 })
  const threadsCount = t => ({ text: `${[...t].length} / 500`, over: [...t].length > 500 })

  return (
    <section className="draft">
      <div className="drafthead">
        <h2>@{draft.account}</h2>
        <button type="button" className="btn small secondary" disabled={busy} onClick={() => onWrite(draft.account, true)}>
          Rewrite
        </button>
      </div>
      <p className="meta">
        {account.label}: {account.lang} {account.level} for {account.native} speakers · {c.reason} ·{' '}
        <a href={c.source.url} target="_blank" rel="noreferrer">
          {c.source.name}
        </a>
      </p>
      {c.review_ja && <p className="review">確認メモ: {c.review_ja}</p>}

      <CopyBox label="Threads post" text={draft.posts.threads} count={threadsCount(draft.posts.threads)} />
      {draft.posts.threadsReply && <CopyBox label="Threads: your own first reply (post right away)" text={draft.posts.threadsReply} count={threadsCount(draft.posts.threadsReply)} />}
      <CopyBox label="X post" text={draft.posts.x} count={xCount(draft.posts.x)} />
      {draft.posts.xReply && <CopyBox label="X: your own reply" text={draft.posts.xReply} count={xCount(draft.posts.xReply)} />}
      <CopyBox label="Instagram caption" text={draft.posts.instagram} />
      <CopyBox label="Instagram bio link (set once)" text={draft.posts.bioLink} />

      <div className="cards">
        {Array.from({ length: slides }, (_, i) => (
          <a key={i} href={cardUrl(i)} download={`${draft.account}-${date}-${i + 1}.png`} title="Download">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cardUrl(i)} alt={`Card ${i + 1}`} loading="lazy" />
          </a>
        ))}
      </div>
      <p className="note">Click a card to download it. Post them in order as one carousel.</p>
    </section>
  )
}

export default function AdminSocial({ date, drafts, stats }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function write(account, force) {
    setBusy(true)
    setError('')
    const res = await fetch('/api/admin/social', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, ...(account && { account }), force }),
    })
    const body = await res.json().catch(() => ({}))
    setBusy(false)
    if (!body.ok) setError(body.error ?? body.failures?.map(f => `${f.account}: ${f.error}`).join(' / ') ?? 'Something went wrong.')
    router.replace(router.asPath)
  }

  return (
    <AppLayout title="Social drafts" wide>
      <div className="top">
        <h1>Social drafts</h1>
        <input type="date" value={date} onChange={e => router.push(`/admin/social?date=${e.target.value}`)} />
        <button type="button" className="btn" disabled={busy} onClick={() => write(null, false)}>
          {busy ? 'Writing… (up to a few minutes)' : 'Write missing drafts'}
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      {drafts.map(d => (
        <Draft key={d.account} draft={d} date={date} onWrite={write} busy={busy} />
      ))}

      <section className="draft">
        <h2>Signups from social (last 30 days)</h2>
        {stats.length === 0 ? (
          <p>None yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Account · platform</th>
                <th>Signed up</th>
                <th>Finished setup</th>
                <th>Trial or paid</th>
              </tr>
            </thead>
            <tbody>
              {stats.map(([key, s]) => (
                <tr key={key}>
                  <td>{key}</td>
                  <td>{s.signups}</td>
                  <td>{s.onboarded}</td>
                  <td>{s.paying}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <style jsx>{`
        .top {
          display: flex;
          gap: 16px;
          align-items: center;
          flex-wrap: wrap;
        }
        .top h1 {
          margin-right: auto;
        }
        .top input {
          font: inherit;
          padding: 8px;
        }
        .error {
          color: #b00020;
        }
        :global(.draft) {
          border-top: 2px solid #121212;
          margin-top: 40px;
          padding-top: 16px;
        }
        :global(.drafthead) {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        :global(.meta) {
          color: #5a5a5a;
          font-size: 14px;
        }
        :global(.review) {
          background: #fff6d6;
          padding: 10px 14px;
          font-size: 14px;
        }
        :global(.copybox) {
          border: 1px solid #ccc;
          background: #fff;
          margin: 12px 0;
        }
        :global(.copyhead) {
          display: flex;
          gap: 12px;
          align-items: center;
          padding: 8px 12px;
          border-bottom: 1px solid #e2e2e2;
        }
        :global(.copyhead strong) {
          margin-right: auto;
        }
        :global(.count) {
          color: #5a5a5a;
          font-size: 13px;
        }
        :global(.over) {
          color: #b00020;
          font-size: 13px;
          font-weight: 600;
        }
        :global(.copybox pre) {
          white-space: pre-wrap;
          word-break: break-word;
          margin: 0;
          padding: 12px;
          font-family: var(--font-sans), sans-serif;
          font-size: 14px;
          line-height: 1.5;
        }
        :global(.btn) {
          background: #121212;
          color: #fff;
          border: 1px solid #121212;
          border-radius: 2px;
          padding: 10px 18px;
          font: 600 14px var(--font-sans), sans-serif;
          cursor: pointer;
        }
        :global(.btn:disabled) {
          opacity: 0.5;
          cursor: default;
        }
        :global(.btn.secondary) {
          background: #fff;
          color: #121212;
        }
        :global(.btn.small) {
          padding: 6px 14px;
          font-size: 13px;
        }
        :global(.cards) {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          margin-top: 16px;
        }
        :global(.cards img) {
          width: 180px;
          height: 225px;
          border: 1px solid #ccc;
          display: block;
        }
        :global(table) {
          border-collapse: collapse;
          width: 100%;
          font-size: 14px;
        }
        :global(th),
        :global(td) {
          text-align: left;
          padding: 6px 8px;
          border-bottom: 1px solid #e2e2e2;
        }
      `}</style>
    </AppLayout>
  )
}
