// Terms of Service. Operator details and prices come from lib/site-info.mjs.

import LegalLayout from '../components/LegalLayout'
import { PRICES, SITE_INFO } from '../lib/site-info.mjs'

export default function Terms() {
  const s = SITE_INFO
  return (
    <LegalLayout title="Terms of Service" updated={s.updated}>
      <p>
        These terms apply to your use of Paperling ({s.url}), operated by {s.operatorEn} (&ldquo;we&rdquo;). By creating an account or using the service, you agree to them.
      </p>

      <h2>The service</h2>
      <p>
        Paperling sends you news stories in the language you are learning, shown side by side with a translation in your own language, with word meanings and a vocab list. Stories are summaries and translations written with the help of AI from news reports, with a link to the original source. They may contain mistakes, so please do not rely on them for legal, medical, financial or other important decisions.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must give accurate information and keep your password safe. You are responsible for activity on your account.</li>
        <li>You must be at least 13. If you are under the age of majority where you live, you need a parent or guardian&rsquo;s permission to use Paperling and to pay for it.</li>
      </ul>

      <h2>Plans, free trial and billing</h2>
      <ul>
        <li>Standard is {PRICES.standard} per month and Premium is {PRICES.premium} per month, charged in US dollars.</li>
        <li>Your first plan starts with a {PRICES.trialDays}-day free trial that needs a payment card. If you do not cancel before the trial ends, your card is charged and the plan renews every month.</li>
        <li>Each extra learning language is a one-time purchase of {PRICES.addOn}.</li>
        <li>You can change plans or cancel at any time on the Plan page. A cancellation takes effect at the end of the current billing period, and you will not be charged again after that.</li>
        <li>Except where the law requires otherwise, payments are not refunded.</li>
        <li>Payments are processed by Stripe. Prices may change; we will tell you before a change applies to your subscription.</li>
      </ul>

      <h2>Content and copyright</h2>
      <p>
        Paperling is built on news reports published by others, which belong to their publishers. We show short summaries and translations with attribution and a link to the original, and we do not republish full articles. Our own site design, software and text belong to us. You may use Paperling for your personal learning, but may not copy or resell its content.
      </p>

      <h2>Acceptable use</h2>
      <p>Do not misuse the service: no scraping or automated copying of stories, no attempts to break or overload the service, no sharing of your account with others, and no use that breaks the law.</p>

      <h2>Ending your use</h2>
      <p>You may stop using Paperling at any time. We may suspend or close an account that breaks these terms or puts the service or other users at risk.</p>

      <h2>Disclaimers and liability</h2>
      <p>
        Paperling is provided &ldquo;as is.&rdquo; We work to keep it running and accurate, but we do not promise that it will be uninterrupted or error-free. To the extent the law allows, our liability for any loss arising from your use of the service is limited to the amount you paid us in the 12 months before the claim. Nothing here limits rights you have under consumer protection law that cannot be waived.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms. If a change is significant, we will tell you by email or on the site before it applies. Continued use after the change means you accept it.</p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of Japan. The {s.court} has exclusive jurisdiction in the first instance, to the extent the law allows.</p>

      <h2>Contact</h2>
      <p>
        {s.operatorEn}<br />
        {s.addressEn}<br />
        {s.email}
      </p>
    </LegalLayout>
  )
}
