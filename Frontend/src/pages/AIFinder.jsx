import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Home, RotateCcw, Search, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cities, types } from '../data/properties'

function formatPrice(value, purpose) {
  const price = Number(value)
  if (!Number.isFinite(price)) return 'Price on request'
  if (purpose === 'Rent') return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(price)} / month`
  if (price >= 10000000) return `₹${(price / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`
  if (price >= 100000) return `₹${(price / 100000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} L`
  return `₹${new Intl.NumberFormat('en-IN').format(price)}`
}

function PropertyResult({ property }) {
  const image = property.images?.[0]
  return <Link to={`/properties/${property.id}`} className="group grid grid-cols-[5rem_1fr] overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
    {image
      ? <img src={image} alt="" loading="lazy" className="h-full min-h-20 w-20 object-cover" />
      : <div className="grid min-h-20 w-20 place-items-center bg-forest-50 text-forest-700"><Home size={18}/></div>}
    <span className="min-w-0 p-3">
      <strong className="block truncate text-sm text-stone-900">{property.title || 'Property listing'}</strong>
      <span className="mt-1 block truncate text-xs text-stone-500">{[property.locality, property.city].filter(Boolean).join(', ') || 'Location not specified'}</span>
      <span className="mt-1 block text-xs text-stone-600">{[property.beds > 0 && `${property.beds} bed`, property.baths > 0 && `${property.baths} bath`, property.area && `${Number(property.area).toLocaleString('en-IN')} sq ft`].filter(Boolean).join(' · ')}</span>
      <span className="mt-1 block text-sm font-semibold text-forest-700">{formatPrice(property.price, property.purpose)}</span>
    </span>
  </Link>
}

const cityOptions = [...new Set([...cities, 'Delhi', 'Hyderabad', 'Chennai', 'Kolkata', 'Jaipur', 'Gurugram', 'Noida'])]
const steps = [
  { key: 'purpose', prompt: 'Are you looking to buy or rent?', options: [{ label: 'Buy a home', value: 'Buy' }, { label: 'Rent a home', value: 'Rent' }] },
  { key: 'city', prompt: 'Which city should I search in?', options: [{ label: 'Any city', value: '' }, ...cityOptions.map((city) => ({ label: city, value: city }))] },
  { key: 'budget', prompt: 'What budget works for you?', optionsFor: (answers) => answers.purpose === 'Rent'
    ? [{ label: 'Any budget', value: '' }, { label: 'Under ₹20,000', minPrice: 0, maxPrice: 20000 }, { label: '₹20,000–₹50,000', minPrice: 20000, maxPrice: 50000 }, { label: '₹50,000–₹1 lakh', minPrice: 50000, maxPrice: 100000 }, { label: '₹1 lakh+', minPrice: 100000 }]
    : [{ label: 'Any budget', value: '' }, { label: 'Under ₹50 lakh', minPrice: 0, maxPrice: 5000000 }, { label: '₹50 lakh–₹1 crore', minPrice: 5000000, maxPrice: 10000000 }, { label: '₹1–₹2 crore', minPrice: 10000000, maxPrice: 20000000 }, { label: '₹2 crore+', minPrice: 20000000 }] },
  { key: 'type', prompt: 'What kind of property do you prefer?', options: [{ label: 'Any type', value: '' }, ...types.map((type) => ({ label: type, value: type }))] },
  { key: 'beds', prompt: 'How many bedrooms do you need?', options: [{ label: 'Any', value: '' }, ...[1, 2, 3, 4].map((count) => ({ label: `${count}${count === 4 ? '+' : ''} bedroom${count > 1 ? 's' : ''}`, value: String(count) }))] },
]

const initialMessages = [
  { role: 'assistant', content: 'I’ll ask a few quick questions, then show matching Estately homes. Choose “Any” whenever you want to skip a filter.' },
  { role: 'assistant', content: steps[0].prompt },
]

export default function AIFinder() {
  const { searchProperties, recordRecommendationSearch } = useApp()
  const [messages, setMessages] = useState(initialMessages)
  const [stepIndex, setStepIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const currentStep = steps[stepIndex]
  const options = currentStep?.optionsFor ? currentStep.optionsFor(answers) : currentStep?.options || []

  async function choose(option) {
    if (!currentStep || busy) return
    const nextAnswers = { ...answers, [currentStep.key]: option.value }
    if (currentStep.key === 'budget') {
      nextAnswers.minPrice = option.minPrice
      nextAnswers.maxPrice = option.maxPrice
    }
    setAnswers(nextAnswers)
    setError('')
    setMessages((current) => [...current, { role: 'user', content: option.label }])

    if (stepIndex < steps.length - 1) {
      const nextIndex = stepIndex + 1
      setStepIndex(nextIndex)
      setMessages((current) => [...current, { role: 'assistant', content: steps[nextIndex].prompt }])
      return
    }

    setBusy(true)
    setMessages((current) => [...current, { role: 'assistant', content: 'Searching available homes…' }])
    const params = new URLSearchParams({ purpose: nextAnswers.purpose, sort: 'popular', limit: '8' })
    if (nextAnswers.city) params.set('city', nextAnswers.city)
    if (nextAnswers.type) params.set('type', nextAnswers.type)
    if (nextAnswers.beds) params.set('minBeds', nextAnswers.beds)
    if (nextAnswers.minPrice !== undefined) params.set('minPrice', String(nextAnswers.minPrice))
    if (nextAnswers.maxPrice !== undefined) params.set('maxPrice', String(nextAnswers.maxPrice))
    recordRecommendationSearch(Object.fromEntries(params.entries()))
    try {
      const data = await searchProperties(params)
      setResult(data)
      setMessages((current) => [
        ...current.slice(0, -1),
        { role: 'assistant', content: data.total ? `I found ${data.total.toLocaleString('en-IN')} matching home${data.total === 1 ? '' : 's'}. Here are the top results.` : 'I couldn’t find homes for all those choices. Start over and try a broader budget, city, or property type.', properties: data.properties || [] },
      ])
    } catch (requestError) {
      setError(requestError.message || 'Could not load properties. Check that the backend is running.')
      setMessages((current) => current.slice(0, -1))
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    setMessages(initialMessages)
    setStepIndex(0)
    setAnswers({})
    setResult(null)
    setError('')
    setBusy(false)
  }

  return <div className="ai-finder-page page-enter min-h-[calc(100vh-9rem)] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-forest-50/70 via-stone-50 to-stone-50 py-8 sm:py-12">
    <div className="container-x grid max-w-6xl items-center gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-14">
      <section className="max-w-lg">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-forest-700"><Sparkles size={15}/> A more personal way to search</p>
        <h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">Let’s find a place that fits.</h1>
        <p className="mt-4 text-sm leading-6 text-stone-600">Choose a few preferences and get live matches from approved Estately listings. No typing or waiting for an AI reply.</p>
        <div className="mt-6 rounded-2xl border border-forest-100 bg-white/80 p-4 text-sm text-stone-600 shadow-sm">
          <p className="font-semibold text-stone-800">Your choices stay flexible</p>
          <p className="mt-1">Skip any filter with “Any”. You can change the choices and search again at any time.</p>
        </div>
        <Link to="/properties" className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-forest-700 hover:underline">Open all filters <ArrowRight size={15}/></Link>
      </section>

      <section className="flex h-[min(720px,78vh)] min-h-[560px] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl" aria-label="Guided property finder">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-stone-100 px-5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-600 text-white"><Sparkles size={18}/></span>
          <span className="flex-1"><strong className="block text-sm">Find your next home</strong><small className="text-xs text-stone-500">Step {Math.min(stepIndex + 1, steps.length)} of {steps.length}{result ? ' · Results ready' : ''}</small></span>
          <button type="button" onClick={reset} disabled={busy} className="grid h-10 w-10 place-items-center rounded-xl text-stone-500 transition hover:bg-stone-100 disabled:opacity-50" aria-label="Start a new search"><RotateCcw size={17}/></button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
          {messages.map((message, index) => <div key={`${message.role}-${index}`} className={message.role === 'user' ? 'ml-auto max-w-[88%]' : 'max-w-[94%]'}>
            <p className={`whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? 'rounded-tr-sm bg-forest-600 text-white' : 'rounded-tl-sm bg-stone-100 text-stone-700'}`}>{message.content}</p>
            {!!message.properties?.length && <div className="mt-2 grid gap-2">{message.properties.slice(0, 8).map((property) => <PropertyResult key={property.id} property={property}/>)}</div>}
          </div>)}

          {currentStep && !busy && !result && <div className="ml-1 flex flex-wrap gap-2" aria-label={currentStep.prompt}>
            {options.map((option) => <button key={`${currentStep.key}-${option.label}`} type="button" onClick={() => choose(option)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:border-forest-400 hover:bg-forest-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-600">
              {answers[currentStep.key] === option.value && <Check size={14}/>} {option.label}
            </button>)}
          </div>}
          {busy && <p className="flex w-fit items-center gap-2 rounded-2xl bg-stone-100 px-4 py-3 text-sm text-stone-500"><Search size={14} className="animate-pulse"/>Checking current listings…</p>}
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error} <button type="button" onClick={reset} className="ml-1 font-semibold underline">Start again</button></p>}
          {result && <div className="flex justify-end"><button type="button" onClick={reset} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-stone-200 px-3 text-sm font-semibold text-stone-700 hover:border-forest-300"><RotateCcw size={14}/> Change choices</button></div>}
        </div>

        <div className="border-t border-stone-100 px-4 py-3 text-center text-[11px] text-stone-400">Matches use live availability from Estately listings.</div>
      </section>
    </div>
  </div>
}
