// Daily social media drafts: for each account in accounts.mjs, take the top
// news of the audience's own country, pick the story people there feel they
// must know about, and write a short bilingual teaser of it (headline and
// SENTENCES sentences in the learning language, each with its translation). The post
// ends by inviting people who want to learn this way to the site.
//
// These teasers stand on their own: they don't use the day's 3 digest stories.
//
// Shape, built for how the Threads feed ranks posts (Meta: predicted likes,
// replies, profile clicks, follows, and scroll-past): the first line has to stop
// the scroll, the post ends with a question people can answer in a few words
// (replies are the strongest signal), and it teaches one phrase worth saving.
// The link goes in a reply of our own, so the post itself reads as content, not
// an ad, and the reply also starts the conversation under it.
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
  hook: z.string().describe('The first line people see in the feed, in the native language'),
  phrase: z.object({
    learn: z.string().describe('One useful expression exactly as it appears in the headline or sentences, in the learning language'),
    meaning: z.string().describe('Its meaning in the native language, a few words'),
    note: z.string().describe('One short native-language line on how it is used elsewhere, with a tiny everyday example in the learning language'),
  }),
  question: z.string().describe('A closing question in the native language that people can answer in a few words in the replies'),
  cta: z.string().describe('One short closing line in the native language'),
  hashtags: z.array(z.string()).describe('3 to 5 hashtags without the # sign'),
  review_ja: z.string().describe('For the account owner, in Japanese: what the hook, question and call to action say, and anything that could go wrong. Short.'),
})

async function writeTeaser(account, headlines) {
  const learn = LANGUAGE_BY_CODE[account.lang]
  const native = LANGUAGE_BY_CODE[account.native]
  const short = native.code === 'en' ? 'at most 70 characters' : 'at most 35 characters'
  const list = headlines.map((a, i) => `[${i}] ${a.title} (${a.source})\n${a.description}\n${a.content}`).join('\n\n')

  const { data, usage } = await generateStructured({
    schema: TeaserSchema,
    system: `You run a social media account for ${account.audience}. Each day you post one news story as a short bilingual teaser: a headline and ${SENTENCES} sentences in ${learn.name}, each followed by its ${native.name} translation. The goal is to let people feel what it is like to read the news in ${learn.name} with a translation beside it, and to invite those who like it to learn this way every morning.

1. Choose the story from today's top news in their country that this audience will feel they really should know about: the most talked-about, surprising or important one. Prefer stories that touch everyday life (prices, work, travel, technology, weather, sports, food, money) so people have something of their own to say about them. Prefer stories that are not mainly about death or violence, and avoid ones that would start a political fight in the comments. Skip celebrity gossip and insults. The excerpt must hold enough facts for ${SENTENCES} sentences; if it does not, write fewer sentences rather than inventing anything.

2. Write the headline and exactly ${SENTENCES} sentences in ${learn.name} that tell the story in a natural order: what happened, then the background, details and what comes next, so a reader comes away actually understanding it. Write them at this level: ${LEVELS[account.level].spec}${learn.code === 'es' ? ' Use neutral Latin American Spanish.' : ''} Then translate each into natural ${native.name}. Only state facts that are in the excerpt you are given; do not add descriptions of people or details from your own knowledge. Retell in your own words; do not copy the source text.

3. hook: the first line of the post, in ${native.name}, ${short}. It decides whether people stop scrolling, so make it concrete: lead with the most surprising number, change or consequence for the reader's own life, said plainly (e.g. "${native.code === 'ja' ? '来月から○○が値上がりします' : native.code === 'ko' ? '다음 달부터 ○○ 가격이 오릅니다' : 'Starting next month, ○○ costs more'}" style, filled with today's facts). True to the facts: no exaggeration, no "you won't believe", no question here.

4. phrase: pick, from your ${learn.name} headline or first sentence (the part everyone sees), the one expression most worth learning, the kind a learner would screenshot or save: a natural phrase or collocation used far beyond the news (not a proper noun, not a rare technical word). Give its meaning and a one-line note with a tiny everyday example.

5. question: one line in ${native.name}, ${short}, that people can answer in a few words in the replies, so the post starts a conversation. Ask about their own life or opinion on the everyday side of the story (would they use it, have they noticed it, what would they do), or ask them to try using the phrase. Never ask about politics, religion, or anyone's personal tragedy, and no yes/no question that ends the conversation.

6. cta: one line in ${native.name}, ${short}, inviting people who want to learn ${learn.name} this way (the news side by side with a translation, every word's meaning one tap away, a new story every morning) to try it. It is free to start with no card needed; you may say so. Do not name the website or brand, and do not mention a link or URL: those are added separately.
hashtags: 3 to 5, written the way this audience searches: language-learning tags in ${native.name} (for example ${native.code === 'ja' ? '英語学習, 英語勉強' : native.code === 'ko' ? '영어공부, 영어회화' : 'LearnSpanish, SpanishLearning'}) and one tag for the story's topic. Put the most-searched language-learning tag first: Threads shows only the first one.
Write natural, friendly ${native.name}${native.code === 'ko' ? ' (해요체)' : native.code === 'ja' ? ' (です・ます調、親しみやすく)' : ''}, like a person talking, not an ad. Use no emoji.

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

// Older drafts (before the phrase and question existed) still compose.
const phraseText = (account, ph) => (ph ? `${account.phraseLabel}: ${ph.learn} = ${ph.meaning}\n${ph.note}` : '')

// Builds the post text for each platform from the stored draft.
//   x, threads          the post itself: hook, headline, as much of the story as
//                       fits, the phrase, the question, and one topic tag. No link.
//   xReply, threadsReply our own first reply: the rest of the story, the source,
//                       the invitation and the link.
//   instagram           one caption (links can't be clicked there), with the cards.
export function composePosts(account, draft, date) {
  const tags = draft.hashtags.map(t => `#${t.replace(/^#/, '').replace(/\s+/g, '')}`)
  const [headline, ...rest] = draft.pairs
  // GNews names some sources with their slogan ("ABC News - Breaking News, ...").
  const sourceName = draft.source?.name?.split(/ [-|–] /)[0]
  const source = sourceName ? `(${account.sourceLabel}: ${sourceName})` : ''
  const phrase = phraseText(account, draft.phrase)
  const join = parts => parts.filter(Boolean).join('\n\n')

  // What fits `fits`, giving up story sentences first (they continue in the
  // reply), then the tag, then the phrase.
  function main(fits, maxPairs = rest.length) {
    for (const [withPhrase, withTag] of [[true, true], [true, false], [false, true], [false, false]]) {
      for (let n = Math.min(maxPairs, rest.length); n >= 0; n--) {
        const text = join([
          draft.hook,
          pairText(account, headline),
          ...rest.slice(0, n).map(p => pairText(account, p)),
          withPhrase && phrase,
          draft.question,
          withTag && tags[0],
        ])
        if (fits(text)) return { text, shown: n }
      }
    }
    return { text: join([draft.hook, pairText(account, headline), draft.question]), shown: 0 }
  }

  // The reply carries the sentences the post had no room for, if they fit.
  function reply(platform, shown, fits) {
    const tail = rest.slice(shown)
    for (let n = tail.length; n >= 0; n--) {
      const text = join([...tail.slice(0, n).map(p => pairText(account, p)), source, `${draft.cta}\n${link(account, platform, date)}`])
      if (fits(text)) return text
    }
    return `${draft.cta}\n${link(account, platform, date)}`
  }

  const xFits = t => xLength(t) <= 280
  const threadsFits = t => [...t].length <= 500
  // Threads: keep the post short enough to read in one glance; the rest of the
  // story is one tap away in the reply.
  const x = main(xFits)
  const threads = main(threadsFits, 2)

  return {
    x: x.text,
    xReply: reply('x', x.shown, xFits),
    threads: threads.text,
    threadsReply: reply('threads', threads.shown, threadsFits),
    instagram: (() => {
      for (const withTags of [true, false]) {
        const text = join([
          draft.hook,
          ...draft.pairs.map(p => pairText(account, p)),
          source,
          phrase,
          draft.question,
          `${draft.cta}\n${account.bioNote}`,
          withTags && tags.join(' '),
        ])
        if ([...text].length <= 2200) return text
      }
    })(),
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
      phrase: teaser.phrase,
      question: teaser.question,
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
      news[id] = await fetchTopHeadlines({ ...SOCIAL_ACCOUNT_BY_ID[id].news, max: 10 })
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
