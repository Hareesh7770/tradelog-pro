import type { NextApiRequest, NextApiResponse } from 'next'

const MARKET_CONTEXT: Record<string, string> = {
  'Crypto F&O': 'Crypto derivatives & perpetual futures (BTC, ETH, Altcoins). 24/7 markets. Key factors: funding rates, volume, on-chain data, macro BTC sentiment.',
  'NSE F&O': 'Indian NSE futures & options (NIFTY, BANKNIFTY, Stock F&O). Session: 9:15 AM–3:30 PM IST. Key: India VIX, FII/DII flow, premium decay, OI data.',
  'Intraday Stocks': 'NSE/BSE intraday equities. Must square off by 3:20 PM IST. Key: opening range, volume spike, sector momentum, VWAP.',
  'Swing Stocks': 'NSE/BSE swing trades (2–15 days). Key: weekly breakout, strong fundamentals, sector rotation, support/resistance on daily chart.',
  'Forex': 'Major currency pairs. London + NY overlap (6:30–10:30 PM IST) is best. Key: macro data, interest rate divergence, DXY correlation.',
  'MCX': 'Indian commodity futures (Gold, Silver, Crude, Base metals). Key: global commodity prices, USD/INR, geopolitical events.',
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { prompt, market } = req.body
  if (!prompt || !prompt.trim()) return res.status(400).json({ error: 'Prompt is required' })

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return res.status(500).json({ error: 'AI service not configured' })

  const marketContext = MARKET_CONTEXT[market] || 'General trading market.'

  const systemPrompt = `You are an expert trading coach specialising in ${market}.

Market context: ${marketContext}

Your job is to review the trader's setup and give structured, actionable feedback. Always respond in this exact format:

✅ STRENGTHS
[2-3 bullet points on what's good about the setup]

⚠️ CONCERNS
[2-3 specific risks or weaknesses to watch]

📊 RISK CHECK
- R:R Ratio: [calculate or estimate from their numbers]
- Position size: [comment on whether it sounds appropriate]
- Key risk: [the #1 thing that could go wrong]

💡 SUGGESTION
[1-2 sentences of specific, actionable advice]

🎯 VERDICT
[TAKE THE TRADE / WAIT FOR BETTER ENTRY / AVOID THIS SETUP] — and one sentence why.

Keep total response under 280 words. Be direct and specific. No generic advice.`

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 600,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) {
      const err = await response.text()
      console.error('Anthropic error:', err)
      return res.status(500).json({ error: 'AI service error. Try again.' })
    }

    const data = await response.json()
    const text = data.content?.find((c: any) => c.type === 'text')?.text || 'No response received.'
    return res.status(200).json({ text })
  } catch (err) {
    console.error('AI review error:', err)
    return res.status(500).json({ error: 'Failed to reach AI service. Check your connection.' })
  }
}
