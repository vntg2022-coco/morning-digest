// What each plan allows. See docs/SPEC.md for the product rules.

export const PLANS = {
  // First day after signing up, no card: Premium features until the next morning.
  preview: { label: 'Free preview day', languages: 1, deliversAll: true, articlesPerDay: 3, vocab: true },
  // 7-day trial, starts when the reader adds a card (billing, build step 6).
  trial: { label: 'Free trial', languages: 2, deliversAll: true, articlesPerDay: 3, vocab: true },
  standard: { label: 'Standard', languages: 1, deliversAll: false, articlesPerDay: 1, vocab: false },
  premium: { label: 'Premium', languages: 2, deliversAll: true, articlesPerDay: 3, vocab: true },
  inactive: { label: 'Inactive', languages: 0, deliversAll: false, articlesPerDay: 0, vocab: false },
}
// `languages`: how many languages the reader's list holds; each one-time
// add-on ($4.99) adds one more. `deliversAll`: every language in the list gets
// stories each morning; otherwise only the top one does (Standard), and the
// reader may reorder the list to switch as often as they like.

export const ADD_ON_PRICE = '$4.99'
// The preview lasts until the next delivery that is at least this far away,
// so someone signing up at 5:30 for a 6:00 delivery still gets a full day.
const MIN_PREVIEW_HOURS = 6

// The plan in effect right now: an expired preview or trial counts as inactive
// until the reader starts a trial or picks a paid plan.
export function currentPlan(profile, now = new Date()) {
  // The free preview day is retired: new readers have no access until they start a trial.
  if (profile.plan === 'preview') return 'inactive'
  if (profile.plan === 'trial' && profile.trial_ends_at && new Date(profile.trial_ends_at) < now) return 'inactive'
  return profile.plan
}

// How many languages the reader's list can hold: plan allowance plus one per
// purchased $4.99 add-on (profiles.extra_language_slots). `languages` is unused
// but kept so callers don't change if the rule depends on the list again.
// eslint-disable-next-line no-unused-vars
export function listCapacity(profile, languages) {
  if (currentPlan(profile) === 'inactive') return 0
  return PLANS[currentPlan(profile)].languages + (profile.extra_language_slots ?? 0)
}

// How many languages from the top of the list get stories each morning.
export function deliveredCount(profile, languages) {
  const plan = PLANS[currentPlan(profile)]
  if (plan.languages === 0) return 0
  return plan.deliversAll ? listCapacity(profile, languages) : 1
}

// Learning languages form one ordered list (sort_order, like the macOS
// Preferred Languages list) and are never deleted.
export function orderLanguages(languages) {
  return [...languages].sort(
    (a, b) => (a.sort_order ?? 1e9) - (b.sort_order ?? 1e9) || String(a.created_at).localeCompare(String(b.created_at))
  )
}

// Languages that get new stories: the top deliveredCount() of the list.
export function activeLanguageCodes(profile, languages) {
  return new Set(orderLanguages(languages).slice(0, deliveredCount(profile, languages)).map(l => l.lang))
}

// UTC instant of a wall-clock time in a time zone.
function zonedTimeToUtc(y, m, d, hh, mm, timeZone) {
  const guess = Date.UTC(y, m - 1, d, hh, mm)
  const offsetAt = t => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
        .formatToParts(new Date(t))
        .map(x => [x.type, Number(x.value)])
    )
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t
  }
  const first = guess - offsetAt(guess)
  return new Date(guess - offsetAt(first))
}

// End of the free preview: the reader's next morning delivery (at least
// MIN_PREVIEW_HOURS from now).
export function previewEndsAt(deliveryTime, timeZone, now = new Date()) {
  const [hh, mm] = deliveryTime.split(':').map(Number)
  const today = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(now)
      .map(x => [x.type, Number(x.value)])
  )
  for (let addDays = 0; addDays < 3; addDays++) {
    const day = new Date(Date.UTC(today.year, today.month - 1, today.day + addDays))
    const at = zonedTimeToUtc(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), hh, mm, timeZone)
    if (at.getTime() - now.getTime() >= MIN_PREVIEW_HOURS * 3600e3) return at
  }
  return new Date(now.getTime() + 24 * 3600e3)
}
