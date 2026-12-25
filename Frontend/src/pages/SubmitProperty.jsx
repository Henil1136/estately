import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { cities, types } from '../data/properties'
import LocationPicker from '../components/LocationPicker'

export default function SubmitProperty() {
  const { user, mine, addListing, updateListing, uploadImages, uploadVideos } = useApp()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const editId = params.get('edit')
  const existing = mine.find((p) => String(p.id) === editId)
  const [f, setF] = useState({ title: '', purpose: 'Buy', type: 'Apartment', city: 'Ahmedabad', locality: '', price: '', beds: 2, baths: 2, area: '', latitude: '', longitude: '', availability: 'available', description: '', amenities: '', nearby: '' })
  const [files, setFiles] = useState([])
  const [videoFiles, setVideoFiles] = useState([])
  const [keptImages, setKeptImages] = useState([])
  const [keptVideos, setKeptVideos] = useState([])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [previews, setPreviews] = useState([])
  useEffect(()=>{
    const urls=files.map((file)=>URL.createObjectURL(file))
    setPreviews(urls)
    return ()=>urls.forEach((url)=>URL.revokeObjectURL(url))
  },[files])
  useEffect(() => {
    if (!existing) return
    setF({ ...existing, latitude: existing.latitude ?? '', longitude: existing.longitude ?? '', amenities: (existing.amenities || []).join(','), nearby: (existing.nearby_facilities || []).join(',') })
    setKeptImages(existing.images || [])
    setKeptVideos(existing.videos || [])
  }, [editId, existing])
  if (!user) return <Navigate to="/login" replace />
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (!f.latitude || !f.longitude) throw new Error('Pin the property location on the map before saving.')
      if (!files.length && !keptImages.length) throw new Error('Upload at least one property photo.')
      if (files.length + keptImages.length > 10) throw new Error('A listing can have up to 10 photos.')
      const uploaded = files.length ? await uploadImages(files) : []
      const newVideos = videoFiles.length ? await uploadVideos(videoFiles) : []
      const data = { ...f, price: +f.price, beds: +f.beds, baths: +f.baths, area: +f.area, latitude: f.latitude ? +f.latitude : null, longitude: f.longitude ? +f.longitude : null, images: [...keptImages, ...uploaded], videos: [...keptVideos, ...newVideos], amenities: f.amenities.split(',').map((a) => a.trim()).filter(Boolean), nearby_facilities: f.nearby.split(',').map((a) => a.trim()).filter(Boolean) }
      const saved = editId ? await updateListing(editId, data) : await addListing(data)
      if (saved) nav('/dashboard')
    } catch (e) { setError(e.message) }
    finally { setSubmitting(false) }
  }
  const field = (k, label, props = {}) => <div><label className="label" htmlFor={k}>{label}</label><input id={k} className="input" value={f[k]} onChange={set(k)} {...props} disabled={submitting||props.disabled} /></div>
  const select = (k, label, opts) => <div><label className="label" htmlFor={k}>{label}</label><select id={k} className="input" value={f[k]} onChange={set(k)} disabled={submitting}>{opts.map((o) => <option key={o}>{o}</option>)}</select></div>
  return (
    <div className="submit-page page-enter min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-forest-50/70 via-stone-50 to-stone-50 py-8 sm:py-12"><div className="container-x max-w-4xl">
      <header className="mb-6 rounded-3xl border border-forest-100 bg-gradient-to-br from-white via-forest-50/80 to-amber-50 px-5 py-6 shadow-sm sm:px-8"><p className="text-xs font-semibold uppercase tracking-[.14em] text-forest-800">For property owners</p><h1 className="mt-2 text-3xl font-semibold">{editId ? 'Edit property listing' : 'List a property'}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">Share the details buyers and renters need. Add photos and a map pin; our team reviews new listings before they go live.</p><div className="mt-5 flex flex-wrap gap-2 text-xs font-medium text-stone-600"><span className="rounded-full border border-white bg-white/80 px-3 py-1.5">1 · Property details</span><span className="rounded-full border border-white bg-white/80 px-3 py-1.5">2 · Photos and location</span><span className="rounded-full border border-white bg-white/80 px-3 py-1.5">3 · Review and publish</span></div></header>
      <form onSubmit={submit} className="grid gap-4 rounded-3xl border border-white bg-white p-5 shadow-[0_24px_65px_-45px_rgba(124,45,18,.3)] ring-1 ring-stone-200/80 sm:grid-cols-2 sm:p-7">
        <div className="sm:col-span-2">{field('title', 'Title', { required: true, placeholder: '3BHK apartment with balcony' })}</div>
        {select('purpose', 'Listing for', ['Buy', 'Rent'])}{select('type', 'Property type', types)}
        {select('availability', 'Availability', ['available', 'sold', 'rented'])}
        <div><label className="label" htmlFor="city">City</label><input id="city" className="input" list="listing-cities" value={f.city} onChange={(e)=>setF((current)=>({...current,city:e.target.value,latitude:'',longitude:''}))} required disabled={submitting}/><datalist id="listing-cities">{cities.map((city)=><option key={city} value={city}/>)}</datalist></div>{field('locality', 'Area / locality', { required: true })}
        {field('price', f.purpose === 'Rent' ? 'Monthly rent (₹)' : 'Price (₹)', { required: true, type: 'number', min: 1 })}{field('area', 'Area (sq ft)', { required: true, type: 'number', min: 1 })}
        {field('beds', 'Bedrooms', { type: 'number', min: 0 })}{field('baths', 'Bathrooms', { type: 'number', min: 0 })}
        <div className="sm:col-span-2"><p className="label">Property map location (required — click to place or move the marker)</p><div aria-disabled={submitting} className={submitting?'pointer-events-none opacity-70':''}><LocationPicker key={f.city} city={f.city} latitude={f.latitude} longitude={f.longitude} onPick={({latitude,longitude})=>setF((current)=>({...current,latitude:String(latitude),longitude:String(longitude)}))} /></div><p className="mt-1 text-xs text-stone-500">The map opens near the selected city. Zoom in to place the pin as accurately as possible.</p></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="images">Property photos (1–10 total, JPG, PNG, WebP or AVIF; 8 MB each)</label><input id="images" className="input" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={submitting||keptImages.length>=10} onChange={(e) => {const selected=Array.from(e.target.files||[]);if(selected.length+keptImages.length>10){setError('A listing can have up to 10 photos.');e.target.value='';return}setFiles(selected)}} />{(keptImages.length>0||previews.length>0)&&<div className="mt-3 flex flex-wrap gap-3">{keptImages.map((src)=><div key={src} className="relative"><img src={src} alt="Current listing photo" className="h-20 w-24 rounded object-cover"/><button type="button" className="absolute -right-2 -top-2 rounded-full bg-stone-900 px-2 text-white" onClick={()=>setKeptImages((current)=>current.filter((img)=>img!==src))} aria-label="Remove photo">×</button></div>)}{previews.map((src,index)=><div key={src} className="relative"><img src={src} alt={`New photo preview ${index+1}`} className="h-20 w-24 rounded object-cover"/><button type="button" className="absolute -right-2 -top-2 rounded-full bg-stone-900 px-2 text-white" onClick={()=>setFiles((current)=>current.filter((_,i)=>i!==index))} aria-label={`Remove selected photo ${index+1}`}>×</button></div>)}</div>}</div>
        <div className="sm:col-span-2"><label className="label" htmlFor="videos">Property videos (up to 5; MP4, WebM or MOV; 50 MB each)</label><input id="videos" className="input" type="file" accept="video/mp4,video/webm,video/quicktime" multiple disabled={submitting||keptVideos.length>=5} onChange={(e)=>{const selected=Array.from(e.target.files||[]);if(selected.length+keptVideos.length>5){setError('A listing can have up to 5 videos.');e.target.value='';return}setVideoFiles(selected)}} />{keptVideos.map((src)=><div key={src} className="mt-2 flex items-center gap-2 text-sm"><span className="truncate">{src.split('/').pop()}</span><button type="button" className="text-red-700" onClick={()=>setKeptVideos((current)=>current.filter((video)=>video!==src))}>Remove</button></div>)}{videoFiles.length>0&&<p className="mt-2 text-sm text-stone-500">{videoFiles.length} new video{videoFiles.length===1?'':'s'} selected</p>}</div>
        <div className="sm:col-span-2">{field('amenities', 'Amenities (comma separated)', { placeholder: 'Parking, Lift, Garden' })}</div>
        <div className="sm:col-span-2">{field('nearby', 'Nearby facilities (comma separated)', { placeholder: 'School, hospital, metro station' })}</div>
        <div className="sm:col-span-2"><label className="label" htmlFor="d">Description</label><textarea id="d" required rows={4} className="input" value={f.description} onChange={set('description')} disabled={submitting}/></div>
        {error&&<p role="alert" className="sm:col-span-2 text-sm text-red-700">{error}</p>}
        <button disabled={submitting} aria-busy={submitting} className="btn-primary sm:col-span-2 disabled:cursor-wait disabled:opacity-70">{submitting?(editId?'Saving changes…':'Uploading and submitting…'):(editId ? 'Save changes' : 'Submit for review')}</button>
      </form>
    </div></div>
  )
}
