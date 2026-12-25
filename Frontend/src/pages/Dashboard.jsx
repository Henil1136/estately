import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, BellRing, Bookmark, Building2, CalendarDays, CheckCircle2, Clock3, MessageCircle, PhoneCall, UserRound, Home, Plus } from 'lucide-react'
import { useApp } from '../context/AppContext'
import PropertyCard from '../components/PropertyCard'
import { formatPrice } from '../data/properties'
import AccountPanel from '../components/AccountPanel'
import MessagesPanel from '../components/MessagesPanel'
import SavedSearchesPanel from '../components/SavedSearchesPanel'

const tabMeta = {
  profile: { label: 'Profile', icon: UserRound, description: 'Your contact details and account preferences.' },
  saved: { label: 'Saved homes', icon: Bookmark, description: 'Homes you have shortlisted.' },
  alerts: { label: 'Search alerts', icon: BellRing, description: 'Saved searches and newly approved matching homes.' },
  contacted: { label: 'Contact history', icon: PhoneCall, description: 'Your enquiries and owner contacts.' },
  messages: { label: 'Messages', icon: MessageCircle, description: 'Conversations with property owners.' },
  inquiries: { label: 'Buyer enquiries', icon: MessageCircle, description: 'People who have contacted you about your listings.' },
  viewings: { label: 'Viewings', icon: CalendarDays, description: 'Your upcoming and past viewing requests.' },
  listings: { label: 'My listings', icon: Building2, description: 'Manage your properties and their availability.' },
}

export default function Dashboard() {
  const { user, savedProperties, viewings, mine, enquiries, contactedProperties, receivedEnquiries, notifications, removeListing, setAvailability, setEnquiryStatus } = useApp()
  const [searchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const [tab, setTab] = useState(() => Object.hasOwn(tabMeta, requestedTab) ? requestedTab : 'saved')
  const tabRefs = useRef({})
  useEffect(() => {
    if (Object.hasOwn(tabMeta, requestedTab)) setTab(requestedTab)
  }, [requestedTab])
  if (!user) return <Navigate to="/login" replace />

  const counts = { profile: null, saved: savedProperties.length, alerts: notifications.filter((item)=>!item.read_at).length, contacted: enquiries.length + contactedProperties.length, messages: null, inquiries: receivedEnquiries.length, viewings: viewings.length, listings: mine.length }
  const tabs = Object.keys(tabMeta)
  const activateTab = (next) => { setTab(next); tabRefs.current[next]?.focus() }
  const Empty = ({ title, detail, to, cta, icon: Icon = Home }) => <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-forest-700 shadow-sm"><Icon size={21}/></span><h3 className="mt-4 text-lg font-bold">{title}</h3><p className="mx-auto mt-1 max-w-md text-sm text-stone-500">{detail}</p>{to && <Link to={to} className="btn-primary mt-5">{cta}<ArrowRight size={16}/></Link>}</div>

  return <div className="dashboard-page page-enter relative min-h-[70vh] overflow-hidden bg-gradient-to-b from-stone-50 via-white to-stone-50">
    <div className="container-x py-8 sm:py-11">
      <header className="group relative isolate overflow-hidden rounded-[2rem] border border-forest-400/20 bg-gradient-to-br from-stone-950 via-stone-900 to-forest-950 px-6 py-7 text-white shadow-2xl shadow-forest-950/15 sm:px-9 sm:py-9">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 -z-10 h-80 w-80 rounded-full border border-white/10 transition duration-700 group-hover:scale-105"/>
        <div aria-hidden="true" className="pointer-events-none absolute -right-4 -top-12 -z-10 h-56 w-56 rounded-full border border-forest-200/10"/>
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="inline-flex items-center gap-2 rounded-full border border-forest-300/20 bg-white/5 px-3 py-1 text-xs font-bold tracking-[0.16em] text-forest-200"><span className="h-1.5 w-1.5 rounded-full bg-forest-400 shadow-[0_0_12px_3px_rgba(251,146,60,.6)]"/>YOUR ESTATELY ACCOUNT</p><h1 className="mt-3 text-3xl font-bold !text-white sm:text-4xl">Good to see you, {user.name?.split(' ')[0] || 'there'}.</h1><p className="mt-2 text-sm text-stone-300">Keep your property search and conversations moving.</p><p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-black/20 px-3 py-2 text-sm text-stone-300"><UserRound size={15} className="text-forest-300"/>{user.email}</p></div>
          <Link to="/submit" className="btn min-h-12 border border-white/20 bg-gradient-to-r from-forest-500 to-amber-500 text-white shadow-lg shadow-forest-950/30 transition hover:-translate-y-0.5 hover:from-forest-400 hover:to-amber-400"><Plus size={17}/>List a property</Link>
        </div>
      </header>

      <section aria-label="Account overview" className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Saved homes', savedProperties.length, Bookmark, 'saved'],
          ['Viewing requests', viewings.length, CalendarDays, 'viewings'],
          ['My listings', mine.length, Building2, 'listings'],
          ['Buyer enquiries', receivedEnquiries.length, MessageCircle, 'inquiries'],
        ].map(([label, count, Icon, target],index) => <button key={target} onClick={()=>activateTab(target)} aria-label={`${label}: ${count}. Open ${label}.`} className={`group relative overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-br ${index===0?'from-white via-forest-50 to-forest-100/80':index===1?'from-white via-amber-50 to-forest-100/60':index===2?'from-white via-stone-50 to-stone-100/70':'from-white via-forest-50/60 to-amber-50'} p-4 text-left shadow-md shadow-forest-950/5 transition duration-200 hover:-translate-y-1 hover:border-forest-300 hover:shadow-xl hover:shadow-forest-900/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-600 sm:p-5`}><span aria-hidden="true" className="pointer-events-none absolute -right-5 -top-8 h-24 w-24 rounded-full border-[14px] border-white/50 transition group-hover:scale-125"/><span className="relative flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-forest-700 shadow-sm ring-1 ring-forest-100"><Icon size={19}/></span><ArrowRight size={16} className="text-stone-300 transition group-hover:translate-x-1 group-hover:text-forest-600"/></span><span className="relative mt-4 block text-2xl font-bold text-stone-900">{count}</span><span className="relative mt-0.5 block text-sm font-medium text-stone-600">{label}</span></button>)}
      </section>

      <div className="relative mt-7 overflow-hidden rounded-3xl border border-white bg-white/90 shadow-xl shadow-forest-950/5 backdrop-blur-sm">
        <div className="border-b border-stone-200/80 bg-gradient-to-r from-forest-50/80 via-white to-amber-50/70 px-4 pt-2 sm:px-6">
          <div className="-mx-4 flex overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Dashboard sections" aria-orientation="horizontal">
            {tabs.map((key) => { const {label,icon:Icon}=tabMeta[key]; const selected=tab===key; return <button key={key} ref={(node)=>{tabRefs.current[key]=node}} id={`dashboard-tab-${key}`} type="button" role="tab" aria-selected={selected} aria-controls={`dashboard-panel-${key}`} tabIndex={selected?0:-1} onClick={()=>setTab(key)} onKeyDown={(event)=>{const index=tabs.indexOf(key);let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;if(next!==undefined){event.preventDefault();activateTab(tabs[next])}}} className={`flex min-h-12 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-forest-600 sm:px-4 ${selected?'border-forest-600 text-forest-700':'border-transparent text-stone-500 hover:text-stone-800'}`}><Icon size={16}/>{label}{counts[key]!==null&&<span className={`rounded-full px-2 py-0.5 text-xs ${selected?'bg-forest-100 text-forest-800':'bg-stone-100 text-stone-600'}`}>{counts[key]}</span>}</button>})}
          </div>
        </div>
        <section id={`dashboard-panel-${tab}`} role="tabpanel" aria-labelledby={`dashboard-tab-${tab}`} tabIndex={0} className="min-h-[360px] bg-gradient-to-b from-white to-forest-50/20 p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-forest-600 sm:p-6">
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-forest-100 bg-gradient-to-r from-forest-50/80 via-white to-amber-50/50 p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-forest-700 shadow-sm ring-1 ring-forest-100"><Clock3 size={18}/></span><div><h2 className="text-xl font-bold">{tabMeta[tab].label}</h2><p className="mt-0.5 text-sm text-stone-500">{tabMeta[tab].description}</p></div></div>
          {tab==='profile'&&<AccountPanel/>}
          {tab==='saved'&&(savedProperties.length?<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{savedProperties.map((p)=><PropertyCard key={p.id} p={p}/>)}</div>:<Empty title="Your shortlist is ready when you are" detail="Save homes you like and come back to compare them here." to="/properties" cta="Explore properties" icon={Bookmark}/>)}
          {tab==='alerts'&&<SavedSearchesPanel/>}
          {tab==='viewings'&&(viewings.length?<ul className="space-y-3">{viewings.map((v)=><li key={v.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 p-4"><div><Link to={`/properties/${v.propertyId}`} className="font-semibold text-stone-900 hover:text-forest-700">{v.title}</Link><p className="mt-1 flex items-center gap-1.5 text-sm text-stone-500"><CalendarDays size={15}/><time dateTime={`${v.date}T${v.time}`}>{v.date} at {v.time}</time></p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1.5 text-xs font-semibold capitalize text-forest-800"><CheckCircle2 size={14}/>{v.status}</span></li>)}</ul>:<Empty title="No viewings booked yet" detail="Find a place you like and request a time to see it in person." to="/properties" cta="Find a home" icon={CalendarDays}/>)}
          {tab==='contacted'&&(enquiries.length||contactedProperties.length?<ul className="space-y-3">{enquiries.map((e)=><li key={`enquiry-${e.id}`} className="rounded-xl border border-stone-200 p-4"><Link className="font-semibold hover:text-forest-700" to={`/properties/${e.property?.id}`}>{e.property?.title}</Link><p className="mt-1 text-sm text-stone-500">{e.property?.locality}, {e.property?.city} · Owner: {e.owner?.name}</p><p className="mt-3 text-sm">{e.subject} — {e.message}</p><p className="mt-2 text-xs capitalize text-stone-500">{e.status} · {new Date(e.created_at).toLocaleString()}</p></li>)}{contactedProperties.map((c)=><li key={`contact-${c.property_id}`} className="rounded-xl border border-stone-200 p-4"><Link className="font-semibold hover:text-forest-700" to={`/properties/${c.property_id}`}>{c.title}</Link><p className="mt-1 text-sm text-stone-500">{c.locality}, {c.city} · Contacted by {c.contact_type}</p><p className="mt-2 text-xs text-stone-500">{new Date(c.contacted_at).toLocaleString()}</p></li>)}</ul>:<Empty title="No owner contacts yet" detail="When you enquire about a home or call its owner, the activity appears here." to="/properties" cta="Browse properties" icon={PhoneCall}/>)}
          {tab==='messages'&&<MessagesPanel/>}
          {tab==='inquiries'&&(receivedEnquiries.length?<ul className="space-y-3">{receivedEnquiries.map((e)=><li key={e.id} className="rounded-xl border border-stone-200 p-4"><p className="font-semibold">{e.subject} · {e.property?.title}</p><p className="mt-1 text-sm text-stone-500">From {e.buyer?.name} ({e.buyer?.email})</p><p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{e.message}</p><div className="mt-4 flex flex-wrap items-center gap-2"><span className="mr-auto rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold capitalize text-stone-700">{e.status}</span><Link className="btn-primary min-h-11 px-3 py-2" to="/dashboard?tab=messages">Reply in Messages</Link><button className="btn-ghost min-h-11 px-3 py-2" onClick={()=>setEnquiryStatus(e.id,'replied')}>Mark replied</button><button className="btn-ghost min-h-11 px-3 py-2" onClick={()=>setEnquiryStatus(e.id,'closed')}>Close enquiry</button></div></li>)}</ul>:<Empty title="No buyer enquiries yet" detail="Messages from people interested in your listings will appear here." to="/submit" cta="List a property" icon={MessageCircle}/>)}
          {tab==='listings'&&(mine.length?<ul className="space-y-3">{mine.map((m)=>{const enquiryCount=receivedEnquiries.filter((item)=>String(item.property?.id)===String(m.id)).length;return <li key={m.id} className="rounded-xl border border-stone-200 bg-white p-4"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><Link to={`/properties/${m.id}`} className="font-semibold text-stone-900 hover:text-forest-700">{m.title}</Link><p className="mt-1 text-sm text-stone-500">{m.locality}, {m.city} · {formatPrice(m.price,m.purpose)}</p><p className="mt-2 text-xs text-stone-600">Review status: <span className="font-semibold capitalize">{m.status}</span></p><div className="mt-3 flex flex-wrap gap-2"><span className="inline-flex items-center gap-1.5 rounded-lg bg-stone-50 px-2.5 py-1.5 text-xs text-stone-600"><span className="font-semibold text-stone-900">{Number(m.views||0).toLocaleString('en-IN')}</span> page views</span><span className="inline-flex items-center gap-1.5 rounded-lg bg-forest-50 px-2.5 py-1.5 text-xs text-stone-600"><span className="font-semibold text-forest-800">{enquiryCount}</span> enquiries</span></div></div><div className="flex flex-wrap items-center gap-2"><label className="sr-only" htmlFor={`availability-${m.id}`}>Availability for {m.title}</label><select id={`availability-${m.id}`} className="input min-h-11 !w-auto py-2 text-sm" value={m.availability||'available'} onChange={(e)=>setAvailability(m.id,e.target.value)}><option value="available">Available</option><option value="sold">Sold</option><option value="rented">Rented</option></select><Link className="btn-ghost min-h-11 px-3 py-2" to={`/submit?edit=${m.id}`}>Edit listing</Link><button className="btn-ghost min-h-11 px-3 py-2 text-red-700" onClick={async()=>{if(window.confirm(`Remove “${m.title}” from your listings?`))await removeListing(m.id)}}>Remove</button></div></div></li>})}</ul>:<Empty title="Start with your first listing" detail="Add property details and photos to connect with interested buyers and renters." to="/submit" cta="List a property" icon={Building2}/>)}
        </section>
      </div>
    </div>
  </div>
}
