import { useState } from 'react'
import { useRouter } from 'next/router'
import AuthLayout from '../components/AuthLayout'
import { getSupabaseBrowser } from '../lib/supabase/browser'
import { createSupabaseServer } from '../lib/supabase/server'

// Only reachable with a session, which the emailed reset link creates.
export async function getServerSideProps(ctx) {
  const supabase = createSupabaseServer(ctx.req, ctx.res)
  const { data } = await supabase.auth.getUser()
  if (!data?.user) return { redirect: { destination: '/forgot-password?expired=1', permanent: false } }
  return { props: {} }
}

export default function ResetPassword() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('Use at least 8 characters for your password.')
    if (password !== confirm) return setError('The two passwords don’t match.')
    setLoading(true)
    const { error } = await getSupabaseBrowser().auth.updateUser({ password })
    setLoading(false)
    if (error) return setError(error.message)
    router.push('/dashboard')
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Pick something you’ll remember.">
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="password">New password</label>
        <input id="password" type="password" autoComplete="new-password" required value={password} onChange={e => setPassword(e.target.value)} />
        <label htmlFor="confirm">Confirm new password</label>
        <input id="confirm" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </AuthLayout>
  )
}
