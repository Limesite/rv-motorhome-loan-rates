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

const CREDIT_PRESETS = [
  { label: 'Outstanding 800+', min: 800, max: 850, adj: -0.25 },
  { label: 'Excellent 780 - 799', min: 780, max: 799, adj: 0 },
  { label: 'Very good 740 - 779', min: 740, max: 779, adj: 0.25 },
  { label: 'Fairly good 720 - 739', min: 720, max: 739, adj: 0.5 },
  { label: 'Good 700 - 719', min: 700, max: 719, adj: 0.75 },
  { label: 'Decent 680 - 699', min: 680, max: 699, adj: 1.0 },
  { label: 'Average 660 - 679', min: 660, max: 679, adj: 1.25 },
]
function getCreditAdj(score) {
  const s = Number(score)
  if (s >= 800) return -0.25
  if (s >= 780) return 0
  if (s >= 740) return 0.25
  if (s >= 720) return 0.5
  if (s >= 700) return 0.75
  if (s >= 680) return 1.0
  if (s >= 660) return 1.25
  return 1.5
}
function getCreditLabel(score) {
  const s = Number(score)
  const p = CREDIT_PRESETS.find(p => s >= p.min && s <= p.max)
  return p ? p.label : `Score: ${s}`
}
const SORT_OPTIONS = [
  { label: 'Low Rate', value: 'lowRate' }, { label: 'High Rate', value: 'highRate' },
  { label: 'Low Payment', value: 'lowPayment' }, { label: 'High Payment', value: 'highPayment' },
  { label: 'Short Term', value: 'shortTerm' }, { label: 'Long Term', value: 'longTerm' },
]

function calcMonthly(p, r, m) { if (r === 0 || m === 0) return 0; const mr = r / 100 / 12; return (p * mr * Math.pow(1 + mr, m)) / (Math.pow(1 + mr, m) - 1) }
function fmt(n) { return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }) }

const VEHICLE_CATEGORIES = [
  { key: 'rv', label: 'RV', abbr: 'RV', icon: '/icon-rv.png' },
  { key: 'motorhome', label: 'Motorhome', abbr: 'MH', icon: '/icon-motorhome.png' },
  { key: 'travel-trailer', label: 'Travel Trailer', abbr: 'TT', icon: '/icon-travel-trailer.png' },
]

export default function App() {
  const [loanType, setLoanType] = useState('new')
  const [vehicleCategory, setVehicleCategory] = useState('rv')
  const [rvValue, setRvValue] = useState(120000)
  const [downPayment, setDownPayment] = useState(24000)
  const [creditScore, setCreditScore] = useState(740)
  const [autoDraft, setAutoDraft] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all')
  const [termFilter, setTermFilter] = useState('all')
  const [sortBy, setSortBy] = useState('lowRate')

  const [applied, setApplied] = useState({ loanType: 'new', rvValue: 120000, downPayment: 24000, creditScore: 740, autoDraft: false })

  const [calcTerm, setCalcTerm] = useState(120)
  const [calcRate, setCalcRate] = useState(6.74)
  const [calcPrice, setCalcPrice] = useState(120000)
  const [calcDown, setCalcDown] = useState(24000)
  const [calcTradeIn, setCalcTradeIn] = useState(0)
  const [calcTradeOwed, setCalcTradeOwed] = useState(0)
  const [modalCard, setModalCard] = useState(null)

  const ltvPct = rvValue > 0 ? ((rvValue - downPayment) / rvValue * 100).toFixed(2) : 0
  const downPct = rvValue > 0 ? Math.round(downPayment / rvValue * 100) : 0
  const handleDownPct = (e) => {
    const v = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10)
    const pct = isNaN(v) ? 0 : Math.min(v, 100)
    setDownPayment(Math.round(rvValue * pct / 100))
  }
  const applyRates = () => setApplied({ loanType, rvValue, downPayment, creditScore, autoDraft })

  const aLoanAmount = Math.max(0, applied.rvValue - applied.downPayment)
  const aCreditAdj = getCreditAdj(applied.creditScore)
  const aDraftDiscount = applied.autoDraft ? 0.25 : 0
  const aCreditLabel = getCreditLabel(applied.creditScore)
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
      <div className="category-toggle">
        {VEHICLE_CATEGORIES.map(c => (<button key={c.key} className={vehicleCategory === c.key ? 'active' : ''} onClick={() => setVehicleCategory(c.key)}><img className="cat-icon" src={c.icon} alt={c.label} /> {c.label}</button>))}
      </div>
      <div className="input-row">
        <div className="field"><div className="field-label">RV Value</div><div className="field-input"><input type="text" value={'$ ' + rvValue.toLocaleString()} onChange={handleVal(setRvValue)} /><span className="suffix">{ltvPct}% LTV</span></div></div>
        <div className="field"><div className="field-label">Down Payment</div><div className="field-input"><input type="text" value={'$ ' + downPayment.toLocaleString()} onChange={handleVal(setDownPayment)} /><div className="divider"></div><input className="pct-input" type="text" value={downPct + '%'} onChange={handleDownPct} /></div></div>
        <div className="field"><div className="field-label">Credit Score</div><div className="field-input"><select value={creditScore} onChange={e => setCreditScore(Number(e.target.value))}>{CREDIT_PRESETS.map(p => <option key={p.min} value={p.min}>{p.label}</option>)}</select></div></div>
        <button className="btn-see-rates" onClick={applyRates}>See Rates</button>
      </div>
      <div className="auto-draft-row">
        <label className="toggle-switch"><input type="checkbox" checked={autoDraft} onChange={e => setAutoDraft(e.target.checked)} /><span className="toggle-slider"></span></label>
        <div><span className="toggle-label-text">Auto Draft Discount</span><span className="toggle-desc"> &mdash; Save 0.25% when you enroll in automatic payments</span></div>
      </div>
      <div className="filter-row">
        {loanType !== 'refinance' && <div className="filter-pills">{['all', 'new', 'used'].map(f => (<button key={f} className={typeFilter === f ? `active active-${f}` : ''} onClick={() => setTypeFilter(f)}>{f.toUpperCase()}</button>))}</div>}
        <div className="term-filter"><span className="term-label">Loan term:</span><div className="term-pills"><button className={termFilter === 'all' ? 'active' : ''} onClick={() => setTermFilter('all')}>All</button>{allTerms.map(t => (<button key={t} className={termFilter === String(t) ? 'active' : ''} onClick={() => setTermFilter(String(t))}>{t} Year</button>))}</div></div>
        <div className="sort-by"><span className="sort-label">Sort By</span><select value={sortBy} onChange={e => setSortBy(e.target.value)}>{SORT_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
      </div>
      <div className="summary">You are viewing {typeFilter === 'all' ? 'new & used' : typeFilter} {VEHICLE_CATEGORIES.find(c => c.key === vehicleCategory)?.label.toLowerCase()} rates for a {fmt(applied.rvValue)} {VEHICLE_CATEGORIES.find(c => c.key === vehicleCategory)?.label} &middot; {fmt(aLoanAmount)} loan amount &middot; {aCreditLabel} credit{applied.autoDraft && ' · Auto Draft applied'}</div>
      <div className="rate-rows">
        {rateCards.slice(0, 7).map((card, i) => (
          <>
            <div className="rate-row" key={card.type + '-' + card.termMonths}>
              <div className={`badge-col ${card.type === 'new' ? 'new-badge' : 'used-badge'}`}>{card.type === 'new' ? 'NEW' : 'USED'}{' '}{VEHICLE_CATEGORIES.find(c => c.key === vehicleCategory)?.abbr}</div>
              <div className="row-content">
                <div className="col"><div className="main-value">{card.rate.toFixed(2)}% / {card.apr.toFixed(2)}%</div><div className="sub-label">Rate/APR</div></div>
                <div className="col"><div className="main-value">{fmt(aLoanAmount)}</div><div className="sub-label">Loan amount</div></div>
                <div className="col"><div className="main-value">{fmt(Math.round(card.monthly))}/mo</div><div className="sub-label">Est. payment</div></div>
                <div className="col"><div className="main-value">{card.termYears} years</div><div className="sub-label">Term</div></div>
              </div>
              <button className="btn-get-started" onClick={() => setModalCard(card)}>Get Started</button>
            </div>
            {i === CTA_INDEX && <div className="cta-inline" key="cta"><div className="cta-left"><div className="cta-icon"><img src={VEHICLE_CATEGORIES.find(c => c.key === vehicleCategory)?.icon} alt="" style={{width:'24px',height:'24px',objectFit:'contain'}} /></div><div><div className="cta-title">Ready to start your application?</div><div className="cta-sub">Our team will walk you through your options.</div></div></div><button className="btn-cta">Get a {VEHICLE_CATEGORIES.find(c => c.key === vehicleCategory)?.label} Loan Quote</button></div>}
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
      {modalCard && (
        <div className="modal-overlay" onClick={() => setModalCard(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setModalCard(null)}>&times;</button>
            <h2 className="modal-title">You selected a great rate.</h2>
            <p className="modal-subtitle">Now let's get your {VEHICLE_CATEGORIES.find(c => c.key === vehicleCategory)?.label.toLowerCase()} loan ball rolling.</p>
            <div className="modal-rate-card">
              <div className="modal-rate-label">SELECTED RATE</div>
              <div className="modal-rate-value">{modalCard.rate.toFixed(2)}% / {modalCard.apr.toFixed(2)}%</div>
              <div className="modal-rate-sublabel">Rate / APR</div>
              <div className="modal-rate-details">{modalCard.termYears} years &middot; {fmt(aLoanAmount)} &middot; Est. {fmt(Math.round(modalCard.monthly))}/mo</div>
            </div>
            <div className="modal-section-label">Which {VEHICLE_CATEGORIES.find(c => c.key === vehicleCategory)?.label.toLowerCase()} are you financing?</div>
            <div className="modal-fields">
              <select defaultValue=""><option value="" disabled>Year (e.g., 2023)</option></select>
              <select defaultValue=""><option value="" disabled>Make (e.g., Winnebago)</option></select>
            </div>
            <div className="modal-fields-full">
              <select defaultValue=""><option value="" disabled>Model (e.g., Vista)</option></select>
            </div>
            <div className="modal-email-row">
              <input type="email" placeholder="Enter your email" />
              <div className="modal-email-divider"></div>
              <button className="modal-continue">Continue</button>
            </div>
            <div className="modal-or"><span>or</span></div>
            <button className="modal-google">
              <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
              Continue with Google
            </button>
            <p className="modal-disclaimer">By continuing, you agree to our <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>. Checking your rate won't affect your credit score.</p>
          </div>
        </div>
      )}
    </div>
  )
}
