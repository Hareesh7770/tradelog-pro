import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

interface Pricing { trial_days: number; starter_monthly: number; starter_yearly: number; starter_ai_reviews: number; pro_monthly: number; pro_yearly: number; pro_ai_reviews: number; ai_bundle_price: number; ai_bundle_size: number }

export default function Subscription() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [pricing, setPricing] = useState<Pricing>({ trial_days:3, starter_monthly:99, starter_yearly:79, starter_ai_reviews:5, pro_monthly:199, pro_yearly:159, pro_ai_reviews:15, ai_bundle_price:49, ai_bundle_size:10 })
  const [aiUsed, setAiUsed] = useState(0)
  const [loading, setLoading] = useState(false)
  const [billing, setBilling] = useState<'monthly'|'yearly'>('monthly')
  const [payments, setPayments] = useState<any[]>([])
  const [payMsg, setPayMsg] = useState('')

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      // Check for PayPal return
      const params = new URLSearchParams(window.location.search)
      if (params.get('payment') === 'success') {
        const token = params.get('token')
        const plan = sessionStorage.getItem('pp_plan') || 'starter'
        const cycle = sessionStorage.getItem('pp_cycle') || 'monthly'
        const amount = parseInt(sessionStorage.getItem('pp_amount') || '99')
        if (token) {
          setPayMsg('⏳ Verifying payment...')
          const r = await fetch(`/api/payment/paypal?action=capture`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ orderId: token, userId: session.user.id, plan, cycle, amount }) })
          const d = await r.json()
          if (d.success) { setPayMsg('✅ Payment successful! Plan activated.'); setTimeout(()=>router.reload(),2000) }
          else setPayMsg('⚠️ Payment verification failed. Contact support.')
        }
      }
      const [{ data: prof }, { data: pr }, { data: ai }, { data: pay }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', session.user.id).single(),
        supabase.from('pricing_config').select('*').single(),
        supabase.from('ai_usage').select('count').eq('user_id', session.user.id).eq('month', new Date().toISOString().slice(0,7)).single(),
        supabase.from('payments').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(10),
      ])
      setProfile(prof); if (pr) setPricing(pr); setAiUsed(ai?.count || 0); setPayments(pay || [])
    }
    init()
  }, [])

  const aiLimit = profile?.plan === 'pro' ? pricing.pro_ai_reviews : pricing.starter_ai_reviews
  const aiRemaining = Math.max(0, aiLimit - aiUsed + (profile?.extra_ai_reviews || 0))

  const startPayment = async (plan: string, cycle: string) => {
    if (profile?.plan === plan) return
    setLoading(true)
    try {
      const amount = plan === 'pro'
        ? (cycle === 'yearly' ? pricing.pro_yearly * 12 : pricing.pro_monthly)
        : (cycle === 'yearly' ? pricing.starter_yearly * 12 : pricing.starter_monthly)
      // Store plan info for capture step after PayPal redirect
      sessionStorage.setItem('pp_plan', plan)
      sessionStorage.setItem('pp_cycle', cycle)
      sessionStorage.setItem('pp_amount', String(amount))
      const res = await fetch('/api/payment/paypal?action=create', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ amount, plan, cycle })
      })
      const data = await res.json()
      if (data.approvalUrl) window.location.href = data.approvalUrl
      else { alert('PayPal order creation failed. Check your PayPal API credentials.'); setLoading(false) }
    } catch (e) { alert('Payment error — check console.'); setLoading(false) }
  }

  const buyBundle = async () => {
    setLoading(true)
    try {
      sessionStorage.setItem('pp_plan','ai_bundle'); sessionStorage.setItem('pp_cycle','once'); sessionStorage.setItem('pp_amount',String(pricing.ai_bundle_price))
      const res = await fetch('/api/payment/paypal?action=bundle', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ amount: pricing.ai_bundle_price, bundleSize: pricing.ai_bundle_size }) })
      const data = await res.json()
      if (data.approvalUrl) window.location.href = data.approvalUrl
      else { alert('Bundle payment setup failed.'); setLoading(false) }
    } catch { alert('Payment error'); setLoading(false) }
  }

  const trialDaysLeft = () => {
    if (!profile?.trial_started_at) return 0
    const ms = Date.now() - new Date(profile.trial_started_at).getTime()
    return Math.max(0, pricing.trial_days - Math.floor(ms / 86400000))
  }

  const planStatus = () => {
    const p = profile?.plan || 'trial'
    if (p === 'trial') { const d = trialDaysLeft(); return d > 0 ? { color: '#00d4aa', bg: 'rgba(0,212,170,.08)', border: 'rgba(0,212,170,.3)', icon: '🎉', msg: `Free trial — ${d} day${d!==1?'s':''} remaining` } : { color: '#ff4566', bg: 'rgba(255,69,102,.08)', border: 'rgba(255,69,102,.3)', icon: '⚠️', msg: 'Trial expired — choose a plan to continue' } }
    if (p === 'starter') return { color: '#34d399', bg: 'rgba(52,211,153,.08)', border: 'rgba(52,211,153,.25)', icon: '✅', msg: `Starter plan active — ₹${billing==='yearly'?pricing.starter_yearly:pricing.starter_monthly}/mo` }
    if (p === 'pro') return { color: '#a78bfa', bg: 'rgba(167,139,250,.08)', border: 'rgba(167,139,250,.25)', icon: '💎', msg: `Pro plan active — ₹${billing==='yearly'?pricing.pro_yearly:pricing.pro_monthly}/mo` }
    return { color: '#ff4566', bg: 'rgba(255,69,102,.08)', border: 'rgba(255,69,102,.3)', icon: '🚫', msg: 'Access revoked' }
  }

  const status = planStatus()

  return (
    <>
      <Head><title>Subscription — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="subscription">
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>💳 Subscription & Billing</h1>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 24 }}>Manage your plan, AI reviews, and billing history</p>

        {/* PayPal payment message */}
        {payMsg && (
          <div style={{ background: payMsg.startsWith('✅') ? 'rgba(0,212,170,.1)' : 'rgba(255,193,7,.1)', border: `1px solid ${payMsg.startsWith('✅') ? 'rgba(0,212,170,.3)' : 'rgba(255,193,7,.3)'}`, borderRadius: 10, padding: '12px 18px', marginBottom: 18, fontSize: 14, fontWeight: 600, color: payMsg.startsWith('✅') ? '#00d4aa' : '#f59e0b' }}>
            {payMsg}
          </div>
        )}

        {/* PayPal badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(0,112,186,.1)', border: '1px solid rgba(0,112,186,.25)', borderRadius: 8, padding: '7px 14px', marginBottom: 20, fontSize: 12, color: '#60a5fa' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#0070ba"><path d="M7.6 21.6L9 13.2H6.6l.9-5.4h2.4c.6-3.6 3-5.4 7.2-5.4 1.2 0 2.4.2 3.3.5l-.9 5.1c-.6-.2-1.2-.3-1.8-.3-1.5 0-2.4.6-2.7 1.8l-.3 1.8H18l-.9 5.4h-3.3l-1.2 7.2H7.6z"/><path d="M2.4 21.6l1.4-8.4H1.4l.9-5.4h2.4c.6-3.6 3-5.4 7.2-5.4" fill="#003087" opacity=".4"/></svg>
          Payments powered by PayPal — Secure checkout
        </div>

        {/* Status banner */}
        <div style={{ background: status.bg, border: `1px solid ${status.border}`, borderRadius: 12, padding: '16px 20px', marginBottom: 22, display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 24 }}>{status.icon}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, color: status.color, fontSize: 15 }}>{status.msg}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>User ID: {profile?.user_uid} · {profile?.email}</div>
          </div>
        </div>

        {/* Billing toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <span style={{ fontSize: 13, color: billing==='monthly'?'#e2e8f0':'#64748b', fontWeight: 600 }}>Monthly</span>
          <div onClick={() => setBilling(b => b==='monthly'?'yearly':'monthly')}
            style={{ width: 44, height: 24, borderRadius: 99, background: billing==='yearly'?'#00d4aa':'#232b3e', cursor: 'pointer', position: 'relative', transition: 'background .2s' }}>
            <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: billing==='yearly'?22:2, transition: 'left .2s' }} />
          </div>
          <span style={{ fontSize: 13, color: billing==='yearly'?'#e2e8f0':'#64748b', fontWeight: 600 }}>Yearly</span>
          {billing === 'yearly' && <span style={{ fontSize: 11, background: 'rgba(0,212,170,.15)', color: '#00d4aa', padding: '2px 9px', borderRadius: 99, fontWeight: 700 }}>Save 20%</span>}
        </div>

        {/* Plan cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 16, marginBottom: 22 }}>
          {/* Starter */}
          <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 14, padding: '24px 22px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#34d399', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 10 }}>Starter</div>
            <div style={{ fontSize: 32, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', marginBottom: 4 }}>₹{billing==='yearly'?pricing.starter_yearly:pricing.starter_monthly}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 18 }}>/month{billing==='yearly'?' · billed ₹'+(pricing.starter_yearly*12)+'/year':''}</div>
            <ul style={{ listStyle: 'none', fontSize: 13, color: '#94a3b8', lineHeight: 2.1, marginBottom: 20 }}>
              <li>✅ All 6 markets</li><li>✅ Zerodha/Upstox CSV import</li>
              <li>✅ {pricing.starter_ai_reviews} AI reviews/month</li><li>✅ Pre-trade checklist</li>
              <li>✅ Per-market analytics</li><li>✅ Prop firm tracker</li>
              <li>❌ Weekly AI digest</li>
            </ul>
            <button onClick={() => startPayment('starter', billing)} disabled={loading || profile?.plan==='starter'}
              style={{ width: '100%', padding: '11px 16px', background: '#161b26', border: `1px solid ${profile?.plan==='starter'?'#34d399':'#232b3e'}`, borderRadius: 8, color: profile?.plan==='starter'?'#34d399':'#94a3b8', fontWeight: 700, fontSize: 14, cursor: profile?.plan==='starter'?'default':'pointer' }}>
              {profile?.plan==='starter'?'✓ Current Plan':'Subscribe to Starter'}
            </button>
          </div>

          {/* Pro */}
          <div style={{ background: '#10141c', border: '2px solid #a78bfa', borderRadius: 14, padding: '24px 22px', position: 'relative' }}>
            <div style={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: '#a78bfa', color: '#0a0c10', fontSize: 10, fontWeight: 800, padding: '3px 14px', borderRadius: 99, whiteSpace: 'nowrap' }}>MOST POPULAR</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 10 }}>Pro</div>
            <div style={{ fontSize: 32, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', marginBottom: 4 }}>₹{billing==='yearly'?pricing.pro_yearly:pricing.pro_monthly}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 18 }}>/month{billing==='yearly'?' · billed ₹'+(pricing.pro_yearly*12)+'/year':''}</div>
            <ul style={{ listStyle: 'none', fontSize: 13, color: '#94a3b8', lineHeight: 2.1, marginBottom: 20 }}>
              <li>✅ Everything in Starter</li><li>✅ {pricing.pro_ai_reviews} AI reviews/month</li>
              <li>✅ Weekly AI performance digest</li><li>✅ India VIX & FII widget</li>
              <li>✅ Multi-account support</li><li>✅ Priority support</li>
            </ul>
            <button onClick={() => startPayment('pro', billing)} disabled={loading || profile?.plan==='pro'}
              style={{ width: '100%', padding: '11px 16px', background: profile?.plan==='pro'?'transparent':'linear-gradient(135deg,#00d4aa,#00a87f)', border: profile?.plan==='pro'?'1px solid #a78bfa':'none', borderRadius: 8, color: profile?.plan==='pro'?'#a78bfa':'#0a0c10', fontWeight: 700, fontSize: 14, cursor: profile?.plan==='pro'?'default':'pointer' }}>
              {profile?.plan==='pro'?'✓ Current Plan':'Upgrade to Pro →'}
            </button>
          </div>

          {/* AI Bundle */}
          <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 14, padding: '24px 22px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 10 }}>Extra AI Reviews</div>
            <div style={{ fontSize: 32, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', marginBottom: 4 }}>₹{pricing.ai_bundle_price}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 18 }}>for {pricing.ai_bundle_size} extra reviews</div>
            <div style={{ background: '#161b26', borderRadius: 8, padding: '12px 14px', marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                <span style={{ color: '#94a3b8' }}>Reviews used this month</span>
                <span style={{ fontFamily: 'JetBrains Mono,monospace', fontWeight: 700 }}>{aiUsed} / {aiLimit}</span>
              </div>
              <div style={{ height: 6, background: '#232b3e', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.min(100, aiUsed/aiLimit*100)}%`, background: aiUsed >= aiLimit ? '#ff4566' : aiUsed/aiLimit > 0.7 ? '#f59e0b' : '#00d4aa', borderRadius: 99, transition: 'width .4s' }} />
              </div>
              <div style={{ fontSize: 11, color: aiRemaining === 0 ? '#ff4566' : '#64748b', marginTop: 6 }}>{aiRemaining} review{aiRemaining!==1?'s':''} remaining</div>
            </div>
            <button onClick={buyBundle} disabled={loading}
              style={{ width: '100%', padding: '11px 16px', background: '#161b26', border: '1px solid #fbbf24', borderRadius: 8, color: '#fbbf24', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              Buy {pricing.ai_bundle_size} Reviews
            </button>
          </div>
        </div>

        {/* Billing history */}
        <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '20px 22px' }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>📄 Billing History</div>
          {payments.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>
                {['Date','Plan','Amount','Status'].map(h => <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em', background: '#161b26', borderBottom: '1px solid #232b3e' }}>{h}</th>)}
              </tr></thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id}>
                    <td style={{ padding: '9px 12px', fontSize: 12, fontFamily: 'JetBrains Mono,monospace', borderBottom: '1px solid #232b3e', color: '#94a3b8' }}>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                    <td style={{ padding: '9px 12px', fontSize: 12, borderBottom: '1px solid #232b3e' }}>{p.plan}</td>
                    <td style={{ padding: '9px 12px', fontSize: 12, fontFamily: 'JetBrains Mono,monospace', borderBottom: '1px solid #232b3e', color: '#00d4aa' }}>₹{p.amount_inr}</td>
                    <td style={{ padding: '9px 12px', borderBottom: '1px solid #232b3e' }}>
                      <span style={{ background: p.status==='success'?'rgba(0,212,170,.15)':'rgba(255,69,102,.15)', color: p.status==='success'?'#00d4aa':'#ff4566', fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4 }}>{p.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ color: '#64748b', fontSize: 13, padding: '10px 0' }}>No payments yet — subscribe to a plan above</div>
          )}
        </div>
      </AppLayout>
    </>
  )
}
