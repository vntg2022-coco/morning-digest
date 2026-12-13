// Privacy Policy. Operator details come from lib/site-info.mjs.

import LegalLayout from '../components/LegalLayout'
import { SITE_INFO } from '../lib/site-info.mjs'

export default function Privacy() {
  const s = SITE_INFO
  return (
    <LegalLayout title="Privacy Policy" updated={s.updated}>
      <p>
        This policy explains what personal information Paperling ({s.url}) collects, why, and how it is handled. Paperling is operated by {s.operatorEn} (&ldquo;we&rdquo;).
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>Account details: your email address and password (stored in hashed form by our authentication provider).</li>
        <li>Your settings: native language, the languages you are learning and your level, time zone, and delivery time.</li>
        <li>Your activity: which stories you open or pick, words you save to your vocab list, and emails sent to you.</li>
        <li>Payment details: handled by Stripe. We never see or store your card number; we keep only Stripe&rsquo;s subscription and customer references.</li>
        <li>Basic technical data: server logs such as IP address and browser type, and a session cookie that keeps you signed in.</li>
        <li>How you found us: if you arrive from one of our social posts, we record the link source (for example, which account) with your sign-up.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run your account and deliver your daily stories and emails.</li>
        <li>To process payments, trials and subscriptions.</li>
        <li>To keep the service secure, prevent abuse and fix problems.</li>
        <li>To understand which channels bring readers, so we can improve the service.</li>
      </ul>
      <p>We do not sell your personal information.</p>

      <h2>Service providers</h2>
      <p>We share data only as needed with the providers that help us run Paperling:</p>
      <ul>
        <li>Supabase: database and sign-in.</li>
        <li>Vercel: website hosting.</li>
        <li>Resend: sending emails.</li>
        <li>Stripe: payments.</li>
        <li>Anthropic and GNews: AI writing and translation of articles and news sources. Your email and account details are not sent to them for this.</li>
      </ul>
      <p>Some of these providers process data outside Japan, including in the United States.</p>

      <h2>Cookies</h2>
      <p>We use a session cookie to keep you signed in. We do not use advertising cookies.</p>

      <h2>Retention and your choices</h2>
      <p>
        We keep your information while your account is active. You can turn off our emails at any time from Settings or the unsubscribe link in each email. To see, correct or delete your information, or to close your account, contact us at {s.email}; we will respond without undue delay.
      </p>

      <h2>Children</h2>
      <p>Paperling is not directed to children under 13, and we do not knowingly collect their information.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we will update the date above and, for important changes, tell you by email or on the site.</p>

      <h2>Contact</h2>
      <p>
        {s.operatorEn}<br />
        {s.addressEn}<br />
        {s.email}
      </p>
    </LegalLayout>
  )
}
