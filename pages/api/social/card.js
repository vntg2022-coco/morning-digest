// Image cards for Instagram / TikTok photo posts, 1080×1350 (4:5).
// GET /api/social/card?id=<social_posts.id>&slide=<n>
//   slide 0           cover: hook, headline and its translation
//   slide 1..k        one teaser sentence and its translation per slide
//   slide k+1         the phrase of the day (drafts that have one)
//   last slide        call to action: learn this way every morning on the site
// The text is what the post itself shows publicly, so no sign-in is needed.

import { ImageResponse } from 'next/og'
import { LANGUAGE_BY_CODE } from '../../../lib/languages.mjs'
import { SOCIAL_ACCOUNT_BY_ID, cardCount } from '../../../lib/social/accounts.mjs'

export const config = { runtime: 'edge' }

const W = 1080
const H = 1350
const INK = '#121212'
const MUTED = '#5a5a5a'
const PAPER = '#f0eee9'
const ACCENT = '#326891'
// Satori lays out every div as flex; text blocks stack only in an explicit column.
const COLUMN = { display: 'flex', flexDirection: 'column', width: '100%' }

async function loadPost(id) {
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/social_posts?id=eq.${id}&select=account,content`
  const res = await fetch(url, { headers: { apikey: process.env.SUPABASE_SECRET_KEY } })
  if (!res.ok) return null
  const [row] = await res.json()
  return row ?? null
}

// Google Fonts serves TrueType to clients that don't ask for woff2, and only the
// glyphs in `text`, which keeps CJK fonts small.
async function googleFont(family, weight, text) {
  const css = await (
    await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@${weight}&text=${encodeURIComponent(text)}`)
  ).text()
  const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)
  if (!src) return null
  const res = await fetch(src[1])
  return res.ok ? { name: family, data: await res.arrayBuffer(), weight, style: 'normal' } : null
}

const CJK_FONT = { ja: 'Noto Serif JP', ko: 'Noto Serif KR', zh: 'Noto Serif SC' }

async function fontsFor(text, langs) {
  const wanted = [
    ['Source Serif 4', 400],
    ['Source Serif 4', 700],
    ['Libre Franklin', 600],
    ...langs.filter(l => CJK_FONT[l]).flatMap(l => [[CJK_FONT[l], 400], [CJK_FONT[l], 700]]),
  ]
  return (await Promise.all(wanted.map(([f, w]) => googleFont(f, w, text)))).filter(Boolean)
}

function Frame({ account, slide, total, children }) {
  return (
    <div style={{ width: W, height: H, display: 'flex', flexDirection: 'column', background: PAPER, color: INK, padding: '80px 90px', fontFamily: 'Source Serif 4' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Libre Franklin', fontSize: 30, letterSpacing: 2, textTransform: 'uppercase', borderBottom: `3px solid ${INK}`, paddingBottom: 24 }}>
        <span>{`${LANGUAGE_BY_CODE[account.lang].name} × ${LANGUAGE_BY_CODE[account.native].name}`}</span>
        <span>{`${slide + 1} / ${total}`}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', flexGrow: 1, flexShrink: 1, minHeight: 0 }}>
        {children}
      </div>
      <div style={{ display: 'flex', fontFamily: 'Libre Franklin', fontSize: 30, color: MUTED, borderTop: `1px solid ${MUTED}`, paddingTop: 24 }}>
        {`@${account.id}`}
      </div>
    </div>
  )
}

function Pair({ learn, native, big }) {
  return (
    <div style={COLUMN}>
      <div style={{ fontSize: big ? 76 : 62, fontWeight: 700, lineHeight: 1.2 }}>{learn}</div>
      <div style={{ fontSize: big ? 46 : 42, color: MUTED, lineHeight: 1.4, marginTop: 36 }}>{native}</div>
    </div>
  )
}

export default async function handler(req) {
  const { searchParams } = new URL(req.url)
  const id = Number(searchParams.get('id'))
  const slide = Number(searchParams.get('slide') ?? 0)
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(slide) || slide < 0) return new Response('Bad request', { status: 400 })

  const post = await loadPost(id)
  const account = post && SOCIAL_ACCOUNT_BY_ID[post.account]
  if (!account) return new Response('Not found', { status: 404 })
  const { hook, cta, pairs, source, phrase } = post.content
  const credit = source?.name ? `${account.sourceLabel}: ${source.name}` : ''
  const [headline, ...sentences] = pairs
  const total = cardCount(post.content)
  if (slide >= total) return new Response('Not found', { status: 404 })

  let body
  let text
  if (slide === 0) {
    text = `${hook}${headline.learn}${headline.native}${credit}`
    body = (
      <div style={COLUMN}>
        <div style={{ fontSize: 42, color: ACCENT, marginBottom: 56, lineHeight: 1.4 }}>{hook}</div>
        <Pair learn={headline.learn} native={headline.native} big />
        {credit && <div style={{ fontSize: 28, color: MUTED, marginTop: 48 }}>{credit}</div>}
      </div>
    )
  } else if (slide <= sentences.length) {
    const p = sentences[slide - 1]
    text = `${p.learn}${p.native}`
    body = <Pair learn={p.learn} native={p.native} />
  } else if (phrase && slide === sentences.length + 1) {
    text = `${account.phraseLabel}${account.phraseLabel.toUpperCase()}${phrase.learn}${phrase.meaning}${phrase.note}`
    body = (
      <div style={COLUMN}>
        <div style={{ fontFamily: 'Libre Franklin', fontSize: 34, color: ACCENT, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 48 }}>{account.phraseLabel}</div>
        <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1.15 }}>{phrase.learn}</div>
        <div style={{ fontSize: 54, lineHeight: 1.4, marginTop: 36 }}>{phrase.meaning}</div>
        <div style={{ fontSize: 38, color: MUTED, lineHeight: 1.5, marginTop: 56, borderLeft: `6px solid ${ACCENT}`, paddingLeft: 32 }}>{phrase.note}</div>
      </div>
    )
  } else {
    text = `${account.tagline}${cta}${account.bioNote}`
    body = (
      <div style={COLUMN}>
        <div style={{ fontSize: 42, color: ACCENT, marginBottom: 40 }}>{account.tagline}</div>
        <div style={{ fontSize: 66, fontWeight: 700, lineHeight: 1.3 }}>{cta}</div>
        <div style={{ display: 'flex', alignSelf: 'flex-start', marginTop: 64, background: INK, color: PAPER, fontFamily: 'Libre Franklin', fontSize: 38, padding: '26px 40px' }}>
          {account.bioNote}
        </div>
      </div>
    )
  }

  const pairName = `${LANGUAGE_BY_CODE[account.lang].name} × ${LANGUAGE_BY_CODE[account.native].name}`
  // The label is shown in capitals, so load those glyphs too.
  const chrome = `${pairName}${pairName.toUpperCase()}0123456789/ @${account.id}`
  return new ImageResponse(
    (
      <Frame account={account} slide={slide} total={total}>
        {body}
      </Frame>
    ),
    {
      width: W,
      height: H,
      fonts: await fontsFor(text + chrome, [account.lang, account.native]),
      headers: { 'Cache-Control': 'public, max-age=300' },
    }
  )
}
