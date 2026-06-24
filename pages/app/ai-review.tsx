import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { supabase, Profile } from '../../lib/supabase'
import AppLayout from '../../components/AppLayout'

export default function AIReview() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile|null>(null)
  const [pricing, setPricing] = useState<any>({starter_ai_reviews:5,pro_ai_reviews:15,ai_bundle_price:49})
  const [aiUsed, setAiUsed] = useState(0)
  const [market, setMarket] = useState('Crypto F&O')
  const [prompt, setPrompt] = useState('')
  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [userId, setUserId] = useState<string|null>(null)
  const [history, setHistory] = useState<{prompt:string,response:string,market:string,ts:string}[]>([])

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/auth/login'); return }
      setUserId(session.user.id)
      const [{ data: prof },{ data: pr },{ data: ai }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', session.user.id).single(),
        supabase.from('pricing_config').select('*').single(),
        supabase.from('ai_usage').select('count').eq('user_id', session.user.id).eq('month', new Date().toISOString().slice(0,7)).single()
      ])
      setProfile(prof); if(pr)setPricing(pr); setAiUsed(ai?.count||0)
      const saved = localStorage.getItem('ai_review_history_'+session.user.id)
      if (saved) setHistory(JSON.parse(saved).slice(0,10))
    }
    init()
  }, [])

  const aiLimit = profile?.plan==='pro' ? pricing.pro_ai_reviews : pricing.starter_ai_reviews
  const aiRemaining = Math.max(0, aiLimit - aiUsed + (profile?.extra_ai_reviews||0))
  const canReview = aiRemaining > 0

  const getReview = async () => {
    if (!prompt.trim() || !canReview || loading) return
    setLoading(true); setResponse('')
    try {
      const res = await fetch('/api/ai/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, market, userId })
      })
      const data = await res.json()
      if (data.error) { setResponse('⚠️ ' + data.error); setLoading(false); return }
      setResponse(data.text)
      // Increment usage
      if (userId) {
        const month = new Date().toISOString().slice(0,7)
        await supabase.from('ai_usage').upsert({ user_id: userId, month, count: aiUsed+1 }, { onConflict: 'user_id,month' })
        setAiUsed(p=>p+1)
      }
      // Save to history
      const entry = { prompt, response: data.text, market, ts: new Date().toISOString() }
      const newHistory = [entry, ...history].slice(0,10)
      setHistory(newHistory)
      if (userId) localStorage.setItem('ai_review_history_'+userId, JSON.stringify(newHistory))
    } catch(e:any) { setResponse('⚠️ Could not reach AI service. Please try again.') }
    setLoading(false)
  }

  const SAMPLE_PROMPTS: Record<string,string> = {
    'Crypto F&O': 'BTC/USDT long on 15m chart, broke above 67,200 resistance with strong volume spike, RSI at 58 (not overbought), nearest support at 66,800. Targeting 68,500. Is this a good entry?',
    'NSE F&O': 'NIFTY 50 call option buy at 24,200 CE, premium ₹85. Index at 24,150, targeting 24,350. SL at ₹50 premium. India VIX at 14. What do you think?',
    'Intraday Stocks': 'RELIANCE intraday long at ₹2,847, gap up open with volume. SL ₹2,820, target ₹2,890. 9:45 AM entry. NIFTY bullish today. Good setup?',
    'Swing Stocks': 'HDFC Bank swing trade, weekly breakout above ₹1,780 resistance after 3 months consolidation. Planning 2-week hold, target ₹1,900, SL ₹1,740. Analysis?',
    'Forex': 'EUR/USD short on 4H chart, rejected from 1.0850 resistance (3rd test). RSI divergence on 1H. SL 1.0870, target 1.0780. London session entry. Thoughts?',
    'MCX': 'Gold MCX long at ₹71,200, inverse H&S pattern completing on daily. SL ₹70,800, target ₹72,500. US CPI data tomorrow — should I wait?',
  }

  return (
    <>
      <Head><title>AI Trade Review — TradeLog Pro</title></Head>
      <AppLayout profile={profile} activePage="ai-review">
        <h1 style={{fontSize:24,fontWeight:700,marginBottom:6}}>🤖 AI Trade Review</h1>
        <p style={{fontSize:13,color:'#64748b',marginBottom:22}}>Get instant AI coaching on your trade setup — powered by Claude</p>

        {/* Usage bar */}
        <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'14px 18px',marginBottom:20,display:'flex',alignItems:'center',gap:16,flexWrap:'wrap'}}>
          <div style={{flex:1,minWidth:200}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:12}}>
              <span style={{color:'#94a3b8'}}>Reviews used this month</span>
              <span style={{fontFamily:'JetBrains Mono,monospace',fontWeight:700,color:aiRemaining===0?'#ff4566':'#94a3b8'}}>{aiUsed} / {aiLimit}</span>
            </div>
            <div style={{height:6,background:'#232b3e',borderRadius:99,overflow:'hidden'}}>
              <div style={{height:'100%',width:Math.min(100,aiUsed/aiLimit*100)+'%',background:aiUsed>=aiLimit?'#ff4566':aiUsed/aiLimit>0.7?'#f59e0b':'#00d4aa',borderRadius:99,transition:'width .4s'}}/>
            </div>
          </div>
          <div style={{fontSize:12,color:aiRemaining>0?'#00d4aa':'#ff4566',fontWeight:700}}>
            {aiRemaining>0?aiRemaining+' review'+(aiRemaining!==1?'s':'')+' remaining':'Limit reached'}
          </div>
          {aiRemaining===0 && (
            <a href="/app/subscription" style={{background:'rgba(0,212,170,.1)',border:'1px solid rgba(0,212,170,.3)',borderRadius:8,color:'#00d4aa',fontSize:12,fontWeight:700,padding:'6px 14px',textDecoration:'none'}}>Buy More →</a>
          )}
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:18}}>
          {/* Input panel */}
          <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'18px 20px'}}>
            <div style={{marginBottom:14}}>
              <label style={{display:'block',fontSize:11,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:6}}>Market</label>
              <select value={market} onChange={e=>setMarket(e.target.value)}
                style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'9px 12px',color:'#e2e8f0',fontSize:13,outline:'none',appearance:'none'}}>
                {['Crypto F&O','NSE F&O','Intraday Stocks','Swing Stocks','Forex','MCX'].map(m=><option key={m}>{m}</option>)}
              </select>
            </div>
            <div style={{marginBottom:12}}>
              <label style={{display:'block',fontSize:11,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:6}}>Describe Your Setup</label>
              <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} rows={8}
                placeholder={SAMPLE_PROMPTS[market]}
                style={{width:'100%',background:'#161b26',border:'1px solid #232b3e',borderRadius:8,padding:'10px 12px',color:'#e2e8f0',fontSize:13,outline:'none',resize:'vertical',lineHeight:1.6}}/>
            </div>
            <button onClick={()=>setPrompt(SAMPLE_PROMPTS[market])} style={{background:'none',border:'none',color:'#64748b',fontSize:12,cursor:'pointer',marginBottom:10,padding:0}}>📋 Use example prompt</button>
            {!canReview && (
              <div style={{background:'rgba(255,69,102,.1)',border:'1px solid rgba(255,69,102,.3)',borderRadius:8,padding:'10px 14px',fontSize:12,color:'#ff4566',marginBottom:10}}>
                Monthly limit reached ({aiUsed}/{aiLimit}). <a href="/app/subscription" style={{color:'#ff4566',fontWeight:700}}>Buy a bundle (₹{pricing.ai_bundle_price}/10 reviews)</a> or upgrade your plan.
              </div>
            )}
            <button onClick={getReview} disabled={!canReview||loading||!prompt.trim()}
              style={{width:'100%',padding:'11px',background:canReview&&prompt.trim()?'linear-gradient(135deg,#00d4aa,#00a87f)':'#161b26',border:canReview?'none':'1px solid #232b3e',borderRadius:8,color:canReview&&prompt.trim()?'#0a0c10':'#64748b',fontSize:14,fontWeight:700,cursor:canReview&&prompt.trim()?'pointer':'not-allowed'}}>
              {loading?'🤖 Analysing your setup...':'🤖 Get AI Review'}
            </button>
          </div>

          {/* Response panel */}
          <div>
            <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'18px 20px',minHeight:280,marginBottom:14}}>
              <div style={{fontSize:13,fontWeight:700,marginBottom:12,display:'flex',alignItems:'center',gap:8}}>
                <span>🤖 AI Feedback</span>
                {loading && <span style={{fontSize:11,color:'#00d4aa',fontWeight:400}}>Thinking...</span>}
              </div>
              {loading ? (
                <div style={{color:'#00d4aa',fontSize:13,lineHeight:1.8}}>
                  <div style={{display:'flex',gap:4}}>
                    <div style={{width:6,height:6,borderRadius:'50%',background:'#00d4aa',animation:'bounce 1s infinite'}}/>
                    <div style={{width:6,height:6,borderRadius:'50%',background:'#00d4aa',animation:'bounce 1s .2s infinite'}}/>
                    <div style={{width:6,height:6,borderRadius:'50%',background:'#00d4aa',animation:'bounce 1s .4s infinite'}}/>
                  </div>
                </div>
              ) : response ? (
                <div style={{fontSize:13,color:'#e2e8f0',lineHeight:1.8,whiteSpace:'pre-wrap'}}>{response}</div>
              ) : (
                <div style={{fontSize:13,color:'#64748b',lineHeight:1.7}}>
                  Select your market, describe your trade setup in detail, and click "Get AI Review" for instant structured coaching.<br/><br/>
                  The AI will check:<br/>
                  ✅ Strengths of your setup<br/>
                  ⚠️ Concerns to consider<br/>
                  📊 Risk check (R:R, position size)<br/>
                  💡 Actionable suggestion
                </div>
              )}
            </div>

            {/* Review history */}
            {history.length > 0 && (
              <div style={{background:'#10141c',border:'1px solid #232b3e',borderRadius:12,padding:'14px 18px'}}>
                <div style={{fontSize:12,fontWeight:700,marginBottom:10,color:'#94a3b8'}}>📜 Recent Reviews</div>
                {history.slice(0,4).map((h,i)=>(
                  <div key={i} onClick={()=>{setPrompt(h.prompt);setResponse(h.response);setMarket(h.market)}}
                    style={{padding:'8px 0',borderBottom:'1px solid #1d2535',cursor:'pointer'}}>
                    <div style={{fontSize:11,fontWeight:700,color:'#38bdf8',marginBottom:2}}>{h.market} · {new Date(h.ts).toLocaleDateString('en-IN')}</div>
                    <div style={{fontSize:11,color:'#64748b',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{h.prompt.slice(0,60)}...</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`}</style>
      </AppLayout>
    </>
  )
}
