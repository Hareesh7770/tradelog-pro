import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

const CHECKLISTS:{[k:string]:{id:string,l:string}[]} = {
  mental:[
    {id:'m1',l:'I have slept at least 6 hours and feel rested'},
    {id:'m2',l:'I am NOT trading from boredom, frustration, or pressure'},
    {id:'m3',l:'I have accepted that I may lose this trade'},
    {id:'m4',l:'I am NOT in revenge-trading mode from a prior loss'},
  ],
  market:[
    {id:'mk1',l:'I have checked news/events relevant to my market today'},
    {id:'mk2',l:'No major event in next 2 hours (FOMC, NFP, RBI, earnings)'},
    {id:'mk3',l:'I know the overall market trend (bull/bear/sideways)'},
    {id:'mk4',l:'Key support & resistance levels are identified on chart'},
  ],
  risk:[
    {id:'r1',l:'Position size is ≤ 2% of total capital'},
    {id:'r2',l:'Stop loss is placed BEFORE I enter'},
    {id:'r3',l:'Risk:Reward is at least 1:2'},
    {id:'r4',l:'I have fewer than 2 open trades right now'},
    {id:'r5',l:'Daily loss limit has NOT been hit today'},
  ],
  tech:[
    {id:'t1',l:'Trade aligns with Higher Timeframe (1H or 4H) trend'},
    {id:'t2',l:'Clear entry signal / candle pattern is visible'},
    {id:'t3',l:'Volume confirms the move'},
    {id:'t4',l:'No major supply/demand zone blocking the path'},
  ],
  entry:[
    {id:'e1',l:'Setup matches one of my defined strategies'},
    {id:'e2',l:'I waited for confirmation — NOT a premature entry'},
    {id:'e3',l:'Entry is near a key level (NOT mid-range)'},
    {id:'e4',l:'FOMO check passed — move has NOT already run away'},
  ],
  post:[
    {id:'p1',l:'I will log this trade immediately after closing'},
    {id:'p2',l:'Chart screenshot will be attached to this trade'},
    {id:'p3',l:'Emotion and lesson will be recorded honestly'},
    {id:'p4',l:'I will review this trade during Sunday weekly review'},
  ],
}

const SECTION_META:{[k:string]:{label:string,icon:string,color:string}} = {
  mental:{label:'Mental & Mindset',icon:'🧠',color:'#a78bfa'},
  market:{label:'Market Context',icon:'📰',color:'#38bdf8'},
  risk:{label:'Risk Management',icon:'💰',color:'#ff4566'},
  tech:{label:'Technical Setup',icon:'📊',color:'#34d399'},
  entry:{label:'Entry Criteria',icon:'🎯',color:'#fb923c'},
  post:{label:'Post-Trade Admin',icon:'📋',color:'#fbbf24'},
}

export default function Checklist() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [state, setState] = useState<Record<string,boolean>>({})
  const [saving, setSaving] = useState(false)
  const [userId, setUserId] = useState<string|null>(null)

  const allItems = Object.values(CHECKLISTS).flat()
  const checkedCount = allItems.filter(i=>state[i.id]).length
  const pct = Math.round(checkedCount/allItems.length*100)

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      setUserId(session.user.id)
      const [{ data: prof },{ data: cl }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', session.user.id).single(),
        supabase.from('checklist_state').select('state').eq('user_id', session.user.id).single()
      ])
      setProfile(prof)
      if (cl?.state) setState(cl.state)
    }
    init()
  }, [])

  const toggle = async (id:string) => {
    const newState = {...state,[id]:!state[id]}
    setState(newState)
    if (userId) {
      setSaving(true)
      await supabase.from('checklist_state').upsert({user_id:userId,state:newState,updated_at:new Date().toISOString()})
      setSaving(false)
    }
  }

  const reset = async () => {
    if (!confirm('Reset all checklist items?')) return
    setState({})
    if (userId) await supabase.from('checklist_state').upsert({user_id:userId,state:{},updated_at:new Date().toISOString()})
  }

  return (
    <>
      <Head><title>Pre-Trade Checklist — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="checklist">
        <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:20,flexWrap:'wrap',gap:12}}>
          <div>
            <h1 style={{fontSize:24,fontWeight:700}}>✅ Pre-Trade Checklist</h1>
            <p style={{fontSize:13,color:'#64748b',marginTop:3}}>Complete before any trade entry — no exceptions</p>
          </div>
          <div style={{display:'flex',gap:10,alignItems:'center'}}>
            {saving && <span style={{fontSize:12,color:'#64748b'}}>Saving...</span>}
            <button onClick={reset} style={{background:'#161b26',border:'1px solid #232b3e',borderRadius:8,color:'#94a3b8',fontSize:13,fontWeight:600,padding:'8px 16px',cursor:'pointer'}}>🔄 Reset All</button>
          </div>
        </div>

        {/* Progress */}
        <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 20px',marginBottom:22}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:10,alignItems:'center'}}>
            <div style={{fontSize:14,fontWeight:700}}>{pct < 100 ? pct < 50 ? '⚠️ Not ready to trade yet' : '🔄 Almost there...' : '✅ Ready to trade!'}</div>
            <div style={{fontSize:13,fontFamily:'JetBrains Mono,monospace',fontWeight:700,color:pct===100?'#00d4aa':pct>=75?'#f59e0b':'#94a3b8'}}>{checkedCount} / {allItems.length}</div>
          </div>
          <div style={{height:8,background:'#161b26',borderRadius:99,overflow:'hidden'}}>
            <div style={{height:'100%',width:pct+'%',background:pct===100?'#00d4aa':pct>=75?'#f59e0b':'linear-gradient(90deg,#00d4aa,#0099ff)',borderRadius:99,transition:'width .3s'}}/>
          </div>
          {pct < 100 && <div style={{fontSize:12,color:'#64748b',marginTop:8}}>Complete all {allItems.length-checkedCount} remaining items before entering a trade.</div>}
          {pct === 100 && <div style={{fontSize:12,color:'#00d4aa',marginTop:8}}>All checks passed. You are mentally and technically prepared to trade. 🚀</div>}
        </div>

        {/* Checklist sections */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          {Object.entries(CHECKLISTS).map(([cat,items])=>{
            const meta=SECTION_META[cat]
            const catChecked=items.filter(i=>state[i.id]).length
            return(
              <div key={cat} style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'16px 18px'}}>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
                  <div style={{fontSize:12,fontWeight:700,color:meta.color,textTransform:'uppercase',letterSpacing:'.06em',display:'flex',alignItems:'center',gap:6}}>
                    <span>{meta.icon}</span>{meta.label}
                  </div>
                  <span style={{fontSize:11,fontFamily:'JetBrains Mono,monospace',color:catChecked===items.length?'#00d4aa':'#64748b'}}>{catChecked}/{items.length}</span>
                </div>
                {items.map(item=>{
                  const checked=!!state[item.id]
                  return(
                    <div key={item.id} onClick={()=>toggle(item.id)}
                      style={{display:'flex',alignItems:'flex-start',gap:10,padding:'8px 0',borderBottom:'1px solid #1d2535',cursor:'pointer',transition:'background .1s'}}>
                      <div style={{width:17,height:17,border:`2px solid ${checked?meta.color:'#2d3a52'}`,borderRadius:4,flexShrink:0,marginTop:1,transition:'all .15s',display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,background:checked?meta.color:'transparent',color:'#0a0c10',fontWeight:900}}>
                        {checked?'✓':''}
                      </div>
                      <div style={{fontSize:12,color:checked?'#64748b':'#94a3b8',lineHeight:1.5,textDecoration:checked?'line-through':'none',flex:1}}>{item.l}</div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>

        {/* Rules reminder */}
        <div style={{marginTop:22,background:'rgba(0,212,170,.05)',border:'1px solid rgba(0,212,170,.15)',borderRadius:12,padding:'16px 20px'}}>
          <div style={{fontSize:13,fontWeight:700,color:'#00d4aa',marginBottom:8}}>📋 Quick Rule Reminders</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:8,fontSize:12,color:'#94a3b8'}}>
            <div>⚠️ Max 2% risk per trade</div><div>⚠️ SL before entry always</div>
            <div>⚠️ Min 1:2 Risk-Reward</div><div>⚠️ Max 2 open trades</div>
            <div>⚠️ Stop after 2 losses</div><div>⚠️ Log every trade</div>
          </div>
        </div>
      </AppLayout>
    </>
  )
}
