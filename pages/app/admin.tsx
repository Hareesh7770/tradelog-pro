import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

export default function AdminPanel() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [users, setUsers] = useState<Profile[]>([])
  const [payments, setPayments] = useState<any[]>([])
  const [leads, setLeads] = useState<any[]>([])
  const [pricing, setPricing] = useState<any>({})
  const [tab, setTab] = useState<'overview'|'users'|'pricing'|'payments'|'leads'>('overview')
  const [saved, setSaved] = useState(false)
  const [stats, setStats] = useState({total:0,starter:0,pro:0,trial:0,mrr:0})

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      if (!prof?.is_admin) { router.push('/app/dashboard'); return }
      setProfile(prof)
      const [{ data: allUsers },{ data: allPay },{ data: allLeads },{ data: pr }] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at',{ascending:false}),
        supabase.from('payments').select('*').order('created_at',{ascending:false}).limit(50),
        supabase.from('leads').select('*').order('created_at',{ascending:false}).limit(50),
        supabase.from('pricing_config').select('*').single(),
      ])
      setUsers(allUsers||[]); setPayments(allPay||[]); setLeads(allLeads||[]); if(pr)setPricing(pr)
      const u=allUsers||[]
      const s=u.filter(x=>x.plan==='starter').length, p=u.filter(x=>x.plan==='pro').length
      setStats({total:u.length,starter:s,pro:p,trial:u.filter(x=>x.plan==='trial').length,mrr:s*(pr?.starter_monthly||99)+p*(pr?.pro_monthly||199)})
    }
    init()
  }, [])

  const savePricing = async () => {
    await supabase.from('pricing_config').update({...pricing,updated_at:new Date().toISOString()}).eq('id',1)
    setSaved(true); setTimeout(()=>setSaved(false),2500)
  }

  const setPlan = async (uid:string, plan:string) => {
    await supabase.from('profiles').update({plan}).eq('id',uid)
    setUsers(p=>p.map(u=>u.id===uid?{...u,plan:plan as any}:u))
  }

  const PInput = ({label,k}:{label:string,k:string}) => (
    <div>
      <label style={{display:'block',fontSize:11,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:5}}>{label}</label>
      <input type="number" value={pricing[k]||''} onChange={e=>setPricing((p:any)=>({...p,[k]:parseInt(e.target.value)||0}))}
        style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'9px 12px',color:'#e2e8f0',fontSize:13,outline:'none'}}/>
    </div>
  )

  const tabStyle = (t:string) => ({
    padding:'8px 16px',border:'none',borderRadius:8,cursor:'pointer',fontFamily:'inherit',fontSize:13,fontWeight:600,
    background:tab===t?'#1d2535':'transparent',color:tab===t?'#e2e8f0':'#64748b',
  } as any)

  return (
    <>
      <Head><title>Admin Panel — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="admin">
        <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:22}}>
          <h1 style={{fontSize:24,fontWeight:700}}>🔐 Admin Panel</h1>
          <span style={{background:'rgba(255,69,102,.15)',color:'#ff4566',fontSize:11,fontWeight:700,padding:'3px 10px',borderRadius:99}}>ADMIN ONLY</span>
        </div>

        {/* Tab bar */}
        <div style={{background:'#161b26',borderRadius:10,padding:4,display:'flex',gap:2,flexWrap:'wrap',marginBottom:24,width:'fit-content'}}>
          {[['overview','📊 Overview'],['users','👥 Users'],['pricing','💰 Pricing'],['payments','💳 Payments'],['leads','📧 Leads']].map(([k,l])=>(
            <button key={k} style={tabStyle(k)} onClick={()=>setTab(k as any)}>{l}</button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab==='overview' && (
          <div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:14,marginBottom:22}}>
              {[
                {label:'Total Users',val:stats.total,color:'#0099ff'},
                {label:'Pro Plan',val:stats.pro,color:'#a78bfa'},
                {label:'Starter Plan',val:stats.starter,color:'#34d399'},
                {label:'Trial',val:stats.trial,color:'#f59e0b'},
                {label:'Est. MRR',val:'₹'+stats.mrr.toLocaleString('en-IN'),color:'#00d4aa'},
              ].map(s=>(
                <div key={s.label} style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:10,padding:'14px 16px',position:'relative',overflow:'hidden'}}>
                  <div style={{position:'absolute',top:0,left:0,right:0,height:2,background:s.color}}/>
                  <div style={{fontSize:10,color:'#64748b',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:7}}>{s.label}</div>
                  <div style={{fontSize:22,fontWeight:700,fontFamily:'JetBrains Mono,monospace',color:s.color}}>{s.val}</div>
                </div>
              ))}
            </div>
            <div style={{background:'rgba(0,212,170,.05)',border:'1px solid rgba(0,212,170,.2)',borderRadius:12,padding:'18px 20px'}}>
              <div style={{fontSize:14,fontWeight:700,color:'#00d4aa',marginBottom:12}}>🔐 Admin Access Info</div>
              <div style={{fontSize:13,color:'#94a3b8',lineHeight:2}}>
                Your admin UID: <span style={{fontFamily:'JetBrains Mono,monospace',color:'#00d4aa'}}>{profile?.user_uid}</span><br/>
                Admin email: <span style={{fontFamily:'JetBrains Mono,monospace',color:'#00d4aa'}}>{profile?.email}</span><br/>
                To grant admin: Run SQL → <span style={{fontFamily:'JetBrains Mono,monospace',background:'#161b26',padding:'1px 6px',borderRadius:4}}>UPDATE profiles SET is_admin=true WHERE email='user@email.com';</span>
              </div>
            </div>
          </div>
        )}

        {/* USERS */}
        {tab==='users' && (
          <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,overflow:'hidden'}}>
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead><tr style={{background:'#161b26'}}>
                  {['UID','Name','Email','Plan','Joined','AI Used','Actions'].map(h=>(
                    <th key={h} style={{textAlign:'left',padding:'9px 12px',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'.05em',borderBottom:'1px solid #232b3e',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {users.map(u=>(
                    <tr key={u.id} onMouseEnter={e=>(e.currentTarget.style.background='#161b26')} onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                      <td style={{padding:'9px 12px',fontFamily:'JetBrains Mono,monospace',fontSize:11,borderBottom:'1px solid #232b3e',color:'#00d4aa'}}>{u.user_uid}</td>
                      <td style={{padding:'9px 12px',fontSize:12,borderBottom:'1px solid #232b3e',fontWeight:600}}>{u.full_name||'—'}</td>
                      <td style={{padding:'9px 12px',fontSize:12,borderBottom:'1px solid #232b3e',color:'#94a3b8'}}>{u.email||'—'}</td>
                      <td style={{padding:'9px 12px',borderBottom:'1px solid #232b3e'}}>
                        <span style={{background:u.plan==='pro'?'rgba(167,139,250,.15)':u.plan==='starter'?'rgba(52,211,153,.15)':u.plan==='revoked'?'rgba(255,69,102,.15)':'rgba(56,189,248,.15)',color:u.plan==='pro'?'#a78bfa':u.plan==='starter'?'#34d399':u.plan==='revoked'?'#ff4566':'#38bdf8',fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:4}}>{u.plan}</span>
                      </td>
                      <td style={{padding:'9px 12px',fontSize:11,fontFamily:'JetBrains Mono,monospace',borderBottom:'1px solid #232b3e',color:'#64748b'}}>{u.created_at?.slice(0,10)}</td>
                      <td style={{padding:'9px 12px',fontSize:12,fontFamily:'JetBrains Mono,monospace',borderBottom:'1px solid #232b3e',color:'#94a3b8'}}>—</td>
                      <td style={{padding:'9px 12px',borderBottom:'1px solid #232b3e',whiteSpace:'nowrap'}}>
                        <button onClick={()=>setPlan(u.id,'pro')} style={{background:'rgba(167,139,250,.15)',border:'none',color:'#a78bfa',fontSize:10,fontWeight:700,padding:'3px 8px',borderRadius:4,cursor:'pointer',marginRight:4}}>→ Pro</button>
                        <button onClick={()=>setPlan(u.id,'starter')} style={{background:'rgba(52,211,153,.15)',border:'none',color:'#34d399',fontSize:10,fontWeight:700,padding:'3px 8px',borderRadius:4,cursor:'pointer',marginRight:4}}>→ Starter</button>
                        <button onClick={()=>setPlan(u.id,'revoked')} style={{background:'rgba(255,69,102,.1)',border:'none',color:'#ff4566',fontSize:10,fontWeight:700,padding:'3px 8px',borderRadius:4,cursor:'pointer'}}>Revoke</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PRICING */}
        {tab==='pricing' && (
          <div style={{maxWidth:700}}>
            <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'20px 22px',marginBottom:16}}>
              <div style={{fontSize:14,fontWeight:700,marginBottom:16}}>⚙️ Live Pricing Configuration</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:14}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:'#64748b',textTransform:'uppercase',marginBottom:10}}>Free Trial</div>
                  <PInput label="Trial Days" k="trial_days"/>
                </div>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:'#34d399',textTransform:'uppercase',marginBottom:10}}>Starter Plan</div>
                  <PInput label="Monthly (₹)" k="starter_monthly"/>
                  <div style={{marginTop:12}}><PInput label="Yearly/mo (₹)" k="starter_yearly"/></div>
                  <div style={{marginTop:12}}><PInput label="AI Reviews/mo" k="starter_ai_reviews"/></div>
                </div>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:'#a78bfa',textTransform:'uppercase',marginBottom:10}}>Pro Plan</div>
                  <PInput label="Monthly (₹)" k="pro_monthly"/>
                  <div style={{marginTop:12}}><PInput label="Yearly/mo (₹)" k="pro_yearly"/></div>
                  <div style={{marginTop:12}}><PInput label="AI Reviews/mo" k="pro_ai_reviews"/></div>
                </div>
              </div>
              <div style={{marginTop:16,paddingTop:16,borderTop:'1px solid #232b3e'}}>
                <PInput label="AI Bundle Price (₹ per bundle)" k="ai_bundle_price"/>
              </div>
              <div style={{display:'flex',gap:10,alignItems:'center',marginTop:16}}>
                <button onClick={savePricing} style={{background:'linear-gradient(135deg,#00d4aa,#00a87f)',border:'none',borderRadius:8,color:'#0a0c10',fontWeight:700,fontSize:13,padding:'10px 22px',cursor:'pointer'}}>💾 Save Pricing</button>
                {saved && <span style={{fontSize:13,color:'#00d4aa'}}>✓ Saved! Live immediately.</span>}
              </div>
            </div>

            {/* Payment method switcher instructions */}
            <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'20px 22px'}}>
              <div style={{fontSize:14,fontWeight:700,marginBottom:14}}>💳 Change Payment Gateway</div>
              <div style={{fontSize:13,color:'#94a3b8',lineHeight:1.8,marginBottom:14}}>Currently using: <span style={{color:'#0070ba',fontWeight:700}}>PayPal</span></div>
              <div style={{display:'flex',flexDirection:'column',gap:10}}>
                {[
                  {name:'Razorpay (Recommended for India)',key:'razorpay',steps:['Create account at razorpay.com','Get Key ID + Key Secret from Dashboard → API Keys','Add to Vercel: NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET','Update pages/app/subscription.tsx: replace paypal handler with Razorpay checkout script']},
                  {name:'PayPal (Current)',key:'paypal',steps:['Already connected via Claude MCP','Business account needed for subscriptions','Add PAYPAL_CLIENT_ID and PAYPAL_SECRET to Vercel env','Enable subscriptions in PayPal Developer Dashboard']},
                  {name:'Stripe',key:'stripe',steps:['Create at stripe.com','Get Publishable + Secret key','npm install @stripe/stripe-js','Replace payment handler in subscription.tsx']},
                  {name:'CCAvenue (India)',key:'ccavenue',steps:['Register at ccavenue.com','Get merchant ID and working key','Redirect flow — no SDK, use form POST','Replace PayPal handler in API route']},
                ].map(gw=>(
                  <div key={gw.key} style={{background:'#161b26',border:`1px solid ${gw.key==='paypal'?'rgba(0,112,186,.4)':'#232b3e'}`,borderRadius:8,padding:'12px 14px'}}>
                    <div style={{fontSize:13,fontWeight:700,marginBottom:8,color:gw.key==='paypal'?'#0070ba':'#e2e8f0'}}>{gw.name} {gw.key==='paypal'?'✓ Active':''}</div>
                    <ol style={{paddingLeft:16,fontSize:11,color:'#64748b',lineHeight:2}}>
                      {gw.steps.map((s,i)=><li key={i}>{s}</li>)}
                    </ol>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PAYMENTS */}
        {tab==='payments' && (
          <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,overflow:'hidden'}}>
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead><tr style={{background:'#161b26'}}>
                  {['Date','User','Plan','Amount','Gateway','Status'].map(h=>(
                    <th key={h} style={{textAlign:'left',padding:'9px 12px',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',borderBottom:'1px solid #232b3e'}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {payments.length===0 && <tr><td colSpan={6} style={{padding:24,textAlign:'center',color:'#64748b'}}>No payments yet</td></tr>}
                  {payments.map(p=>(
                    <tr key={p.id} onMouseEnter={e=>(e.currentTarget.style.background='#161b26')} onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                      <td style={{padding:'9px 12px',fontSize:11,fontFamily:'JetBrains Mono,monospace',borderBottom:'1px solid #232b3e',color:'#94a3b8'}}>{p.created_at?.slice(0,10)}</td>
                      <td style={{padding:'9px 12px',fontSize:12,borderBottom:'1px solid #232b3e'}}>{p.user_id?.slice(0,8)}...</td>
                      <td style={{padding:'9px 12px',fontSize:12,borderBottom:'1px solid #232b3e'}}>{p.plan}</td>
                      <td style={{padding:'9px 12px',fontFamily:'JetBrains Mono,monospace',fontSize:12,borderBottom:'1px solid #232b3e',color:'#00d4aa',fontWeight:700}}>₹{p.amount_inr}</td>
                      <td style={{padding:'9px 12px',fontSize:12,borderBottom:'1px solid #232b3e',color:'#0070ba'}}>PayPal</td>
                      <td style={{padding:'9px 12px',borderBottom:'1px solid #232b3e'}}>
                        <span style={{background:p.status==='success'?'rgba(0,212,170,.15)':'rgba(255,69,102,.15)',color:p.status==='success'?'#00d4aa':'#ff4566',fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:4}}>{p.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* LEADS */}
        {tab==='leads' && (
          <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,overflow:'hidden'}}>
            <div style={{padding:'14px 18px',borderBottom:'1px solid #232b3e',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div style={{fontSize:13,fontWeight:700}}>{leads.length} leads from landing page</div>
              <button onClick={()=>{const csv='Name,Email,Source,Date\n'+leads.map(l=>`${l.name||''},${l.email},${l.source||''},${l.created_at?.slice(0,10)}`).join('\n');const b=new Blob([csv],{type:'text/csv'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='leads.csv';a.click()}}
                style={{background:'#161b26',border:'1px solid #232b3e',borderRadius:8,color:'#94a3b8',fontSize:12,fontWeight:600,padding:'6px 14px',cursor:'pointer'}}>
                ⬇️ Export CSV
              </button>
            </div>
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead><tr style={{background:'#161b26'}}>
                  {['Name','Email','Source','Campaign','Date'].map(h=>(
                    <th key={h} style={{textAlign:'left',padding:'9px 12px',fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',borderBottom:'1px solid #232b3e'}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {leads.length===0&&<tr><td colSpan={5} style={{padding:24,textAlign:'center',color:'#64748b'}}>No leads yet</td></tr>}
                  {leads.map(l=>(
                    <tr key={l.id} onMouseEnter={e=>(e.currentTarget.style.background='#161b26')} onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                      <td style={{padding:'9px 12px',fontSize:12,borderBottom:'1px solid #232b3e',fontWeight:600}}>{l.name||'—'}</td>
                      <td style={{padding:'9px 12px',fontSize:12,borderBottom:'1px solid #232b3e',color:'#00d4aa'}}>{l.email}</td>
                      <td style={{padding:'9px 12px',fontSize:12,borderBottom:'1px solid #232b3e',color:'#94a3b8'}}>{l.source||'landing'}</td>
                      <td style={{padding:'9px 12px',fontSize:11,borderBottom:'1px solid #232b3e',color:'#64748b'}}>{l.utm_campaign||'—'}</td>
                      <td style={{padding:'9px 12px',fontSize:11,fontFamily:'JetBrains Mono,monospace',borderBottom:'1px solid #232b3e',color:'#64748b'}}>{l.created_at?.slice(0,10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </AppLayout>
    </>
  )
}
