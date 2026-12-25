import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Bell, BellRing, Bookmark, Check, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'

const labels = { purpose: 'Buy / rent', city: 'City', area: 'Area', type: 'Home type', beds: 'Bedrooms', baths: 'Bathrooms', minPrice: 'Minimum price', maxPrice: 'Maximum price', minArea: 'Minimum area', maxArea: 'Maximum area', amenity: 'Amenity', nearby: 'Nearby', q: 'Keyword', featured: 'Featured only' }

function criteriaText(criteria = {}) {
  return Object.entries(criteria).map(([key, value]) => `${labels[key] || key}: ${value === true ? 'Yes' : value}`).join(' · ')
}

export default function SavedSearchesPanel() {
  const { savedSearches, notifications, refreshSearchAlerts, removeSavedSearch, markNotificationRead, markAllNotificationsRead } = useApp()
  useEffect(() => { refreshSearchAlerts() }, [refreshSearchAlerts])
  const unread = notifications.filter((notification) => !notification.read_at).length
  return <div className="grid gap-6 lg:grid-cols-2">
    <section aria-labelledby="saved-search-list-title">
      <div className="mb-3 flex items-center gap-2"><Bookmark size={17} className="text-forest-700"/><h3 id="saved-search-list-title" className="text-base font-bold">Saved searches</h3><span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">{savedSearches.length}</span></div>
      {savedSearches.length ? <ul className="space-y-3">{savedSearches.map((savedSearch) => <li key={savedSearch.id} className="rounded-xl border border-stone-200 bg-white p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-stone-900">{savedSearch.name}</p><p className="mt-1 text-xs leading-5 text-stone-500">{criteriaText(savedSearch.criteria)}</p><p className="mt-2 text-[11px] text-stone-400">Saved {new Date(savedSearch.created_at).toLocaleDateString()}</p></div><button type="button" onClick={()=>removeSavedSearch(savedSearch.id)} aria-label={`Remove saved search ${savedSearch.name}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-stone-400 transition hover:bg-red-50 hover:text-red-700"><Trash2 size={16}/></button></div></li>)}</ul> : <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-5"><p className="text-sm font-medium text-stone-700">No saved searches yet</p><p className="mt-1 text-xs text-stone-500">Save a filtered property search to get in-app alerts when matching listings are approved.</p><Link to="/properties" className="mt-3 inline-flex min-h-9 items-center text-sm font-semibold text-forest-700 hover:underline">Find a home</Link></div>}
    </section>
    <section aria-labelledby="property-alerts-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><BellRing size={17} className="text-forest-700"/><h3 id="property-alerts-title" className="text-base font-bold">New property alerts</h3>{unread>0&&<span className="rounded-full bg-forest-100 px-2 py-0.5 text-xs font-semibold text-forest-800">{unread} new</span>}</div>{unread>0&&<button type="button" onClick={markAllNotificationsRead} className="min-h-9 px-2 text-xs font-semibold text-forest-700 hover:underline">Mark all read</button>}</div>
      {notifications.length ? <ul className="space-y-3">{notifications.map((notification) => <li key={notification.id} className={`rounded-xl border p-4 ${notification.read_at?'border-stone-200 bg-white':'border-forest-200 bg-forest-50/50'}`}><div className="flex items-start gap-3"><span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${notification.read_at?'bg-stone-100 text-stone-500':'bg-white text-forest-700'}`}>{notification.read_at?<Bell size={15}/>:<BellRing size={15}/>}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-stone-900">{notification.title}</p><p className="mt-1 text-xs leading-5 text-stone-600">{notification.body}</p><p className="mt-1 text-[11px] text-stone-400">Matches “{notification.saved_search?.name}” · {new Date(notification.created_at).toLocaleString()}</p><div className="mt-2 flex items-center gap-3"><Link to={`/properties/${notification.property?.id}`} onClick={()=>!notification.read_at&&markNotificationRead(notification.id)} className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-forest-700 hover:underline">View property</Link>{!notification.read_at&&<button type="button" onClick={()=>markNotificationRead(notification.id)} className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900"><Check size={13}/>Mark read</button>}</div></div></div></li>)}</ul> : <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-5"><p className="text-sm font-medium text-stone-700">No new property matches</p><p className="mt-1 text-xs text-stone-500">When an approved listing matches one of your saved searches, it will appear here.</p></div>}
    </section>
  </div>
}
