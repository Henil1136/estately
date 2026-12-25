import { Link } from 'react-router-dom'
import { Bed, Bath, Maximize, Heart, MapPin, ArrowUpRight, GitCompareArrows } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatPrice } from '../data/properties'

const fallbackImage = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80'
const unsplashSrcSet = (source) => {
  if (!source?.includes('images.unsplash.com')) return undefined
  return [480, 760, 1100].map((width) => {
    const url = new URL(source)
    url.searchParams.set('w', String(width))
    url.searchParams.set('q', '72')
    return `${url.toString()} ${width}w`
  }).join(', ')
}

export default function PropertyCard({ p }) {
  const { user, saved, toggleSave, comparisonIds, toggleCompare } = useApp()
  if (!p) return null
  const propertyId = p.id || p._id
  const on = saved.includes(propertyId)
  return <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_8px_28px_-22px_rgba(36,34,31,.34)] transition duration-300 hover:-translate-y-1 hover:border-forest-200 hover:shadow-[0_26px_46px_-28px_rgba(124,45,18,.28)]">
    <div className="relative aspect-[1.34/1] overflow-hidden bg-stone-100">
      <Link to={`/properties/${propertyId}`} aria-label={`View ${p.title || 'property'}`} className="block h-full"><img src={p.images?.[0] || fallbackImage} srcSet={unsplashSrcSet(p.images?.[0] || fallbackImage)} sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" alt={p.title || 'Property'} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]" /></Link>
      <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-stone-800 shadow-sm">{p.type || 'Property'}<span className="mx-1.5 text-stone-300">·</span>{p.purpose === 'Rent' ? 'For rent' : 'For sale'}</span>
      {user ? <button type="button" onClick={() => toggleSave(propertyId)} aria-label={on ? `Remove ${p.title} from saved properties` : `Save ${p.title}`} aria-pressed={on} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border border-white/70 bg-white/95 text-stone-700 shadow-sm transition hover:scale-105 hover:text-forest-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"><Heart size={17} className={on ? 'fill-forest-600 text-forest-600' : ''} /></button> : <Link to="/login" aria-label={`Sign in to save ${p.title}`} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border border-white/70 bg-white/95 text-stone-700 shadow-sm transition hover:scale-105 hover:text-forest-700"><Heart size={17}/></Link>}
      <button type="button" onClick={() => toggleCompare(propertyId)} aria-label={comparisonIds.includes(String(propertyId)) ? `Remove ${p.title} from comparison` : `Add ${p.title} to comparison`} aria-pressed={comparisonIds.includes(String(propertyId))} title="Compare property" className={`absolute right-3 top-[3.35rem] grid h-10 w-10 place-items-center rounded-full border border-white/70 shadow-sm transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 ${comparisonIds.includes(String(propertyId)) ? 'bg-forest-600 text-white' : 'bg-white/95 text-stone-700 hover:text-forest-700'}`}><GitCompareArrows size={17}/></button>
      {p.featured && <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-stone-900/80 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white"><span className="h-1.5 w-1.5 rounded-full bg-brass-400"/>Featured</span>}
    </div>
    <div className="flex flex-1 flex-col p-4 sm:p-5">
      <p className="font-display text-xl font-bold tracking-tight text-stone-900">{formatPrice(Number(p.price) || 0, p.purpose)}</p>
      <div className="mt-1 flex items-start justify-between gap-2"><Link to={`/properties/${propertyId}`} className="min-w-0"><h3 className="line-clamp-2 min-h-12 text-base font-semibold leading-6 transition-colors group-hover:text-forest-700">{p.title || 'Untitled property'}</h3></Link><Link to={`/properties/${propertyId}`} aria-label={`View details for ${p.title}`} className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-stone-400 transition hover:bg-forest-50 hover:text-forest-700"><ArrowUpRight size={16}/></Link></div>
      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-stone-500"><MapPin size={14} className="shrink-0 text-stone-400"/><span className="truncate">{[p.locality, p.city].filter(Boolean).join(', ') || 'Location unavailable'}</span></p>
      <div className="mt-auto flex items-center gap-x-4 gap-y-2 border-t border-stone-100 pt-4 text-xs font-medium text-stone-600">
        {Number(p.beds) > 0 && <span className="inline-flex items-center gap-1.5"><Bed size={15} className="text-stone-400"/>{p.beds} beds</span>}
        {Number(p.baths) > 0 && <span className="inline-flex items-center gap-1.5"><Bath size={15} className="text-stone-400"/>{p.baths} baths</span>}
        {Number(p.area) > 0 && <span className="inline-flex items-center gap-1.5"><Maximize size={14} className="text-stone-400"/>{Number(p.area).toLocaleString('en-IN')} sq ft</span>}
      </div>
    </div>
  </article>
}
