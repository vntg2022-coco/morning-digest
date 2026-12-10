// Remembers which social post first brought a visitor to the site (the ?ref=
// on our post links, "<account>/<platform>/<date>"), so the signup can record it.
// Browser only.

const KEY = 'signup_source'

export function rememberSignupSource() {
  try {
    const ref = new URLSearchParams(window.location.search).get('ref')
    if (!ref || localStorage.getItem(KEY)) return
    localStorage.setItem(KEY, ref.slice(0, 200))
  } catch {
    // Private mode or storage disabled: just don't track.
  }
}

export function signupSource() {
  try {
    return localStorage.getItem(KEY) || null
  } catch {
    return null
  }
}
