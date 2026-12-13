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
  { label: 'Excellent', range: '750+', value: 'excellent', adj: 0 },
  { label: 'Good', range: '700-749', value: 'good', adj: 0.5 },
  { label: 'Fair', range: '650-699', value: 'fair', adj: 1.25 },
]

const SORT_OPTIONS = [
  { label: 'Low Rate', value: 'lowRate' },
  { label: 'High Rate', value: 'highRate' },
  { label: 'Low Payment', value: 'lowPayment' },
  { label: 'High Payment', value: 'highPayment' },
  { label: 'Short Term', value: 'shortTerm' },
  { label: 'Long Term', value: 'longTerm' },
]

function calcMonthly(principal, annualRate, months) {
  if (annualRate === 0 || months === 0) return 0
  const r = annualRate / 100 / 12
  return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
}

function fmt(n) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

export default function App() {
  const [loanType, setLoanType] = useState('new')
  const [rvValue, setRvValue] = useState(120000)
  const [creditTier, setCreditTier] = useState('excellent')
  const [autoDraft, setAutoDraft] = useState(false)
  const [sortBy, setSortBy] = useState('lowRate')
  const [calcTerm, setCalcTerm] = useState(120)
  const [calcRate, setCalcRate] = useState(6.74)
  const [calcPrice, setCalcPrice] = useState(120000)
  const [calcDown, setCalcDown] = useState(24000)
  const [calcTradeIn, setCalcTradeIn] = useState(0)
  const [calcTradeOwed, setCalcTradeOwed] = useState(0)

  const LTV = 0.8
  const loanAmount = rvValue * LTV
  const creditAdj = CREDIT_TIERS.find(c => c.value === creditTier).adj
  const draftDiscount = autoDraft ? 0.25 : 0

  const rateCards = useMemo(() => {
    const cards = BASE_RATES.map(r => {
      const isUsed = loanType === 'used' || loanType === 'refinance'
      const rate = +((isUsed ? r.usedRate : r.newRate) + creditAdj - draftDiscount).toFixed(2)
      const apr = +((isUsed ? r.usedApr : r.newApr) + creditAdj - draftDiscount).toFixed(2)
      const monthly = calcMonthly(loanAmount, apr, r.termMonths)
      return { ...r, rate, apr, monthly }
    })
    const sorters = {
      lowRate: (a, b) => a.rate - b.rate, highRate: (a, b) => b.rate - a.rate,
      lowPayment: (a, b) => a.monthly - b.monthly, highPayment: (a, b) => b.monthly - a.monthly,
      shortTerm: (a, b) => a.termMonths - b.termMonths, longTerm: (a, b) => b.termMonths - a.termMonths,
    }
    return [...cards].sort(sorters[sortBy])
  }, [loanType, loanAmount, creditAdj, draftDiscount, sortBy])

  const badgeClass = loanType === 'new' ? 'badge-new' : loanType === 'used' ? 'badge-used' : 'badge-refi'
  const badgeText = loanType === 'new' ? 'NEW RV' : loanType === 'used' ? 'USED RV' : 'REFINANCE'
  const creditLabel = CREDIT_TIERS.find(c => c.value === creditTier).label + ' (' + CREDIT_TIERS.find(c => c.value === creditTier).range + ')'

  const calcLoanAmt = Math.max(0, calcPrice - calcDown + calcTradeOwed - calcTradeIn)
  const calcMonthlyPmt = calcMonthly(calcLoanAmt, calcRate, calcTerm)
  const calcTotalInterest = calcMonthlyPmt * calcTerm - calcLoanAmt
  const calcTotalCost = calcMonthlyPmt * calcTerm

  return (
    <div className="app">
      <div className="header">
        <h1>RV, Motorhome &amp; Travel Trailer Loan Rate Table</h1>
        <div className="reviews"><span className="stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span> <span>4.8 &mdash; 23,311 Reviews</span></div>
      </div>

      <div className="type-toggle">
        {['new', 'used', 'refinance'].map(t => (
          <button key={t} className={loanType === t ? 'active' : ''} onClick={() => setLoanType(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="controls">
        <div className="controls-grid">
          <div className="control-group">
            <label>RV Value</label>
            <input type="text" value={'$' + rvValue.toLocaleString()} onChange={e => { const v = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10); if (!isNaN(v)) setRvValue(v) }} />
          </div>
          <div className="control-group">
            <label>LTV</label>
            <div className="ltv-display">80%</div>
          </div>
          <div className="control-group">
            <label>Loan Amount</label>
            <div className="loan-amount-display">{fmt(loanAmount)}</div>
          </div>
          <div className="control-group">
            <label>Credit Score</label>
            <select value={creditTier} onChange={e => setCreditTier(e.target.value)}>
              {CREDIT_TIERS.map(c => <option key={c.value} value={c.value}>{c.label} ({c.range})</option>)}
            </select>
          </div>
        </div>
        <div className="toggle-row">
          <div className="toggle-label">Auto Draft Discount <span>&mdash; Save 0.25% on your rate</span></div>
          <label className="toggle-switch">
            <input type="checkbox" checked={autoDraft} onChange={e => setAutoDraft(e.target.checked)} />
            <span className="toggle-slider"></span>
          </label>
        </div>
      </div>

      <div className="sort-row">
        <div className="rate-summary">
          Showing <strong>{loanType}</strong> RV rates for <strong>{fmt(loanAmount)}</strong> loan &bull; Credit: <strong>{creditLabel}</strong>
          {autoDraft && <> &bull; <strong>Auto Draft applied</strong></>}
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
          {SORT_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <div className="rate-cards">
        {rateCards.map(card => (
          <div className="rate-card" key={card.termMonths}>
            <span className={`badge ${badgeClass}`}>{badgeText}</span>
            <div className="term">{card.termYears}-Year Term</div>
            <div className="rate-info">
              <div className="rate-block">Rate<br /><span className="value">{card.rate.toFixed(2)}%</span></div>
              <div className="rate-block">APR<br /><span className="value">{card.apr.toFixed(2)}%</span></div>
            </div>
            <div className="loan-info">Loan Amount: {fmt(loanAmount)}</div>
            <div className="payment">Est. Monthly Payment: <span className="amount">{fmt(Math.round(card.monthly))}/mo</span></div>
            <button className="btn-get-started">Get Started</button>
          </div>
        ))}
      </div>

      <div className="calculator">
        <h2>Payment Calculator</h2>
        <div className="calc-grid">
          <div className="calc-group slider-group">
            <label>Loan Term: {calcTerm} months ({(calcTerm / 12).toFixed(1)} years)</label>
            <input type="range" min="24" max="240" step="12" value={calcTerm} onChange={e => setCalcTerm(+e.target.value)} />
            <div className="slider-labels"><span>24 mo</span><span>240 mo</span></div>
          </div>
          <div className="calc-group">
            <label>Interest Rate (%)</label>
            <input type="number" step="0.01" value={calcRate} onChange={e => setCalcRate(+e.target.value)} />
          </div>
          <div className="calc-group">
            <label>Purchase Price</label>
            <input type="text" value={'$' + calcPrice.toLocaleString()} onChange={e => { const v = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10); if (!isNaN(v)) setCalcPrice(v); else if (e.target.value === '' || e.target.value === '$') setCalcPrice(0) }} />
          </div>
          <div className="calc-group">
            <label>Down Payment</label>
            <input type="text" value={'$' + calcDown.toLocaleString()} onChange={e => { const v = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10); if (!isNaN(v)) setCalcDown(v); else if (e.target.value === '' || e.target.value === '$') setCalcDown(0) }} />
          </div>
          <div className="calc-group">
            <label>Trade-in Value</label>
            <input type="text" value={'$' + calcTradeIn.toLocaleString()} onChange={e => { const v = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10); if (!isNaN(v)) setCalcTradeIn(v); else if (e.target.value === '' || e.target.value === '$') setCalcTradeIn(0) }} />
          </div>
          <div className="calc-group">
            <label>Amount Owed on Trade-in</label>
            <input type="text" value={'$' + calcTradeOwed.toLocaleString()} onChange={e => { const v = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10); if (!isNaN(v)) setCalcTradeOwed(v); else if (e.target.value === '' || e.target.value === '$') setCalcTradeOwed(0) }} />
          </div>
          <div className="calc-result">
            <div className="label">{calcTerm} months at {calcRate}% APR</div>
            <div className="big-number">{fmt(Math.round(calcMonthlyPmt))}/mo</div>
            <div className="calc-sublabel">Estimated Monthly Payment</div>
            <div className="calc-breakdown">
              <span>Financed: <strong>{fmt(calcLoanAmt)}</strong></span>
              <span>Total Interest: <strong>{fmt(Math.max(0, Math.round(calcTotalInterest)))}</strong></span>
              <span>Total Cost: <strong>{fmt(Math.max(0, Math.round(calcTotalCost)))}</strong></span>
            </div>
          </div>
        </div>
      </div>

      <div className="cta">
        <h2>Get an RV Loan Quote</h2>
        <p>Adventure awaits. Competitive rates and flexible terms for RVs, motorhomes, and travel trailers.</p>
        <button>Get Started</button>
      </div>

      <div className="disclaimer">
        Rates shown are for qualified borrowers. Actual rate will vary based on creditworthiness, loan-to-value ratio, RV age, and other factors. All loans subject to credit approval. Rates subject to change without notice. Auto draft discount of 0.25% requires enrollment in automatic payments.
      </div>
    </div>
  )
}
