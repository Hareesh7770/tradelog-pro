import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile, Market } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

const ALL_MARKETS: Market[] = ['Crypto F&O','NSE F&O','Intraday Stocks','Swing Stocks','Forex','MCX']
const MARKET_COLORS: Record<string,string> = {'Crypto F&O':'#a78bfa','NSE F&O':'#34d399','Intraday Stocks':'#38bdf8','Swing Stocks':'#fb923c','Forex':'#fbbf24','MCX':'#f472b6'}
const MARKET_ICONS: Record<string,string> = {'Crypto F&O':'₿','NSE F&O':'🏛','Intraday Stocks':'⚡','Swing Stocks':'🌊','Forex':'💱','MCX':'🛢'}
const MARKET_DESC: Record<string,string> = {
  'Crypto F&O':'Bitcoin, Altcoins, Perpetual Futures — 24/7 markets',
  'NSE F&O':'NIFTY, BANKNIFTY, Index & Stock Options/Futures',
  'Intraday Stocks':'NSE/BSE equities — same-day square off',
  'Swing Stocks':'NSE/BSE equities — multi-day holds (2–15 days)',
  'Forex':'EUR/USD, GBP/USD, USD/INR and major pairs',
  'MCX':'Gold, Silver, Crude Oil, Natural Gas, Base Metals',
}

const DASHBOARD_WIDGETS = [
  { key: 'vix_widget', label: 'India VIX & FII Widget', desc: 'Live VIX, FII/DII flow at top of dashboard', icon: '📡' },
  { key: 'market_cards', label: 'Market Overview Cards', desc: 'P&L cards for each enabled market', icon: '🗂' },
  { key: 'recent_trades', label: 'Recent Trades Table', desc: 'Last 8 trades on dashboard', icon: '📋' },
  { key: 'equity_curve', label: 'Equity Curve', desc: 'Visual equity curve chart', icon: '📈' },
  { key: 'checklist_reminder', label: 'Checklist Progress Banner', desc: 'Reminder to complete pre-trade checklist', icon: '✅' },
  { key: 'prop_tracker_widget', label: 'Prop Challenge Widget', desc: 'Active prop firm challenge summary', icon: '🏆' },
]

const ANALYSIS_SECTIONS = [
  { key: 'pnl_chart', label: '14-Day P&L Chart', icon: '📅' },
  { key: 'equity', label: 'Equity Curve', icon: '📈' },
  { key: 'win_rate', label: 'Win Rate Breakdown', icon: '🎯' },
  { key: 'emotion_analysis', label: 'Emotion vs Result', icon: '😌' },
  { key: 'strategy_analysis', label: 'Strategy Win Rates', icon: '🧠' },
  { key: 'hour_analysis', label: 'Best Trading Hours', icon: '⏰' },
  { key: 'symbol_analysis', label: 'Best/Worst Symbols', icon: '🏷' },
  { key: 'drawdown', label: 'Drawdown Analysis', icon: '📉' },
]

export default function Settings() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [enabledMarkets, setEnabledMarkets] = useState<Market[]>(ALL_MARKETS)
  const [dashWidgets, setDashWidgets] = useState<Record<string,boolean>>({})
  const [analysisWidgets, setAnalysisWidgets] = useState<Record<string,boolean>>({})
  const [fullName, setFullName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState<'profile'|'markets'|'dashboard'|'analysis'>('markets')

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      if (prof) {
        setProfile(prof)
        setEnabledMarkets(prof.enabled_markets || ALL_MARKETS)
        setFullName(prof.full_name || '')
        const layout = prof.dashboard_layout || {}
        const dw: Record<string,boolean> = {}
        DASHBOARD_WIDGETS.forEach(w => { dw[w.key] = layout['dash_' + w.key] !== false })
        setDashWidgets(dw)
        const aw: Record<string,boolean> = {}
        ANALYSIS_SECTIONS.forEach(w => { aw[w.key] = layout['analysis_' + w.key] !== false })
        setAnalysisWidgets(aw)
      }
    }
    init()
  }, [])

  const toggleMarket = (m: Market) => {
    setEnabledMarkets(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m])
  }

  const saveSettings = async () => {
    if (!profile) return
    setSaving(true)
    const layout: Record<string,boolean> = {}
    DASHBOARD_WIDGETS.forEach(w => { layout['dash_' + w.key] = dashWidgets[w.key] !== false })
    ANALYSIS_SECTIONS.forEach(w => { layout['analysis_' + w.key] = analysisWidgets[w.key] !== false })
    await supabase.from('profiles').update({
      full_name: fullName,
      enabled_markets: enabledMarkets,
      dashboard_layout: layout,
    }).eq('id', profile.id)
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const tabStyle = (t: string) => ({
    padding: '8px 18px', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit',
    fontSize: 13, fontWeight: 600,
    background: activeTab === t ? '#1d2535' : 'transparent',
    color: activeTab === t ? '#e2e8f0' : '#64748b',
  } as any)

  return (
    <>
      <Head><title>Settings — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="settings">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>⚙️ Settings</h1>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>Customise your markets, dashboard, and analysis sections</p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {saved && <span style={{ fontSize: 13, color: '#00d4aa' }}>✓ Saved!</span>}
            <button onClick={saveSettings} disabled={saving} style={{ background: 'linear-gradient(135deg,#00d4aa,#00a87f)', border: 'none', borderRadius: 8, color: '#0a0c10', fontSize: 14, fontWeight: 700, padding: '9px 20px', cursor: 'pointer' }}>
              {saving ? 'Saving...' : '💾 Save Settings'}
            </button>
          </div>
        </div>

        {/* Tab bar */}
        <div style={{ background: '#161b26', borderRadius: 10, padding: 4, display: 'flex', gap: 2, marginBottom: 24, width: 'fit-content' }}>
          <button style={tabStyle('profile')} onClick={() => setActiveTab('profile')}>👤 Profile</button>
          <button style={tabStyle('markets')} onClick={() => setActiveTab('markets')}>🗂 Markets</button>
          <button style={tabStyle('dashboard')} onClick={() => setActiveTab('dashboard')}>🏠 Dashboard</button>
          <button style={tabStyle('analysis')} onClick={() => setActiveTab('analysis')}>📊 Analysis</button>
        </div>

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <div style={{ maxWidth: 500 }}>
            <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '22px 24px' }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 18 }}>Profile Information</h2>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 6 }}>Full Name</label>
                <input value={fullName} onChange={e => setFullName(e.target.value)}
                  style={{ width: '100%', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '10px 13px', color: '#e2e8f0', fontSize: 14, outline: 'none' }} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 6 }}>Email</label>
                <input value={profile?.email || ''} disabled
                  style={{ width: '100%', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '10px 13px', color: '#64748b', fontSize: 14, outline: 'none' }} />
              </div>
              <div style={{ background: '#161b26', borderRadius: 8, padding: '12px 14px', display: 'flex', gap: 16 }}>
                <div><div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2 }}>User ID</div><div style={{ fontSize: 13, fontFamily: 'JetBrains Mono,monospace', color: '#00d4aa' }}>{profile?.user_uid}</div></div>
                <div><div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2 }}>Plan</div><div style={{ fontSize: 13, fontWeight: 700 }}>{profile?.plan}</div></div>
                <div><div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2 }}>Billing</div><div style={{ fontSize: 13 }}>{profile?.billing_cycle}</div></div>
              </div>
            </div>
          </div>
        )}

        {/* MARKETS */}
        {activeTab === 'markets' && (
          <div>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 18 }}>Enable or disable markets. Disabled markets are hidden from your sidebar, dashboard, and analysis pages.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 14 }}>
              {ALL_MARKETS.map(m => {
                const enabled = enabledMarkets.includes(m)
                const color = MARKET_COLORS[m]
                return (
                  <div key={m} onClick={() => toggleMarket(m)}
                    style={{ background: enabled ? `rgba(${hexToRgb(color)},.07)` : '#10141c', border: `1px solid ${enabled ? `rgba(${hexToRgb(color)},.35)` : '#232b3e'}`, borderRadius: 12, padding: '18px 20px', cursor: 'pointer', transition: 'all .15s', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ fontSize: 28, flexShrink: 0 }}>{MARKET_ICONS[m]}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: enabled ? color : '#94a3b8' }}>{m}</span>
                        {enabled && <span style={{ fontSize: 10, background: `rgba(${hexToRgb(color)},.2)`, color, padding: '1px 7px', borderRadius: 99, fontWeight: 700 }}>Active</span>}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>{MARKET_DESC[m]}</div>
                    </div>
                    <div style={{ width: 20, height: 20, border: `2px solid ${enabled ? color : '#2d3a52'}`, borderRadius: 5, background: enabled ? color : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 11, color: '#0a0c10', fontWeight: 900, transition: 'all .15s' }}>
                      {enabled ? '✓' : ''}
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ marginTop: 16, fontSize: 13, color: '#64748b' }}>
              {enabledMarkets.length} of {ALL_MARKETS.length} markets enabled
            </div>
          </div>
        )}

        {/* DASHBOARD WIDGETS */}
        {activeTab === 'dashboard' && (
          <div>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 18 }}>Toggle dashboard sections on or off. Changes apply immediately on save.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 14 }}>
              {DASHBOARD_WIDGETS.map(w => {
                const enabled = dashWidgets[w.key] !== false
                return (
                  <div key={w.key} onClick={() => setDashWidgets(p => ({ ...p, [w.key]: !enabled }))}
                    style={{ background: '#10141c', border: `1px solid ${enabled ? '#2d3a52' : '#232b3e'}`, borderRadius: 12, padding: '16px 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, transition: 'all .15s' }}>
                    <span style={{ fontSize: 22, flexShrink: 0 }}>{w.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: enabled ? '#e2e8f0' : '#64748b', marginBottom: 2 }}>{w.label}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{w.desc}</div>
                    </div>
                    <div style={{ width: 36, height: 20, borderRadius: 99, background: enabled ? '#00d4aa' : '#232b3e', position: 'relative', transition: 'background .2s', flexShrink: 0 }}>
                      <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: enabled ? 18 : 2, transition: 'left .2s' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ANALYSIS SECTIONS */}
        {activeTab === 'analysis' && (
          <div>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 18 }}>Choose which analysis panels appear on your analytics pages.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 14 }}>
              {ANALYSIS_SECTIONS.map(w => {
                const enabled = analysisWidgets[w.key] !== false
                return (
                  <div key={w.key} onClick={() => setAnalysisWidgets(p => ({ ...p, [w.key]: !enabled }))}
                    style={{ background: '#10141c', border: `1px solid ${enabled ? '#2d3a52' : '#232b3e'}`, borderRadius: 12, padding: '16px 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, transition: 'all .15s' }}>
                    <span style={{ fontSize: 20, flexShrink: 0 }}>{w.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: enabled ? '#e2e8f0' : '#64748b' }}>{w.label}</div>
                    </div>
                    <div style={{ width: 36, height: 20, borderRadius: 99, background: enabled ? '#00d4aa' : '#232b3e', position: 'relative', transition: 'background .2s', flexShrink: 0 }}>
                      <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: enabled ? 18 : 2, transition: 'left .2s' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </AppLayout>
    </>
  )
}

function hexToRgb(hex: string): string {
  try { const h = hex.replace('#',''); return `${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)}` } catch { return '0,212,170' }
}
