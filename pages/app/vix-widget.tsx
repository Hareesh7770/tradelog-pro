import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

// NOTE: In production, fetch from NSE API or a data provider (Zerodha Kite Connect, Upstox API, etc.)
// These are mock values — replace with real API calls

interface MarketData {
  nifty: string; niftyChange: string; niftyPct: string
  banknifty: string; bnChange: string; bnPct: string
  vix: string; vixChange: string
  fii_buy: string; fii_sell: string; fii_net: string
  dii_buy: string; dii_sell: string; dii_net: string
  sgxNifty: string; sgxChange: string
  usdInr: string; gold: string; crude: string
  updatedAt: string
}

const MOCK_DATA: MarketData = {
  nifty: '24,387.50', niftyChange: '+124.30', niftyPct: '+0.51%',
  banknifty: '52,147.80', bnChange: '-87.20', bnPct: '-0.17%',
  vix: '13.42', vixChange: '-0.38',
  fii_buy: '₹8,234 Cr', fii_sell: '₹9,468 Cr', fii_net: '-₹1,234 Cr',
  dii_buy: '₹5,891 Cr', dii_sell: '₹3,704 Cr', dii_net: '+₹2,187 Cr',
  sgxNifty: '24,410', sgxChange: '+22.50',
  usdInr: '83.47', gold: '₹71,240', crude: '$78.34',
  updatedAt: new Date().toLocaleTimeString('en-IN'),
}

export default function VixWidget() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [data] = useState<MarketData>(MOCK_DATA)
  const [auto, setAuto] = useState(true)

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(prof)
    }
    init()
  }, [])

  const isUp = (v: string) => v.startsWith('+')
  const color = (v: string) => v.startsWith('-') ? '#ff4566' : '#00d4aa'
  const vixLevel = parseFloat(data.vix)
  const vixColor = vixLevel > 20 ? '#ff4566' : vixLevel > 15 ? '#f59e0b' : '#00d4aa'
  const vixLabel = vixLevel > 20 ? '🔴 High — Reduce size' : vixLevel > 15 ? '🟡 Elevated — Caution' : '🟢 Low — Normal conditions'

  const Card = ({title, children}: {title: string, children: React.ReactNode}) => (
    <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '16px 18px' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 14 }}>{title}</div>
      {children}
    </div>
  )

  const Row = ({label, value, sub}: {label: string, value: string, sub?: string}) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #1d2535' }}>
      <span style={{ fontSize: 13, color: '#94a3b8' }}>{label}</span>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace' }}>{value}</div>
        {sub && <div style={{ fontSize: 11, color: color(sub) }}>{sub}</div>}
      </div>
    </div>
  )

  return (
    <>
      <Head><title>India VIX & FII — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="vix-widget">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>📡 India VIX & Market Context</h1>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>Live market indicators for smarter trade decisions</p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#64748b' }}>Auto-refresh</span>
            <div onClick={() => setAuto(a => !a)} style={{ width: 36, height: 20, borderRadius: 99, background: auto ? '#00d4aa' : '#232b3e', cursor: 'pointer', position: 'relative', transition: 'background .2s' }}>
              <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: auto ? 18 : 2, transition: 'left .2s' }} />
            </div>
            <span style={{ fontSize: 11, color: '#64748b' }}>Updated: {data.updatedAt}</span>
          </div>
        </div>

        {/* Pro upgrade notice */}
        {profile?.plan === 'trial' && (
          <div style={{ background: 'rgba(251,191,36,.08)', border: '1px solid rgba(251,191,36,.25)', borderRadius: 10, padding: '12px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 20 }}>⭐</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#fbbf24' }}>Live VIX & FII data is a Pro feature</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Currently showing demo data. Upgrade to Pro for live NSE data.</div>
            </div>
            <a href="/app/subscription" style={{ background: 'rgba(251,191,36,.15)', color: '#fbbf24', border: '1px solid rgba(251,191,36,.3)', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>Upgrade →</a>
          </div>
        )}

        {/* India VIX - hero card */}
        <div style={{ background: `rgba(${vixLevel > 20 ? '255,69,102' : vixLevel > 15 ? '245,158,11' : '0,212,170'},.07)`, border: `1px solid rgba(${vixLevel > 20 ? '255,69,102' : vixLevel > 15 ? '245,158,11' : '0,212,170'},.25)`, borderRadius: 14, padding: '20px 24px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>India VIX</div>
            <div style={{ fontSize: 48, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', color: vixColor, lineHeight: 1 }}>{data.vix}</div>
            <div style={{ fontSize: 13, color: color(data.vixChange), marginTop: 4 }}>{data.vixChange} today</div>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: vixColor, marginBottom: 8 }}>{vixLabel}</div>
            <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.7 }}>
              {vixLevel <= 15 && 'Low volatility — Normal F&O premiums. Good for directional trades with standard sizing.'}
              {vixLevel > 15 && vixLevel <= 20 && 'Elevated volatility — Options premiums are higher. Consider smaller positions and wider stops.'}
              {vixLevel > 20 && 'High volatility — F&O premiums inflated. Avoid selling options naked. Reduce position size by 50%.'}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              {[['< 15', 'Normal', '#00d4aa'], ['15–20', 'Caution', '#f59e0b'], ['> 20', 'Danger', '#ff4566']].map(([range, label, c]) => (
                <div key={range} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#64748b' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
                  <span>{range} {label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 14 }}>
          {/* Indices */}
          <Card title="📊 Major Indices">
            <Row label="NIFTY 50" value={data.nifty} sub={data.niftyPct} />
            <Row label="BANK NIFTY" value={data.banknifty} sub={data.bnPct} />
            <Row label="SGX NIFTY (Pre-mkt)" value={data.sgxNifty} sub={'+' + data.sgxChange} />
          </Card>

          {/* FII */}
          <Card title="🏦 FII Activity (Today)">
            <Row label="FII Buy" value={data.fii_buy} />
            <Row label="FII Sell" value={data.fii_sell} />
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', borderTop: '1px solid #232b3e', marginTop: 4 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>FII Net</span>
              <span style={{ fontSize: 16, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', color: color(data.fii_net) }}>{data.fii_net}</span>
            </div>
          </Card>

          {/* DII */}
          <Card title="🏛 DII Activity (Today)">
            <Row label="DII Buy" value={data.dii_buy} />
            <Row label="DII Sell" value={data.dii_sell} />
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', borderTop: '1px solid #232b3e', marginTop: 4 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>DII Net</span>
              <span style={{ fontSize: 16, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', color: color(data.dii_net) }}>{data.dii_net}</span>
            </div>
          </Card>

          {/* Global */}
          <Card title="🌐 Global Context">
            <Row label="USD/INR" value={data.usdInr} />
            <Row label="Gold MCX" value={data.gold} />
            <Row label="Crude Oil (WTI)" value={data.crude} />
          </Card>

          {/* Session guide */}
          <Card title="⏰ Today's Session Guide">
            {[
              { time: '9:00–9:15 AM', action: 'Pre-market — check gap, SGX, VIX', status: 'prep' },
              { time: '9:15–9:30 AM', action: 'Opening range — WAIT, do not trade', status: 'wait' },
              { time: '9:30–11:30 AM', action: 'Best intraday & F&O window', status: 'go' },
              { time: '11:30 AM–1:00 PM', action: 'Lunch lull — reduced activity', status: 'caution' },
              { time: '1:00–2:30 PM', action: 'Afternoon trend — NY open influence', status: 'go' },
              { time: '2:30–3:00 PM', action: 'Expiry volatility if expiry day', status: 'caution' },
              { time: '3:00–3:20 PM', action: 'Square off intraday trades NOW', status: 'wait' },
            ].map(s => (
              <div key={s.time} style={{ display: 'flex', gap: 10, padding: '6px 0', borderBottom: '1px solid #1d2535', alignItems: 'flex-start' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.status === 'go' ? '#00d4aa' : s.status === 'wait' ? '#ff4566' : '#f59e0b', marginTop: 4, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 11, fontFamily: 'JetBrains Mono,monospace', color: '#38bdf8' }}>{s.time}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{s.action}</div>
                </div>
              </div>
            ))}
          </Card>

          {/* Key levels */}
          <Card title="🎯 Key Things to Watch">
            <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 2 }}>
              <div>📌 VIX above 20 → reduce F&O size by 50%</div>
              <div>📌 FII net negative → avoid aggressive longs</div>
              <div>📌 DII net positive → domestic support floors</div>
              <div>📌 USD/INR above 84 → bearish for IT stocks</div>
              <div>📌 Crude above $90 → negative for India macro</div>
              <div>📌 SGX Nifty premium → gap-up open likely</div>
            </div>
            <div style={{ marginTop: 14, background: '#161b26', borderRadius: 8, padding: '10px 12px', fontSize: 11, color: '#64748b' }}>
              📡 Live data via NSE API, Kite Connect, or Upstox API (configure in .env)
            </div>
          </Card>
        </div>
      </AppLayout>
    </>
  )
}
