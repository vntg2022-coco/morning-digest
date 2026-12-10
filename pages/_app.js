import { useEffect } from 'react'
import localFont from 'next/font/local'
import { rememberSignupSource } from '../lib/signup-source'
import '../styles/globals.css'

// Newspaper look: a light serif for headlines (var(--font-serif)) and a
// Franklin-style sans for body text and buttons (var(--font-sans)).
// The font files live in styles/fonts (Latin subset, from @fontsource, OFL) so
// builds don't depend on fetching Google Fonts, which failed on Vercel.
const serif = localFont({
  src: [
    { path: '../styles/fonts/source-serif-4-latin-400-normal.woff2', weight: '400' },
    { path: '../styles/fonts/source-serif-4-latin-600-normal.woff2', weight: '600' },
    { path: '../styles/fonts/source-serif-4-latin-700-normal.woff2', weight: '700' },
  ],
  variable: '--font-serif',
  fallback: ['Georgia', 'serif'],
})
const sans = localFont({
  src: [
    { path: '../styles/fonts/libre-franklin-latin-400-normal.woff2', weight: '400' },
    { path: '../styles/fonts/libre-franklin-latin-500-normal.woff2', weight: '500' },
    { path: '../styles/fonts/libre-franklin-latin-600-normal.woff2', weight: '600' },
    { path: '../styles/fonts/libre-franklin-latin-700-normal.woff2', weight: '700' },
  ],
  variable: '--font-sans',
  fallback: ['Helvetica Neue', 'Arial', 'sans-serif'],
})

export default function App({ Component, pageProps }) {
  useEffect(rememberSignupSource, [])
  return (
    <div className={`${serif.variable} ${sans.variable}`}>
      <Component {...pageProps} />
    </div>
  )
}
