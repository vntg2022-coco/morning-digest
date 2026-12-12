// Daily social media drafts: for each account in accounts.mjs, take the top
// news of the audience's own country, pick the story people there feel they
// must know about, and write a short bilingual teaser of it (headline and
// SENTENCES sentences in the learning language, each with its translation). The post
// ends by inviting people who want to learn this way to the site.
//
// These teasers stand on their own: they don't use the day's 3 digest stories.
// Cost: one Claude call per account, plus one GNews request per account.
// Drafts are stored in social_posts so they are only written once per day and account.

import { z } from 'zod'
import { generateStructured } from '../claude.mjs'
import { LANGUAGE_BY_CODE } from '../languages.mjs'
import { appUrl } from '../email/links.mjs'
import { renderSocialEmail } from '../email/social.mjs'
import { sendEmail } from '../send-email.mjs'
import { fetchTopHeadlines } from '../news.mjs'
import { adminDb } from '../store.mjs'
import { LEVELS } from '../pipeline/write.mjs'
import { estimateCostUsd, tally, todayUtc } from '../pipeline/daily.mjs'
import { SOCIAL_ACCOUNTS, SOCIAL_ACCOUNT_BY_ID } from './accounts.mjs'

function check({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`)
  return data
}

const pause = ms => new Promise(r => setTimeout(r, ms))

// How many sentences of the story a post tells (after the headline). Instagram
// gets them all, one card each; X and Threads show as many as fit.
const SENTENCES = 4

// ─── Claude call ─────────────────────────────────────────────────────────

const PairSchema = z.object({
  learn: z.string().describe('In the learning language'),
  native: z.string().describe('Its translation in the native language'),
})

const TeaserSchema = z.object({
  index: z.number().int().describe('Index of the chosen story in the list'),
  reason: z.string().describe('One sentence written in Japanese (日本語) on why this audience will care. Always Japanese, whatever the audience.'),
  headline: PairSchema,
  sentences: z.array(PairSchema).describe(`Up to ${SENTENCES} sentences that tell the story (fewer only if the excerpt lacks facts)`),
  hook: z.string().describe('One short opening line in the native language'),
  cta: z.string().describe('One short closing line in the native language'),
  hashtags: z.array(z.string()).describe('3 to 5 hashtags without the # sign'),
  review_ja: z.string().describe('For the account owner, in Japanese: what the hook and call to action say, and anything that could go wrong. Short.'),
})

async function writeTeaser(account, headlines) {
  const learn = LANGUAGE_BY_CODE[account.lang]
  const native = LANGUAGE_BY_CODE[account.native]
  const short = native.code === 'en' ? 'at most 70 characters' : 'at most 35 characters'
  const list = headlines.map((a, i) => `[${i}] ${a.title} (${a.source})\n${a.description}\n${a.content}`).join('\n\n')

  const { data, usage } = await generateStructured({
    schema: TeaserSchema,
    system: `You run a social media account for ${account.audience}. Each day you post one news story as a short bilingual teaser: a headline and ${SENTENCES} sentences in ${learn.name}, each followed by its ${native.name} translation. The goal is to let people feel what it is like to read the news in ${learn.name} with a translation beside it, and to invite those who like it to learn this way every morning.

1. Choose the story from today's top news in their country that this audience will most want to read and talk about: the most talked-about, surprising or important one. This audience mostly reads about: ${account.topics}. Pick from those areas first. Only use facts the excerpt confirms: no rumors, no unverified accusations about real people, no insults. For crime stories do not name minors or suspects. The excerpt must hold enough facts for ${SENTENCES} sentences; if it does not, write as many as it supports rather than inventing anything.

2. Write the headline and exactly ${SENTENCES} sentences in ${learn.name} that tell the story in a natural order: what happened, then the background, details and what comes next, so a reader comes away actually understanding it. Write them at this level: ${LEVELS[account.level].spec}${learn.code === 'es' ? ' Use neutral Latin American Spanish.' : ''} Then translate each into natural ${native.name}. The whole post must fit in 500 characters (Threads), with room left for the title, a 3-line pitch and a link, so keep every line short: the headline at most 12 words, each sentence at most 14 words in ${learn.name}, and each translation at most ${native.code === 'en' ? '90' : '40'} characters. One fact per sentence, no filler, no subordinate clauses. Only state facts that are in the excerpt you are given; do not add descriptions of people or details from your own knowledge. Retell in your own words; do not copy the source text.

3. hook: the post's title, one line in ${native.name}, ${short}. It must state the concrete news (who, where, what, a number if there is one) and make people want to read on, like "NY地下鉄の撲殺事件、少年2人を起訴 全米で抗議デモ" or "早田ひな、世界1位を撃破". Never vague ("注目のニュース", "an important update"), never a question about the topic in general. True to the facts, no exaggeration.
cta: one line in ${native.name}, ${short}, inviting people who want to learn ${learn.name} this way (the news side by side with a translation, every word's meaning one tap away, a new story every morning) to try it. It is free to start with no card needed; you may say so. Do not name the website or brand, and do not mention a link or URL: those are added separately.
hashtags: 3 to 5, written the way this audience searches: language-learning tags in ${native.name} (for example ${native.code === 'ja' ? '英語学習, 英語勉強' : native.code === 'ko' ? '영어공부, 영어회화' : 'LearnSpanish, SpanishLearning'}) and one tag for the story's topic.
Write natural, friendly ${native.name}${native.code === 'ko' ? ' (해요체)' : native.code === 'ja' ? ' (です・ます調、親しみやすく)' : ''}. Use no emoji.

Write the reason in Japanese: the account owner reads it.`,
    prompt: `Today's top news:\n\n${list}`,
    effort: 'medium',
    maxTokens: 6000,
  })
  return { teaser: data, usage }
}

// ─── Composing the posts ─────────────────────────────────────────────────

// X counts most CJK characters and emoji as 2 and any link as 23.
function xLength(text) {
  let n = 0
  for (const ch of text.replace(/https?:\/\/\S+/g, 'x'.repeat(23))) n += ch.codePointAt(0) <= 0x10ff ? 1 : 2
  return n
}

// ?ref=<account>/<platform>/<date>: short enough to look fine in a post, and
// saved with the signup (lib/signup-source.js) so /admin/social can count it.
function link(account, platform, date) {
  return appUrl(`/?ref=${account.id}/${platform}/${date}`)
}

const pairText = (account, p) => `${account.marks.learn} ${p.learn}\n${account.marks.native} ${p.native}`

// Builds the post text for each platform from the stored draft. Drops teaser
// sentences, then hashtags, then the hook until the text fits the platform's limit.
export function composePosts(account, draft, date) {
  const tags = draft.hashtags.map(t => `#${t.replace(/^#/, '').replace(/\s+/g, '')}`)
  const [headline, ...rest] = draft.pairs

  let withHook = true
  const source = draft.source?.name ? `(${account.sourceLabel}: ${draft.source.name})` : ''
  const body = (pairs, withSource = false) =>
    [withHook && draft.hook, pairText(account, headline), ...pairs.map(p => pairText(account, p)), withSource && source].filter(Boolean).join('\n\n')

  function fit(build, fits) {
    for (const hook of [true, false]) {
      withHook = hook
      for (let n = rest.length; n >= 0; n--) {
        for (const withTags of [true, false]) {
          const text = build(rest.slice(0, n), withTags)
          if (fits(text)) return text
        }
      }
    }
    return build([], false)
  }

  return {
    x: fit(
      (pairs, withTags) => `${body(pairs)}\n\n${draft.cta}\n${link(account, 'x', date)}${withTags && tags[0] ? ` ${tags[0]}` : ''}`,
      t => xLength(t) <= 280
    ),
    threads: fit(
      // Threads shows one topic tag per post.
      (pairs, withTags) => `${body(pairs, true)}\n\n${account.pitch ?? draft.cta}\n${link(account, 'threads', date)}${withTags && tags[0] ? `\n${tags[0]}` : ''}`,
      t => [...t].length <= 500
    ),
    instagram: fit(
      (pairs, withTags) => `${body(pairs, true)}\n\n${account.pitch ?? draft.cta}\n${account.bioNote}${withTags ? `\n\n${tags.join(' ')}` : ''}`,
      t => [...t].length <= 2200
    ),
    // The bio link for Instagram, tagged so signups from it can be counted.
    bioLink: link(account, 'instagram', 'bio'),
  }
}

// ─── Building and storing ────────────────────────────────────────────────

async function buildDraft(account, headlines, date, usage) {
  const { teaser, usage: u } = await writeTeaser(account, headlines)
  tally(usage, u)
  const story = headlines[teaser.index] ?? headlines[0]
  return {
    date,
    account: account.id,
    content: {
      reason: teaser.reason,
      hook: teaser.hook,
      cta: teaser.cta,
      hashtags: teaser.hashtags.slice(0, 5),
      review_ja: teaser.review_ja,
      pairs: [teaser.headline, ...teaser.sentences.slice(0, SENTENCES)],
      source: { name: story.source, url: story.url },
    },
  }
}

// Writes the drafts that don't exist yet for the date. With `force`, rewrites
// the given accounts even if they have a draft. Returns a summary for logs.
export async function ensureSocialDrafts({ date = todayUtc(), accounts = SOCIAL_ACCOUNTS.map(a => a.id), force = false } = {}) {
  const db = adminDb()
  const usage = { input: 0, output: 0 }
  const existing = check(await db.from('social_posts').select('account').eq('date', date), 'load social posts').map(r => r.account)
  const todo = accounts.filter(id => SOCIAL_ACCOUNT_BY_ID[id] && (force || !existing.includes(id)))

  // GNews allows about one request a second, so fetch one country at a time.
  const news = {}
  for (const id of todo) {
    try {
      // A few headlines from each of the account's categories, without duplicates.
      const { categories = ['general'], ...where } = SOCIAL_ACCOUNT_BY_ID[id].news
      const seen = new Set()
      news[id] = []
      for (const category of categories) {
        for (const a of await fetchTopHeadlines({ ...where, category, max: 4 })) {
          if (!seen.has(a.url)) {
            seen.add(a.url)
            news[id].push(a)
          }
        }
        await pause(1100)
      }
    } catch (err) {
      news[id] = err
    }
    await pause(1100)
  }

  const failures = []
  await Promise.all(
    todo.map(async id => {
      try {
        if (news[id] instanceof Error) throw news[id]
        if (!news[id].length) throw new Error('No news found')
        const row = await buildDraft(SOCIAL_ACCOUNT_BY_ID[id], news[id], date, usage)
        check(await db.from('social_posts').upsert(row, { onConflict: 'date,account' }), 'save social post')
      } catch (err) {
        failures.push({ account: id, error: err.message })
      }
    })
  )
  return { date, written: todo.length - failures.length, failures, usage: { ...usage, estimatedCostUsd: estimateCostUsd(usage) } }
}

// The drafts for a date (default: the newest date that has any), with the
// post text for each platform.
export async function loadSocialDrafts(date) {
  const db = adminDb()
  if (!date) {
    const newest = check(await db.from('social_posts').select('date').order('date', { ascending: false }).limit(1), 'load newest date')
    date = newest[0]?.date ?? todayUtc()
  }
  const rows = check(await db.from('social_posts').select('*').eq('date', date), 'load social posts')
  return {
    date,
    drafts: SOCIAL_ACCOUNTS.map(account => {
      const row = rows.find(r => r.account === account.id)
      return {
        account: account.id,
        id: row?.id ?? null,
        content: row?.content ?? null,
        posts: row ? composePosts(account, row.content, date) : null,
      }
    }),
  }
}

// Emails the drafts for a date to everyone in ADMIN_EMAILS. Returns how many
// addresses it was sent to.
export async function emailSocialDrafts(date) {
  const to = (process.env.ADMIN_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
  if (!to.length) return 0
  const loaded = await loadSocialDrafts(date)
  if (!loaded.drafts.some(d => d.posts)) return 0
  await sendEmail({ to, ...renderSocialEmail(loaded) })
  return to.length
}
