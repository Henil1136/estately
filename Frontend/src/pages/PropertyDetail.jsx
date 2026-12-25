import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Bed, Bath, Maximize, Heart, MapPin, Check, Phone, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatPrice } from '../data/properties'
import PropertyMap from '../components/PropertyMap'

export default function PropertyDetail() {
  const { id } = useParams()
  const { properties, mine, user, saved, toggleSave, addViewing, getProperty, createEnquiry, sendMessage, reportProperty, recordContact, recordPropertyView } = useApp()
  const [loaded, setLoaded] = useState(null)
  const [loading, setLoading] = useState(false)
  const p = [...properties, ...mine].find((x) => String(x.id || x._id) === id) || (String(loaded?.id) === id ? loaded : null)
  const [img, setImg] = useState(0)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const galleryCloseRef = useRef(null)
  const galleryDialogRef = useRef(null)
  const galleryOpenerRef = useRef(null)
  const [f, setF] = useState({ name: user?.name || '', phone: '', date: '', time: '11:00' })
  const [sent, setSent] = useState(false)
  const [enquiry, setEnquiry] = useState({ subject: '', message: '' })
  const [enquirySent, setEnquirySent] = useState(false)
  const [messageWarning, setMessageWarning] = useState('')
  const [report, setReport] = useState('')
  const [reportSent, setReportSent] = useState(false)
  useEffect(() => {
    let active = true
    if (p) return () => { active = false }
    setLoaded(null)
    setLoading(true)
    getProperty(id).then((item) => { if (active) setLoaded(item) }).catch(() => { if (active) setLoaded(null) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id, p, getProperty])
  useEffect(() => {
    if (!user || !p || user.role === 'admin' || String(p.owner_id) === String(user.id)) return undefined
    const startedAt = performance.now()
    let recordedSeconds = 0
    const flush = () => {
      const elapsed = Math.min(3600, Math.floor((performance.now() - startedAt) / 1000))
      const durationSeconds = elapsed - recordedSeconds
      if (durationSeconds >= 5) {
        recordedSeconds = elapsed
        recordPropertyView(p.id, durationSeconds)
      }
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [id, p?.id, p?.owner_id, user?.id, user?.role, recordPropertyView])
  useEffect(() => {
    if (!galleryOpen) { galleryOpenerRef.current?.focus(); return undefined }
    const images = p?.images?.length ? p.images : []
    const close = () => setGalleryOpen(false)
    const onKeyDown = (event) => {
      if (event.key === 'Escape') close()
      if (event.key === 'ArrowRight' && images.length) setImg((current) => (current + 1) % images.length)
      if (event.key === 'ArrowLeft' && images.length) setImg((current) => (current - 1 + images.length) % images.length)
      if (event.key === 'Tab') {
        const focusable = galleryDialogRef.current?.querySelectorAll('button:not([disabled])')
        if (!focusable?.length) return
        const first = focusable[0], last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    requestAnimationFrame(() => galleryCloseRef.current?.focus())
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown) }
  }, [galleryOpen, p?.images])
  const openGallery = (event) => { galleryOpenerRef.current = event.currentTarget; setGalleryOpen(true) }
  if (loading) return <div className="container-x py-24 text-center text-stone-500">Loading property…</div>
  if (!p) return <div className="container-x py-24 text-center"><h1 className="text-2xl font-bold">Property not found</h1><Link to="/properties" className="btn-primary mt-6">Back to properties</Link></div>
  const submit = async (e) => {
    e.preventDefault()
    const created = await addViewing({ propertyId: p.id, title: p.title, ...f })
    if (created) setSent(true)
  }
  const submitEnquiry = async(e) => {
    e.preventDefault()
    const ok=await createEnquiry({propertyId:p.id,...enquiry})
    if(ok){setEnquirySent(true);setMessageWarning('');try{await sendMessage(p.id,enquiry.message)}catch{setMessageWarning('Your enquiry was delivered. The message thread could not be refreshed. Check Messages in your dashboard for an owner reply.')};setEnquiry({subject:'',message:''})}
  }
  const submitReport = async(e) => { e.preventDefault(); if(await reportProperty(p.id,report)){setReportSent(true);setReport('')} }
  const agent = p.agent || { name: p.owner_name || user?.name || 'Property owner', phone: p.owner_phone || user?.phone || '', role: p.owner_profile_role || user?.profile_role || 'Owner', agency: p.owner_agency || user?.agency, bio: p.owner_bio || user?.bio, location: p.owner_location || user?.location }
  return (
    <div className="property-detail-page page-enter min-h-screen bg-gradient-to-b from-forest-50/40 via-stone-50 to-stone-50"><div className="container-x pb-24 pt-7 sm:pt-10 lg:pb-10">
      <Link to="/properties" className="text-sm text-stone-500 hover:text-forest-600">← All properties</Link>
      <div className="mt-4 rounded-[1.75rem] border border-white bg-white p-2 shadow-[0_24px_60px_-42px_rgba(36,34,31,.36)] sm:p-3"><div className="grid gap-2 md:grid-cols-[2.2fr_0.8fr]">
        <div className="group/photo relative overflow-hidden rounded-2xl bg-stone-100"><button type="button" onClick={openGallery} aria-label={`Open photo viewer for ${p.title}`} className="block w-full cursor-zoom-in text-left"><img src={p.images?.[img] || p.images?.[0] || 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=70'} alt={p.title} className="aspect-[16/10] w-full object-cover transition duration-700 group-hover/photo:scale-[1.025] md:aspect-[1.35/1]" /></button><span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/40 bg-stone-950/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">{img + 1} of {p.images?.length || 1} photos</span><button type="button" onClick={openGallery} className="absolute bottom-3 right-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-white/40 bg-stone-950/55 px-3 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-stone-950/75" aria-label="Expand property photos"><Expand size={14}/>View photos</button></div>
        <div className="flex gap-2 overflow-x-auto pb-1 md:max-h-[440px] md:flex-col md:overflow-y-auto md:pb-0">
          {(p.images?.length ? p.images : ['https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=70']).map((s, i) => <button key={i} onClick={() => setImg(i)} aria-pressed={img===i} aria-label={`Show photo ${i + 1} of ${p.images?.length || 1}`} className={`w-28 shrink-0 overflow-hidden rounded-xl border-2 transition md:w-full ${img === i ? 'border-forest-500' : 'border-transparent hover:border-forest-200'}`}><img src={s} alt="" className="aspect-[16/10] w-full object-cover" /></button>)}
        </div>
      </div></div>
      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-10">
        <div>
          <div className="flex flex-wrap gap-2"><span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">{p.type} · For {p.purpose}</span><span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.availability==='available'?'bg-green-50 text-green-700':'bg-stone-100 text-stone-700'}`}>{p.availability || 'available'}</span>{p.status&&<span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.status==='approved'?'bg-stone-100 text-stone-700':p.status==='pending'?'bg-amber-50 text-amber-800':'bg-red-50 text-red-800'}`}>Estately review: {p.status==='pending'?'under review':p.status==='rejected'?'changes requested':'approved'}</span>}</div>
          {user&&String(p.owner_id)===String(user.id)&&p.status==='pending'&&<p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Your listing is under review and will appear in search after it is approved.</p>}
          {user&&String(p.owner_id)===String(user.id)&&p.status==='rejected'&&<div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900"><p>This listing needs changes before it can appear in search.</p><Link to={`/submit?edit=${p.id}`} className="mt-2 inline-flex min-h-9 items-center font-semibold underline underline-offset-2">Edit listing</Link></div>}
          <h1 className="mt-3 text-3xl font-bold">{p.title}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-stone-500"><MapPin size={16} />{p.locality}, {p.city}</p>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            {[[Bed, p.beds, 'Bedrooms'], [Bath, p.baths, 'Bathrooms'], [Maximize, p.area, 'sq ft']].map(([I, v, l]) => <div key={l} className="rounded-xl border border-stone-200 p-4"><I className="mx-auto text-forest-600" size={20} /><p className="mt-1 font-display text-xl font-bold">{v}</p><p className="text-xs text-stone-500">{l}</p></div>)}
          </div>
          <h2 className="mt-10 text-xl font-bold">About this property</h2>
          <p className="mt-2 max-w-prose leading-relaxed text-stone-600">{p.description}</p>
          <h2 className="mt-10 text-xl font-bold">Amenities</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">{(p.amenities || []).map((a) => <li key={a} className="flex items-center gap-2 text-stone-600"><Check size={16} className="text-forest-600" />{a}</li>)}</ul>
          {(p.nearby_facilities||[]).length>0&&<><h2 className="mt-10 text-xl font-bold">Nearby facilities</h2><ul className="mt-3 grid gap-2 sm:grid-cols-2">{p.nearby_facilities.map((item)=><li key={item} className="rounded-lg bg-stone-50 px-3 py-2 text-stone-600">{item}</li>)}</ul></>}
          {(p.videos||[]).length>0&&<><h2 className="mt-10 text-xl font-bold">Property videos</h2><div className="mt-3 grid gap-4 sm:grid-cols-2">{p.videos.map((src)=><video key={src} controls preload="metadata" className="w-full rounded-xl bg-black"><source src={src}/></video>)}</div></>}
        </div>
        <aside className="h-fit rounded-3xl border border-stone-200/80 bg-white p-5 shadow-[0_24px_55px_-40px_rgba(124,45,18,.32)] lg:sticky lg:top-24 sm:p-6">
          <div className="flex items-center justify-between">
            <p className="font-display text-3xl font-bold text-forest-600">{formatPrice(p.price, p.purpose)}</p>
            {user?<button onClick={() => toggleSave(p.id)} aria-label={saved.includes(p.id)?'Remove from saved':'Save property'} className="grid h-10 w-10 place-items-center rounded-full border border-stone-200"><Heart size={18} className={saved.includes(p.id) ? 'fill-forest-600 text-forest-600' : 'text-stone-500'} /></button>:<Link to="/login" aria-label="Sign in to save property" className="grid h-10 w-10 place-items-center rounded-full border border-stone-200"><Heart size={18} className="text-stone-500"/></Link>}
          </div>
          {p.availability !== 'available' ? <p className="mt-6 rounded-xl bg-stone-100 p-4 text-sm font-semibold capitalize text-stone-700">This property has been {p.availability}.</p> : sent ? (
            <div className="mt-6 rounded-xl bg-forest-50 p-4 text-sm"><p className="font-semibold text-forest-800">Viewing requested</p><p className="mt-1 text-stone-600">We'll confirm {f.date} at {f.time} by phone.</p></div>
          ) : user ? (
            <form onSubmit={submit} className="mt-6 space-y-3">
              <h2 className="text-base font-bold">Book a viewing</h2>
              <label className="sr-only" htmlFor="viewing-name">Your name</label><input id="viewing-name" required className="input" autoComplete="name" placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <label className="sr-only" htmlFor="viewing-phone">Phone number</label><input id="viewing-phone" required className="input" autoComplete="tel" placeholder="Phone number" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
              <div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="viewing-date">Preferred date</label><input id="viewing-date" required className="input" type="date" min={new Date().toISOString().slice(0, 10)} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div><div><label className="label" htmlFor="viewing-time">Preferred time</label><input id="viewing-time" required className="input" type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></div></div>
              <button className="btn-primary w-full">Request viewing</button>
            </form>
          ) : <div className="mt-6 rounded-xl bg-forest-50 p-4"><p className="text-sm text-stone-700">Sign in to request a viewing for this property.</p><Link to="/login" className="btn-primary mt-3 w-full">Sign in</Link></div>}
          <div className="mt-6 flex items-center gap-3 border-t border-stone-100 pt-5">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-forest-100 font-bold text-forest-700">{agent.name[0]}</span>
            <div className="text-sm"><p className="font-semibold">{agent.name}</p><p className="text-stone-500">{agent.role}</p></div>
            {agent.phone && <a href={`tel:${agent.phone}`} onClick={()=>user&&String(p.owner_id)!==String(user.id)&&recordContact(p.id,'phone')} aria-label={`Call ${agent.name}`} className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-full bg-forest-600 px-4 text-sm font-semibold text-white transition hover:bg-forest-700"><Phone size={15} />Call owner</a>}
          </div>
          {agent.agency&&<p className="mt-2 text-sm text-stone-500">{agent.agency}</p>}
          {(agent.bio||agent.location)&&<div className="mt-3 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">{agent.location&&<p>{agent.location}</p>}{agent.bio&&<p className="mt-1">{agent.bio}</p>}</div>}
          {user && String(p.owner_id)!==String(user.id) && p.availability==='available'&&<section aria-labelledby="owner-enquiry-heading" className="mt-6 border-t border-stone-100 pt-5"><h2 id="owner-enquiry-heading" className="font-bold">Message the owner</h2><p className="mt-1 text-xs leading-5 text-stone-500">Your message goes directly to the owner. Their reply will appear in Messages in your dashboard.</p>{enquirySent&&<div role="status" className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800"><p>Your message was sent to the owner.</p><Link to="/dashboard?tab=messages" className="mt-1 inline-flex items-center font-semibold underline underline-offset-2">Open your messages</Link></div>}{messageWarning&&<p role="status" className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{messageWarning}</p>}<form onSubmit={submitEnquiry} className="mt-3 space-y-3"><div><label className="label" htmlFor="enquiry-subject">Subject</label><input id="enquiry-subject" className="input" required maxLength={160} placeholder="e.g. Is this home still available?" value={enquiry.subject} onChange={(e)=>{setEnquiry({...enquiry,subject:e.target.value});setEnquirySent(false)}}/></div><div><label className="label" htmlFor="enquiry-message">Your message</label><textarea id="enquiry-message" className="input" required rows={3} maxLength={5000} placeholder="Ask the owner about this property" value={enquiry.message} onChange={(e)=>{setEnquiry({...enquiry,message:e.target.value});setEnquirySent(false)}}/></div><button className="btn-primary w-full">Send message to owner</button></form></section>}
          {!user&&<div id="owner-enquiry-heading" className="mt-5 border-t border-stone-100 pt-4"><p className="text-xs leading-5 text-stone-500">Sign in to send an enquiry and keep the conversation in your dashboard.</p><Link className="btn-primary mt-3 w-full" to="/login">Sign in to message owner</Link></div>}
          {user&&String(p.owner_id)!==String(user.id)&&<form onSubmit={submitReport} className="mt-6 border-t border-stone-100 pt-4">{reportSent?<p className="text-sm text-green-700">Report submitted for review.</p>:<><label className="label" htmlFor="report">Report this listing</label><div className="flex gap-2"><select id="report" className="input" value={report} onChange={(e)=>setReport(e.target.value)} required><option value="">Choose a reason</option><option>Suspected scam</option><option>Incorrect information</option><option>Inappropriate content</option><option>Other</option></select><button className="btn-ghost" type="submit">Report</button></div></>}</form>}
        </aside>
      </div>
      {p.availability==='available'&&(!user||String(p.owner_id)!==String(user.id))&&<div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/80 bg-white/95 p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-24px_rgba(28,25,23,.4)] backdrop-blur lg:hidden"><a href="#owner-enquiry-heading" className="btn-primary w-full">Contact the owner</a></div>}
      {galleryOpen&&<div ref={galleryDialogRef} role="dialog" aria-modal="true" aria-label={`Photo viewer for ${p.title}`} className="fixed inset-0 z-[60] flex flex-col bg-stone-950/95 p-3 text-white backdrop-blur-md sm:p-5" onMouseDown={(event)=>{if(event.target===event.currentTarget)setGalleryOpen(false)}}><header className="flex items-center justify-between"><div><p className="max-w-[70vw] truncate text-sm font-semibold sm:text-base">{p.title}</p><p className="mt-0.5 text-xs text-white/60">{img+1} of {p.images?.length||1} photos · Use arrow keys to browse</p></div><button ref={galleryCloseRef} type="button" onClick={()=>setGalleryOpen(false)} aria-label="Close photo viewer" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/20"><X size={20}/></button></header><div className="relative flex min-h-0 flex-1 items-center justify-center py-4"><img key={img} src={p.images?.[img] || p.images?.[0] || 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1600&q=85'} alt={`${p.title}, photo ${img+1}`} className="max-h-full max-w-full animate-[gallery-image-in_.28s_ease-out] rounded-xl object-contain shadow-2xl" />{(p.images?.length||0)>1&&<><button type="button" onClick={()=>setImg((current)=>(current-1+p.images.length)%p.images.length)} aria-label="Previous photo" className="absolute left-0 grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-stone-950/60 transition hover:scale-105 hover:bg-stone-900 sm:left-2"><ChevronLeft size={23}/></button><button type="button" onClick={()=>setImg((current)=>(current+1)%p.images.length)} aria-label="Next photo" className="absolute right-0 grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-stone-950/60 transition hover:scale-105 hover:bg-stone-900 sm:right-2"><ChevronRight size={23}/></button></>}</div><div className="flex justify-center gap-2 overflow-x-auto py-1">{(p.images?.length?p.images:[p.images?.[0]||'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=360&q=70']).map((source,index)=><button key={`${source}-${index}`} type="button" onClick={()=>setImg(index)} aria-label={`Show photo ${index+1}`} aria-pressed={img===index} className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-16 sm:w-24 ${img===index?'border-forest-400 opacity-100':'border-transparent opacity-55 hover:opacity-90'}`}><img src={source} alt="" className="h-full w-full object-cover"/></button>)}</div></div>}
      <section className="mt-12 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6"><h2 className="text-2xl font-bold">Property location</h2><p className="mb-4 mt-1 text-sm text-stone-500">The map shows the location pin supplied with this listing. Zoom and pan to explore the surrounding area.</p><PropertyMap properties={[p]} /></section>
    </div></div>
  )
}
