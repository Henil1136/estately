import { useState } from 'react'
import { Mail, Phone, MapPin } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function Contact() {
  const [sent, setSent] = useState(false)
  const [submitting,setSubmitting]=useState(false)
  const [error,setError]=useState('')
  const [form,setForm]=useState({name:'',email:'',message:''})
  const {submitContact}=useApp()
  const send=async(e)=>{e.preventDefault();setSubmitting(true);setError('');try{if(await submitContact(form))setSent(true)}catch(e){setError(e.message)}finally{setSubmitting(false)}}
  return (
    <div className="contact-page page-enter min-h-[70vh] bg-[radial-gradient(ellipse_at_top_left,rgba(245,232,201,.6),transparent_42%)]"><div className="container-x grid gap-8 py-10 sm:py-14 md:grid-cols-[.85fr_1.15fr] md:gap-14">
      <div className="rounded-3xl border border-white bg-white/75 p-6 shadow-sm sm:p-8">
        <p className="inline-flex rounded-full bg-forest-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-[.12em] text-forest-800">Estately support</p><h1 className="mt-4 text-4xl font-semibold">Talk to our team</h1>
        <p className="mt-3 max-w-sm leading-7 text-stone-600">Questions about using Estately or listing a property? Send us a note and our team will get back to you.</p>
        <ul className="mt-8 space-y-3 text-stone-600">
          <li className="flex items-center gap-3 rounded-xl border border-stone-200/80 bg-white p-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-forest-50"><Mail className="text-forest-700" size={18} /></span><a className="text-sm font-medium hover:text-forest-700" href="mailto:henilprajapati750@gmail.com">henilprajapati750@gmail.com</a></li>
          <li className="flex items-center gap-3 rounded-xl border border-stone-200/80 bg-white p-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-forest-50"><Phone className="text-forest-700" size={18} /></span><a className="text-sm font-medium hover:text-forest-700" href="tel:+919824108995">+91 98241 08995</a></li>
          <li className="flex items-center gap-3 rounded-xl border border-stone-200/80 bg-white p-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-forest-50"><MapPin className="text-forest-700" size={18} /></span><span className="text-sm font-medium">Ahmedabad</span></li>
        </ul>
      </div>
      {sent ? <div className="h-fit rounded-2xl bg-forest-50 p-8"><p className="font-display text-xl font-bold">Message sent</p><p className="mt-1 text-stone-600">Thanks, we'll be in touch soon.</p></div> : (
        <form onSubmit={send} className="space-y-4 rounded-3xl border border-white bg-white p-6 shadow-[0_24px_60px_-42px_rgba(124,45,18,.34)] ring-1 ring-stone-200/80 sm:p-8">
          <div><label className="label" htmlFor="cn">Name</label><input id="cn" required maxLength={120} autoComplete="name" className="input" value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} /></div>
          <div><label className="label" htmlFor="ce">Email</label><input id="ce" required maxLength={254} type="email" autoComplete="email" className="input" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} /></div>
          <div><label className="label" htmlFor="cm">Message</label><textarea id="cm" required maxLength={5000} rows={5} className="input" value={form.message} onChange={(e)=>setForm({...form,message:e.target.value})} /></div>
          {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
          <button disabled={submitting} aria-busy={submitting} className="btn-primary w-full disabled:opacity-70">{submitting?'Sending…':'Send message'}</button>
        </form>
      )}
    </div></div>
  )
}
