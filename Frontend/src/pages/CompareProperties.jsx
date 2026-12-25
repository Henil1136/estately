import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, BedDouble, Building2, MapPin, Scale, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatPrice } from '../data/properties'

const rows = [
  ['Price', (property) => formatPrice(Number(property.price) || 0, property.purpose)],
  ['Listing type', (property) => property.purpose || '—'],
  ['Property type', (property) => property.type || '—'],
  ['Location', (property) => [property.locality, property.city].filter(Boolean).join(', ') || '—'],
  ['Bedrooms', (property) => Number(property.beds) > 0 ? property.beds : '—'],
  ['Bathrooms', (property) => Number(property.baths) > 0 ? property.baths : '—'],
  ['Floor area', (property) => Number(property.area) > 0 ? `${Number(property.area).toLocaleString('en-IN')} sq ft` : '—'],
  ['Amenities', (property) => property.amenities?.length ? property.amenities.join(', ') : 'Not provided'],
  ['Nearby', (property) => property.nearby_facilities?.length ? property.nearby_facilities.join(', ') : 'Not provided'],
]

export default function CompareProperties() {
  const { comparisonIds, compareProperties, toggleCompare, clearComparison } = useApp()
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (comparisonIds.length < 2) { setProperties([]); return undefined }
    let current = true
    setLoading(true)
    setError('')
    compareProperties(comparisonIds).then((items) => { if (current) setProperties(items) }).catch((requestError) => { if (current) setError(requestError.message) }).finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [comparisonIds, compareProperties])

  if (comparisonIds.length < 2) return <div className="page-enter container-x py-16"><div className="mx-auto max-w-lg rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-forest-50 text-forest-700"><Scale size={22}/></span><h1 className="mt-4 text-2xl font-bold">Compare homes side by side</h1><p className="mt-2 text-sm leading-6 text-stone-500">Choose at least two available properties from search results to compare their details here.</p><Link to="/properties" className="btn-primary mt-5">Browse properties<ArrowUpRight size={16}/></Link></div></div>

  return <div className="page-enter container-x py-10 sm:py-14">
    <Link to="/properties" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-stone-600 hover:text-forest-700"><ArrowLeft size={16}/>Back to properties</Link>
    <div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">Make the details clear</p><h1 className="mt-2 text-3xl font-bold">Compare properties</h1><p className="mt-1 text-sm text-stone-500">Review the details side by side before you decide.</p></div><button type="button" onClick={clearComparison} className="btn-ghost">Clear comparison</button></div>
    {loading && <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-8 text-sm text-stone-500" role="status">Loading comparison…</div>}
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">Couldn’t load these properties: {error}</p>}
    {!loading && properties.length > 0 && <div className="mt-7 overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm"><table className="w-full min-w-[650px] table-fixed border-collapse text-left"><caption className="sr-only">Property details compared side by side</caption><thead><tr><th scope="col" className="w-36 border-b border-stone-200 bg-stone-50 p-3 text-xs font-semibold uppercase tracking-wide text-stone-500 sm:w-48 sm:p-4">Property detail</th>{properties.map((property)=><th scope="col" key={property.id} className="border-b border-l border-stone-200 p-3 align-top sm:p-4"><div className="relative"><img src={property.images?.[0]} alt="" className="aspect-[4/3] w-full rounded-xl bg-stone-100 object-cover"/><button type="button" onClick={()=>toggleCompare(property.id)} aria-label={`Remove ${property.title} from comparison`} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white text-stone-700 shadow hover:text-forest-700"><X size={16}/></button></div><Link to={`/properties/${property.id}`} className="mt-3 block text-sm font-semibold text-stone-900 hover:text-forest-700">{property.title}<ArrowUpRight size={14} className="ml-1 inline"/></Link><p className="mt-1 flex items-center gap-1 text-xs text-stone-500"><MapPin size={12}/>{property.locality}, {property.city}</p></th>)}</tr></thead><tbody>{rows.map(([label, getValue], index)=><tr key={label} className={index%2?'bg-stone-50/70':''}><th scope="row" className="border-b border-stone-100 p-3 text-xs font-semibold text-stone-600 sm:p-4"><span className="inline-flex items-center gap-2">{index===4&&<BedDouble size={14}/>} {index===2&&<Building2 size={14}/>} {label}</span></th>{properties.map((property)=><td key={property.id} className="border-b border-l border-stone-100 p-3 align-top text-sm leading-6 text-stone-800 sm:p-4">{getValue(property)}</td>)}</tr>)}</tbody></table></div>}
    {!loading && properties.length > 0 && properties.length < comparisonIds.length && <p className="mt-3 text-sm text-stone-500">Some selected listings are no longer available and were omitted.</p>}
  </div>
}
