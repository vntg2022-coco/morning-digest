// The social media accounts we post daily teasers to. Each one targets one
// audience: a learning language × level for readers of one native language,
// with news taken from that audience's own country (`news`, GNews parameters).
// Drafts are written by lib/social/drafts.mjs and copied by hand from /admin/social.

export const SOCIAL_ACCOUNTS = [
  {
    id: 'paperling_japan',
    label: 'Japan',
    audience: 'Japanese adults learning English, living in Japan',
    lang: 'en',
    level: 'intermediate',
    native: 'ja',
    news: { country: 'jp', lang: 'ja' },
    marks: { learn: '🇺🇸', native: '🇯🇵' },
    bioNote: 'プロフィールのリンクからどうぞ',
    tagline: '毎朝、こんな形で英語ニュースを',
    sourceLabel: '出典',
    phraseLabel: '今日のフレーズ',
  },
  {
    id: 'paperling_korea',
    label: 'Korea',
    audience: 'Korean adults learning English, living in Korea',
    lang: 'en',
    level: 'intermediate',
    native: 'ko',
    news: { country: 'kr', lang: 'ko' },
    marks: { learn: '🇺🇸', native: '🇰🇷' },
    bioNote: '프로필 링크에서 시작하세요',
    tagline: '매일 아침, 이런 방식으로 영어 뉴스를',
    sourceLabel: '출처',
    phraseLabel: '오늘의 표현',
  },
  {
    id: 'paperling_america',
    label: 'America',
    audience: 'Americans learning Spanish, mostly beginners who stopped after an app or high-school class',
    lang: 'es',
    level: 'beginner',
    native: 'en',
    news: { country: 'us', lang: 'en' },
    marks: { learn: '🇪🇸', native: '🇺🇸' },
    bioNote: 'Link in bio',
    tagline: 'Every morning, the news like this in Spanish',
    sourceLabel: 'Source',
    phraseLabel: 'Phrase of the day',
  },
]

export const SOCIAL_ACCOUNT_BY_ID = Object.fromEntries(SOCIAL_ACCOUNTS.map(a => [a.id, a]))

// How many image cards a draft has (pages/api/social/card.js): the headline,
// one per sentence, the phrase (if the draft has one) and the invitation.
export const cardCount = content => content.pairs.length + (content.phrase ? 2 : 1)

// Where each draft is posted. Instagram captions can't hold a clickable link.
export const PLATFORMS = [
  { id: 'x', label: 'X', limit: 280 },
  { id: 'threads', label: 'Threads', limit: 500 },
  { id: 'instagram', label: 'Instagram', limit: 2200 },
]
