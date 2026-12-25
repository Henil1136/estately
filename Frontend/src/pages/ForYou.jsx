import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Heart, Search, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import PropertyCard from '../components/PropertyCard'

const PAGE_SIZE = 12

export default function ForYou() {
  const { user, getRecommendations } = useApp()
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ properties: [], total: 0, pages: 1, personalized: false, candidatePoolTruncated: false })
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) {
      setLoading(false)
      setData({ properties: [], total: 0, pages: 1, personalized: false, candidatePoolTruncated: false })
      return undefined
    }
    let active = true
    setLoading(true)
    setError('')
    getRecommendations({ page, limit: PAGE_SIZE }).then((result) => {
      if (active) setData(result)
    }).catch((requestError) => {
      if (active) setError(requestError.message || 'Recommendations could not be loaded.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [user?.id, page, getRecommendations])

  return <div className="for-you-page page-enter min-h-[70vh] bg-gradient-to-b from-stone-50 via-white to-stone-50 py-9 sm:py-14">
    <div className="container-x max-w-7xl">
      <header className="mb-8 max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-forest-700"><Sparkles size={15}/> Personalised for you</p>
        <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Homes that fit what you like.</h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">We rank available homes using your recent searches, saved homes, and how long you explore each property. Save or explore listings to sharpen your picks.</p>
      </header>

      {!user && <section className="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white px-6 py-12 text-center shadow-sm">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-forest-50 text-forest-700"><Heart size={21}/></span>
        <h2 className="mt-4 text-xl font-semibold">Sign in for your home picks</h2>
        <p className="mt-2 text-sm text-stone-500">Your searches, saved homes, and property views help us find closer matches.</p>
        <Link to="/login" className="btn-primary mt-5">Sign in <ArrowRight size={15}/></Link>
      </section>}

      {user && loading && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-80 animate-pulse rounded-2xl border border-stone-200 bg-white" />)}</div>}

      {user && !loading && error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error}</div>}

      {user && !loading && !error && data.properties.length === 0 && <section className="rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-forest-50 text-forest-700"><Search size={20}/></span>
        <h2 className="mt-4 text-xl font-semibold">No available homes to recommend yet</h2>
        <p className="mt-2 text-sm text-stone-500">Try a search or check back after more properties are listed.</p>
        <Link to="/properties" className="btn-primary mt-5">Browse homes <ArrowRight size={15}/></Link>
      </section>}

      {user && !loading && !error && data.properties.length > 0 && <>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <h2 className="text-xl font-semibold">{data.personalized ? 'Picked around your interests' : 'Popular homes to get started'}</h2>
            <p className="mt-1 text-sm text-stone-500">{data.personalized ? 'Matches improve as you search, save, and explore.' : 'These popular available homes are a starting point while we learn what you prefer.'}</p>
          </div>
          <p className="text-xs font-medium text-stone-500">Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, data.total)} of {data.total.toLocaleString('en-IN')}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.properties.map((property) => <article key={property.id}>
          <PropertyCard p={property}/>
          <p className="mt-2 px-1 text-xs text-stone-500">{property.recommendation_reason}</p>
        </article>)}</div>

        {data.candidatePoolTruncated && <p className="mt-5 text-center text-xs text-stone-500">Showing the strongest matches from the current recommendation pool.</p>}
        {data.pages > 1 && <nav aria-label="Recommendation pages" className="mt-8 flex items-center justify-center gap-3">
          <button type="button" className="btn-ghost min-h-10 px-3" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={16}/>Previous</button>
          <span aria-live="polite" className="min-w-24 text-center text-sm text-stone-600">Page {page} of {data.pages}</span>
          <button type="button" className="btn-ghost min-h-10 px-3" disabled={page >= data.pages} onClick={() => setPage((current) => Math.min(data.pages, current + 1))}>Next<ChevronRight size={16}/></button>
        </nav>}
      </>}
    </div>
  </div>
}
