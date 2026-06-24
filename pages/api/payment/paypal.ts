import type { NextApiRequest, NextApiResponse } from 'next'
import { createClient } from '@supabase/supabase-js'

// PayPal API base URLs
const PAYPAL_BASE = process.env.PAYPAL_ENV === 'production'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com'

async function getPayPalToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID!
  const secret = process.env.PAYPAL_SECRET!
  const credentials = Buffer.from(`${clientId}:${secret}`).toString('base64')

  const res = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  const data = await res.json()
  return data.access_token
}

// ── CREATE ORDER ──
export async function createPayPalOrder(amountINR: number, plan: string, cycle: string) {
  const token = await getPayPalToken()
  // Convert INR to USD (approximate — use live rate in production)
  const USD_RATE = 0.012
  const amountUSD = (amountINR * USD_RATE).toFixed(2)

  const res = await fetch(`${PAYPAL_BASE}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{
        amount: { currency_code: 'USD', value: amountUSD },
        description: `TradeLog Pro — ${plan} plan (${cycle})`,
        custom_id: `${plan}_${cycle}`,
      }],
      application_context: {
        brand_name: 'TradeLog Pro',
        return_url: `${process.env.NEXT_PUBLIC_APP_URL}/app/subscription?payment=success`,
        cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/app/subscription?payment=cancelled`,
      },
    }),
  })
  return res.json()
}

// ── CAPTURE ORDER ──
export async function capturePayPalOrder(orderId: string) {
  const token = await getPayPalToken()
  const res = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${orderId}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })
  return res.json()
}

// ── NEXT.JS HANDLER ──
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { action } = req.query

  // POST /api/payment/paypal?action=create
  if (action === 'create' && req.method === 'POST') {
    const { amount, plan, cycle } = req.body
    if (!amount || !plan) return res.status(400).json({ error: 'Missing params' })
    try {
      const order = await createPayPalOrder(amount, plan, cycle)
      return res.status(200).json({ orderId: order.id, approvalUrl: order.links?.find((l: any) => l.rel === 'approve')?.href })
    } catch (err) {
      console.error('PayPal create error:', err)
      return res.status(500).json({ error: 'Failed to create PayPal order' })
    }
  }

  // POST /api/payment/paypal?action=capture
  if (action === 'capture' && req.method === 'POST') {
    const { orderId, userId, plan, cycle, amount } = req.body
    if (!orderId || !userId) return res.status(400).json({ error: 'Missing params' })
    try {
      const capture = await capturePayPalOrder(orderId)
      if (capture.status !== 'COMPLETED') {
        return res.status(400).json({ error: 'Payment not completed', status: capture.status })
      }

      // Update Supabase
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      )

      const expiresAt = cycle === 'yearly'
        ? new Date(Date.now() + 365 * 86400000).toISOString()
        : new Date(Date.now() + 30 * 86400000).toISOString()

      await Promise.all([
        supabase.from('profiles').update({
          plan,
          billing_cycle: cycle,
          subscribed_at: new Date().toISOString(),
          subscription_expires_at: expiresAt,
        }).eq('id', userId),
        supabase.from('payments').insert({
          user_id: userId,
          razorpay_payment_id: capture.id, // reusing field for PayPal transaction ID
          razorpay_order_id: orderId,
          plan,
          billing_cycle: cycle,
          amount_inr: amount,
          status: 'success',
        }),
      ])

      return res.status(200).json({ success: true, transactionId: capture.id })
    } catch (err) {
      console.error('PayPal capture error:', err)
      return res.status(500).json({ error: 'Failed to capture payment' })
    }
  }

  // POST /api/payment/paypal?action=bundle (buy extra AI reviews)
  if (action === 'bundle' && req.method === 'POST') {
    const { userId, bundleSize, amount } = req.body
    try {
      const order = await createPayPalOrder(amount, 'ai_bundle', 'once')
      return res.status(200).json({ orderId: order.id, approvalUrl: order.links?.find((l: any) => l.rel === 'approve')?.href })
    } catch (err) {
      return res.status(500).json({ error: 'Failed to create bundle order' })
    }
  }

  return res.status(405).json({ error: 'Method not allowed' })
}
