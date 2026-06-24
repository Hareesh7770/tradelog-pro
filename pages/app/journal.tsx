import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile, Trade } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

const MARKETS = ['All','Crypto F&O','NSE F&O','Intraday Stocks','Swing Stocks','Forex','MCX']
const MARKET_COLORS: Record<string,string> = {'Crypto F&O':'#a78bfa','NSE F&O':'#34d399','Intraday Stocks':'#38bdf8','Swing Stocks':'#fb923c','Forex':'#fbbf24','MCX':'#f472b6'}

function fmtP(v:number|null):string { if(v===null||v===undefined) return '—'; return (v>=0?'+':'')+'₹'+Math.abs(v).toLocaleString('en-IN',{maximumFractionDigits:0}) }
function hexRgb(hex:string):string { try{const h=hex.replace('#','');return `${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)}`}catch{return '0,212,170'} }

export default function Journal() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [trades, setTrades] = useState<Trade[]>([])
  const [loading, setLoading] = useState(true)
  const [market, setMarket] = useState('All')
  const [search, setSearch] = useState('')
  const [result, setResult] = useState('All')
  const [lightbox, setLightbox] = useState<string|null>(null)
  const [editTrade, setEditTrade] = useState<Trade|null>(null)
  const [deleting, setDeleting] = useState<string|null>(null)

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(prof)
      const { data } = await supabase.from('trades').select('*').eq('user_id', session.user.id).order('entry_at',{ascending:false})
      setTrades(data||[]); setLoading(false)
    }
    init()
  }, [])

  const filtered = trades.filter(t => {
    if (market !== 'All' && t.market !== market) return false
    if (result === 'Win' && !(t.pnl && t.pnl > 0)) return false
    if (result === 'Loss' && !(t.pnl && t.pnl < 0)) return false
    if (result === 'Open' && t.pnl !== null) return false
    if (search && !t.symbol.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const totalPnL = filtered.filter(t=>t.pnl!==null).reduce((s,t)=>s+(t.pnl||0),0)
  const wins = filtered.filter(t=>t.pnl!==null&&(t.pnl||0)>0).length
  const losses = filtered.filter(t=>t.pnl!==null&&(t.pnl||0)<0).length

  const deleteTrade = async (id:string) => {
    if (!confirm('Delete this trade?')) return
    setDeleting(id)
    await supabase.from('trades').delete().eq('id',id)
    setTrades(p=>p.filter(t=>t.id!==id))
    setDeleting(null)
  }

  const saveEdit = async () => {
    if (!editTrade?.id) return
    let pnl = editTrade.pnl
    if (editTrade.exit_price && editTrade.entry_price) {
      const diff = editTrade.direction==='LONG' ? editTrade.exit_price-editTrade.entry_price : editTrade.entry_price-editTrade.exit_price
      pnl = parseFloat((diff*(editTrade.quantity||1)).toFixed(2))
    } else pnl = null
    const updated = {...editTrade, pnl}
    await supabase.from('trades').update(updated).eq('id',editTrade.id)
    setTrades(p=>p.map(t=>t.id===editTrade.id?updated:t))
    setEditTrade(null)
  }

  return (
    <>
      <Head><title>Journal — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="journal">
        <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:22,flexWrap:'wrap',gap:12}}>
          <div>
            <h1 style={{fontSize:24,fontWeight:700}}>📒 Trade Journal</h1>
            <p style={{fontSize:13,color:'#64748b',marginTop:3}}>Complete trade history · {trades.length} total trades</p>
          </div>
          <a href="/app/import" style={{background:'#161b26',border:'1px solid #232b3e',borderRadius:8,color:'#94a3b8',fontWeight:600,fontSize:13,padding:'9px 16px',textDecoration:'none',display:'flex',alignItems:'center',gap:6}}>📥 Import CSV</a>
        </div>

        {/* Summary strip */}
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:12,marginBottom:18}}>
          {[
            {label:'Filtered P&L',val:fmtP(totalPnL),color:totalPnL>=0?'#00d4aa':'#ff4566'},
            {label:'Trades',val:filtered.length.toString(),color:'#e2e8f0'},
            {label:'Wins',val:wins.toString(),color:'#00d4aa'},
            {label:'Losses',val:losses.toString(),color:'#ff4566'},
            {label:'Win Rate',val:wins+losses>0?Math.round(wins/(wins+losses)*100)+'%':'—',color:'#e2e8f0'},
          ].map(s=>(
            <div key={s.label} style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:10,padding:'12px 14px'}}>
              <div style={{fontSize:10,color:'#64748b',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:5}}>{s.label}</div>
              <div style={{fontSize:18,fontWeight:700,fontFamily:'JetBrains Mono,monospace',color:s.color}}>{s.val}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{display:'flex',gap:10,marginBottom:18,flexWrap:'wrap'}}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search symbol..." style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:8,padding:'8px 13px',color:'#e2e8f0',fontSize:13,outline:'none',width:180}}/>
          <select value={market} onChange={e=>setMarket(e.target.value)} style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:8,padding:'8px 12px',color:'#e2e8f0',fontSize:13,outline:'none',appearance:'none'}}>
            {MARKETS.map(m=><option key={m}>{m}</option>)}
          </select>
          <select value={result} onChange={e=>setResult(e.target.value)} style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:8,padding:'8px 12px',color:'#e2e8f0',fontSize:13,outline:'none',appearance:'none'}}>
            {['All','Win','Loss','Open'].map(r=><option key={r}>{r}</option>)}
          </select>
        </div>

        {/* Table */}
        <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,overflow:'hidden'}}>
          <div style={{overflowX:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse'}}>
              <thead><tr style={{background:'#161b26'}}>
                {['Date/Time','Symbol','Market','Dir','Entry','SL','TP','Exit','Qty','Hold','P&L','R:R','Emotion','Chart','Actions'].map(h=>(
                  <th key={h} style={{textAlign:'left',padding:'9px 10px',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'.05em',borderBottom:'1px solid #232b3e',whiteSpace:'nowrap'}}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading && <tr><td colSpan={15} style={{padding:32,textAlign:'center',color:'#64748b'}}>Loading trades...</td></tr>}
                {!loading && filtered.length===0 && <tr><td colSpan={15} style={{padding:32,textAlign:'center',color:'#64748b'}}>No trades found — adjust filters or log your first trade</td></tr>}
                {filtered.map(t=>{
                  const color = MARKET_COLORS[t.market]||'#94a3b8'
                  const holdMs = t.exit_at&&t.entry_at ? new Date(t.exit_at).getTime()-new Date(t.entry_at).getTime() : null
                  const hold = holdMs ? holdMs<3600000 ? Math.round(holdMs/60000)+'m' : holdMs<86400000 ? Math.round(holdMs/3600000)+'h' : Math.round(holdMs/86400000)+'d' : '—'
                  return (
                    <tr key={t.id} style={{transition:'background .1s'}} onMouseEnter={e=>(e.currentTarget.style.background='#161b26')} onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                      <td style={{padding:'9px 10px',fontSize:11,fontFamily:'JetBrains Mono,monospace',borderBottom:'1px solid #232b3e',color:'#94a3b8',whiteSpace:'nowrap'}}>{t.entry_at?.slice(0,16).replace('T',' ')}</td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:12,borderBottom:'1px solid #232b3e',fontWeight:700}}>{t.symbol}</td>
                      <td style={{padding:'9px 10px',borderBottom:'1px solid #232b3e'}}><span style={{background:`rgba(${hexRgb(color)},.15)`,color,fontSize:10,fontWeight:700,padding:'2px 6px',borderRadius:4,whiteSpace:'nowrap'}}>{t.market?.split(' ')[0]}</span></td>
                      <td style={{padding:'9px 10px',borderBottom:'1px solid #232b3e'}}><span style={{background:t.direction==='LONG'?'rgba(0,212,170,.15)':'rgba(255,69,102,.15)',color:t.direction==='LONG'?'#00d4aa':'#ff4566',fontSize:10,fontWeight:700,padding:'2px 6px',borderRadius:4}}>{t.direction==='LONG'?'▲':'▼'}</span></td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:12,borderBottom:'1px solid #232b3e'}}>{t.entry_price}</td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:11,borderBottom:'1px solid #232b3e',color:'#ff4566'}}>{t.stop_loss||'—'}</td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:11,borderBottom:'1px solid #232b3e',color:'#00d4aa'}}>{t.take_profit||'—'}</td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:12,borderBottom:'1px solid #232b3e',color:'#94a3b8'}}>{t.exit_price||'—'}</td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:12,borderBottom:'1px solid #232b3e'}}>{t.quantity}</td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:11,borderBottom:'1px solid #232b3e',color:'#64748b'}}>{hold}</td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:12,borderBottom:'1px solid #232b3e',fontWeight:600,color:t.pnl===null?'#64748b':t.pnl>=0?'#00d4aa':'#ff4566'}}>{fmtP(t.pnl??null)}</td>
                      <td style={{padding:'9px 10px',fontFamily:'JetBrains Mono,monospace',fontSize:11,borderBottom:'1px solid #232b3e',color:'#94a3b8'}}>{t.rr_ratio?'1:'+t.rr_ratio:'—'}</td>
                      <td style={{padding:'9px 10px',fontSize:13,borderBottom:'1px solid #232b3e'}}>{t.emotion?.split(' ')[0]||'—'}</td>
                      <td style={{padding:'9px 10px',borderBottom:'1px solid #232b3e'}}>
                        {t.screenshots&&t.screenshots[0]
                          ? <img src={t.screenshots[0]} onClick={()=>setLightbox(t.screenshots![0])} style={{width:32,height:32,objectFit:'cover',borderRadius:4,border:'1px solid #232b3e',cursor:'pointer'}}/>
                          : <span style={{fontSize:13,color:'#2d3a52'}}>📷</span>}
                      </td>
                      <td style={{padding:'9px 10px',borderBottom:'1px solid #232b3e',whiteSpace:'nowrap'}}>
                        <button onClick={()=>setEditTrade(t)} style={{background:'none',border:'none',color:'#64748b',cursor:'pointer',fontSize:13,padding:'0 4px'}} title="Edit">✏️</button>
                        <button onClick={()=>deleteTrade(t.id!)} disabled={deleting===t.id} style={{background:'none',border:'none',color:'#64748b',cursor:'pointer',fontSize:13,padding:'0 4px'}} title="Delete">🗑</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Lightbox */}
        {lightbox && (
          <div onClick={()=>setLightbox(null)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.9)',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center'}}>
            <button onClick={()=>setLightbox(null)} style={{position:'absolute',top:20,right:24,background:'none',border:'none',color:'#fff',fontSize:26,cursor:'pointer'}}>✕</button>
            <img src={lightbox} style={{maxWidth:'90vw',maxHeight:'85vh',borderRadius:8}}/>
          </div>
        )}

        {/* Edit modal */}
        {editTrade && (
          <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.75)',backdropFilter:'blur(4px)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
            <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:14,width:600,maxWidth:'100%',maxHeight:'85vh',overflowY:'auto',boxShadow:'0 30px 80px rgba(0,0,0,.6)'}}>
              <div style={{padding:'16px 20px 14px',borderBottom:'1px solid #232b3e',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <h2 style={{fontSize:16,fontWeight:700}}>✏️ Edit Trade — {editTrade.symbol}</h2>
                <button onClick={()=>setEditTrade(null)} style={{background:'none',border:'none',color:'#64748b',fontSize:18,cursor:'pointer'}}>✕</button>
              </div>
              <div style={{padding:'16px 20px'}}>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                  {[
                    {label:'Exit Price',key:'exit_price',type:'number'},
                    {label:'Quantity',key:'quantity',type:'number'},
                    {label:'Stop Loss',key:'stop_loss',type:'number'},
                    {label:'Take Profit',key:'take_profit',type:'number'},
                  ].map(f=>(
                    <div key={f.key}>
                      <label style={{display:'block',fontSize:11,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:5}}>{f.label}</label>
                      <input type={f.type} value={(editTrade as any)[f.key]||''} onChange={e=>setEditTrade(p=>p?({...p,[f.key]:parseFloat(e.target.value)||undefined}):null)}
                        style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'9px 12px',color:'#e2e8f0',fontSize:13,outline:'none'}}/>
                    </div>
                  ))}
                  <div style={{gridColumn:'span 2'}}>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:5}}>Notes</label>
                    <textarea value={editTrade.notes||''} onChange={e=>setEditTrade(p=>p?({...p,notes:e.target.value}):null)} rows={3}
                      style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'9px 12px',color:'#e2e8f0',fontSize:13,outline:'none',resize:'vertical'}}/>
                  </div>
                  <div style={{gridColumn:'span 2'}}>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:5}}>Lesson Learned</label>
                    <textarea value={editTrade.lessons||''} onChange={e=>setEditTrade(p=>p?({...p,lessons:e.target.value}):null)} rows={2}
                      style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'9px 12px',color:'#e2e8f0',fontSize:13,outline:'none',resize:'vertical'}}/>
                  </div>
                </div>
                <div style={{display:'flex',gap:10,marginTop:14}}>
                  <button onClick={()=>setEditTrade(null)} style={{flex:1,padding:'10px',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,color:'#94a3b8',fontWeight:600,fontSize:13,cursor:'pointer'}}>Cancel</button>
                  <button onClick={saveEdit} style={{flex:2,padding:'10px',background:'linear-gradient(135deg,#00d4aa,#00a87f)',border:'none',borderRadius:8,color:'#0a0c10',fontWeight:700,fontSize:13,cursor:'pointer'}}>💾 Save Changes</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </AppLayout>
    </>
  )
}
