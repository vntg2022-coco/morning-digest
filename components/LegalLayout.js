// Shared frame for the legal pages: masthead, readable column, footer links.

import Head from 'next/head'
import Link from 'next/link'

export default function LegalLayout({ title, updated, lang = 'en', children }) {
  return (
    <div className="page" lang={lang}>
      <Head>
        <title>{`${title} · Paperling`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <header>
        <Link href="/" legacyBehavior>
          <a className="logo">Paperling</a>
        </Link>
      </header>
      <main>
        <h1>{title}</h1>
        {updated && <p className="updated">{lang === 'ja' ? `最終更新日: ${updated}` : `Last updated: ${updated}`}</p>}
        {children}
      </main>
      <footer>
        <Link href="/tokushoho" legacyBehavior><a>特定商取引法に基づく表記</a></Link>
        <Link href="/privacy" legacyBehavior><a>Privacy Policy</a></Link>
        <Link href="/terms" legacyBehavior><a>Terms of Service</a></Link>
      </footer>
      <style jsx>{`
        .page {
          min-height: 100vh;
          background: #f0eee9;
          color: #121212;
        }
        header {
          border-bottom: 1px solid #dfdfdf;
          background: #fff;
          text-align: center;
          padding: 16px;
        }
        .logo {
          font-family: var(--font-serif), Georgia, serif;
          font-size: 22px;
          font-weight: 700;
          color: #121212;
          text-decoration: none;
        }
        main {
          max-width: 720px;
          margin: 0 auto;
          padding: 48px 20px 64px;
          line-height: 1.75;
          font-size: 15px;
        }
        h1 {
          font-family: var(--font-serif), Georgia, serif;
          font-weight: 400;
          font-size: 34px;
          line-height: 1.2;
          margin: 0 0 8px;
        }
        .updated {
          color: #5a5a5a;
          font-size: 13px;
          margin: 0 0 32px;
        }
        main :global(h2) {
          font-family: var(--font-serif), Georgia, serif;
          font-size: 22px;
          font-weight: 600;
          margin: 36px 0 8px;
        }
        main :global(p) {
          margin: 0 0 14px;
        }
        main :global(ul) {
          margin: 0 0 14px;
          padding-left: 22px;
          list-style: disc;
        }
        main :global(li) {
          margin-bottom: 6px;
        }
        main :global(a) {
          color: #326891;
        }
        main :global(table) {
          width: 100%;
          border-collapse: collapse;
          background: #fff;
          border: 1px solid #dfdfdf;
        }
        main :global(th),
        main :global(td) {
          border-bottom: 1px solid #dfdfdf;
          padding: 12px 14px;
          text-align: left;
          vertical-align: top;
        }
        main :global(th) {
          width: 32%;
          background: #f7f6f3;
          font-weight: 700;
        }
        footer {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 20px;
          padding: 24px 16px 40px;
          border-top: 1px solid #dfdfdf;
          font-size: 13px;
        }
        footer a {
          color: #5a5a5a;
        }
      `}</style>
    </div>
  )
}
