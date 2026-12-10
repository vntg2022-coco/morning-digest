// The social media accounts we post daily teasers to. Each one targets one
// audience: a learning language × level for readers of one native language.
// Drafts are written by lib/social/drafts.mjs and copied by hand from /admin/social.

export const SOCIAL_ACCOUNTS = [
  {
    id: 'paperling_japan',
    label: 'Japan',
    audience: 'Japanese adults learning English, living in Japan',
    lang: 'en',
    level: 'intermediate',
    native: 'ja',
    marks: { learn: '🇺🇸', native: '🇯🇵' },
    bioNote: '続きはプロフィールのリンクから',
    more: n => `続きはあと${n}文`,
  },
  {
    id: 'paperling_korea',
    label: 'Korea',
    audience: 'Korean adults learning English, living in Korea',
    lang: 'en',
    level: 'intermediate',
    native: 'ko',
    marks: { learn: '🇺🇸', native: '🇰🇷' },
    bioNote: '나머지는 프로필 링크에서',
    more: n => `${n}문장 더 있어요`,
  },
  {
    id: 'paperling_america',
    label: 'America',
    audience: 'Americans learning Spanish, mostly beginners who stopped after an app or high-school class',
    lang: 'es',
    level: 'beginner',
    native: 'en',
    marks: { learn: '🇪🇸', native: '🇺🇸' },
    bioNote: 'Read the rest: link in bio',
    more: n => `${n} more ${n === 1 ? 'sentence' : 'sentences'} to go`,
  },
]

export const SOCIAL_ACCOUNT_BY_ID = Object.fromEntries(SOCIAL_ACCOUNTS.map(a => [a.id, a]))

// Where each draft is posted. Instagram captions can't hold a clickable link.
export const PLATFORMS = [
  { id: 'x', label: 'X', limit: 280 },
  { id: 'threads', label: 'Threads', limit: 500 },
  { id: 'instagram', label: 'Instagram', limit: 2200 },
]
