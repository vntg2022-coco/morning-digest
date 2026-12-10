// Daily social media drafts: for each account in accounts.mjs, pick the day's
// story its audience will care about most, make sure that one story is written
// at the account's level and translated, then write a teaser that shows the
// first sentences side by side and stops partway, with a link to read the rest.
//
// Cost: one small Claude call to pick, the article itself if nobody has it yet
// (one story, not three), and one small call to write the hook. Drafts are
// stored in social_posts so they are only written once per day and account.

import { z } from 'zod'
import { generateStructured } from '../claude.mjs'
import { LANGUAGE_BY_CODE } from '../languages.mjs'
import { appUrl } from '../email/links.mjs'
import { adminDb } from '../store.mjs'
import { ensureArticles, ensureStories, estimateCostUsd, tally, todayUtc } from '../pipeline/daily.mjs'
import { SOCIAL_ACCOUNTS, SOCIAL_ACCOUNT_BY_ID } from './accounts.mjs'

function check({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`)
  return data
}

// ─── Claude calls ────────────────────────────────────────────────────────

const PickSchema = z.object({
  index: z.number().int().describe('Index of the chosen story in the list'),
  reason: z.string().describe('One sentence written in Japanese (日本語) on why this audience will care. Always Japanese, whatever the audience.'),
})

async function pickStory(account, stories) {
  const list = stories.map((s, i) => `[${i}] (${s.topic}) ${s.title}\n${s.description ?? ''}`).join('\n\n')
  const { data, usage } = await generateStructured({
    schema: PickSchema,
    system: `You run a social media account for ${account.audience}. Every day you post one news story as a short bilingual teaser to help them learn ${LANGUAGE_BY_CODE[account.lang].name}.

From today's stories, choose the one this audience is most likely to stop scrolling for: news about their country or culture, something surprising, useful or widely talked about. Prefer stories that are not mainly about death or violence, and avoid ones that would start a political fight in the comments.

Write the reason in Japanese: the account owner reads it.`,
    prompt: `Today's stories:\n\n${list}`,
    effort: 'low',
    maxTokens: 2000,
  })
  const index = data.index >= 0 && data.index < stories.length ? data.index : 0
  return { story: stories[index], reason: data.reason, usage }
}

const CopySchema = z.object({
  hook: z.string().describe('One short opening line in the native language that makes people want to read this story'),
  cta: z.string().describe('One short line in the native language inviting them to read the rest'),
  hashtags: z.array(z.string()).describe('3 to 5 hashtags without the # sign'),
  review_ja: z.string().describe('For the account owner, in Japanese: what the hook and call to action say, and anything that could go wrong. Short.'),
})

async function writeCopy(account, article) {
  const learn = LANGUAGE_BY_CODE[account.lang]
  const native = LANGUAGE_BY_CODE[account.native]
  const { data, usage } = await generateStructured({
    schema: CopySchema,
    system: `You write social media posts in ${native.name} for ${account.audience}. Each post shows a news story in ${learn.name} with a ${native.name} translation, sentence by sentence, and stops partway. The account owner adds the story's sentences; you write the words around them.

hook: one line in ${native.name}, at most ${native.code === 'en' ? '70 characters' : '35 characters'}. Make it about the story itself (what happened, why it is surprising or matters to this audience) so people want to know the rest. It must be true to the story: no exaggeration, and no facts, titles or descriptions of people that are not in the sentences you are given (do not add "popular", "famous" and the like from your own knowledge).
cta: one line in ${native.name}, at most ${native.code === 'en' ? '80 characters' : '40 characters'}. Invite them to read the rest of the story with the meaning of every word one tap away. Reading today's stories is free with no card needed; you may say so. Do not name the website or brand, and do not mention "link in bio" or a URL: those are added separately.
hashtags: 3 to 5, written the way this audience searches: language-learning tags in ${native.name} (for example ${native.code === 'ja' ? '英語学習, 英語勉強' : native.code === 'ko' ? '영어공부, 영어회화' : 'LearnSpanish, SpanishLearning'}) and one tag for the story's topic.
Write natural, friendly ${native.name}${native.code === 'ko' ? ' (해요체)' : native.code === 'ja' ? ' (です・ます調、親しみやすく)' : ''}. Use no emoji.`,
    prompt: JSON.stringify(
      {
        topic: article.story.topic,
        headline: article.headline.text,
        headline_translation: article.translation.headline,
        sentences: article.sentences.map(s => s.text),
        translations: article.translation.sentences,
      },
      null,
      1
    ),
    effort: 'low',
    maxTokens: 3000,
  })
  return { copy: data, usage }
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
  const body = pairs => [withHook && draft.hook, pairText(account, headline), ...pairs.map(p => pairText(account, p))].filter(Boolean).join('\n\n')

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
      (pairs, withTags) => `${body(pairs)}\n\n${draft.cta}\n${link(account, 'threads', date)}${withTags && tags[0] ? `\n${tags[0]}` : ''}`,
      t => [...t].length <= 500
    ),
    instagram: fit(
      (pairs, withTags) => `${body(pairs)}\n\n${draft.cta}\n${account.bioNote}${withTags ? `\n\n${tags.join(' ')}` : ''}`,
      t => [...t].length <= 2200
    ),
    // The bio link for Instagram, tagged so signups from it can be counted.
    bioLink: link(account, 'instagram', 'bio'),
  }
}

// ─── Building and storing ────────────────────────────────────────────────

async function buildDraft(account, stories, date, usage) {
  const picked = await pickStory(account, stories)
  tally(usage, picked.usage)
  const [article] = await ensureArticles([picked.story], account, usage)
  const { copy, usage: u } = await writeCopy(account, article)
  tally(usage, u)

  // Show the headline and the first sentences; always keep at least one sentence back.
  const shown = Math.max(1, Math.min(2, article.sentences.length - 1))
  const pairs = [
    { learn: article.headline.text, native: article.translation.headline },
    ...article.sentences.slice(0, shown).map((s, i) => ({ learn: s.text, native: article.translation.sentences[i] })),
  ]
  return {
    date,
    account: account.id,
    story_id: picked.story.id,
    article_id: article.id,
    content: {
      reason: picked.reason,
      hook: copy.hook,
      cta: copy.cta,
      hashtags: copy.hashtags.slice(0, 5),
      review_ja: copy.review_ja,
      pairs,
      hiddenSentences: article.sentences.length - shown,
      source: { name: article.story.source, url: article.story.url },
    },
  }
}

// Writes the drafts that don't exist yet for the date. With `force`, rewrites
// the given accounts even if they have a draft. Returns a summary for logs.
export async function ensureSocialDrafts({ date = todayUtc(), accounts = SOCIAL_ACCOUNTS.map(a => a.id), force = false } = {}) {
  const db = adminDb()
  const usage = { input: 0, output: 0 }
  const stories = await ensureStories(date, usage)
  const existing = check(await db.from('social_posts').select('account').eq('date', date), 'load social posts').map(r => r.account)
  const todo = accounts.filter(id => SOCIAL_ACCOUNT_BY_ID[id] && (force || !existing.includes(id)))

  const failures = []
  await Promise.all(
    todo.map(async id => {
      try {
        const row = await buildDraft(SOCIAL_ACCOUNT_BY_ID[id], stories, date, usage)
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
