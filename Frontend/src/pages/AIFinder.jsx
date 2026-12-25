import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, RotateCcw, Send, Sparkles } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_URL || ''
const suggestions = [
  'Buy a 3 bedroom home in Bengaluru',
  'Rent a quiet 2 bedroom in Pune under ₹40,000',
  'Show me a villa near good schools',
]

function formatPrice(value, purpose) {
  const price = Number(value)
  if (!Number.isFinite(price)) return 'Price on request'
  if (String(purpose).toLowerCase() === 'rent') {
    return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(price)} / month`
  }
  if (price >= 10000000) return `₹${(price / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`
  if (price >= 100000) return `₹${(price / 100000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} L`
  return `₹${new Intl.NumberFormat('en-IN').format(price)}`
}

function PropertyResult({ property }) {
  const image = property.images?.[0]
  return <Link to={`/properties/${property.id}`} className="group grid grid-cols-[5rem_1fr] overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
    {image
      ? <img src={image} alt="" loading="lazy" className="h-full min-h-20 w-20 object-cover" />
      : <div className="grid min-h-20 w-20 place-items-center bg-forest-50 text-forest-700"><Sparkles size={18}/></div>}
    <span className="min-w-0 p-3">
      <strong className="block truncate text-sm text-stone-900">{property.title || 'Property listing'}</strong>
      <span className="mt-1 block truncate text-xs text-stone-500">{[property.locality, property.city].filter(Boolean).join(', ') || 'Location not specified'}</span>
      <span className="mt-1 block text-xs text-stone-600">{[property.beds && `${property.beds} bed`, property.baths && `${property.baths} bath`, property.area && `${property.area} sq ft`].filter(Boolean).join(' · ')}</span>
      <span className="mt-1 block text-sm font-semibold text-forest-700">{formatPrice(property.price, property.purpose)}</span>
    </span>
  </Link>
}

export default function AIFinder() {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState('')
  const [state, setState] = useState({})
  const chatRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    fetch(`${API_BASE}/api/ai/status`).then((response) => response.json()).then((data) => {
      setMode(data.apiConfigured ? `AI finder · ${data.model}` : 'Home finder · listing match mode')
    }).catch(() => setMode('Home finder'))
  }, [])

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages, busy])

  async function submit(text) {
    const content = text.trim()
    if (!content || busy) return
    const nextMessages = [...messages, { role: 'user', content }]
    setMessages(nextMessages)
    setDraft('')
    setBusy(true)
    try {
      const response = await fetch(`${API_BASE}/api/ai/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages, state }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'The home finder could not complete that search.')
      setState(data.state || {})
      setMessages([...nextMessages, { role: 'assistant', content: data.reply, properties: data.properties || [] }])
    } catch (error) {
      setMessages([...nextMessages, { role: 'assistant', content: `${error.message} Check that the Estately backend is running.` }])
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  function reset() {
    setMessages([])
    setState({})
    setDraft('')
    inputRef.current?.focus()
  }

  return <div className="ai-finder-page page-enter min-h-[calc(100vh-9rem)] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-forest-50/70 via-stone-50 to-stone-50 py-8 sm:py-12">
    <div className="container-x grid max-w-6xl items-center gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-14">
      <section className="max-w-lg">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-forest-700"><Sparkles size={15}/> A more personal way to search</p>
        <h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">Let’s find a place that fits.</h1>
        <p className="mt-4 text-sm leading-6 text-stone-600">Tell us what home means to you. Refine your search by budget, location, space and the details that matter.</p>
        <div className="mt-6 rounded-2xl border border-forest-100 bg-white/80 p-4 text-sm text-stone-600 shadow-sm">
          <p className="font-semibold text-stone-800">Real Estately listings</p>
          <p className="mt-1">Results come from approved homes currently available on Estately.</p>
        </div>
        <p className="mt-4 text-xs text-stone-500" role="status">{mode || 'Connecting to listings…'}</p>
      </section>

      <section className="flex h-[min(690px,75vh)] min-h-[540px] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl" aria-label="AI property finder">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-stone-100 px-5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-600 text-white"><Sparkles size={18}/></span>
          <span className="flex-1"><strong className="block text-sm">Your home finder</strong><small className="text-xs text-stone-500">Ready when you are</small></span>
          <button type="button" onClick={reset} className="grid h-10 w-10 place-items-center rounded-xl text-stone-500 transition hover:bg-stone-100" aria-label="Start a new search"><RotateCcw size={17}/></button>
        </header>

        <div ref={chatRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
          {!messages.length && <>
            <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-stone-100 px-4 py-3 text-sm leading-6 text-stone-700">Hi, I’m your Estately home finder. What are you looking for? Share a city, budget, number of bedrooms, or the kind of place you have in mind.</div>
            <div className="flex flex-col items-start gap-2 pl-2">{suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => submit(suggestion)} className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-xs text-stone-600 transition hover:border-forest-300 hover:bg-forest-50">{suggestion}</button>)}</div>
          </>}
          {messages.map((message, index) => <div key={`${message.role}-${index}`} className={message.role === 'user' ? 'ml-auto max-w-[88%]' : 'max-w-[92%]'}>
            <p className={`whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? 'rounded-tr-sm bg-forest-600 text-white' : 'rounded-tl-sm bg-stone-100 text-stone-700'}`}>{message.content}</p>
            {!!message.properties?.length && <div className="mt-2 grid gap-2">{message.properties.slice(0, 8).map((property) => <PropertyResult key={property.id} property={property}/>)}</div>}
          </div>)}
          {busy && <p className="w-fit rounded-2xl bg-stone-100 px-4 py-3 text-sm text-stone-500">Searching available homes…</p>}
        </div>

        <form onSubmit={(event) => { event.preventDefault(); submit(draft) }} className="m-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:m-4">
          <label htmlFor="finder-prompt" className="sr-only">Describe the home you are looking for</label>
          <textarea id="finder-prompt" ref={inputRef} rows="2" maxLength="1800" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(draft) } }} placeholder="Describe your ideal home…" className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-stone-400" />
          <div className="mt-2 flex items-center justify-between"><span className="text-[11px] text-stone-400">Enter to send · Shift + Enter for a new line</span><button type="submit" disabled={busy || !draft.trim()} className="btn-primary min-h-10 px-3.5 disabled:cursor-wait disabled:opacity-50">Find homes <Send size={14}/></button></div>
        </form>
        <p className="pb-3 text-center text-[11px] text-stone-400">Property availability and details come from individual listings.</p>
      </section>
    </div>
  </div>
}
