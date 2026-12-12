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
    // GNews categories fetched for this country (a few headlines from each).
    news: { country: 'jp', lang: 'ja', categories: ['entertainment', 'sports', 'technology', 'business'] },
    // What this audience reads on Threads/X; guides the story choice.
    topics: 'entertainment and anime/games, sports (national teams, famous athletes), and tech or business news that affects daily life. Politics only when it directly changes everyday life (prices, taxes, wages).',
    marks: { learn: '🇺🇸', native: '🇯🇵' },
    // Short pitch closing the Threads and Instagram posts (the link is added after it).
    pitch: '英語ニュースを和訳つきで毎朝読めちゃう！\n🙆‍♀️わからない単語は調べてリストにまとめられる\n🙆‍♀️毎朝届くから英語学習の習慣に！',
    bioNote: 'プロフィールのリンクからどうぞ',
    tagline: '毎朝、こんな形で英語ニュースを',
    sourceLabel: '出典',
  },
  {
    id: 'paperling_korea',
    label: 'Korea',
    audience: 'Korean adults learning English, living in Korea',
    lang: 'en',
    level: 'intermediate',
    native: 'ko',
    news: { country: 'kr', lang: 'ko', categories: ['entertainment', 'technology', 'sports', 'general'] },
    topics: 'entertainment (K-pop, dramas, film, celebrity news that is confirmed), culture and webtoons, plus tech or business news (chips, big companies) and sports.',
    marks: { learn: '🇺🇸', native: '🇰🇷' },
    pitch: '영어 뉴스를 번역과 함께 매일 아침 읽어요!\n🙆‍♀️모르는 단어는 바로 찾아서 단어장으로 정리\n🙆‍♀️매일 아침 도착해서 영어 공부가 습관이 돼요!',
    bioNote: '프로필 링크에서 시작하세요',
    tagline: '매일 아침, 이런 방식으로 영어 뉴스를',
    sourceLabel: '출처',
  },
  {
    id: 'paperling_america',
    label: 'America',
    audience: 'Americans learning Spanish, mostly beginners who stopped after an app or high-school class',
    lang: 'es',
    level: 'beginner',
    native: 'en',
    news: { country: 'us', lang: 'en', categories: ['nation', 'business', 'general', 'entertainment'] },
    topics: 'politics and policy news, the economy (Fed, markets, prices, jobs), major crimes and incidents, and well-known public figures.',
    marks: { learn: '🇪🇸', native: '🇺🇸' },
    pitch: "Read the news in Spanish with an English translation every morning!\n🙆‍♀️Tap any word you don't know and save it to a vocab list\n🙆‍♀️It lands in your inbox daily, so Spanish becomes a habit!",
    bioNote: 'Link in bio',
    tagline: 'Every morning, the news like this in Spanish',
    sourceLabel: 'Source',
  },
]

export const SOCIAL_ACCOUNT_BY_ID = Object.fromEntries(SOCIAL_ACCOUNTS.map(a => [a.id, a]))

// Where each draft is posted. Instagram captions can't hold a clickable link.
export const PLATFORMS = [
  { id: 'x', label: 'X', limit: 280 },
  { id: 'threads', label: 'Threads', limit: 500 },
  { id: 'instagram', label: 'Instagram', limit: 2200 },
]
