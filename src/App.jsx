import { useState, useMemo } from 'react'
import './App.css'

const BASE_RATES = [
  { termYears: 3, termMonths: 36, newRate: 5.74, newApr: 5.99, usedRate: 6.24, usedApr: 6.49 },
  { termYears: 5, termMonths: 60, newRate: 5.99, newApr: 6.24, usedRate: 6.49, usedApr: 6.74 },
  { termYears: 7, termMonths: 84, newRate: 6.24, newApr: 6.49, usedRate: 6.74, usedApr: 6.99 },
  { termYears: 10, termMonths: 120, newRate: 6.49, newApr: 6.74, usedRate: 6.99, usedApr: 7.24 },
  { termYears: 12, termMonths: 144, newRate: 6.74, newApr: 6.99, usedRate: 7.24, usedApr: 7.49 },
  { termYears: 15, termMonths: 180, newRate: 6.99, newApr: 7.24, usedRate: 7.49, usedApr: 7.74 },
  { termYears: 20, termMonths: 240, newRate: 7.24, newApr: 7.49, usedRate: 7.74, usedApr: 7.99 },
]

const CREDIT_TIERS = [
  { label: 'Excellent (750+)', value: 'excellent', adj: 0 },
  { label: 'Good (700-749)', value: 'good', adj: 0.5 },
  { label: 'Fair (650-699)', value: 'fair', adj: 1.25 },
]
const SORT_OPTIONS = [
  { label: 'Low Rate', value: 'lowRate' }, { label: 'High Rate', value: 'highRate' },
  { label: 'Low Payment', value: 'lowPayment' }, { label: 'High Payment', value: 'highPayment' },
  { label: 'Short Term', value: 'shortTerm' }, { label: 'Long Term', value: 'longTerm' },
]

function calcMonthly(p, r, m) { if (r === 0 || m === 0) return 0; const mr = r / 100 / 12; return (p * mr * Math.pow(1 + mr, m)) / (Math.pow(1 + mr, m) - 1) }
function fmt(n) { return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }) }

export default function App() {
  const [loanType, setLoanType] = useState('new')
  const [rvValue, setRvValue] = useState(120000)
  const [downPayment, setDownPayment] = useState(24000)
  const [creditTier, setCreditTier] = useState('excellent')
  const [autoDraft, setAutoDraft] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all')
  const [termFilter, setTermFilter] = useState('all')
  const [sortBy, setSortBy] = useState('lowRate')

  const [applied, setApplied] = useState({ loanType: 'new', rvValue: 120000, downPayment: 24000, creditTier: 'excellent', autoDraft: false })

  const [calcTerm, setCalcTerm] = useState(120)
  const [calcRate, setCalcRate] = useState(6.74)
  const [calcPrice, setCalcPrice] = useState(120000)
  const [calcDown, setCalcDown] = useState(24000)
  const [calcTradeIn, setCalcTradeIn] = useState(0)
  const [calcTradeOwed, setCalcTradeOwed] = useState(0)

  const ltvPct = rvValue > 0 ? ((rvValue - downPayment) / rvValue * 100).toFixed(2) : 0
  const downPct = rvValue > 0 ? Math.round(downPayment / rvValue * 100) : 0
  const handleDownPct = (e) => {
    const v = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10)
    const pct = isNaN(v) ? 0 : Math.min(v, 100)
    setDownPayment(Math.round(rvValue * pct / 100))
  }
  const applyRates = () => setApplied({ loanType, rvValue, downPayment, creditTier, autoDraft })

  const aLoanAmount = Math.max(0, applied.rvValue - applied.downPayment)
  const aCreditAdj = CREDIT_TIERS.find(c => c.value === applied.creditTier).adj
  const aDraftDiscount = applied.autoDraft ? 0.25 : 0
  const aCreditLabel = CREDIT_TIERS.find(c => c.value === applied.creditTier).label
  const allTerms = [...new Set(BASE_RATES.map(r => r.termYears))].filter(t => t <= 7)

  const rateCards = useMemo(() => {
    let cards = []
    const makeCard = (r, type) => {
      const isUsed = type === 'used'
      const rate = +((isUsed ? r.usedRate : r.newRate) + aCreditAdj - aDraftDiscount).toFixed(2)
      const apr = +((isUsed ? r.usedApr : r.newApr) + aCreditAdj - aDraftDiscount).toFixed(2)
      return { ...r, rate, apr, monthly: calcMonthly(aLoanAmount, apr, r.termMonths), type }
    }
    if (applied.loanType === 'refinance') {
      BASE_RATES.forEach(r => cards.push(makeCard(r, 'used')))
    } else {
      const showNew = typeFilter === 'all' || typeFilter === 'new'
      const showUsed = typeFilter === 'all' || typeFilter === 'used'
      BASE_RATES.forEach(r => { if (showNew) cards.push(makeCard(r, 'new')); if (showUsed) cards.push(makeCard(r, 'used')) })
    }
    if (termFilter !== 'all') cards = cards.filter(c => c.termYears === Number(termFilter))
    const sorters = { lowRate: (a, b) => a.rate - b.rate, highRate: (a, b) => b.rate - a.rate, lowPayment: (a, b) => a.monthly - b.monthly, highPayment: (a, b) => b.monthly - a.monthly, shortTerm: (a, b) => a.termMonths - b.termMonths, longTerm: (a, b) => b.termMonths - a.termMonths }
    return [...cards].sort(sorters[sortBy])
  }, [applied, aLoanAmount, aCreditAdj, aDraftDiscount, typeFilter, termFilter, sortBy])

  const calcLoanAmt = Math.max(0, calcPrice - calcDown + calcTradeOwed - calcTradeIn)
  const calcMonthlyPmt = calcMonthly(calcLoanAmt, calcRate, calcTerm)
  const calcTotalInterest = calcMonthlyPmt * calcTerm - calcLoanAmt
  const calcTotalCost = calcMonthlyPmt * calcTerm
  const handleVal = (setter) => (e) => { const v = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10); setter(isNaN(v) ? 0 : v) }
  const CTA_INDEX = 3

  return (
    <div className="app"><div className="main-card">
      <div className="header">
        <h1>RV, Motorhome &amp; Travel Trailer loan rates today</h1>
        <div className="reviews"><div className="reviews-label">REVIEWS</div><div className="reviews-score"><span className="number">4.8</span><span className="stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span><span className="count">(23,311 reviews)</span></div></div>
      </div>
      <div className="section-label">Vehicle Type</div>
      <div className="pill-toggle">
        {['new', 'used', 'refinance'].map(t => (<button key={t} className={loanType === t ? 'active' : ''} onClick={() => setLoanType(t)}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>))}
      </div>
      <div className="input-row">
        <div className="field"><div className="field-label">RV Value</div><div className="field-input"><input type="text" value={'$ ' + rvValue.toLocaleString()} onChange={handleVal(setRvValue)} /><span className="suffix">{ltvPct}% LTV</span></div></div>
        <div className="field"><div className="field-label">Down Payment</div><div className="field-input"><input type="text" value={'$ ' + downPayment.toLocaleString()} onChange={handleVal(setDownPayment)} /><div className="divider"></div><input className="pct-input" type="text" value={downPct + '%'} onChange={handleDownPct} /></div></div>
        <div className="field"><div className="field-label">Credit Score</div><div className="field-input"><select value={creditTier} onChange={e => setCreditTier(e.target.value)}>{CREDIT_TIERS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div></div>
        <button className="btn-see-rates" onClick={applyRates}>See Rates</button>
      </div>
      <div className="auto-draft-row">
        <label className="toggle-switch"><input type="checkbox" checked={autoDraft} onChange={e => setAutoDraft(e.target.checked)} /><span className="toggle-slider"></span></label>
        <div><span className="toggle-label-text">Auto Draft Discount</span><span className="toggle-desc"> &mdash; Save 0.25% when you enroll in automatic payments</span></div>
      </div>
      <div className="filter-row">
        {loanType !== 'refinance' && <div className="filter-pills">{['all', 'new', 'used'].map(f => (<button key={f} className={typeFilter === f ? 'active' : ''} onClick={() => setTypeFilter(f)}>{f.toUpperCase()}</button>))}</div>}
        <div className="term-filter"><span className="term-label">Loan term:</span><div className="term-pills"><button className={termFilter === 'all' ? 'active' : ''} onClick={() => setTermFilter('all')}>All</button>{allTerms.map(t => (<button key={t} className={termFilter === String(t) ? 'active' : ''} onClick={() => setTermFilter(String(t))}>{t} Year</button>))}</div></div>
        <div className="sort-by"><span className="sort-label">Sort By</span><select value={sortBy} onChange={e => setSortBy(e.target.value)}>{SORT_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
      </div>
      <div className="summary">You are viewing {typeFilter === 'all' ? 'new & used' : typeFilter} RV rates for a {fmt(applied.rvValue)} RV &middot; {fmt(aLoanAmount)} loan amount &middot; {aCreditLabel} credit{applied.autoDraft && ' · Auto Draft applied'}</div>
      <div className="rate-rows">
        {rateCards.map((card, i) => (
          <>
            <div className="rate-row" key={card.type + '-' + card.termMonths}>
              <div className={`badge-col ${card.type === 'new' ? 'new-badge' : 'used-badge'}`}>{card.type === 'new' ? 'NEW RV' : 'USED RV'}</div>
              <div className="row-content">
                <div className="col"><div className="main-value">{card.rate.toFixed(2)}% / {card.apr.toFixed(2)}%</div><div className="sub-label">Rate/APR</div></div>
                <div className="col"><div className="main-value">{fmt(aLoanAmount)}</div><div className="sub-label">Loan amount</div></div>
                <div className="col"><div className="main-value">{fmt(Math.round(card.monthly))}/mo</div><div className="sub-label">Est. payment</div></div>
                <div className="col"><div className="main-value">{card.termYears} years</div><div className="sub-label">Term</div></div>
              </div>
              <button className="btn-get-started">Get Started</button>
            </div>
            {i === CTA_INDEX && <div className="cta-inline" key="cta"><div className="cta-left"><div className="cta-icon">&#128666;</div><div><div className="cta-title">Ready to start your application?</div><div className="cta-sub">Our team will walk you through your options.</div></div></div><button className="btn-cta">Get an RV Loan Quote</button></div>}
          </>
        ))}
      </div>
    </div>
      <div className="calculator">
        <h2>Payment Calculator</h2>
        <div className="calc-grid">
          <div className="calc-group slider-group"><label>Loan Term: {calcTerm} months ({(calcTerm / 12).toFixed(1)} years)</label><input type="range" min="24" max="240" step="12" value={calcTerm} onChange={e => setCalcTerm(+e.target.value)} /><div className="slider-labels"><span>24 mo</span><span>240 mo</span></div></div>
          <div className="calc-group"><label>Interest Rate (%)</label><input type="number" step="0.01" value={calcRate} onChange={e => setCalcRate(+e.target.value)} /></div>
          <div className="calc-group"><label>Purchase Price</label><input type="text" value={'$' + calcPrice.toLocaleString()} onChange={handleVal(setCalcPrice)} /></div>
          <div className="calc-group"><label>Down Payment</label><input type="text" value={'$' + calcDown.toLocaleString()} onChange={handleVal(setCalcDown)} /></div>
          <div className="calc-group"><label>Trade-in Value</label><input type="text" value={'$' + calcTradeIn.toLocaleString()} onChange={handleVal(setCalcTradeIn)} /></div>
          <div className="calc-group"><label>Amount Owed on Trade-in</label><input type="text" value={'$' + calcTradeOwed.toLocaleString()} onChange={handleVal(setCalcTradeOwed)} /></div>
          <div className="calc-result"><div className="label">{calcTerm} months at {calcRate}% APR</div><div className="big-number">{fmt(Math.round(calcMonthlyPmt))}/mo</div><div className="calc-sublabel">Estimated Monthly Payment</div><div className="calc-breakdown"><span>Financed: <strong>{fmt(calcLoanAmt)}</strong></span><span>Total Interest: <strong>{fmt(Math.max(0, Math.round(calcTotalInterest)))}</strong></span><span>Total Cost: <strong>{fmt(Math.max(0, Math.round(calcTotalCost)))}</strong></span></div></div>
        </div>
      </div>
      <div className="disclaimer">Rates shown are for qualified borrowers. Actual rate will vary based on creditworthiness, loan-to-value ratio, RV age, and other factors. All loans subject to credit approval. Rates subject to change without notice. Auto draft discount of 0.25% requires enrollment in automatic payments.</div>
    </div>
  )
}
