import { useState, useEffect } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { supabase } from '../lib/supabase'

export default function LandingPage() {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [pricing, setPricing] = useState({ starter_monthly: 99, pro_monthly: 199, starter_yearly: 79, pro_yearly: 159 })
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    supabase.from('pricing_config').select('*').single().then(({ data }) => {
      if (data) setPricing(data)
    })
  }, [])

  const handleWaitlist = async (e: any) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    const source = new URLSearchParams(window.location.search).get('utm_source') || 'landing'
    const campaign = new URLSearchParams(window.location.search).get('utm_campaign') || ''
    await supabase.from('leads').insert({ email, name, source, utm_campaign: campaign })
    setSubmitted(true)
    setLoading(false)
  }

  const MARKETS = [
    { icon: '₿', name: 'Crypto F&O', desc: 'BTC, ETH, Perpetuals · 24/7', color: '#a78bfa' },
    { icon: '🏛', name: 'NSE F&O', desc: 'NIFTY, BANKNIFTY, Options', color: '#34d399' },
    { icon: '⚡', name: 'Intraday Stocks', desc: 'NSE/BSE same-day trades', color: '#38bdf8' },
    { icon: '🌊', name: 'Swing Stocks', desc: '2–15 day equity holds', color: '#fb923c' },
    { icon: '💱', name: 'Forex', desc: 'EUR/USD, USD/INR, majors', color: '#fbbf24' },
    { icon: '🛢', name: 'MCX', desc: 'Gold, Silver, Crude Oil', color: '#f472b6' },
  ]

  const FEATURES = [
    { icon: '📥', title: 'Zerodha & Upstox CSV Import', desc: 'Auto-parse Kite & Upstox tradebook CSV files. Trades appear in seconds — no manual typing.', badge: 'India #1', badgeColor: '#34d399' },
    { icon: '🤖', title: 'AI Trade Review', desc: 'Claude AI reviews your setup, checks R:R, flags rule breaks, and gives actionable coaching. 5 free/month.', badge: 'Powered by Claude', badgeColor: '#a78bfa' },
    { icon: '📊', title: 'Per-Market Deep Analytics', desc: 'Separate P&L, win rate, best hours, equity curve, and strategy stats for each of your 6 markets.', badge: 'Unique', badgeColor: '#38bdf8' },
    { icon: '✅', title: '22-Item Pre-Trade Checklist', desc: 'Mental, risk, technical, and entry checks before every trade. TradeZella has nothing like this.', badge: 'Exclusive', badgeColor: '#fb923c' },
    { icon: '🏆', title: 'India Prop Firm Tracker', desc: 'Track Funded4, PropTradersHub challenges. Monitor drawdown, targets, and daily P&L rules.', badge: 'India-first', badgeColor: '#fbbf24' },
    { icon: '📱', title: 'Works on Mobile (PWA)', desc: 'Install on your phone like an app. Log trades immediately after exit — critical for scalpers.', badge: 'PWA', badgeColor: '#f472b6' },
    { icon: '📸', title: 'Chart Screenshots', desc: 'Attach unlimited chart images to every trade. View full-screen with one tap.', badge: '', badgeColor: '' },
    { icon: '📈', title: 'Equity Curve & Drawdown', desc: 'Visual equity curve, max drawdown tracker, and rolling profit factor for every market.', badge: '', badgeColor: '' },
  ]

  const TESTIMONIALS = [
    { name: 'Rahul M.', role: 'NIFTY Options Trader · Mumbai', text: 'Finally a journal built for Indian markets. The NSE F&O section with IST session times is exactly what I needed. Switched from TradeZella and saving ₹3,500/month!', rating: 5 },
    { name: 'Priya S.', role: 'Crypto Scalper · Bangalore', text: 'The pre-trade checklist completely eliminated my FOMO trades. AI review caught a terrible R:R on a setup I was about to take. Worth 10x the price.', rating: 5 },
    { name: 'Arjun K.', role: 'Intraday + Swing · Hyderabad', text: 'Zerodha CSV import works perfectly. My entire month of trades loaded in 30 seconds. The analytics by market type shows I\'m terrible at Forex and great at intraday.', rating: 5 },
  ]

  return (
    <>
      <Head>
        <title>TradeLog Pro — India's Trading Journal for Crypto, NSE, Forex & More</title>
        <meta name="description" content="The only trading journal built for Indian traders. Track Crypto F&O, NSE F&O, Intraday, Swing, Forex, and MCX trades with AI coaching. Import from Zerodha, Upstox, AngelOne. ₹99/month." />
        <meta property="og:title" content="TradeLog Pro — India's #1 Trading Journal" />
        <meta property="og:description" content="AI-powered trading journal for Crypto, NSE F&O, Intraday Stocks, Swing, Forex, and MCX. Import from Zerodha & Upstox. Start free for 3 days." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <style>{`
        body { background: #0a0c10; color: #e2e8f0; font-family: 'Space Grotesk', sans-serif; margin: 0; }
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; } ::-webkit-scrollbar-thumb { background: #2d3a52; border-radius: 3px; }
        a { color: inherit; text-decoration: none; }
        section { padding: 80px 0; }
        .container { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
        .gradient-text { background: linear-gradient(135deg, #00d4aa, #0099ff, #a78bfa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .glow { box-shadow: 0 0 40px rgba(0,212,170,0.15); }
        @keyframes slide-up { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        @keyframes pulse { 0%,100%{opacity:0.5} 50%{opacity:1} }
        .float { animation: float 4s ease-in-out infinite; }
        .slide-up { animation: slide-up 0.7s ease forwards; }
      `}</style>

      {/* NAV */}
      <nav style={{ background: 'rgba(10,12,16,0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #232b3e', position: 'sticky', top: 0, zIndex: 100 }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg,#00d4aa,#0099ff)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>📈</div>
            <span style={{ fontSize: 18, fontWeight: 700, background: 'linear-gradient(90deg,#00d4aa,#0099ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>TradeLog Pro</span>
          </div>
          <div style={{ display: 'flex', gap: 28, alignItems: 'center' }}>
            <a href="#features" style={{ fontSize: 14, color: '#94a3b8', display: window?.innerWidth < 768 ? 'none' : 'block' }}>Features</a>
            <a href="#pricing" style={{ fontSize: 14, color: '#94a3b8', display: window?.innerWidth < 768 ? 'none' : 'block' }}>Pricing</a>
            <a href="#markets" style={{ fontSize: 14, color: '#94a3b8', display: window?.innerWidth < 768 ? 'none' : 'block' }}>Markets</a>
            <Link href="/auth/login" style={{ fontSize: 14, color: '#94a3b8' }}>Sign In</Link>
            <Link href="/auth/register" style={{ background: 'linear-gradient(135deg,#00d4aa,#00a87f)', color: '#0a0c10', fontWeight: 700, fontSize: 14, padding: '8px 18px', borderRadius: 8, display: 'block' }}>Start Free →</Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ padding: '100px 0 80px', position: 'relative', overflow: 'hidden' }}>
        {/* Background glow */}
        <div style={{ position: 'absolute', top: -200, left: '50%', transform: 'translateX(-50%)', width: 700, height: 700, background: 'radial-gradient(circle, rgba(0,212,170,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div className="container" style={{ textAlign: 'center', position: 'relative' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(0,212,170,0.1)', border: '1px solid rgba(0,212,170,0.3)', borderRadius: 99, padding: '5px 14px', fontSize: 12, fontWeight: 700, color: '#00d4aa', marginBottom: 28, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🇮🇳 Built for Indian Traders — Crypto · NSE · Forex · MCX
          </div>
          <h1 className="slide-up" style={{ fontSize: 'clamp(36px,6vw,72px)', fontWeight: 700, lineHeight: 1.1, marginBottom: 24 }}>
            The Trading Journal<br />
            <span className="gradient-text">India Actually Needed</span>
          </h1>
          <p className="slide-up" style={{ fontSize: 18, color: '#94a3b8', maxWidth: 600, margin: '0 auto 40px', lineHeight: 1.7 }}>
            Track Crypto F&O, NSE Options, Intraday & Swing Stocks, Forex, and MCX — all in one place. Import from Zerodha & Upstox. Get AI coaching. Start free for 3 days.
          </p>

          {submitted ? (
            <div style={{ background: 'rgba(0,212,170,0.1)', border: '1px solid rgba(0,212,170,0.3)', borderRadius: 12, padding: '20px 32px', display: 'inline-block', fontSize: 16, color: '#00d4aa' }}>
              🎉 You're on the list! We'll email you shortly.
            </div>
          ) : (
            <form onSubmit={handleWaitlist} style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', maxWidth: 500, margin: '0 auto', marginBottom: 16 }}>
              <input type="text" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} style={{ flex: '1 1 150px', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '12px 16px', color: '#e2e8f0', fontSize: 14, outline: 'none', minWidth: 120 }} />
              <input type="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} required style={{ flex: '2 1 200px', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '12px 16px', color: '#e2e8f0', fontSize: 14, outline: 'none', minWidth: 180 }} />
              <button type="submit" disabled={loading} style={{ background: 'linear-gradient(135deg,#00d4aa,#00a87f)', color: '#0a0c10', fontWeight: 700, fontSize: 14, padding: '12px 24px', borderRadius: 8, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {loading ? '...' : 'Get Early Access →'}
              </button>
            </form>
          )}
          <div style={{ fontSize: 12, color: '#64748b', marginBottom: 60 }}>No credit card needed · 3-day free trial · Cancel anytime</div>

          {/* Mini stats */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 48, flexWrap: 'wrap' }}>
            {[['6', 'Markets Supported'], ['22', 'Pre-Trade Checks'], ['₹99', 'Starting/month'], ['3 days', 'Free Trial']].map(([val, label]) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', background: 'linear-gradient(90deg,#00d4aa,#0099ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{val}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Competitor comparison callout */}
          <div style={{ marginTop: 48, background: '#161b26', border: '1px solid #232b3e', borderRadius: 12, padding: '16px 24px', display: 'inline-flex', alignItems: 'center', gap: 12, fontSize: 13, color: '#94a3b8' }}>
            <span>TradeZella charges $29–49/month (~₹2,400–4,000)</span>
            <span style={{ color: '#64748b' }}>·</span>
            <span style={{ color: '#00d4aa', fontWeight: 700 }}>TradeLog Pro: ₹99/month</span>
            <span style={{ color: '#64748b' }}>·</span>
            <span>Built specifically for Indian markets 🇮🇳</span>
          </div>
        </div>
      </section>

      {/* MARKETS STRIP */}
      <section id="markets" style={{ padding: '60px 0', borderTop: '1px solid #232b3e', borderBottom: '1px solid #232b3e' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#00d4aa', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>All Your Markets</div>
            <h2 style={{ fontSize: 32, fontWeight: 700 }}>One journal for every market you trade</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14 }}>
            {MARKETS.map(m => (
              <div key={m.name} style={{ background: `rgba(${hexToRgb(m.color)},0.06)`, border: `1px solid rgba(${hexToRgb(m.color)},0.2)`, borderRadius: 12, padding: '20px 16px', textAlign: 'center', transition: 'transform 0.15s', cursor: 'default' }}
                onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-3px)')}
                onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>{m.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: m.color, marginBottom: 4 }}>{m.name}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{m.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={{ padding: '80px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#00d4aa', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Everything You Need</div>
            <h2 style={{ fontSize: 36, fontWeight: 700, marginBottom: 12 }}>Built different from every other journal</h2>
            <p style={{ color: '#94a3b8', fontSize: 16, maxWidth: 500, margin: '0 auto' }}>Features designed specifically for Indian traders — not US-focused platforms trying to fit India.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 16 }}>
            {FEATURES.map(f => (
              <div key={f.title} style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '22px 20px', transition: 'border-color 0.2s' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#2d3a52')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#232b3e')}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ fontSize: 24 }}>{f.icon}</div>
                  {f.badge && <span style={{ fontSize: 10, fontWeight: 700, background: `rgba(${hexToRgb(f.badgeColor)},0.15)`, color: f.badgeColor, padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{f.badge}</span>}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{f.title}</div>
                <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BROKER IMPORT SECTION */}
      <section style={{ padding: '70px 0', background: '#10141c', borderTop: '1px solid #232b3e', borderBottom: '1px solid #232b3e' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>One-Click Import</div>
              <h2 style={{ fontSize: 32, fontWeight: 700, marginBottom: 16 }}>Import trades from India's top brokers</h2>
              <p style={{ color: '#94a3b8', fontSize: 15, lineHeight: 1.7, marginBottom: 28 }}>Stop typing trades manually. Download your tradebook CSV from Zerodha Kite, Upstox, or AngelOne and upload it. Your entire month imports in seconds — auto-tagged by market, direction, and trade type.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { broker: 'Zerodha / Kite', logo: '🟡', desc: 'Tradebook CSV → auto-parses symbol, price, qty, market type' },
                  { broker: 'Upstox', logo: '🟣', desc: 'Transaction history CSV → instant import with market detection' },
                  { broker: 'AngelOne', logo: '🔴', desc: 'Trade history → full import support including F&O' },
                ].map(b => (
                  <div key={b.broker} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '12px 14px' }}>
                    <span style={{ fontSize: 20 }}>{b.logo}</span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2 }}>{b.broker}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{b.desc}</div>
                    </div>
                    <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, color: '#34d399', background: 'rgba(52,211,153,0.1)', padding: '2px 7px', borderRadius: 4 }}>SUPPORTED</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: '#0a0c10', border: '1px solid #232b3e', borderRadius: 12, padding: 24, fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#94a3b8' }}>
              <div style={{ color: '#64748b', marginBottom: 12, fontSize: 11 }}>▶ zerodha_tradebook_jun2025.csv</div>
              <div style={{ color: '#34d399' }}>✓ Detected: Zerodha Kite CSV</div>
              <div style={{ color: '#64748b', margin: '6px 0' }}>Parsing 47 rows...</div>
              <div style={{ color: '#38bdf8' }}>→ NIFTY2561224000PE · SHORT · ₹45.20</div>
              <div style={{ color: '#38bdf8' }}>→ RELIANCE · LONG · ₹2,847.00</div>
              <div style={{ color: '#38bdf8' }}>→ BANKNIFTY FUT · SHORT · ₹48,230.00</div>
              <div style={{ color: '#64748b', marginTop: 6 }}>...</div>
              <div style={{ color: '#00d4aa', marginTop: 10, fontWeight: 700 }}>✓ 47 trades imported successfully</div>
              <div style={{ color: '#64748b', fontSize: 11, marginTop: 4 }}>Auto-tagged: NSE F&O (31) · Intraday Stocks (16)</div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section style={{ padding: '80px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 44 }}>
            <h2 style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Traders love it</h2>
            <p style={{ color: '#64748b', fontSize: 14 }}>Real feedback from Indian traders who switched from TradeZella and Excel</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 16 }}>
            {TESTIMONIALS.map(t => (
              <div key={t.name} style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '22px 20px' }}>
                <div style={{ color: '#fbbf24', marginBottom: 12 }}>{'★'.repeat(t.rating)}</div>
                <p style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.7, marginBottom: 16 }}>"{t.text}"</p>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{t.name}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{t.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" style={{ padding: '80px 0', background: '#10141c', borderTop: '1px solid #232b3e' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#00d4aa', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Simple Pricing</div>
            <h2 style={{ fontSize: 36, fontWeight: 700, marginBottom: 12 }}>Less than your broker's brokerage</h2>
            <p style={{ color: '#94a3b8', fontSize: 15 }}>TradeZella charges ₹2,400–4,000/month. We charge ₹99–199. India price for India traders.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 20, maxWidth: 900, margin: '0 auto' }}>
            {/* Free Trial */}
            <div style={{ background: '#0a0c10', border: '1px solid #232b3e', borderRadius: 14, padding: 28 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Free Trial</div>
              <div style={{ fontSize: 36, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', marginBottom: 4 }}>₹0</div>
              <div style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>3 days · no card needed</div>
              <ul style={{ listStyle: 'none', fontSize: 13, color: '#94a3b8', lineHeight: 2.2 }}>
                <li>✅ All 6 markets</li>
                <li>✅ Unlimited trades</li>
                <li>✅ 5 AI reviews</li>
                <li>✅ Full checklist</li>
              </ul>
              <Link href="/auth/register" style={{ display: 'block', marginTop: 24, background: '#161b26', border: '1px solid #232b3e', color: '#e2e8f0', fontWeight: 700, fontSize: 14, padding: '12px 20px', borderRadius: 8, textAlign: 'center' }}>Start Free Trial</Link>
            </div>
            {/* Starter */}
            <div style={{ background: '#0a0c10', border: '1px solid #232b3e', borderRadius: 14, padding: 28 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Starter</div>
              <div style={{ fontSize: 36, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', marginBottom: 4 }}>₹{pricing.starter_monthly}</div>
              <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>/month · or ₹{pricing.starter_yearly}/mo yearly</div>
              <div style={{ fontSize: 11, color: '#34d399', marginBottom: 20 }}>Save 20% with yearly</div>
              <ul style={{ listStyle: 'none', fontSize: 13, color: '#94a3b8', lineHeight: 2.2 }}>
                <li>✅ All 6 markets + analytics</li>
                <li>✅ Zerodha/Upstox import</li>
                <li>✅ {5} AI reviews/month</li>
                <li>✅ Prop firm tracker</li>
                <li>✅ Screenshot upload</li>
                <li>❌ Weekly AI digest</li>
              </ul>
              <Link href="/auth/register?plan=starter" style={{ display: 'block', marginTop: 24, background: '#161b26', border: '1px solid #34d399', color: '#34d399', fontWeight: 700, fontSize: 14, padding: '12px 20px', borderRadius: 8, textAlign: 'center' }}>Choose Starter</Link>
            </div>
            {/* Pro */}
            <div style={{ background: '#0a0c10', border: '2px solid #a78bfa', borderRadius: 14, padding: 28, position: 'relative' }}>
              <div style={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: '#a78bfa', color: '#0a0c10', fontSize: 11, fontWeight: 800, padding: '3px 14px', borderRadius: 99, whiteSpace: 'nowrap' }}>MOST POPULAR</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Pro</div>
              <div style={{ fontSize: 36, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', marginBottom: 4 }}>₹{pricing.pro_monthly}</div>
              <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>/month · or ₹{pricing.pro_yearly}/mo yearly</div>
              <div style={{ fontSize: 11, color: '#a78bfa', marginBottom: 20 }}>Save 20% with yearly</div>
              <ul style={{ listStyle: 'none', fontSize: 13, color: '#94a3b8', lineHeight: 2.2 }}>
                <li>✅ Everything in Starter</li>
                <li>✅ 15 AI reviews/month</li>
                <li>✅ Weekly AI digest email</li>
                <li>✅ India VIX widget</li>
                <li>✅ Multi-account support</li>
                <li>✅ Priority support</li>
              </ul>
              <Link href="/auth/register?plan=pro" style={{ display: 'block', marginTop: 24, background: 'linear-gradient(135deg,#00d4aa,#00a87f)', color: '#0a0c10', fontWeight: 700, fontSize: 14, padding: '12px 20px', borderRadius: 8, textAlign: 'center' }}>Upgrade to Pro →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* MARKETING FUNNEL CTA */}
      <section style={{ padding: '80px 0' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 36, fontWeight: 700, marginBottom: 16 }}>
            Stop losing to <span className="gradient-text">unanalysed trades</span>
          </h2>
          <p style={{ fontSize: 16, color: '#94a3b8', maxWidth: 500, margin: '0 auto 36px', lineHeight: 1.7 }}>Every serious trader who journals consistently outperforms those who don't. Start your 3-day free trial — no card required.</p>
          <Link href="/auth/register" style={{ display: 'inline-block', background: 'linear-gradient(135deg,#00d4aa,#00a87f)', color: '#0a0c10', fontWeight: 700, fontSize: 16, padding: '14px 32px', borderRadius: 10 }}>
            Start Free for 3 Days →
          </Link>
          <div style={{ marginTop: 16, fontSize: 13, color: '#64748b' }}>Join 500+ Indian traders already using TradeLog Pro</div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: '1px solid #232b3e', padding: '40px 0', background: '#10141c' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>📈</span>
            <span style={{ fontWeight: 700 }}>TradeLog Pro</span>
            <span style={{ color: '#64748b', fontSize: 12 }}>· Made for 🇮🇳 India</span>
          </div>
          <div style={{ display: 'flex', gap: 24, fontSize: 13, color: '#64748b' }}>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/auth/login">Login</Link>
            <a href="mailto:support@tradelogpro.in">Support</a>
          </div>
          <div style={{ fontSize: 12, color: '#64748b' }}>© 2025 TradeLog Pro · ₹99/month</div>
        </div>
      </footer>
    </>
  )
}

function hexToRgb(hex: string): string {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16)
  return `${r},${g},${b}`
}
