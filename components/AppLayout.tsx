import { useState, useEffect, ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { supabase, Profile, Market } from '../lib/supabase'

const MARKET_CONFIG: Record<string, { color: string; icon: string; key: string }> = {
  'Crypto F&O':      { color: '#a78bfa', icon: '₿',  key: 'crypto' },
  'NSE F&O':         { color: '#34d399', icon: '🏛', key: 'nsefo' },
  'Intraday Stocks': { color: '#38bdf8', icon: '⚡', key: 'intraday' },
  'Swing Stocks':    { color: '#fb923c', icon: '🌊', key: 'swing' },
  'Forex':           { color: '#fbbf24', icon: '💱', key: 'forex' },
  'MCX':             { color: '#f472b6', icon: '🛢', key: 'mcx' },
}

interface Props {
  children: ReactNode
  profile: Profile | null
  activePage?: string
}

export default function AppLayout({ children, profile, activePage }: Props) {
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const enabledMarkets: Market[] = profile?.enabled_markets || Object.keys(MARKET_CONFIG) as Market[]

  const logout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const navItem = (href: string, icon: string, label: string, page?: string, color?: string) => {
    const isActive = activePage === page
    return (
      <Link href={href} key={href}
        style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 18px', fontSize: 13, fontWeight: 500, color: isActive ? (color || '#00d4aa') : '#94a3b8', background: isActive ? `rgba(${hexToRgb(color || '#00d4aa')},.08)` : 'transparent', borderLeft: isActive ? `3px solid ${color || '#00d4aa'}` : '3px solid transparent', transition: 'all .15s', textDecoration: 'none' }}
        onClick={() => setMobileOpen(false)}>
        <span style={{ fontSize: 14, width: 18, textAlign: 'center', flexShrink: 0 }}>{icon}</span>
        <span style={{ flex: 1 }}>{label}</span>
        {color && <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />}
      </Link>
    )
  }

  const sidebarContent = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '18px 18px 14px', borderBottom: '1px solid #232b3e', display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 30, height: 30, background: 'linear-gradient(135deg,#00d4aa,#0099ff)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>📈</div>
        <span style={{ fontSize: 15, fontWeight: 700, background: 'linear-gradient(90deg,#00d4aa,#0099ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>TradeLog Pro</span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 8 }}>
        <div style={{ fontSize: 9, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.1em', padding: '12px 18px 4px' }}>Main</div>
        {navItem('/app/dashboard', '🏠', 'Dashboard', 'dashboard')}
        {navItem('/app/journal', '📒', 'All Trades', 'journal')}
        {navItem('/app/checklist', '✅', 'Pre-Trade Checklist', 'checklist')}
        {navItem('/app/import', '📥', 'Import Trades', 'import')}

        <div style={{ fontSize: 9, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.1em', padding: '12px 18px 4px' }}>Analysis</div>
        {navItem('/app/analysis', '📊', 'Total Overview', 'analysis')}
        {enabledMarkets.map(m => {
          const mc = MARKET_CONFIG[m]
          if (!mc) return null
          return navItem(`/app/analysis/${mc.key}`, mc.icon, m, `analysis-${mc.key}`, mc.color)
        })}

        <div style={{ fontSize: 9, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.1em', padding: '12px 18px 4px' }}>Tools</div>
        {navItem('/app/ai-review', '🤖', 'AI Trade Review', 'ai-review')}
        {navItem('/app/prop-tracker', '🏆', 'Prop Firm Tracker', 'prop-tracker')}
        {navItem('/app/vix-widget', '📡', 'India VIX & FII', 'vix-widget')}
        {navItem('/app/subscription', '💳', 'Subscription', 'subscription')}
        {navItem('/app/settings', '⚙️', 'Settings', 'settings')}
        {profile?.is_admin && navItem('/app/admin', '🔐', 'Admin Panel', 'admin', '#ff4566')}
      </div>
      <div style={{ padding: '12px 14px', borderTop: '1px solid #232b3e' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#161b26', borderRadius: 8, padding: '9px 10px' }}>
          <div style={{ width: 30, height: 30, background: 'linear-gradient(135deg,#7c3aed,#0099ff)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
            {profile?.full_name?.charAt(0)?.toUpperCase() || 'T'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile?.full_name || 'Trader'}</div>
            <div style={{ fontSize: 9, color: '#64748b', fontFamily: 'JetBrains Mono, monospace' }}>{profile?.user_uid} · {profile?.plan}</div>
          </div>
          <button onClick={logout} title="Logout" style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 13, padding: '2px' }}>⬅</button>
        </div>
      </div>
    </div>
  )

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0a0c10' }}>
      {/* Desktop sidebar */}
      <div style={{ position: 'fixed', left: 0, top: 0, bottom: 0, width: 228, background: '#10141c', borderRight: '1px solid #232b3e', zIndex: 100, display: 'flex', flexDirection: 'column' }}>
        {sidebarContent}
      </div>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', zIndex: 150 }} onClick={() => setMobileOpen(false)}>
          <div style={{ width: 228, height: '100%', background: '#10141c', borderRight: '1px solid #232b3e', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}
      {/* Mobile top bar */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 52, background: '#10141c', borderBottom: '1px solid #232b3e', display: 'none', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 90 }} className="mobile-topbar">
        <button onClick={() => setMobileOpen(true)} style={{ background: 'none', border: 'none', color: '#e2e8f0', fontSize: 20, cursor: 'pointer' }}>☰</button>
        <span style={{ fontWeight: 700, fontSize: 15 }}>TradeLog Pro</span>
        <div />
      </div>
      {/* Main content */}
      <div style={{ marginLeft: 228, flex: 1, padding: '28px 30px', minHeight: '100vh' }} className="main-pad">
        {children}
      </div>
      <style>{`
        @media(max-width:768px){
          .main-pad{margin-left:0!important;padding:60px 14px 20px!important}
          .mobile-topbar{display:flex!important}
        }
      `}</style>
    </div>
  )
}

function hexToRgb(hex: string): string {
  try {
    const h = hex.replace('#', '')
    const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16)
    return `${r},${g},${b}`
  } catch { return '0,212,170' }
}
