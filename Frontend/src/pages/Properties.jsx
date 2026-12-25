import { useSearchParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { BookmarkPlus, GitCompareArrows, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { cities, types } from '../data/properties'
import PropertyCard from '../components/PropertyCard'
import PropertyMap from '../components/PropertyMap'
import Reveal from '../components/Reveal'

const SEARCH_HISTORY_KEYS = new Set(['purpose', 'city', 'area', 'type', 'beds', 'baths', 'minPrice', 'maxPrice', 'minArea', 'maxArea', 'amenity', 'nearby', 'featured', 'q'])

export default function PropertiesPage() {
  const { user, searchProperties, recordRecommendationSearch, propertiesLoading, propertiesError, reloadProperties, saveSearch, comparisonIds, clearComparison, preferences } = useApp()
  const [sp, setSp] = useSearchParams()
  const [result, setResult] = useState({ properties: [], total: 0, pages: 0 })
  const [mapView, setMapView] = useState(false)
  const [moreFilters, setMoreFilters] = useState(false)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const g = (k) => sp.get(k) || ''
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); if (k === 'purpose') { n.delete('budget'); n.delete('minPrice'); n.delete('maxPrice') } if (['minPrice', 'maxPrice'].includes(k)) n.delete('budget'); setSp(n,{replace:true}) }
  const purpose = g('purpose')
  const list = result.properties
  const sort = g('sort')
  useEffect(() => {
    if (sp.has('purpose') || preferences.defaultPurpose === 'any') return
    const next = new URLSearchParams(sp)
    next.set('purpose', preferences.defaultPurpose)
    setSp(next, { replace: true })
  }, [sp, setSp, preferences.defaultPurpose])
  useEffect(() => {
    const params = new URLSearchParams(sp)
    if (params.has('budget')) {
      const [lo, hi] = params.get('budget').split('-')
      if (lo && Number(lo)) params.set('minPrice', lo)
      if (hi && Number(hi) < 999999999) params.set('maxPrice', hi)
      params.delete('budget')
    }
    let active = true
    setSearching(true)
    setSearchError('')
    const timer = setTimeout(() => searchProperties(params).then((data) => {
      if (active) setResult(data)
      if (active && user) {
        const criteria = Object.fromEntries([...params.entries()].filter(([key]) => SEARCH_HISTORY_KEYS.has(key)))
        if (Object.keys(criteria).length) recordRecommendationSearch(criteria)
      }
    }).catch((error) => { if (active) setSearchError(error.message) }).finally(() => { if (active) setSearching(false) }), 180)
    return () => { active = false; clearTimeout(timer) }
  }, [sp, searchProperties, recordRecommendationSearch, user])
  const filterKeys=['purpose','city','area','type','beds','baths','minPrice','maxPrice','minArea','maxArea','amenity','nearby','featured','budget','q']
  const activeFilterCount=filterKeys.filter((key)=>g(key)).length
  const formatNumber = (value) => Number(value).toLocaleString('en-IN')
  const filterLabel = (key, value) => {
    if (key === 'featured') return 'Featured homes'
    if (key === 'q') return `Search: ${value}`
    if (key === 'beds') return `${value}+ bedrooms`
    if (key === 'baths') return `${value}+ bathrooms`
    if (key === 'minPrice') return `Min ₹${formatNumber(value)}`
    if (key === 'maxPrice') return `Max ₹${formatNumber(value)}`
    if (key === 'minArea') return `From ${formatNumber(value)} sq ft`
    if (key === 'maxArea') return `Up to ${formatNumber(value)} sq ft`
    if (key === 'amenity') return `Amenity: ${value}`
    if (key === 'nearby') return `Near: ${value}`
    if (key === 'budget') {
      const [low, high] = value.split('-').map(Number)
      return `Budget: ${low ? `₹${formatNumber(low)}` : 'Any'}${high < 999999999 ? `–₹${formatNumber(high)}` : '+'}`
    }
    return value
  }
  const activeFilters = filterKeys.filter((key)=>g(key)).map((key)=>({key,label:filterLabel(key,g(key))}))
  const saveCurrentSearch = async () => {
    const params = new URLSearchParams(sp)
    params.delete('page'); params.delete('limit'); params.delete('sort')
    if (params.has('budget')) {
      const [low, high] = params.get('budget').split('-').map(Number)
      if (low > 0) params.set('minPrice', String(low))
      if (high < 999999999) params.set('maxPrice', String(high))
      params.delete('budget')
    }
    const criteria = Object.fromEntries(params)
    const name = [criteria.purpose, criteria.city, criteria.area, criteria.type].filter(Boolean).join(' · ') || 'My property search'
    await saveSearch(name, criteria)
  }

  if (propertiesLoading) {
    return (
      <div className="container-x py-10" aria-busy="true">
        <h1 className="text-3xl font-bold">Properties {purpose && `for ${purpose.toLowerCase()}`}</h1>
        <p className="mt-4 text-stone-500">Loading properties...</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-72 animate-pulse rounded-2xl bg-stone-100" />
          ))}
        </div>
      </div>
    )
  }

  if (propertiesError) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-3xl font-bold">Properties could not be loaded</h1>
        <p role="alert" className="mt-3 text-stone-600">
          {propertiesError}. Start the backend and make sure PostgreSQL is running, then try again.
        </p>
        <button type="button" className="btn-primary mt-6" onClick={reloadProperties}>
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="properties-page page-enter min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-forest-50/70 via-stone-50 to-stone-50 pb-16">
      <div className="container-x py-8 sm:py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="inline-flex items-center gap-2 rounded-full border border-forest-200 bg-white/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-forest-800"><Sparkles size={13}/> Curated homes</p><h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Find your next place{purpose && <span className="text-forest-700"> {purpose === 'Buy' ? 'to own' : 'to rent'}</span>}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-stone-600">Explore homes that fit your location, budget and day-to-day life.</p></div>
        <div className="rounded-2xl border border-white bg-white/80 px-4 py-3 shadow-sm"><span className="block text-xl font-semibold text-stone-900" aria-live="polite">{searching ? '…' : result.total.toLocaleString('en-IN')}</span><span className="text-xs text-stone-500">matching homes</span></div>
      </header>
      <section className="relative mt-7 overflow-hidden rounded-3xl border border-forest-200/70 bg-gradient-to-br from-white via-forest-50/80 to-amber-100/60 p-4 shadow-[0_24px_60px_-44px_rgba(124,45,18,.3)] sm:p-6" aria-label="Property search filters">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-forest-200/30 blur-3xl" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2"><label className="label" htmlFor="search-keyword">Keyword</label><input id="search-keyword" className="input" placeholder="Title, city or feature" value={g('q')} onChange={(e) => set('q', e.target.value)} /></div>
          <div><label className="label" htmlFor="search-purpose">Listing type</label><select id="search-purpose" className="input" value={purpose} onChange={(e) => set('purpose', e.target.value)}><option value="">Buy or rent</option><option>Buy</option><option>Rent</option></select></div>
          <div><label className="label" htmlFor="search-sort">Sort by</label><select id="search-sort" className="input" value={sort} onChange={(e) => set('sort', e.target.value)}><option value="">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="popular">Most popular</option></select></div>
          <div><label className="label" htmlFor="search-city">City</label><input id="search-city" className="input" list="property-cities" placeholder="Any city" value={g('city')} onChange={(e) => set('city', e.target.value)} /><datalist id="property-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist></div>
          <div><label className="label" htmlFor="search-area">Area / locality</label><input id="search-area" className="input" placeholder="Any area" value={g('area')} onChange={(e) => set('area', e.target.value)} /></div>
          <div><label className="label" htmlFor="search-type">Property type</label><select id="search-type" className="input" value={g('type')} onChange={(e) => set('type', e.target.value)}><option value="">Any type</option>{types.map((c) => <option key={c}>{c}</option>)}</select></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-forest-100 pt-4">
          <button type="button" className="btn-ghost min-h-11" aria-expanded={moreFilters} aria-controls="advanced-property-filters" onClick={()=>setMoreFilters((open)=>!open)}><SlidersHorizontal size={15}/>{moreFilters?'Hide':'More'} filters{activeFilterCount>0?` (${activeFilterCount})`:''}</button>
          {activeFilterCount>0&&<button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-stone-600 underline underline-offset-2 hover:bg-white" onClick={()=>setSp({})}><X size={14}/>Clear all</button>}
          <span className="ml-auto text-sm text-stone-500" aria-live="polite">{searching?'Updating results…':`${result.total} ${result.total===1?'property':'properties'} found`}</span>
        </div>
        {moreFilters&&<div id="advanced-property-filters" className="mt-4 grid gap-3 border-t border-forest-200/60 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><label className="label" htmlFor="search-beds">Bedrooms</label><select id="search-beds" className="input" value={g('beds')} onChange={(e)=>set('beds',e.target.value)}><option value="">Any</option>{[1,2,3,4].map((n)=><option key={n} value={n}>{n}+ bedrooms</option>)}</select></div>
          <div><label className="label" htmlFor="search-baths">Bathrooms</label><select id="search-baths" className="input" value={g('baths')} onChange={(e)=>set('baths',e.target.value)}><option value="">Any</option>{[1,2,3,4].map((n)=><option key={n} value={n}>{n}+ bathrooms</option>)}</select></div>
          <div><label className="label" htmlFor="min-price">Minimum price</label><input id="min-price" className="input" type="number" min="0" placeholder="No minimum" value={g('minPrice')} onChange={(e)=>set('minPrice',e.target.value)} /></div>
          <div><label className="label" htmlFor="max-price">Maximum price</label><input id="max-price" className="input" type="number" min="0" placeholder="No maximum" value={g('maxPrice')} onChange={(e)=>set('maxPrice',e.target.value)} /></div>
          <div><label className="label" htmlFor="min-area">Minimum area (sq ft)</label><input id="min-area" className="input" type="number" min="0" placeholder="No minimum" value={g('minArea')} onChange={(e)=>set('minArea',e.target.value)} /></div>
          <div><label className="label" htmlFor="max-area">Maximum area (sq ft)</label><input id="max-area" className="input" type="number" min="0" placeholder="No maximum" value={g('maxArea')} onChange={(e)=>set('maxArea',e.target.value)} /></div>
          <div><label className="label" htmlFor="search-amenity">Must have amenity</label><select id="search-amenity" className="input" value={g('amenity')} onChange={(e)=>set('amenity',e.target.value)}><option value="">Any amenity</option>{['Parking','Gym','Lift','Garden','Swimming pool','Furnished','24/7 Security','Power backup','Club house','Gated community'].map((item)=><option key={item}>{item}</option>)}</select></div>
          <div><label className="label" htmlFor="search-nearby">Nearby facility</label><select id="search-nearby" className="input" value={g('nearby')} onChange={(e)=>set('nearby',e.target.value)}><option value="">Any nearby facility</option>{['School','Hospital','Metro station','Public transport','Shopping mall','Park','University','Airport'].map((item)=><option key={item}>{item}</option>)}</select></div>
          <div className="flex items-end"><label className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium transition ${g('featured')==='true'?'border-forest-300 bg-forest-100/70 text-forest-900':'border-stone-200 bg-white text-stone-700 hover:border-forest-300'}`}><input type="checkbox" className="h-4 w-4 accent-forest-600" checked={g('featured')==='true'} onChange={(e)=>set('featured',e.target.checked?'true':'')}/><Sparkles size={16}/>Featured homes only</label></div>
          <div><label className="label" htmlFor="search-limit">Results per page</label><select id="search-limit" className="input" value={g('limit')||'12'} onChange={(e)=>set('limit',e.target.value)}>{[6,12,24,48].map((n)=><option key={n} value={n}>{n} properties</option>)}</select></div>
        </div>}
      </section>
      {activeFilters.length>0&&<div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Active search filters"><span className="mr-1 text-xs font-semibold uppercase tracking-wide text-stone-500">Filters</span>{activeFilters.map(({key,label})=><button key={key} type="button" onClick={()=>set(key,'')} aria-label={`Remove ${label} filter`} className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 transition hover:border-forest-300 hover:bg-forest-50"><span className="truncate">{label}</span><X size={13} className="shrink-0"/></button>)}<button type="button" onClick={()=>setSp({})} className="min-h-9 px-2 text-xs font-semibold text-forest-700 hover:underline">Clear all</button></div>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-stone-500">Compare up to four homes side by side.</p>{user ? <button type="button" disabled={!activeFilters.length} onClick={saveCurrentSearch} className="btn-ghost min-h-10 disabled:cursor-not-allowed disabled:opacity-50"><BookmarkPlus size={16}/>Save this search</button> : <Link to="/login" className="btn-ghost min-h-10"><BookmarkPlus size={16}/>Sign in to save this search</Link>}</div>
      {searchError&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Search couldn’t be updated: {searchError}. Your previous results are still shown.</p>}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white/75 p-3 sm:px-4"><p className="text-sm font-medium text-stone-700">{searching ? 'Updating your matches…' : result.total ? `Showing ${list.length} of ${result.total.toLocaleString('en-IN')} homes` : 'No homes found yet'}</p><div className="inline-flex rounded-xl bg-stone-100 p-1"><button type="button" className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${!mapView?'bg-white text-stone-900 shadow-sm':'text-stone-500 hover:text-stone-900'}`} aria-pressed={!mapView} onClick={()=>setMapView(false)}>List view</button><button type="button" className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${mapView?'bg-white text-stone-900 shadow-sm':'text-stone-500 hover:text-stone-900'}`} aria-pressed={mapView} onClick={()=>setMapView(true)}>Map view</button></div></div>
      {mapView ? <div className="mt-4 overflow-hidden rounded-3xl border border-stone-200 bg-white p-2 shadow-sm"><PropertyMap properties={list}/></div> : list.length ? (
        <div className="mt-5 grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map((p,index) => <Reveal key={p.id} delay={Math.min(index,7)*55}><PropertyCard p={p} /></Reveal>)}</div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed border-forest-200 bg-white/80 px-6 py-14 text-center shadow-sm"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-forest-50 text-forest-700"><SlidersHorizontal size={20}/></span><p className="mt-4 font-display text-xl font-bold">No homes match these filters</p><p className="mx-auto mt-1 max-w-md text-sm leading-6 text-stone-500">Try a nearby area, widen your budget, or clear your filters to see more properties.</p><button type="button" onClick={()=>setSp({})} className="btn-primary mt-5">Clear filters</button></div>
      )}
      {result.pages > 1 && <nav aria-label="Property result pages" className="mt-8 flex justify-center gap-3"><button className="btn-ghost" disabled={Number(g('page') || 1) <= 1} onClick={() => set('page', String(Number(g('page') || 1) - 1))}>Previous</button><span aria-current="page" className="self-center text-sm">Page {g('page') || 1} of {result.pages}</span><button className="btn-ghost" disabled={Number(g('page') || 1) >= result.pages} onClick={() => set('page', String(Number(g('page') || 1) + 1))}>Next</button></nav>}
      {comparisonIds.length>0&&<aside aria-label="Property comparison" className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-2xl shadow-stone-900/15 backdrop-blur sm:bottom-5 sm:px-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-50 text-forest-700"><GitCompareArrows size={19}/></span><div><p className="text-sm font-semibold">{comparisonIds.length} of 4 selected</p><p className="text-xs text-stone-500">Choose at least 2 homes to compare</p></div></div><div className="flex items-center gap-2"><button type="button" onClick={clearComparison} className="min-h-10 px-3 text-xs font-semibold text-stone-500 hover:text-stone-900">Clear</button><Link aria-disabled={comparisonIds.length<2} onClick={(event)=>{if(comparisonIds.length<2)event.preventDefault()}} to="/compare" className={`btn-primary min-h-10 px-4 ${comparisonIds.length<2?'pointer-events-none opacity-50':''}`}>Compare<GitCompareArrows size={15}/></Link></div></aside>}
      </div>
    </div>
  )
}
