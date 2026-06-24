import { useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { supabase } from '../../lib/supabase'

export default function Login() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: any) => {
    e.preventDefault()
    setLoading(true); setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false) }
    else router.push('/app/dashboard')
  }

  const handleGoogle = async () => {
    await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/app/dashboard` } })
  }

  return (
    <>
      <Head><title>Sign In — TradeLog Pro</title></Head>
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(ellipse 80% 60% at 50% -20%,#0f2a3a 0%,#0a0c10 60%)' }}>
        <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 20, padding: '44px 40px', width: 400, boxShadow: '0 25px 60px rgba(0,0,0,.5)' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
            <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg,#00d4aa,#0099ff)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>📈</div>
            <span style={{ fontSize: 18, fontWeight: 700, background: 'linear-gradient(90deg,#00d4aa,#0099ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>TradeLog Pro</span>
          </Link>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Welcome back</h1>
          <p style={{ fontSize: 13, color: '#64748b', marginBottom: 28 }}>Sign in to your trading journal</p>
          {error && <div style={{ background: 'rgba(255,69,102,.1)', border: '1px solid rgba(255,69,102,.3)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ff4566', marginBottom: 16 }}>{error}</div>}
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" required style={{ width: '100%', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '10px 13px', color: '#e2e8f0', fontSize: 14, outline: 'none' }} />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required style={{ width: '100%', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '10px 13px', color: '#e2e8f0', fontSize: 14, outline: 'none' }} />
            </div>
            <button type="submit" disabled={loading} style={{ width: '100%', padding: 12, background: 'linear-gradient(135deg,#00d4aa,#00a87f)', border: 'none', borderRadius: 8, color: '#0a0c10', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0', color: '#64748b', fontSize: 12 }}>
            <div style={{ flex: 1, height: 1, background: '#232b3e' }} /><span>or</span><div style={{ flex: 1, height: 1, background: '#232b3e' }} />
          </div>
          <button onClick={handleGoogle} style={{ width: '100%', padding: '10px', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, color: '#e2e8f0', fontSize: 14, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 18 18"><path fill="#4285F4" d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 0 0 2.38-5.88c0-.57-.05-.66-.15-1.18Z"/><path fill="#34A853" d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2.04c-.72.48-1.63.8-2.7.8-2.08 0-3.84-1.4-4.47-3.28H1.85v2.07A8 8 0 0 0 8.98 17Z"/><path fill="#FBBC05" d="M4.51 10.54A4.78 4.78 0 0 1 4.26 9c0-.54.1-1.07.25-1.54V5.39H1.85A8 8 0 0 0 .98 9c0 1.3.31 2.52.87 3.61l2.66-2.07Z"/><path fill="#EA4335" d="M8.98 3.58c1.18 0 2.23.4 3.06 1.2l2.3-2.3A8 8 0 0 0 8.98 1 8 8 0 0 0 1.85 5.39l2.66 2.07C5.14 5 6.9 3.58 8.98 3.58Z"/></svg>
            Continue with Google
          </button>
          <p style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: '#64748b' }}>
            No account? <Link href="/auth/register" style={{ color: '#00d4aa', fontWeight: 600 }}>Start free trial →</Link>
          </p>
        </div>
      </div>
    </>
  )
}
