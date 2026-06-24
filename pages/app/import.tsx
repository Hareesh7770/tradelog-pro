import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile } from '../../lib/supabase'
import { parseZerodhaCSV, parseUpstoxCSV, parseAngelOneCSV, detectBroker } from '../../lib/brokerImport'
import AppLayout from '../../components/AppLayout'

export default function ImportPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [broker, setBroker] = useState<string>('auto')
  const [parsedTrades, setParsedTrades] = useState<any[]>([])
  const [importing, setImporting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [step, setStep] = useState<'upload'|'review'|'done'>('upload')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(data)
    }
    init()
  }, [])

  const processFile = async (file: File) => {
    setError('')
    try {
      const text = await file.text()
      const detected = broker === 'auto' ? detectBroker(text) : broker
      let trades: any[] = []
      if (detected === 'zerodha') trades = parseZerodhaCSV(text, '')
      else if (detected === 'upstox') trades = parseUpstoxCSV(text, '')
      else if (detected === 'angelone') trades = parseAngelOneCSV(text, '')
      else trades = parseZerodhaCSV(text, '') // fallback
      if (trades.length === 0) { setError('No trades found. Check your CSV format.'); return }
      setParsedTrades(trades)
      setStep('review')
    } catch (e: any) { setError(e.message || 'Failed to parse CSV') }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }

  const importTrades = async () => {
    setImporting(true)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return
    const toInsert = parsedTrades.map(t => ({ ...t, user_id: session.user.id }))
    const CHUNK = 50
    for (let i = 0; i < toInsert.length; i += CHUNK) {
      await supabase.from('trades').insert(toInsert.slice(i, i + CHUNK))
    }
    setImporting(false); setStep('done')
  }

  return (
    <>
      <Head><title>Import Trades — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="import">
        <div style={{ maxWidth: 800 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>📥 Import Trades</h1>
          <p style={{ fontSize: 13, color: '#64748b', marginBottom: 28 }}>Auto-import from Zerodha Kite, Upstox, or AngelOne tradebook CSV</p>

          {step === 'upload' && (
            <>
              {/* Broker selector */}
              <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '20px 22px', marginBottom: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>1. Select your broker (or let us auto-detect)</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {[['auto','🔍 Auto Detect'],['zerodha','🟡 Zerodha / Kite'],['upstox','🟣 Upstox'],['angelone','🔴 AngelOne']].map(([val, label]) => (
                    <button key={val} onClick={() => setBroker(val as string)}
                      style={{ padding: '9px 16px', border: `1px solid ${broker === val ? '#00d4aa' : '#232b3e'}`, borderRadius: 8, background: broker === val ? 'rgba(0,212,170,.1)' : '#161b26', color: broker === val ? '#00d4aa' : '#94a3b8', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* How to export */}
              <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, padding: '20px 22px', marginBottom: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>2. How to export your tradebook</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  {[
                    { broker: '🟡 Zerodha', steps: ['Login to Kite', 'Go to Console → Reports', 'Download "Tradebook" CSV', 'Select date range', 'Upload here'] },
                    { broker: '🟣 Upstox', steps: ['Login to Upstox', 'Go to Reports → Trade History', 'Export as CSV', 'Select date range', 'Upload here'] },
                    { broker: '🔴 AngelOne', steps: ['Login to AngelOne', 'Go to Reports → Trade Book', 'Click Download CSV', 'Select date range', 'Upload here'] },
                  ].map(b => (
                    <div key={b.broker} style={{ background: '#161b26', borderRadius: 8, padding: '14px 16px' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>{b.broker}</div>
                      {b.steps.map((s, i) => (
                        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, fontSize: 12, color: '#94a3b8', alignItems: 'flex-start' }}>
                          <span style={{ width: 16, height: 16, background: '#232b3e', borderRadius: '50%', fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#00d4aa', fontWeight: 700 }}>{i+1}</span>
                          {s}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Drop zone */}
              <div onDragOver={e => { e.preventDefault(); setDragOver(true) }} onDragLeave={() => setDragOver(false)} onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                style={{ border: `2px dashed ${dragOver ? '#00d4aa' : '#232b3e'}`, borderRadius: 12, padding: 48, textAlign: 'center', cursor: 'pointer', transition: 'all .2s', background: dragOver ? 'rgba(0,212,170,.04)' : 'transparent' }}>
                <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} style={{ display: 'none' }} />
                <div style={{ fontSize: 40, marginBottom: 12 }}>📂</div>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Drop your CSV here or click to browse</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>Supports Zerodha, Upstox, and AngelOne tradebook formats</div>
              </div>
              {error && <div style={{ marginTop: 14, background: 'rgba(255,69,102,.1)', border: '1px solid rgba(255,69,102,.3)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ff4566' }}>{error}</div>}
            </>
          )}

          {step === 'review' && (
            <>
              <div style={{ background: 'rgba(0,212,170,.08)', border: '1px solid rgba(0,212,170,.3)', borderRadius: 12, padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 24 }}>✅</span>
                <div>
                  <div style={{ fontWeight: 700, color: '#00d4aa' }}>{parsedTrades.length} trades parsed successfully</div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Review the trades below, then click Import to add them to your journal</div>
                </div>
              </div>
              <div style={{ background: '#10141c', border: '1px solid #232b3e', borderRadius: 12, overflow: 'hidden', marginBottom: 18 }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr style={{ background: '#161b26' }}>
                      {['Symbol','Market','Direction','Entry Price','Qty','Broker','Date'].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '9px 12px', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', borderBottom: '1px solid #232b3e', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {parsedTrades.slice(0,20).map((t, i) => (
                        <tr key={i}>
                          <td style={{ padding: '9px 12px', fontFamily: 'JetBrains Mono,monospace', fontSize: 12, borderBottom: '1px solid #232b3e', fontWeight: 700 }}>{t.symbol}</td>
                          <td style={{ padding: '9px 12px', fontSize: 12, borderBottom: '1px solid #232b3e' }}>{t.market}</td>
                          <td style={{ padding: '9px 12px', borderBottom: '1px solid #232b3e' }}>
                            <span style={{ background: t.direction==='LONG'?'rgba(0,212,170,.15)':'rgba(255,69,102,.15)', color: t.direction==='LONG'?'#00d4aa':'#ff4566', fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4 }}>{t.direction}</span>
                          </td>
                          <td style={{ padding: '9px 12px', fontFamily: 'JetBrains Mono,monospace', fontSize: 12, borderBottom: '1px solid #232b3e' }}>₹{t.entry_price}</td>
                          <td style={{ padding: '9px 12px', fontFamily: 'JetBrains Mono,monospace', fontSize: 12, borderBottom: '1px solid #232b3e' }}>{t.quantity}</td>
                          <td style={{ padding: '9px 12px', fontSize: 12, borderBottom: '1px solid #232b3e', color: '#64748b' }}>{t.broker}</td>
                          <td style={{ padding: '9px 12px', fontFamily: 'JetBrains Mono,monospace', fontSize: 11, borderBottom: '1px solid #232b3e', color: '#64748b' }}>{t.entry_at?.slice(0,10)}</td>
                        </tr>
                      ))}
                      {parsedTrades.length > 20 && <tr><td colSpan={7} style={{ padding: '10px 12px', textAlign: 'center', fontSize: 12, color: '#64748b' }}>... and {parsedTrades.length - 20} more trades</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => { setStep('upload'); setParsedTrades([]) }} style={{ padding: '10px 20px', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, color: '#94a3b8', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>← Back</button>
                <button onClick={importTrades} disabled={importing} style={{ flex: 1, padding: '10px 20px', background: 'linear-gradient(135deg,#00d4aa,#00a87f)', border: 'none', borderRadius: 8, color: '#0a0c10', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                  {importing ? `Importing ${parsedTrades.length} trades...` : `✅ Import ${parsedTrades.length} Trades`}
                </button>
              </div>
            </>
          )}

          {step === 'done' && (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <div style={{ fontSize: 56, marginBottom: 20 }}>🎉</div>
              <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8, color: '#00d4aa' }}>{parsedTrades.length} trades imported!</h2>
              <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 32 }}>Your trades are now in your journal. Go to Analytics to see your performance breakdown.</p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <a href="/app/journal" style={{ padding: '11px 22px', background: '#161b26', border: '1px solid #232b3e', borderRadius: 8, color: '#e2e8f0', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>View Journal</a>
                <a href="/app/analysis" style={{ padding: '11px 22px', background: 'linear-gradient(135deg,#00d4aa,#00a87f)', borderRadius: 8, color: '#0a0c10', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>View Analytics →</a>
              </div>
            </div>
          )}
        </div>
      </AppLayout>
    </>
  )
}
