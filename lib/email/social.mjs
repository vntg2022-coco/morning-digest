// The daily email to the account owner with the social media drafts: the post
// text for each platform, ready to copy on a phone, and the image cards.
// Sent to ADMIN_EMAILS after the drafts are written (/api/cron/social).

import { appUrl } from './links.mjs'
import { cardCount } from '../social/accounts.mjs'

const INK = '#121212'
const MUTED = '#5a5a5a'
const SANS = "'Helvetica Neue', Arial, sans-serif"

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const block = (label, text) => `
  <p style="margin:20px 0 6px;font:700 13px ${SANS};color:${MUTED};letter-spacing:1px">${esc(label)}</p>
  <div style="background:#fff;border:1px solid #ddd;padding:12px;font:15px/1.6 ${SANS};color:${INK};white-space:pre-wrap">${esc(text)}</div>`

export function renderSocialEmail({ date, drafts }) {
  const ready = drafts.filter(d => d.posts)
  const sections = ready
    .map(d => {
      const c = d.content
      const slides = cardCount(c)
      const cards = Array.from({ length: slides }, (_, i) => {
        const url = appUrl(`/api/social/card?id=${d.id}&slide=${i}&v=${encodeURIComponent(c.hook)}`)
        return `<a href="${esc(url)}"><img src="${esc(url)}" width="150" alt="Card ${i + 1}" style="border:1px solid #ccc;margin:0 6px 6px 0"></a>`
      }).join('')
      return `
  <tr><td style="padding:28px 0 8px;border-top:3px solid ${INK}">
    <p style="margin:0;font:700 20px ${SANS};color:${INK}">@${esc(d.account)}</p>
    <p style="margin:6px 0 0;font:14px/1.5 ${SANS};color:${MUTED}">選んだ理由:${esc(c.reason)}</p>
    ${c.review_ja ? `<p style="margin:10px 0 0;padding:10px;background:#fff6d6;font:14px/1.5 ${SANS};color:${INK}">確認メモ:${esc(c.review_ja)}</p>` : ''}
    ${block('THREADS(投稿)', d.posts.threads)}
    ${block('THREADS(投稿したらすぐ自分で返信)', d.posts.threadsReply)}
    ${block('X(投稿)', d.posts.x)}
    ${block('X(自分で返信)', d.posts.xReply)}
    ${block('INSTAGRAM(本文)', d.posts.instagram)}
    <p style="margin:20px 0 6px;font:700 13px ${SANS};color:${MUTED};letter-spacing:1px">INSTAGRAM(画像・この順に)</p>
    <div>${cards}</div>
  </td></tr>`
    })
    .join('')

  const subject = `今日のSNS投稿 ${date}(${ready.length}アカウント)`
  const html = `<!doctype html><html><body style="margin:0;background:#f0eee9">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;padding:24px 16px">
  <tr><td>
    <p style="margin:0;font:700 24px ${SANS};color:${INK}">今日のSNS投稿</p>
    <p style="margin:6px 0 0;font:14px/1.5 ${SANS};color:${MUTED}">${esc(date)}。文章を長押しでコピー、画像は長押しで保存できます。パソコンなら <a href="${esc(appUrl(`/admin/social?date=${date}`))}">管理ページ</a> にコピーボタンがあります。</p>
  </td></tr>
  ${sections}
</table></body></html>`
  const text = ready
    .map(d => `@${d.account}\n確認メモ: ${d.content.review_ja ?? ''}\n\n[Threads 投稿]\n${d.posts.threads}\n\n[Threads 自分で返信]\n${d.posts.threadsReply}\n\n[X 投稿]\n${d.posts.x}\n\n[X 自分で返信]\n${d.posts.xReply}\n\n[Instagram]\n${d.posts.instagram}`)
    .join('\n\n━━━━━━━━\n\n')
  return { subject, html, text }
}
