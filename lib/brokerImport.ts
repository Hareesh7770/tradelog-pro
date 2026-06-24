import Papa from 'papaparse'
import { Trade, Market } from './supabase'

// ══════════════════════════════════════════
// ZERODHA / KITE CSV PARSER
// Kite tradebook CSV columns:
// trade_id, trade_date, order_execution_time, exchange, tradingsymbol,
// isin, product, trade_type, quantity, price, order_id, order_type,
// auction_number
// ══════════════════════════════════════════
export function parseZerodhaCSV(csvText: string, userId: string): Partial<Trade>[] {
  const { data, errors } = Papa.parse(csvText, { header: true, skipEmptyLines: true })
  if (errors.length > 0) throw new Error('CSV parse error: ' + errors[0].message)

  const rows: any[] = data
  const grouped: Record<string, any[]> = {}

  // Group by symbol to match BUY/SELL pairs
  rows.forEach(row => {
    const sym = row['tradingsymbol'] || row['Symbol'] || ''
    if (!grouped[sym]) grouped[sym] = []
    grouped[sym].push(row)
  })

  const trades: Partial<Trade>[] = []

  rows.forEach(row => {
    const tradeType = (row['trade_type'] || row['B/S'] || '').toUpperCase()
    const exchange = (row['exchange'] || row['Exchange'] || 'NSE').toUpperCase()
    const product = (row['product'] || row['Product'] || 'MIS').toUpperCase()
    const symbol = row['tradingsymbol'] || row['Symbol'] || ''
    const qty = parseFloat(row['quantity'] || row['Qty.'] || '1')
    const price = parseFloat(row['price'] || row['Avg. cost'] || '0')
    const dateStr = row['trade_date'] || row['Date'] || row['order_execution_time'] || ''

    if (!symbol || isNaN(price)) return

    // Determine market
    let market: Market = 'NSE F&O'
    if (exchange === 'MCX') market = 'MCX'
    else if (exchange === 'NSE' || exchange === 'BSE') {
      if (symbol.includes('FUT') || symbol.includes('OPT') || symbol.includes('CE') || symbol.includes('PE')) {
        market = 'NSE F&O'
      } else {
        market = product === 'MIS' ? 'Intraday Stocks' : 'Swing Stocks'
      }
    } else if (exchange === 'CDS') market = 'Forex'

    trades.push({
      symbol: symbol.replace(/\d{2}[A-Z]{3}\d{4}(CE|PE|FUT)?$/, '').trim() || symbol,
      market,
      direction: tradeType === 'BUY' || tradeType === 'B' ? 'LONG' : 'SHORT',
      entry_price: price,
      quantity: qty,
      entry_at: parseDate(dateStr),
      broker: 'Zerodha',
      import_source: 'zerodha',
      trade_type: product === 'MIS' ? 'Intraday' : product === 'CNC' ? 'Swing' : 'Intraday',
    })
  })

  return trades
}

// ══════════════════════════════════════════
// UPSTOX CSV PARSER
// ══════════════════════════════════════════
export function parseUpstoxCSV(csvText: string, userId: string): Partial<Trade>[] {
  const { data } = Papa.parse(csvText, { header: true, skipEmptyLines: true })
  const rows: any[] = data
  const trades: Partial<Trade>[] = []

  rows.forEach(row => {
    const isBuy = (row['Transaction Type'] || row['type'] || '').toUpperCase().includes('BUY')
    const symbol = row['Symbol'] || row['Instrument'] || row['scrip_name'] || ''
    const price = parseFloat(row['Price'] || row['trade_price'] || row['Avg Rate'] || '0')
    const qty = parseFloat(row['Quantity'] || row['quantity'] || '1')
    const dateStr = row['Date'] || row['trade_date'] || ''
    const exchange = (row['Exchange'] || row['exchange'] || 'NSE').toUpperCase()

    if (!symbol || isNaN(price)) return

    let market: Market = 'NSE F&O'
    if (exchange === 'MCX') market = 'MCX'
    else if (symbol.includes('CE') || symbol.includes('PE') || symbol.includes('FUT')) market = 'NSE F&O'
    else market = 'Intraday Stocks'

    trades.push({
      symbol: symbol.trim(),
      market,
      direction: isBuy ? 'LONG' : 'SHORT',
      entry_price: price,
      quantity: qty,
      entry_at: parseDate(dateStr),
      broker: 'Upstox',
      import_source: 'upstox',
      trade_type: 'Intraday',
    })
  })

  return trades
}

// ══════════════════════════════════════════
// ANGELONE CSV PARSER
// ══════════════════════════════════════════
export function parseAngelOneCSV(csvText: string, userId: string): Partial<Trade>[] {
  const { data } = Papa.parse(csvText, { header: true, skipEmptyLines: true })
  const rows: any[] = data
  const trades: Partial<Trade>[] = []

  rows.forEach(row => {
    const side = (row['Side'] || row['Buy/Sell'] || row['B/S'] || '').toUpperCase()
    const symbol = row['Symbol'] || row['Instrument'] || row['scrip'] || ''
    const price = parseFloat(row['Price'] || row['Avg Price'] || row['Rate'] || '0')
    const qty = parseFloat(row['Qty'] || row['Quantity'] || '1')
    const dateStr = row['Date'] || row['Trade Date'] || ''
    const exchange = (row['Exchange'] || 'NSE').toUpperCase()

    if (!symbol || isNaN(price)) return

    let market: Market = 'NSE F&O'
    if (exchange === 'MCX') market = 'MCX'
    else if (symbol.includes('CE') || symbol.includes('PE')) market = 'NSE F&O'
    else market = 'Intraday Stocks'

    trades.push({
      symbol: symbol.trim(),
      market,
      direction: side === 'B' || side === 'BUY' ? 'LONG' : 'SHORT',
      entry_price: price,
      quantity: qty,
      entry_at: parseDate(dateStr),
      broker: 'AngelOne',
      import_source: 'angelone',
      trade_type: 'Intraday',
    })
  })

  return trades
}

function parseDate(str: string): string {
  if (!str) return new Date().toISOString()
  // Try DD-MM-YYYY HH:MM:SS (Zerodha format)
  const zerodha = str.match(/(\d{2})-(\d{2})-(\d{4})\s*(\d{2}:\d{2}:\d{2})?/)
  if (zerodha) {
    const [, dd, mm, yyyy, time] = zerodha
    return new Date(`${yyyy}-${mm}-${dd}T${time || '09:15:00'}+05:30`).toISOString()
  }
  // Try YYYY-MM-DD
  try { return new Date(str).toISOString() } catch { return new Date().toISOString() }
}

export function detectBroker(csvText: string): 'zerodha' | 'upstox' | 'angelone' | 'unknown' {
  const firstLine = csvText.slice(0, 300).toLowerCase()
  if (firstLine.includes('tradingsymbol') || firstLine.includes('trade_id') || firstLine.includes('kite')) return 'zerodha'
  if (firstLine.includes('upstox') || firstLine.includes('transaction type')) return 'upstox'
  if (firstLine.includes('angelone') || firstLine.includes('angel') || firstLine.includes('b/s')) return 'angelone'
  return 'unknown'
}
