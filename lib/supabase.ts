import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Market = 'Crypto F&O' | 'NSE F&O' | 'Intraday Stocks' | 'Swing Stocks' | 'Forex' | 'MCX'
export type Plan = 'trial' | 'starter' | 'pro' | 'revoked'

export interface Trade {
  id?: string
  user_id?: string
  symbol: string
  market: Market
  direction: 'LONG' | 'SHORT'
  trade_type?: string
  strategy?: string
  entry_price: number
  exit_price?: number
  stop_loss?: number
  take_profit?: number
  quantity: number
  pnl?: number
  rr_ratio?: number
  emotion?: string
  notes?: string
  lessons?: string
  screenshots?: string[]
  tags?: string[]
  broker?: string
  import_source?: string
  entry_at: string
  exit_at?: string
}

export interface Profile {
  id: string
  email: string
  full_name: string
  user_uid: string
  is_admin: boolean
  plan: Plan
  billing_cycle: string
  trial_started_at: string
  trial_days: number
  subscribed_at?: string
  subscription_expires_at?: string
  extra_ai_reviews: number
  enabled_markets: Market[]
  dashboard_layout: any
}

export interface PropChallenge {
  id?: string
  user_id?: string
  firm_name: string
  account_size: number
  profit_target_pct: number
  daily_drawdown_pct: number
  max_drawdown_pct: number
  current_balance: number
  phase: string
  start_date?: string
  end_date?: string
  notes?: string
}
