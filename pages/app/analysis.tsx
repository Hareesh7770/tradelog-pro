import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile, Trade } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

const ALL_MARKETS = ['Crypto F&O','NSE F&O','Intraday Stocks','Swing Stocks','Forex','MCX']
const MARKET_META:Record<string,{color:string,icon:string,cls:string}> = {
  'Crypto F&O':{color:'#a78bfa',icon:'₿',cls:'crypto'},
  'NSE F&O':{color:'#34d399',icon:'🏛',cls:'nsefo'},
  'Intraday Stocks':{color:'#38bdf8',icon:'⚡',cls:'intraday'},
  'Swing Stocks':{color:'#fb923c',icon:'🌊',cls:'swing'},
  'Forex':{color:'#fbbf24',icon:'💱',cls:'forex'},
  'MCX':{color:'#f472b6',icon:'🛢',cls:'mcx'},
}

function fmtP(v:number|null):string{if(v===null||v===undefined)return'—';return(v>=0?'+':'')+'₹'+Math.abs(v).toLocaleString('en-IN',{maximumFractionDigits:0})}
function hexRgb(hex:string):string{try{const h=hex.replace('#','');return`${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)}`}catch{return'0,212,170'}}

function calcStats(arr:Trade[]) {
  const cl=arr.filter(t=>t.pnl!==null&&t.pnl!==undefined)
  const wins=cl.filter(t=>(t.pnl||0)>0), losses=cl.filter(t=>(t.pnl||0)<0)
  const gp=wins.reduce((s,t)=>s+(t.pnl||0),0), gl=Math.abs(losses.reduce((s,t)=>s+(t.pnl||0),0))
  const totalPnL=cl.reduce((s,t)=>s+(t.pnl||0),0)
  const wr=cl.length?Math.round(wins.length/cl.length*100):null
  const pf=gl>0?+(gp/gl).toFixed(2):null
  const avgW=wins.length?+(gp/wins.length).toFixed(0):0
  const avgL=losses.length?+(gl/losses.length).toFixed(0):0
  let peak=0,dd=0,cum=0;[...cl].reverse().forEach(t=>{cum+=(t.pnl||0);if(cum>peak)peak=cum;const d=peak-cum;if(d>dd)dd=d})
  const avgRR=cl.filter(t=>t.rr_ratio).reduce((s,t,_,a)=>s+(t.rr_ratio||0)/a.length,0)
  return{cl,wins,losses,totalPnL,wr,pf,avgW,avgL,dd:+dd.toFixed(0),avgRR:avgRR?+avgRR.toFixed(1):null,gp,gl}
}

function MiniBarChart({trades,days=10}:{trades:Trade[],days?:number}){
  const bars=[]; const labels=[]
  for(let i=days-1;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i)
    const ds=d.toISOString().slice(0,10)
    const v=trades.filter(t=>t.pnl!==null&&t.entry_at?.startsWith(ds)).reduce((s,t)=>s+(t.pnl||0),0)
    bars.push(v);labels.push(d.toLocaleDateString('en-IN',{weekday:'short'}))
  }
  const mx=Math.max(...bars.map(Math.abs),1)
  return(
    <div>
      <div style={{display:'flex',alignItems:'flex-end',gap:3,height:60}}>
        {bars.map((v,i)=><div key={i} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center'}}>
          <div style={{width:'100%',height:Math.max(3,Math.abs(v)/mx*56)+'px',background:v>=0?'#00d4aa':'#ff4566',borderRadius:'3px 3px 0 0'}}/>
        </div>)}
      </div>
      <div style={{display:'flex',gap:3,marginTop:3}}>{labels.map((l,i)=><div key={i} style={{flex:1,textAlign:'center',fontSize:9,color:'#64748b'}}>{l}</div>)}</div>
    </div>
  )
}

function EquityCurve({trades}:{trades:Trade[]}){
  const cl=[...trades.filter(t=>t.pnl!==null)].reverse()
  if(cl.length<2) return <div style={{height:80,display:'flex',alignItems:'center',justifyContent:'center',color:'#64748b',fontSize:12}}>Need more trades</div>
  let cum=0;const pts=cl.map((t,i)=>{cum+=(t.pnl||0);return{x:i,y:cum}})
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y)
  const minY=Math.min(...ys),maxY=Math.max(...ys),rangeY=maxY-minY||1
  const toSvg=(x:number,y:number)=>`${(x/(pts.length-1)*298+1).toFixed(1)},${(78-(y-minY)/rangeY*70+1).toFixed(1)}`
  const path='M '+pts.map(p=>toSvg(p.x,p.y)).join(' L ')
  const fill=path+` L ${toSvg(pts.length-1,minY)} L ${toSvg(0,minY)} Z`
  const c=cum>=0?'#00d4aa':'#ff4566'
  return(
    <svg viewBox="0 0 300 90" preserveAspectRatio="none" style={{width:'100%',height:90}}>
      <defs><linearGradient id="eqg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity=".25"/><stop offset="100%" stopColor={c} stopOpacity=".02"/></linearGradient></defs>
      <path d={fill} fill="url(#eqg)"/>
      <path d={path} fill="none" stroke={c} strokeWidth="1.5"/>
    </svg>
  )
}

function BreakdownList({items,limit=5}:{items:[string,number|{pnl:number,n:number,w?:number}][],limit?:number}){
  if(!items.length) return <div style={{fontSize:12,color:'#64748b'}}>No data yet</div>
  return<>{items.slice(0,limit).map(([k,v])=>{
    const pnl=typeof v==='object'?v.pnl:v
    const sub=typeof v==='object'&&v.n?` (${v.n}${v.w!==undefined?' · '+Math.round(v.w/v.n*100)+'%WR':''})`:''
    return<div key={k} style={{display:'flex',justifyContent:'space-between',padding:'7px 0',borderBottom:'1px solid #232b3e',fontSize:12}}>
      <span style={{color:'#94a3b8'}}>{k}</span>
      <span style={{fontFamily:'JetBrains Mono,monospace',fontWeight:600,color:pnl>=0?'#00d4aa':'#ff4566'}}>{typeof v==='number'?v+'%WR':fmtP(pnl)}{sub}</span>
    </div>
  })}</>
}

function MarketPanel({trades,market}:{trades:Trade[],market:string}){
  const meta=MARKET_META[market]
  const mTrades=trades.filter(t=>t.market===market)
  const s=calcStats(mTrades)
  const symMap:Record<string,{pnl:number,n:number}>={};s.cl.forEach(t=>{const k=t.symbol;if(!symMap[k])symMap[k]={pnl:0,n:0};symMap[k].pnl+=(t.pnl||0);symMap[k].n++})
  const symEntries=Object.entries(symMap).sort((a,b)=>b[1].pnl-a[1].pnl)
  const hours:Record<string,{pnl:number,n:number}>={};s.cl.forEach(t=>{const h=parseInt(t.entry_at?.split('T')[1]||'0');const k=h+':00';if(!hours[k])hours[k]={pnl:0,n:0};hours[k].pnl+=(t.pnl||0);hours[k].n++})
  const emo:Record<string,{w:number,l:number}>={};s.cl.forEach(t=>{if(t.emotion){if(!emo[t.emotion])emo[t.emotion]={w:0,l:0};(t.pnl||0)>0?emo[t.emotion].w++:emo[t.emotion].l++}})
  const strat:Record<string,{w:number,l:number,n:number}>={};s.cl.forEach(t=>{const k=t.strategy||'Other';if(!strat[k])strat[k]={w:0,l:0,n:0};strat[k].n++;(t.pnl||0)>0?strat[k].w++:strat[k].l++})

  return(
    <div>
      {/* Market banner */}
      <div style={{background:`rgba(${hexRgb(meta.color)},.07)`,border:`1px solid rgba(${hexRgb(meta.color)},.25)`,borderRadius:12,padding:'16px 20px',marginBottom:20,display:'flex',alignItems:'center',gap:14}}>
        <span style={{fontSize:32}}>{meta.icon}</span>
        <div>
          <div style={{fontSize:18,fontWeight:800,color:meta.color}}>{market}</div>
          <div style={{fontSize:12,color:'#64748b',marginTop:2}}>{mTrades.length} total trades · {s.cl.length} closed · {mTrades.length-s.cl.length} open</div>
        </div>
      </div>
      {/* KPIs */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:12,marginBottom:18}}>
        {[
          {label:'Total P&L',val:fmtP(s.totalPnL),color:s.totalPnL>=0?'#00d4aa':'#ff4566'},
          {label:'Win Rate',val:s.wr!==null?s.wr+'%':'—',color:'#e2e8f0'},
          {label:'Profit Factor',val:s.pf!==null?s.pf+'x':'—',color:'#e2e8f0'},
          {label:'Avg Win',val:s.avgW?'+₹'+s.avgW.toLocaleString('en-IN'):'—',color:'#00d4aa'},
          {label:'Avg Loss',val:s.avgL?'-₹'+s.avgL.toLocaleString('en-IN'):'—',color:'#ff4566'},
          {label:'Max Drawdown',val:s.dd?'-₹'+s.dd.toLocaleString('en-IN'):'—',color:'#ff4566'},
        ].map(k=>(
          <div key={k.label} style={{background:'#10141c',border:`1px solid rgba(${hexRgb(meta.color)},.2)`,borderRadius:10,padding:'13px 14px',position:'relative',overflow:'hidden'}}>
            <div style={{position:'absolute',top:0,left:0,right:0,height:2,background:meta.color}}/>
            <div style={{fontSize:10,color:'#64748b',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:6}}>{k.label}</div>
            <div style={{fontSize:18,fontWeight:700,fontFamily:'JetBrains Mono,monospace',color:k.color}}>{k.val}</div>
          </div>
        ))}
      </div>
      {/* Charts row */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:14}}>
        <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:12}}>📅 P&L Last 10 Days</div>
          <MiniBarChart trades={mTrades} days={10}/>
        </div>
        <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:8}}>📈 Equity Curve</div>
          <EquityCurve trades={mTrades}/>
        </div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:14,marginBottom:14}}>
        <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>🏷 Best Symbols</div>
          <BreakdownList items={symEntries.slice(0,5).map(([k,v])=>[k,v])}/>
        </div>
        <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>⏰ Best Hours (IST)</div>
          <BreakdownList items={Object.entries(hours).sort((a,b)=>b[1].pnl-a[1].pnl).slice(0,5).map(([k,v])=>[k+' IST',v])}/>
        </div>
        <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>🎯 Strategy Win Rates</div>
          <BreakdownList items={Object.entries(strat).sort((a,b)=>b[1].n-a[1].n).map(([k,v])=>[k,Math.round(v.w/v.n*100)])}/>
        </div>
      </div>
      <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
        <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>😌 Emotion vs Result</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:10}}>
          {Object.entries(emo).map(([e,v])=>(
            <div key={e} style={{background:'#161b26',borderRadius:8,padding:'10px 12px'}}>
              <div style={{fontSize:16,marginBottom:4}}>{e.split(' ')[0]}</div>
              <div style={{fontSize:11,color:'#94a3b8'}}>{e.split(' ').slice(1).join(' ')}</div>
              <div style={{fontSize:13,fontWeight:700,marginTop:6}}><span style={{color:'#00d4aa'}}>{v.w}W</span> / <span style={{color:'#ff4566'}}>{v.l}L</span></div>
              <div style={{fontSize:10,color:'#64748b'}}>{v.w+v.l>0?Math.round(v.w/(v.w+v.l)*100)+'% WR':''}</div>
            </div>
          ))}
          {!Object.keys(emo).length&&<div style={{fontSize:12,color:'#64748b'}}>Log emotions with trades to see patterns</div>}
        </div>
      </div>
    </div>
  )
}

export default function Analysis() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [trades, setTrades] = useState<Trade[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('total')

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      const [{ data: prof },{ data: tr }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', session.user.id).single(),
        supabase.from('trades').select('*').eq('user_id', session.user.id).order('entry_at',{ascending:false})
      ])
      setProfile(prof); setTrades(tr||[]); setLoading(false)
    }
    init()
  }, [])

  const enabledMarkets = (profile?.enabled_markets || ALL_MARKETS) as string[]
  const s = calcStats(trades)
  const mktMap:Record<string,{pnl:number,n:number}>={}
  enabledMarkets.forEach(m=>{const mt=trades.filter(t=>t.market===m&&t.pnl!==null);mktMap[m]={pnl:mt.reduce((s,t)=>s+(t.pnl||0),0),n:mt.length}})
  const emo:Record<string,{w:number,l:number}>={};s.cl.forEach(t=>{if(t.emotion){if(!emo[t.emotion])emo[t.emotion]={w:0,l:0};(t.pnl||0)>0?emo[t.emotion].w++:emo[t.emotion].l++}})
  const strat:Record<string,{w:number,l:number,n:number}>={};s.cl.forEach(t=>{const k=t.strategy||'Other';if(!strat[k])strat[k]={w:0,l:0,n:0};strat[k].n++;(t.pnl||0)>0?strat[k].w++:strat[k].l++})

  const tabs = [
    {key:'total',label:'🌐 Total Overview'},
    ...enabledMarkets.map(m=>({key:m,label:MARKET_META[m]?.icon+' '+m}))
  ]

  return (
    <>
      <Head><title>Analysis — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="analysis">
        <h1 style={{fontSize:24,fontWeight:700,marginBottom:6}}>📊 Performance Analysis</h1>
        <p style={{fontSize:13,color:'#64748b',marginBottom:22}}>Total overview + per-market deep dive</p>

        {/* Tab bar */}
        <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:24}}>
          {tabs.map(t=>(
            <button key={t.key} onClick={()=>setActiveTab(t.key)}
              style={{padding:'7px 14px',border:`1px solid ${activeTab===t.key?(MARKET_META[t.key]?.color||'rgba(0,212,170,.5)'):'#232b3e'}`,borderRadius:8,background:activeTab===t.key?`rgba(${hexRgb(MARKET_META[t.key]?.color||'#00d4aa')},.08)`:'#161b26',color:activeTab===t.key?(MARKET_META[t.key]?.color||'#00d4aa'):'#64748b',fontSize:12,fontWeight:600,cursor:'pointer',whiteSpace:'nowrap'}}>
              {t.label}
            </button>
          ))}
        </div>

        {loading && <div style={{color:'#64748b',fontSize:13}}>Loading analytics...</div>}

        {/* TOTAL PANEL */}
        {!loading && activeTab==='total' && (
          <div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12,marginBottom:18}}>
              {[
                {label:'Total P&L',val:fmtP(s.totalPnL),color:s.totalPnL>=0?'#00d4aa':'#ff4566',accent:'#00d4aa'},
                {label:'Win Rate',val:s.wr!==null?s.wr+'%':'—',color:'#e2e8f0',accent:'#ff4566'},
                {label:'Profit Factor',val:s.pf!==null?s.pf+'x':'—',color:'#e2e8f0',accent:'#0099ff'},
                {label:'Max Drawdown',val:s.dd?'-₹'+s.dd.toLocaleString('en-IN'):'₹0',color:'#ff4566',accent:'#ff4566'},
                {label:'Avg Win',val:s.avgW?'+₹'+s.avgW.toLocaleString('en-IN'):'—',color:'#00d4aa',accent:'#7c3aed'},
                {label:'Avg R:R',val:s.avgRR?'1:'+s.avgRR:'—',color:'#e2e8f0',accent:'#38bdf8'},
              ].map(k=>(
                <div key={k.label} style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:10,padding:'13px 14px',position:'relative',overflow:'hidden'}}>
                  <div style={{position:'absolute',top:0,left:0,right:0,height:2,background:k.accent}}/>
                  <div style={{fontSize:10,color:'#64748b',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:6}}>{k.label}</div>
                  <div style={{fontSize:18,fontWeight:700,fontFamily:'JetBrains Mono,monospace',color:k.color}}>{k.val}</div>
                  <div style={{fontSize:10,color:'#64748b',marginTop:2}}>{k.label==='Win Rate'?s.wins.length+'W / '+s.losses.length+'L':k.label==='Total P&L'?s.cl.length+' closed trades':''}</div>
                </div>
              ))}
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:14}}>
              <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
                <div style={{fontSize:13,fontWeight:700,marginBottom:12}}>📅 P&L Last 14 Days</div>
                <MiniBarChart trades={trades} days={14}/>
              </div>
              <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
                <div style={{fontSize:13,fontWeight:700,marginBottom:8}}>📈 Equity Curve — All Markets</div>
                <EquityCurve trades={trades}/>
              </div>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:14}}>
              <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
                <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>🏷 Market P&L Breakdown</div>
                <BreakdownList items={Object.entries(mktMap).sort((a,b)=>b[1].pnl-a[1].pnl)}/>
              </div>
              <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
                <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>🎯 Strategy Win Rates</div>
                <BreakdownList items={Object.entries(strat).sort((a,b)=>b[1].n-a[1].n).map(([k,v])=>[k,Math.round(v.w/v.n*100)])}/>
              </div>
              <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
                <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>😌 Emotion vs Result</div>
                {Object.keys(emo).length
                  ? Object.entries(emo).map(([e,v])=>(
                    <div key={e} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid #232b3e',fontSize:12}}>
                      <span style={{color:'#94a3b8'}}>{e}</span>
                      <span style={{fontFamily:'JetBrains Mono,monospace'}}><span style={{color:'#00d4aa'}}>{v.w}W</span>/<span style={{color:'#ff4566'}}>{v.l}L</span></span>
                    </div>
                  ))
                  : <div style={{fontSize:12,color:'#64748b'}}>Log emotions to see patterns</div>}
              </div>
            </div>
          </div>
        )}

        {/* PER-MARKET PANELS */}
        {!loading && activeTab!=='total' && enabledMarkets.includes(activeTab) && (
          <MarketPanel trades={trades} market={activeTab}/>
        )}
      </AppLayout>
    </>
  )
}
