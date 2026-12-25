import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Building2, CalendarCheck, KeyRound, MapPin, MessageCircle, Search, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cities, formatPrice, types } from '../data/properties'
import PropertyCard from '../components/PropertyCard'
import Reveal from '../components/Reveal'

const photo = (id, width = 1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`

const cityTiles = [
  { name: 'Ahmedabad', query: 'Ahmedabad', region: 'Gujarat', image: 'photo-1600607687939-ce8a6c25118c' },
  { name: 'Mumbai', query: 'Mumbai', region: 'Maharashtra', image: 'photo-1600566753086-00f18fb6b3ea' },
  { name: 'Bangalore', query: 'Bengaluru', region: 'Karnataka', image: 'photo-1600585154340-be6161a56a0c' },
  { name: 'Pune', query: 'Pune', region: 'Maharashtra', image: 'photo-1600047509807-ba8f99d2cdde' },
  { name: 'Delhi', query: 'Delhi', region: 'NCR', image: 'photo-1600607687920-4e2a09cf159d' },
  { name: 'Hyderabad', query: 'Hyderabad', region: 'Telangana', image: 'photo-1600566753190-17f0baa2a6c3' },
].map((city) => ({ ...city, image: photo(city.image, 850) }))

const collections = [
  { title: 'Villas with room to unwind', description: 'Space, privacy and a little more breathing room.', query: 'type=Villa', image: 'photo-1600596542815-ffad4c1539a9', position: 'object-center' },
  { title: 'Apartments made for city life', description: 'Thoughtful spaces close to the everyday.', query: 'type=Apartment', image: 'photo-1545324418-cc1a3fa10c00', position: 'object-center' },
  { title: 'More room for everyone', description: 'Explore larger homes with space to grow.', query: 'beds=3', image: 'photo-1600607687939-ce8a6c25118c', position: 'object-center' },
  { title: 'A place of your own', description: 'Browse homes up to ₹1 crore.', query: 'maxPrice=10000000', image: 'photo-1600585154340-be6161a56a0c', position: 'object-center' },
].map((collection) => ({ ...collection, image: photo(collection.image, 1200) }))

const budgetRanges = {
  Buy: [
    ['Under ₹50 lakh', '0-5000000'],
    ['₹50 lakh – ₹1 crore', '5000000-10000000'],
    ['₹1 – ₹2 crore', '10000000-20000000'],
    ['₹2 crore+', '20000000-999999999'],
  ],
  Rent: [
    ['Under ₹20,000', '0-20000'],
    ['₹20,000 – ₹50,000', '20000-50000'],
    ['₹50,000 – ₹1 lakh', '50000-100000'],
    ['₹1 lakh+', '100000-999999999'],
  ],
}

function SectionHeading({ id, eyebrow, title, description, action }) {
  return <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-2xl font-semibold sm:text-3xl">{title}</h2>
      {description && <p className="mt-1.5 max-w-xl text-sm leading-6 text-stone-500">{description}</p>}
    </div>
    {action}
  </div>
}

function CityCard({ city }) {
  return <Link to={`/properties?city=${encodeURIComponent(city.query)}`} className="group relative isolate aspect-[4/5] overflow-hidden rounded-2xl bg-stone-300 transition duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700">
    <img src={city.image} alt="Residential architecture inspiration" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
    <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950/80 via-stone-950/5 to-transparent" />
    <span className="absolute inset-x-0 bottom-0 p-3.5 text-white sm:p-4"><span className="block text-lg font-semibold">{city.name}</span><span className="mt-0.5 flex items-center gap-1 text-xs text-white/75"><MapPin size={12}/>{city.region}</span></span>
    <span aria-hidden="true" className="absolute right-3 top-3 grid h-8 w-8 translate-y-1 place-items-center rounded-full bg-white/90 text-stone-900 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100"><ArrowUpRight size={15}/></span>
  </Link>
}

function CollectionCard({ collection }) {
  return <Link to={`/properties?${collection.query}`} className="group relative isolate flex min-h-64 items-end overflow-hidden rounded-2xl bg-stone-300 p-5 text-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:min-h-72 sm:p-7">
    <img src={collection.image} alt="" loading="lazy" className={`absolute inset-0 -z-20 h-full w-full ${collection.position} object-cover transition duration-700 group-hover:scale-[1.04]`} />
    <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-transparent" />
    <span className="max-w-md"><span className="mb-3 inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">Curated collection</span><span className="block font-display text-xl font-semibold sm:text-2xl">{collection.title}</span><span className="mt-1 block text-sm text-white/80">{collection.description}</span><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">Explore homes<ArrowRight size={15} className="transition group-hover:translate-x-1"/></span></span>
  </Link>
}

function LoadingCards() {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading featured properties" aria-busy="true">{[1,2,3,4].map((item)=><div key={item} className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="aspect-[4/3] animate-pulse bg-stone-100"/><div className="space-y-3 p-4"><div className="h-5 w-1/2 animate-pulse rounded bg-stone-100"/><div className="h-4 w-4/5 animate-pulse rounded bg-stone-100"/><div className="h-4 w-3/5 animate-pulse rounded bg-stone-100"/></div></div>)}</div>
}

export default function HomePage() {
  const { user, propertyTotal, propertiesLoading, searchProperties, getRecommendations } = useApp()
  const navigate = useNavigate()
  const [search, setSearch] = useState({ purpose: 'Buy', city: '', type: '', budget: '', sort: 'popular', q: '' })
  const [featured, setFeatured] = useState({ properties: [], loading: true, error: false })
  const [recommendations, setRecommendations] = useState({ properties: [], loading: false })
  const [suggestions, setSuggestions] = useState({ properties: [], loading: false, open: false, error: false })
  const [activeSuggestion, setActiveSuggestion] = useState(-1)

  useEffect(() => {
    let current = true
    const params = new URLSearchParams({ featured: 'true', sort: 'popular', limit: '4' })
    searchProperties(params).then((result) => {
      if (current) setFeatured({ properties: result.properties || [], loading: false, error: false })
    }).catch(() => {
      if (current) setFeatured({ properties: [], loading: false, error: true })
    })
    return () => { current = false }
  }, [searchProperties])

  useEffect(() => {
    if (!user) {
      setRecommendations({ properties: [], loading: false })
      return undefined
    }
    let current = true
    setRecommendations((state) => ({ ...state, loading: true }))
    getRecommendations({ limit: 8 }).then((data) => {
      if (current) setRecommendations({ properties: data.properties, loading: false })
    }).catch(() => {
      if (current) setRecommendations({ properties: [], loading: false })
    })
    return () => { current = false }
  }, [user?.id, getRecommendations])

  useEffect(() => {
    const term = search.q.trim()
    if (term.length < 2) {
      setSuggestions({ properties: [], loading: false, open: false, error: false })
      setActiveSuggestion(-1)
      return undefined
    }
    let current = true
    const params = new URLSearchParams({ q: term, purpose: search.purpose, sort: search.sort, limit: '5' })
    if (search.city) params.set('city', search.city)
    if (search.type) params.set('type', search.type)
    if (search.budget) {
      const [minimum, maximum] = search.budget.split('-').map(Number)
      if (minimum > 0) params.set('minPrice', String(minimum))
      if (maximum < 999999999) params.set('maxPrice', String(maximum))
    }
    setSuggestions({ properties: [], loading: true, open: true, error: false })
    setActiveSuggestion(-1)
    const timer = setTimeout(() => {
      searchProperties(params).then((result) => {
        if (current) setSuggestions({ properties: result.properties || [], loading: false, open: true, error: false })
      }).catch(() => {
        if (current) setSuggestions({ properties: [], loading: false, open: true, error: true })
      })
    }, 280)
    return () => { current = false; clearTimeout(timer) }
  }, [search.q, search.purpose, search.city, search.type, search.budget, search.sort, searchProperties])

  const submitSearch = (event) => {
    event.preventDefault()
    const params = new URLSearchParams(Object.entries(search).filter(([key, value]) => key !== 'budget' && value))
    if (search.budget) params.set('budget', search.budget)
    setSuggestions((current) => ({ ...current, open: false }))
    navigate(`/properties?${params}`)
  }

  const onKeywordKeyDown = (event) => {
    if (event.key === 'Escape') {
      setSuggestions((current) => ({ ...current, open: false }))
    } else if (event.key === 'ArrowDown' && suggestions.properties.length) {
      event.preventDefault()
      setActiveSuggestion((current) => Math.min(current + 1, suggestions.properties.length - 1))
      setSuggestions((current) => ({ ...current, open: true }))
    } else if (event.key === 'ArrowUp' && suggestions.properties.length) {
      event.preventDefault()
      setActiveSuggestion((current) => Math.max(current - 1, 0))
    } else if (event.key === 'Enter' && activeSuggestion >= 0 && suggestions.properties[activeSuggestion]) {
      event.preventDefault()
      navigate(`/properties/${suggestions.properties[activeSuggestion].id}`)
      setSuggestions((current) => ({ ...current, open: false }))
    }
  }

  const hasPersonalizedRecommendations = recommendations.properties.some((property) => property.recommendation_reason !== 'Popular and recently listed')

  return <>
    {/* 1. Primary task: start a property search. */}
    <section className="home-hero page-enter relative overflow-hidden border-b border-stone-200/70 bg-[radial-gradient(ellipse_at_16%_0%,rgba(255,255,255,.94),transparent_46%),linear-gradient(135deg,#fbf5ec,#f5eee4_55%,#fbf9f5)]">
      <div aria-hidden="true" className="pointer-events-none absolute -left-48 top-0 h-[34rem] w-[34rem] rounded-full bg-white/70 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-56 h-[38rem] w-[38rem] rounded-full border border-forest-900/[0.04]" />
      <div className="container-x relative grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14 lg:py-16">
        <div className="relative z-10">
          <p className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.17em] text-forest-700"><span className="h-px w-7 bg-brass-500"/>A more considered way home</p>
          <h1 className="max-w-xl text-[2.75rem] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-[3.55rem]">Find a home that <span className="font-normal italic text-forest-700">feels like yours.</span></h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-stone-600 sm:text-lg">Discover exceptional properties across India. Explore spaces, find your next home and connect with property owners effortlessly.</p>

          <form onSubmit={submitSearch} className="hero-search-panel mt-8 rounded-2xl border border-white bg-white p-3 shadow-[0_18px_55px_-32px_rgba(36,34,31,.3)] ring-1 ring-stone-200/70 sm:p-4">
            <div className="mb-3 flex w-fit rounded-xl bg-stone-100 p-1" role="group" aria-label="Listing purpose">
              {['Buy', 'Rent'].map((purpose) => <button type="button" key={purpose} aria-pressed={search.purpose === purpose} onClick={() => setSearch({ ...search, purpose, budget: '' })} className={`min-h-10 rounded-lg px-6 text-sm font-semibold transition ${search.purpose === purpose ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-900'}`}>{purpose}</button>)}
            </div>
            <div className="relative mb-2">
              <label className="sr-only" htmlFor="home-keyword">Search by property name or area</label>
              <input id="home-keyword" type="search" autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={suggestions.open && search.q.trim().length >= 2} aria-controls="home-property-suggestions" aria-activedescendant={activeSuggestion >= 0 ? `home-suggestion-${activeSuggestion}` : undefined} className="input" placeholder="Try a property name or area" value={search.q} onChange={(event) => { setSearch({ ...search, q: event.target.value }); setSuggestions((current) => ({ ...current, open: true })) }} onFocus={() => { if (search.q.trim().length >= 2) setSuggestions((current) => ({ ...current, open: true })) }} onKeyDown={onKeywordKeyDown} />
              {suggestions.open && search.q.trim().length >= 2 && <div className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-30 rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl shadow-stone-900/10">
                <div id="home-property-suggestions" role="listbox" aria-label="Matching properties" className="max-h-72 overflow-y-auto">
                  {suggestions.loading ? <p role="status" className="px-3 py-3 text-sm text-stone-500">Searching homes…</p> : suggestions.properties.length ? suggestions.properties.map((property, index) => <Link id={`home-suggestion-${index}`} role="option" aria-selected={activeSuggestion === index} key={property.id} to={`/properties/${property.id}`} onClick={() => setSuggestions((current) => ({ ...current, open: false }))} className={`flex items-center gap-3 rounded-lg p-2 text-left transition hover:bg-stone-50 ${activeSuggestion === index ? 'bg-forest-50' : ''}`}><img src={property.images?.[0] || photo('photo-1600596542815-ffad4c1539a9', 160)} alt="" className="h-14 w-16 shrink-0 rounded-md object-cover"/><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-stone-900">{property.title}</span><span className="mt-0.5 block truncate text-xs text-stone-500">{[property.locality, property.city].filter(Boolean).join(', ')} · {property.type}</span></span><span className="shrink-0 text-xs font-semibold text-stone-800">{formatPrice(Number(property.price) || 0, property.purpose)}</span></Link>) : suggestions.error ? <div className="px-3 py-3"><p className="text-sm font-medium text-stone-700">Suggestions are unavailable right now</p><p className="mt-0.5 text-xs text-stone-500">You can still submit the search to view results.</p></div> : <div className="px-3 py-3"><p className="text-sm font-medium text-stone-700">No matching homes found</p><p className="mt-0.5 text-xs text-stone-500">Try another name, area or filter.</p></div>}
                </div>
                {!suggestions.loading && suggestions.properties.length > 0 && <button type="submit" className="mt-1 flex min-h-10 w-full items-center justify-between border-t border-stone-100 px-3 pt-2 text-left text-xs font-semibold text-forest-700 hover:bg-forest-50">See all matching properties<ArrowRight size={14}/></button>}
              </div>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <label className="sr-only" htmlFor="home-city">Choose a city</label>
              <select id="home-city" className="input" value={search.city} onChange={(event) => setSearch({ ...search, city: event.target.value })}><option value="">Any city</option>{cities.filter((city)=>city!=='Bengaluru').map((city) => <option key={city}>{city}</option>)}<option value="Bengaluru">Bangalore</option><option>Delhi</option><option>Hyderabad</option></select>
              <label className="sr-only" htmlFor="home-type">Choose a property type</label>
              <select id="home-type" className="input" value={search.type} onChange={(event) => setSearch({ ...search, type: event.target.value })}><option value="">Any type</option>{types.map((type) => <option key={type}>{type}</option>)}</select>
              <label className="sr-only" htmlFor="home-budget">Choose a budget</label>
              <select id="home-budget" className="input" value={search.budget} onChange={(event) => setSearch({ ...search, budget: event.target.value })}><option value="">Any budget</option>{budgetRanges[search.purpose].map(([label, value]) => <option value={value} key={value}>{label}</option>)}</select>
              <label className="sr-only" htmlFor="home-sort">Sort matching properties</label>
              <select id="home-sort" className="input" value={search.sort} onChange={(event) => setSearch({ ...search, sort: event.target.value })}><option value="popular">Recommended</option><option value="newest">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>
              <button className="btn-primary px-5"><Search size={17}/>Search</button>
            </div>
          </form>
          <p className="mt-4 text-xs text-stone-500" aria-live="polite">{propertiesLoading ? 'Finding available homes…' : `${propertyTotal.toLocaleString('en-IN')} properties to explore`}<span className="mx-2 text-stone-300">·</span>Buy and rent</p>
        </div>

        <div className="relative mx-auto w-full max-w-2xl lg:ml-auto">
          <div aria-hidden="true" className="absolute -inset-3 rotate-2 rounded-[2rem] bg-[#EAE6DF] sm:-inset-4" />
          <div className="relative overflow-hidden rounded-[1.6rem] bg-stone-200 shadow-[0_25px_65px_-35px_rgba(36,34,31,.5)]">
            <img src={photo('photo-1600596542815-ffad4c1539a9', 1600)} alt="Modern villa framed by mature trees and landscaped gardens" fetchPriority="high" className="hero-art-image aspect-[5/4] w-full object-cover sm:aspect-[6/4.5] lg:aspect-[1.12/1]" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-stone-950/45 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-5 text-white sm:p-7"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">Spaces to settle into</p><p className="mt-1 font-display text-xl font-semibold sm:text-2xl">A better kind of home search</p></div><span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full border border-white/40 bg-white/15 backdrop-blur-sm"><ArrowDownRight size={20}/></span></div>
          </div>
        </div>
      </div>
    </section>

    <section className="border-b border-stone-200/80 bg-white" aria-label="What you can do on Estately">
      <div className="container-x grid gap-3 py-4 sm:grid-cols-3 sm:gap-5 sm:py-5">
        {[[Search, 'Search your way', 'Use location, price and home details'], [CalendarCheck, 'Arrange a viewing', 'Request a time that works for you'], [MessageCircle, 'Talk to the owner', 'Enquire and continue in Messages']].map(([Icon, title, text]) => <div key={title} className="flex items-center gap-3 rounded-xl px-2 py-2 sm:px-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest-50 text-forest-700"><Icon size={18}/></span><span><span className="block text-sm font-semibold text-stone-900">{title}</span><span className="mt-0.5 block text-xs text-stone-500">{text}</span></span></div>)}
      </div>
    </section>

    {/* 2. Live API-backed listings, with loading and failure states. */}
    <Reveal as="section" className="container-x py-16 sm:py-20" aria-labelledby="featured-heading">
      <SectionHeading id="featured-heading" eyebrow="A few places to begin" title="Featured properties" description="A selection of available homes that stood out." action={<Link to="/properties?featured=true" className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-stone-700 hover:text-forest-700">Explore featured<span className="grid h-8 w-8 place-items-center rounded-full border border-stone-200 transition group-hover:translate-x-0.5 group-hover:border-forest-300"><ArrowUpRight size={16}/></span></Link>} />
      {featured.loading ? <LoadingCards /> : featured.properties.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.properties.map((property,index)=><Reveal as="article" key={property.id} delay={index*85}><PropertyCard p={property}/></Reveal>)}</div> : <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center"><Sparkles className="mx-auto text-forest-600" size={22}/><p className="mt-3 font-semibold">{featured.error ? 'Featured homes are temporarily unavailable' : 'New favourites are on the way'}</p><p className="mt-1 text-sm text-stone-500">{featured.error ? 'Browse all available properties while we reconnect.' : 'Browse all available properties to find a place that feels right.'}</p><Link to="/properties" className="btn-ghost mt-4">Explore properties<ArrowRight size={15}/></Link></div>}
    </Reveal>

    {user && recommendations.properties.length > 0 && <Reveal as="section" className="container-x pb-16 sm:pb-20" aria-labelledby="recommendations-heading">
      <SectionHeading id="recommendations-heading" eyebrow={hasPersonalizedRecommendations ? 'Picked around your interests' : 'A place to begin'} title={hasPersonalizedRecommendations ? 'Homes for you' : 'Popular homes'} description={hasPersonalizedRecommendations ? 'Based on your recent searches, saved homes and the properties you spent time viewing.' : 'As you search and explore, this selection will start reflecting what you like.'} action={<Link to="/for-you" className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-stone-700 hover:text-forest-700">See all recommendations <ArrowRight size={15} className="transition group-hover:translate-x-1"/></Link>} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{recommendations.properties.slice(0, 4).map((property, index) => <Reveal as="article" key={property.id} delay={index * 70}><PropertyCard p={property}/><p className="mt-2 px-1 text-xs text-stone-500">{property.recommendation_reason}</p></Reveal>)}</div>
    </Reveal>}

    {/* 3. City cards are direct, shareable city searches. */}
    <Reveal as="section" className="border-y border-stone-200/80 bg-white py-16 sm:py-20" aria-labelledby="cities-heading">
      <div className="container-x"><SectionHeading id="cities-heading" eyebrow="A sense of place" title="Explore by city" description="Choose a city to see the homes currently listed there." />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{cityTiles.map((city,index)=><Reveal key={city.name} delay={index*55}><CityCard city={city}/></Reveal>)}</div>
      </div>
    </Reveal>

    {/* 4. Each collection maps to a supported property-search parameter. */}
    <Reveal as="section" className="container-x py-16 sm:py-20" aria-labelledby="collections-heading">
      <SectionHeading id="collections-heading" eyebrow="Find your kind of place" title="Browse by what matters" description="Start with the kind of home you have in mind, then refine your search." />
      <div className="grid gap-4 sm:grid-cols-2">{collections.map((collection,index)=><Reveal as="article" key={collection.title} delay={index*90}><CollectionCard collection={collection}/></Reveal>)}</div>
    </Reveal>

    {/* 5. Benefits describe features that already work in Estately. */}
    <Reveal as="section" className="border-y border-stone-200/80 bg-stone-50 py-16 sm:py-20" aria-labelledby="why-heading">
      <div className="container-x grid gap-9 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">A little more considered</p><h2 id="why-heading" className="mt-3 text-2xl font-semibold sm:text-3xl">Finding a home should feel straightforward.</h2><p className="mt-3 max-w-md text-sm leading-6 text-stone-600">From the first search to the first conversation, Estately gives you a calmer way to move forward.</p><Link to="/properties" className="btn-primary mt-6">Start exploring<ArrowRight size={16}/></Link></div>
        <div className="grid gap-3 sm:grid-cols-2">{[[Search,'Search with clarity','Filter by location, price, home type and the details that matter to you.'],[CalendarCheck,'Arrange a viewing','Request a time to see a property and keep track of viewing requests.'],[Building2,'List your property','Share the details, add photos and manage your listing from one place.'],[KeyRound,'Talk directly','Send an enquiry and continue the conversation with the property owner.']].map(([Icon,title,description],index)=><Reveal as="article" key={title} delay={index*70} className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-50 text-forest-700"><Icon size={18}/></span><h3 className="mt-4 text-base font-semibold">{title}</h3><p className="mt-1 text-sm leading-5 text-stone-500">{description}</p></Reveal>)}</div>
      </div>
    </Reveal>

    {/* 6. Final action for owners. */}
    <Reveal as="section" className="container-x py-16 sm:py-20" aria-labelledby="owner-cta-heading">
      <div className="relative isolate overflow-hidden rounded-3xl bg-stone-900 px-6 py-10 text-white sm:px-10 sm:py-12"><img src={photo('photo-1600607687939-ce8a6c25118c', 1500)} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-35"/><span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-stone-950/95 via-stone-950/80 to-stone-950/35"/><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.17em] text-brass-300">For property owners</p><h2 id="owner-cta-heading" className="mt-3 text-2xl font-semibold !text-white sm:text-3xl">Your next chapter could start with a listing.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/75">Share your property with people looking for a place of their own. Add the details, upload photos and manage enquiries in one place.</p><Link to="/submit" className="btn mt-6 bg-white text-stone-900 hover:-translate-y-0.5 hover:bg-forest-50">List your property<ArrowUpRight size={16}/></Link></div></div>
    </Reveal>
  </>
}
