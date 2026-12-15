import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import AuthLayout from '../components/AuthLayout'
import { getSupabaseBrowser } from '../lib/supabase/browser'

export default function ForgotPassword() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState('')

  useEffect(() => {
    if (router.query.expired) setError('That reset link has expired or was already used. Request a new one below.')
  }, [router.query.expired])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await getSupabaseBrowser().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    })
    setLoading(false)
    if (error) return setError(error.message)
    // Same message whether or not the address has an account.
    setSentTo(email)
  }

  if (sentTo) {
    return (
      <AuthLayout title="Check your inbox" subtitle={`If ${sentTo} has an account, we sent a link to reset your password.`}>
        <p className="note">
          <Link href="/login" legacyBehavior>
            <a>Back to log in</a>
          </Link>
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we’ll send you a link to choose a new one.">
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={loading || !email}>
          {loading ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <p className="note">
        <Link href="/login" legacyBehavior>
          <a>Back to log in</a>
        </Link>
      </p>
    </AuthLayout>
  )
}
