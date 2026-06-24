import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile, Trade } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

const MARKETS = ['Crypto F&O','NSE F&O','Intraday Stocks','Swing Stocks','Forex','MCX']
const MARKET_COLORS: Record<string,string> = {'Crypto F&O':'#a78bfa','NSE F&O':'#34d399','Intraday Stocks':'#38bdf8','Swing Stocks':'#fb923c','Forex':'#fbbf24','MCX':'#f472b6'}
const MARKET_ICONS: Record<string,string> = {'Crypto F&O':'₿','NSE F&O':'🏛','Intraday Stocks':'⚡','Swing Stocks':'🌊','Forex':'💱','MCX':'🛢'}

function fmtPnL(v: number|null): string {
  if (v === null || v === undefined) return '—'
  return (v >= 0 ? '+' : '') + '₹' + Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

export default function Dashboard() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [trades, setTrades] = useState<Trade[]>([])
  const [vixData, setVixData] = useState<{ vix: string; fii_net: string; dii_net: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [showTradeModal, setShowTradeModal] = useState(false)
  const [newTrade, setNewTrade] = useState<Partial<Trade>>({ market: 'Crypto F&O', direction: 'LONG', quantity: 1, entry_at: new Date().toISOString().slice(0,16) })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(prof)
      const { data: tr } = await supabase.from('trades').select('*').eq('user_id', session.user.id).order('entry_at', { ascending: false }).limit(100)
      setTrades(tr || [])
      setLoading(false)
      // Fetch VIX data (mock for demo - replace with real NSE API)
      setVixData({ vix: '13.42', fii_net: '-₹1,234 Cr', dii_net: '+₹2,187 Cr' })
    }
    init()
  }, [])

  const today = new Date().toISOString().slice(0,10)
  const todayTrades = trades.filter(t => t.entry_at?.startsWith(today))
  const closedTrades = trades.filter(t => t.pnl !== null && t.pnl !== undefined)
  const todayPnL = todayTrades.reduce((s, t) => s + (t.pnl || 0), 0)
  const totalPnL = closedTrades.reduce((s, t) => s + (t.pnl || 0), 0)
  const wins = closedTrades.filter(t => (t.pnl || 0) > 0)
  const losses = closedTrades.filter(t => (t.pnl || 0) < 0)
  const winRate = closedTrades.length ? Math.round(wins.length / closedTrades.length * 100) : null
  const grossProfit = wins.reduce((s, t) => s + (t.pnl || 0), 0)
  const grossLoss = Math.abs(losses.reduce((s, t) => s + (t.pnl || 0), 0))
  const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : null

  const enabledMarkets = profile?.enabled_markets || MARKETS

  const saveTrade = async () => {
    if (!newTrade.symbol || !newTrade.entry_price) return
    setSaving(true)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return
    let pnl = null
    if (newTrade.exit_price && newTrade.entry_price) {
      const diff = newTrade.direction === 'LONG' ? newTrade.exit_price - newTrade.entry_price : newTrade.entry_price - newTrade.exit_price
      pnl = diff * (newTrade.quantity || 1)
    }
    let rr = null
    if (newTrade.stop_loss && newTrade.take_profit && newTrade.entry_price) {
      const risk = Math.abs(newTrade.entry_price - newTrade.stop_loss)
      const reward = Math.abs(newTrade.take_profit - newTrade.entry_price)
      if (risk > 0) rr = parseFloat((reward / risk).toFixed(2))
    }
    const { data } = await supabase.from('trades').insert({
      user_id: session.user.id, ...newTrade, pnl, rr_ratio: rr,
      entry_at: new Date(newTrade.entry_at || Date.now()).toISOString()
    }).select().single()
    if (data) setTrades(prev => [data, ...prev])
    setShowTradeModal(false)
    setSaving(false)
    setNewTrade({ market: 'Crypto F&O', direction: 'LONG', quantity: 1, entry_at: new Date().toISOString().slice(0,16) })
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0c10', color: '#94a3b8' }}>
      Loading your dashboard...
    </div>
  )

  const h = new Date().getHours()
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <>
      <Head><title>Dashboard — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="dashboard">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>{greeting}, {profile?.full_name?.split(' ')[0]} 👋</h1>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>{new Date().toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})} · {profile?.plan} plan</p>
          </div>
          <button onClick={() => setShowTradeModal(true)} style={{ background: 'linear-gradient(135deg,#00d4aa,#00a87f)', border: 'none', borderRadius: 8, color: '#0a0c10', fontSize: 14, fontWeight: 700, padding: '9px 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            + Log Trade
          </button>
        </div>

        {/* VIX Widget */}
        {profile?.plan !== 'trial' && vixData && (
          <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '12px 20px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 32, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em' }}>📡 Live Market Context</div>
            <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2 }}>India VIX</div>
                <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', color: parseFloat(vixData.vix) > 20 ? '#ff4566' : parseFloat(vixData.vix) > 15 ? '#f59e0b' : '#00d4aa' }}>{vixData.vix}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2 }}>FII Net</div>
                <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', color: vixData.fii_net.startsWith('-') ? '#ff4566' : '#00d4aa' }}>{vixData.fii_net}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2 }}>DII Net</div>
                <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', color: vixData.dii_net.startsWith('-') ? '#ff4566' : '#00d4aa' }}>{vixData.dii_net}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2 }}>Market Hours</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8' }}>NSE: 9:15–3:30 IST</div>
              </div>
            </div>
            <div style={{ marginLeft: 'auto', fontSize: 10, color: '#64748b' }}>Live data · Updated {new Date().toLocaleTimeString('en-IN')}</div>
          </div>
        )}

        {/* KPI Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14, marginBottom: 22 }}>
          {[
            { label: "Today's P&L", value: fmtPnL(todayPnL), sub: `${todayTrades.length} trades`, color: todayPnL >= 0 ? '#00d4aa' : '#ff4566', accent: '#00d4aa' },
            { label: 'Win Rate', value: winRate !== null ? winRate + '%' : '—', sub: `${wins.length}W / ${losses.length}L`, color: '#e2e8f0', accent: '#ff4566' },
            { label: 'Total P&L', value: fmtPnL(totalPnL), sub: 'All markets', color: totalPnL >= 0 ? '#00d4aa' : '#ff4566', accent: '#0099ff' },
            { label: 'Profit Factor', value: profitFactor ? profitFactor + 'x' : '—', sub: 'Gross P / Gross L', color: '#e2e8f0', accent: '#7c3aed' },
            { label: 'Total Trades', value: trades.length.toString(), sub: `${closedTrades.length} closed`, color: '#e2e8f0', accent: '#38bdf8' },
          ].map(s => (
            <div key={s.label} style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '16px 18px', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: s.accent }} />
              <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 7 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Market Cards */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>🗂 Markets at a Glance</h2>
            <a href="/app/settings" style={{ fontSize: 12, color: '#64748b', textDecoration: 'none' }}>Customise →</a>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>
            {enabledMarkets.map(m => {
              const color = MARKET_COLORS[m]
              const icon = MARKET_ICONS[m]
              const mTrades = closedTrades.filter(t => t.market === m)
              const mPnL = mTrades.reduce((s, t) => s + (t.pnl || 0), 0)
              return (
                <a href={`/app/analysis/${m.toLowerCase().replace(/ /g,'-').replace('&','and')}`} key={m}
                  style={{ background: `rgba(${hexToRgb(color)},.06)`, border: `1px solid rgba(${hexToRgb(color)},.2)`, borderRadius: 12, padding: '14px 16px', textDecoration: 'none', transition: 'transform .15s, box-shadow .15s', display: 'block' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 24px rgba(${hexToRgb(color)},.15)` }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none' }}>
                  <div style={{ fontSize: 24, marginBottom: 6 }}>{icon}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.03em' }}>{m}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'JetBrains Mono,monospace', color: mPnL >= 0 ? '#00d4aa' : '#ff4566' }}>{fmtPnL(mPnL)}</div>
                  <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{mTrades.length} trade{mTrades.length !== 1 ? 's' : ''}</div>
                </a>
              )
            })}
          </div>
        </div>

        {/* Recent Trades Table */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>📋 Recent Trades</h2>
            <a href="/app/journal" style={{ fontSize: 12, color: '#64748b', textDecoration: 'none' }}>View all →</a>
          </div>
          <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ background: '#161b26' }}>
                  {['Date','Symbol','Market','Dir','Entry','Exit','P&L','Result'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '9px 12px', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em', borderBottom: '1px solid #232b3e', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {trades.slice(0,8).map(t => {
                    const pnl = t.pnl
                    const color = MARKET_COLORS[t.market]
                    return (
                      <tr key={t.id} style={{ cursor: 'pointer' }} onMouseEnter={e => (e.currentTarget.style.background='#161b26')} onMouseLeave={e => (e.currentTarget.style.background='transparent')}>
                        <td style={{ padding: '10px 12px', fontSize: 12, fontFamily: 'JetBrains Mono,monospace', borderBottom: '1px solid #232b3e', color: '#94a3b8' }}>{t.entry_at?.slice(0,16).replace('T',' ')}</td>
                        <td style={{ padding: '10px 12px', fontSize: 12, fontFamily: 'JetBrains Mono,monospace', borderBottom: '1px solid #232b3e', fontWeight: 700 }}>{t.symbol}</td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid #232b3e' }}><span style={{ background: `rgba(${hexToRgb(color)},.15)`, color, fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4 }}>{t.market}</span></td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid #232b3e' }}><span style={{ background: t.direction==='LONG'?'rgba(0,212,170,.15)':'rgba(255,69,102,.15)', color: t.direction==='LONG'?'#00d4aa':'#ff4566', fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4 }}>{t.direction==='LONG'?'▲ L':'▼ S'}</span></td>
                        <td style={{ padding: '10px 12px', fontSize: 12, fontFamily: 'JetBrains Mono,monospace', borderBottom: '1px solid #232b3e' }}>{t.entry_price}</td>
                        <td style={{ padding: '10px 12px', fontSize: 12, fontFamily: 'JetBrains Mono,monospace', borderBottom: '1px solid #232b3e', color: '#64748b' }}>{t.exit_price || '—'}</td>
                        <td style={{ padding: '10px 12px', fontSize: 12, fontFamily: 'JetBrains Mono,monospace', borderBottom: '1px solid #232b3e', fontWeight: 600, color: pnl === null ? '#64748b' : pnl >= 0 ? '#00d4aa' : '#ff4566' }}>{fmtPnL(pnl)}</td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid #232b3e' }}>
                          {pnl === null ? <span style={{ background:'rgba(56,189,248,.15)',color:'#38bdf8',fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:4 }}>Open</span>
                            : pnl > 0 ? <span style={{ background:'rgba(0,212,170,.15)',color:'#00d4aa',fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:4 }}>Win ✅</span>
                            : <span style={{ background:'rgba(255,69,102,.15)',color:'#ff4566',fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:4 }}>Loss ❌</span>}
                        </td>
                      </tr>
                    )
                  })}
                  {trades.length === 0 && (
                    <tr><td colSpan={8} style={{ padding: 32, textAlign: 'center', color: '#64748b', fontSize: 13 }}>No trades yet — click "+ Log Trade" to add your first one</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Trade Modal */}
        {showTradeModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', backdropFilter: 'blur(4px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 16, width: 700, maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 30px 80px rgba(0,0,0,.6)' }}>
              <div style={{ padding: '18px 22px 15px', borderBottom: '1px solid #232b3e', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: 17, fontWeight: 700 }}>📒 Log New Trade</h2>
                <button onClick={() => setShowTradeModal(false)} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 19, cursor: 'pointer' }}>✕</button>
              </div>
              <div style={{ padding: '18px 22px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  {[
                    { label: 'Symbol', key: 'symbol', type: 'text', placeholder: 'BTC/USDT, NIFTY, RELIANCE' },
                    { label: 'Market', key: 'market', type: 'select', options: MARKETS },
                    { label: 'Direction', key: 'direction', type: 'select', options: ['LONG','SHORT'] },
                    { label: 'Trade Type', key: 'trade_type', type: 'select', options: ['Scalp','Intraday','Swing','Positional'] },
                    { label: 'Entry Price (₹)', key: 'entry_price', type: 'number', placeholder: '0.00' },
                    { label: 'Quantity / Lots', key: 'quantity', type: 'number', placeholder: '1' },
                    { label: 'Stop Loss', key: 'stop_loss', type: 'number', placeholder: '0.00' },
                    { label: 'Take Profit', key: 'take_profit', type: 'number', placeholder: '0.00' },
                    { label: 'Exit Price', key: 'exit_price', type: 'number', placeholder: 'Leave blank if open' },
                    { label: 'Strategy', key: 'strategy', type: 'select', options: ['Breakout','Reversal','Trend Follow','Scalp/Momentum','Support/Resistance','Order Block','VWAP Bounce','EMA Cross','Gap & Go','Other'] },
                    { label: 'Entry Date & Time', key: 'entry_at', type: 'datetime-local', placeholder: '' },
                    { label: 'Exit Date & Time', key: 'exit_at', type: 'datetime-local', placeholder: '' },
                  ].map(field => (
                    <div key={field.key}>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>{field.label}</label>
                      {field.type === 'select' ? (
                        <select value={(newTrade as any)[field.key] || ''} onChange={e => setNewTrade(p => ({ ...p, [field.key]: e.target.value }))}
                          style={{ width: '100%', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '9px 12px', color: '#e2e8f0', fontSize: 13, outline: 'none', appearance: 'none' }}>
                          {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : (
                        <input type={field.type} value={(newTrade as any)[field.key] || ''} onChange={e => setNewTrade(p => ({ ...p, [field.key]: field.type === 'number' ? parseFloat(e.target.value) || undefined : e.target.value }))}
                          placeholder={field.placeholder}
                          style={{ width: '100%', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '9px 12px', color: '#e2e8f0', fontSize: 13, outline: 'none' }} />
                      )}
                    </div>
                  ))}
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>Emotion</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {['😌 Calm','💪 Confident','😰 Anxious','😤 FOMO','🤑 Greedy','😤 Revenge'].map(e => (
                        <button key={e} onClick={() => setNewTrade(p => ({ ...p, emotion: e }))}
                          style={{ flex: 1, padding: '7px 4px', border: `1px solid ${newTrade.emotion === e ? '#00d4aa' : '#232b3e'}`, borderRadius: 8, background: newTrade.emotion === e ? 'rgba(0,212,170,.1)' : '#161b26', cursor: 'pointer', fontSize: 16, textAlign: 'center' }}>
                          {e.split(' ')[0]}<span style={{ display: 'block', fontSize: 9, color: '#64748b' }}>{e.split(' ')[1]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>Notes / Rationale</label>
                    <textarea value={newTrade.notes || ''} onChange={e => setNewTrade(p => ({ ...p, notes: e.target.value }))} placeholder="Why did you take this trade?" rows={3}
                      style={{ width: '100%', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '9px 12px', color: '#e2e8f0', fontSize: 13, outline: 'none', resize: 'vertical' }} />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>Lesson Learned</label>
                    <textarea value={newTrade.lessons || ''} onChange={e => setNewTrade(p => ({ ...p, lessons: e.target.value }))} placeholder="What did this trade teach you?" rows={2}
                      style={{ width: '100%', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, padding: '9px 12px', color: '#e2e8f0', fontSize: 13, outline: 'none', resize: 'vertical' }} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                  <button onClick={() => setShowTradeModal(false)} style={{ flex: 1, padding: 12, background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, color: '#94a3b8', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                  <button onClick={saveTrade} disabled={saving} style={{ flex: 2, padding: 12, background: 'linear-gradient(135deg,#00d4aa,#00a87f)', border: 'none', borderRadius: 8, color: '#0a0c10', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                    {saving ? 'Saving...' : '💾 Save Trade'}
                  </button>
                </div>
              </div>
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
