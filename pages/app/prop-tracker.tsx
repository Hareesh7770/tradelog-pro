import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile, PropChallenge } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

const INDIA_FIRMS = ['Funded4','PropTradersHub','TopStep India','FTMO','MyForexFunds','E8 Funding','Funded Next','Alpha Capital','The Funded Trader','Other']
const PHASE_COLORS:Record<string,string> = {'Phase 1':'#38bdf8','Phase 2':'#a78bfa','Funded':'#00d4aa','Failed':'#ff4566','Passed':'#34d399'}

export default function PropTracker() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [challenges, setChallenges] = useState<PropChallenge[]>([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<Partial<PropChallenge>>({ firm_name:'Funded4', phase:'Phase 1', account_size:100000, profit_target_pct:8, daily_drawdown_pct:5, max_drawdown_pct:10 })
  const [saving, setSaving] = useState(false)
  const [userId, setUserId] = useState<string|null>(null)

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      setUserId(session.user.id)
      const [{ data: prof },{ data: ch }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', session.user.id).single(),
        supabase.from('prop_challenges').select('*').eq('user_id', session.user.id).order('created_at',{ascending:false})
      ])
      setProfile(prof); setChallenges(ch||[])
    }
    init()
  }, [])

  const save = async () => {
    if (!userId||!form.firm_name) return
    setSaving(true)
    const payload = {...form, user_id:userId, current_balance:form.current_balance||form.account_size}
    const { data } = form.id
      ? await (supabase.from('prop_challenges').update(payload).eq('id',form.id).select().single())
      : await (supabase.from('prop_challenges').insert(payload).select().single())
    if (data) {
      form.id ? setChallenges(p=>p.map(c=>c.id===data.id?data:c)) : setChallenges(p=>[data,...p])
    }
    setSaving(false); setShowModal(false); setForm({firm_name:'Funded4',phase:'Phase 1',account_size:100000,profit_target_pct:8,daily_drawdown_pct:5,max_drawdown_pct:10})
  }

  const deleteC = async (id:string) => {
    if (!confirm('Delete this challenge?')) return
    await supabase.from('prop_challenges').delete().eq('id',id)
    setChallenges(p=>p.filter(c=>c.id!==id))
  }

  const pctBar = (val:number,max:number,color:string) => (
    <div style={{marginTop:6}}>
      <div style={{height:5,background:'#232b3e',borderRadius:99,overflow:'hidden'}}>
        <div style={{height:'100%',width:Math.min(100,val/max*100)+'%',background:color,borderRadius:99,transition:'width .3s'}}/>
      </div>
    </div>
  )

  const FormInput = ({label,k,type='number',options}:{label:string,k:keyof PropChallenge,type?:string,options?:string[]}) => (
    <div>
      <label style={{display:'block',fontSize:11,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:5}}>{label}</label>
      {type==='select'&&options ? (
        <select value={(form as any)[k]||''} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))}
          style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'9px 12px',color:'#e2e8f0',fontSize:13,outline:'none',appearance:'none'}}>
          {options.map(o=><option key={o}>{o}</option>)}
        </select>
      ):(
        <input type={type} value={(form as any)[k]||''} onChange={e=>setForm(p=>({...p,[k]:type==='number'?parseFloat(e.target.value)||undefined:e.target.value}))}
          style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'9px 12px',color:'#e2e8f0',fontSize:13,outline:'none'}}/>
      )}
    </div>
  )

  return (
    <>
      <Head><title>Prop Firm Tracker — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="prop-tracker">
        <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:22,flexWrap:'wrap',gap:12}}>
          <div>
            <h1 style={{fontSize:24,fontWeight:700}}>🏆 Prop Firm Tracker</h1>
            <p style={{fontSize:13,color:'#64748b',marginTop:3}}>Track Funded4, PropTradersHub, and Indian prop challenges</p>
          </div>
          <button onClick={()=>{setForm({firm_name:'Funded4',phase:'Phase 1',account_size:100000,profit_target_pct:8,daily_drawdown_pct:5,max_drawdown_pct:10});setShowModal(true)}}
            style={{background:'linear-gradient(135deg,#00d4aa,#00a87f)',border:'none',borderRadius:8,color:'#0a0c10',fontSize:14,fontWeight:700,padding:'9px 18px',cursor:'pointer'}}>
            + Add Challenge
          </button>
        </div>

        {challenges.length===0 ? (
          <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:48,textAlign:'center'}}>
            <div style={{fontSize:40,marginBottom:14}}>🏆</div>
            <div style={{fontSize:16,fontWeight:700,marginBottom:8}}>No challenges yet</div>
            <div style={{fontSize:13,color:'#64748b',marginBottom:24}}>Track your Funded4, PropTradersHub, and other Indian prop firm challenges</div>
            <button onClick={()=>setShowModal(true)} style={{background:'linear-gradient(135deg,#00d4aa,#00a87f)',border:'none',borderRadius:8,color:'#0a0c10',fontWeight:700,fontSize:14,padding:'10px 22px',cursor:'pointer'}}>Add First Challenge</button>
          </div>
        ) : (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',gap:16}}>
            {challenges.map(c=>{
              const bal = c.current_balance||c.account_size
              const profitPct = ((bal-c.account_size)/c.account_size*100)
              const drawPct = Math.max(0,((c.account_size-bal)/c.account_size*100))
              const profitTarget = c.profit_target_pct||8
              const phColor = PHASE_COLORS[c.phase]||'#94a3b8'
              return(
                <div key={c.id} style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'20px 20px'}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:14}}>
                    <div>
                      <div style={{fontSize:16,fontWeight:700}}>{c.firm_name}</div>
                      <div style={{fontSize:12,color:'#64748b',marginTop:2}}>₹{c.account_size?.toLocaleString('en-IN')} account</div>
                    </div>
                    <div style={{display:'flex',gap:6,alignItems:'center'}}>
                      <span style={{background:`rgba(${c.phase==='Funded'?'0,212,170':c.phase==='Failed'?'255,69,102':c.phase==='Passed'?'52,211,153':'56,189,248'},.15)`,color:phColor,fontSize:10,fontWeight:700,padding:'3px 8px',borderRadius:99}}>{c.phase}</span>
                      <button onClick={()=>{setForm({...c});setShowModal(true)}} style={{background:'none',border:'none',color:'#64748b',cursor:'pointer',fontSize:13}}>✏️</button>
                      <button onClick={()=>deleteC(c.id!)} style={{background:'none',border:'none',color:'#64748b',cursor:'pointer',fontSize:13}}>🗑</button>
                    </div>
                  </div>
                  {/* Profit Progress */}
                  <div style={{marginBottom:14}}>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4}}>
                      <span style={{color:'#94a3b8'}}>Profit Progress</span>
                      <span style={{fontFamily:'JetBrains Mono,monospace',fontWeight:700,color:profitPct>=0?'#00d4aa':'#ff4566'}}>{profitPct>=0?'+':''}{profitPct.toFixed(2)}% / {profitTarget}%</span>
                    </div>
                    {pctBar(Math.max(0,profitPct),profitTarget,'#00d4aa')}
                  </div>
                  {/* Drawdown */}
                  <div style={{marginBottom:14}}>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4}}>
                      <span style={{color:'#94a3b8'}}>Daily Drawdown</span>
                      <span style={{fontFamily:'JetBrains Mono,monospace',color:drawPct>=(c.daily_drawdown_pct||5)*0.8?'#ff4566':'#94a3b8'}}>{drawPct.toFixed(2)}% / {c.daily_drawdown_pct||5}%</span>
                    </div>
                    {pctBar(drawPct,c.daily_drawdown_pct||5,drawPct>=(c.daily_drawdown_pct||5)*0.8?'#ff4566':'#f59e0b')}
                  </div>
                  {/* Max Drawdown */}
                  <div style={{marginBottom:14}}>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4}}>
                      <span style={{color:'#94a3b8'}}>Max Drawdown Limit</span>
                      <span style={{fontFamily:'JetBrains Mono,monospace',color:'#94a3b8'}}>{(c.max_drawdown_pct||10)}% max</span>
                    </div>
                  </div>
                  <div style={{background:'#161b26',borderRadius:8,padding:'10px 12px',display:'flex',justifyContent:'space-between'}}>
                    <div><div style={{fontSize:10,color:'#64748b',marginBottom:2}}>Current Balance</div><div style={{fontFamily:'JetBrains Mono,monospace',fontSize:14,fontWeight:700,color:bal>=c.account_size?'#00d4aa':'#ff4566'}}>₹{bal?.toLocaleString('en-IN')}</div></div>
                    <div style={{textAlign:'right'}}><div style={{fontSize:10,color:'#64748b',marginBottom:2}}>Start Date</div><div style={{fontSize:12,color:'#94a3b8'}}>{c.start_date||'—'}</div></div>
                  </div>
                  {c.notes&&<div style={{marginTop:10,fontSize:11,color:'#64748b',lineHeight:1.5}}>{c.notes}</div>}
                </div>
              )
            })}
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.75)',backdropFilter:'blur(4px)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
            <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:14,width:560,maxWidth:'100%',maxHeight:'85vh',overflowY:'auto',boxShadow:'0 30px 80px rgba(0,0,0,.6)'}}>
              <div style={{padding:'16px 20px 14px',borderBottom:'1px solid #232b3e',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <h2 style={{fontSize:16,fontWeight:700}}>{form.id?'Edit':'Add'} Prop Challenge</h2>
                <button onClick={()=>setShowModal(false)} style={{background:'none',border:'none',color:'#64748b',fontSize:18,cursor:'pointer'}}>✕</button>
              </div>
              <div style={{padding:'16px 20px',display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                <div style={{gridColumn:'span 2'}}><FormInput label="Firm Name" k="firm_name" type="select" options={INDIA_FIRMS}/></div>
                <FormInput label="Account Size (₹)" k="account_size" type="number"/>
                <FormInput label="Current Balance (₹)" k="current_balance" type="number"/>
                <FormInput label="Profit Target (%)" k="profit_target_pct" type="number"/>
                <FormInput label="Daily Drawdown (%)" k="daily_drawdown_pct" type="number"/>
                <FormInput label="Max Drawdown (%)" k="max_drawdown_pct" type="number"/>
                <FormInput label="Phase" k="phase" type="select" options={['Phase 1','Phase 2','Funded','Failed','Passed']}/>
                <FormInput label="Start Date" k="start_date" type="date"/>
                <FormInput label="End Date" k="end_date" type="date"/>
                <div style={{gridColumn:'span 2'}}>
                  <label style={{display:'block',fontSize:11,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:5}}>Notes</label>
                  <textarea value={form.notes||''} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} rows={2}
                    style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'9px 12px',color:'#e2e8f0',fontSize:13,outline:'none',resize:'vertical'}}/>
                </div>
                <button onClick={()=>setShowModal(false)} style={{padding:'10px',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,color:'#94a3b8',fontWeight:600,fontSize:13,cursor:'pointer'}}>Cancel</button>
                <button onClick={save} disabled={saving} style={{padding:'10px',background:'linear-gradient(135deg,#00d4aa,#00a87f)',border:'none',borderRadius:8,color:'#0a0c10',fontWeight:700,fontSize:13,cursor:'pointer'}}>
                  {saving?'Saving...':'💾 Save Challenge'}
                </button>
              </div>
            </div>
          </div>
        )}
      </AppLayout>
    </>
  )
}
