import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Home, Menu, Settings2, Sparkles, X } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function Navbar() {
  const { user, logout, comparisonIds } = useApp()
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const location = useLocation()
  const linkClass = (active) => `relative inline-flex min-h-11 items-center text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:bg-forest-600 after:transition-transform ${active ? 'text-forest-700 after:scale-x-100' : 'text-stone-600 after:scale-x-0 hover:text-stone-900 hover:after:scale-x-100'}`
  const close = () => setOpen(false)
  const items = <>
    <NavLink to="/" end className={({isActive})=>linkClass(isActive)} onClick={close}>Home</NavLink>
    <Link to="/properties?purpose=Buy" aria-current={location.pathname==='/properties'&&new URLSearchParams(location.search).get('purpose')==='Buy'?'page':undefined} className={linkClass(location.pathname==='/properties'&&new URLSearchParams(location.search).get('purpose')==='Buy')} onClick={close}>Buy</Link>
    <Link to="/properties?purpose=Rent" aria-current={location.pathname==='/properties'&&new URLSearchParams(location.search).get('purpose')==='Rent'?'page':undefined} className={linkClass(location.pathname==='/properties'&&new URLSearchParams(location.search).get('purpose')==='Rent')} onClick={close}>Rent</Link>
    <NavLink to="/for-you" className={({isActive})=>linkClass(isActive)} onClick={close}>For you</NavLink>
    <NavLink to="/compare" className={({isActive})=>linkClass(isActive)} onClick={close}>Compare{comparisonIds.length>0&&<span className="ml-1.5 grid min-w-5 place-items-center rounded-full bg-forest-100 px-1 text-[10px] text-forest-800">{comparisonIds.length}</span>}</NavLink>
    <NavLink to="/ai-finder" className={({isActive})=>linkClass(isActive)} onClick={close}><Sparkles size={14} className="mr-1.5"/>AI Finder</NavLink>
    <NavLink to="/contact" className={({isActive})=>linkClass(isActive)} onClick={close}>Contact</NavLink>
  </>
  return <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
    <div className="container-x flex h-[4.5rem] items-center justify-between gap-5">
      <Link to="/" onClick={close} aria-label="Estately home" className="group flex shrink-0 items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-xl border border-forest-700 bg-forest-600 text-white transition group-hover:-rotate-3 group-hover:rounded-2xl"><Home size={17} strokeWidth={2.2}/></span>
        <span className="font-display text-xl font-bold tracking-tight text-stone-900">Estately<span className="text-brass-600">.</span></span>
      </Link>
      <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex xl:gap-8">{items}</nav>
      <div className="hidden items-center gap-3 lg:flex">
        <Link to="/settings" aria-label="Settings" title="Settings" className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 text-stone-600 transition hover:border-forest-300 hover:bg-forest-50 hover:text-forest-700"><Settings2 size={17}/></Link>
        {user ? <>
          <Link to="/dashboard" className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 hover:text-forest-700">{user.name?.split(' ')[0] || 'My account'}</Link>
          {user.role === 'admin' && <Link to="/admin" className="text-sm font-semibold text-stone-600 hover:text-forest-700">Admin</Link>}
          <Link to="/submit" className="btn-primary min-h-10 px-4">List a property<ArrowUpRight size={15}/></Link>
          <button className="px-1 py-2 text-sm text-stone-500 transition hover:text-forest-700" onClick={() => { logout(); nav('/') }}>Sign out</button>
        </> : <>
          <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-50 hover:text-stone-900">Sign in</Link>
          <Link to="/submit" className="btn-primary min-h-10 px-4">List a property<ArrowUpRight size={15}/></Link>
        </>}
      </div>
      <button type="button" className="grid h-11 w-11 place-items-center rounded-xl border border-stone-200 text-stone-700 transition hover:border-stone-300 hover:bg-stone-50 lg:hidden" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)}>{open ? <X size={20}/> : <Menu size={20}/>}</button>
    </div>
    {open && <div id="mobile-navigation" className="border-t border-stone-200 bg-white shadow-lg shadow-stone-900/5 lg:hidden"><nav aria-label="Mobile navigation" className="container-x flex flex-col gap-1 py-4">{items}<Link to="/settings" onClick={close} className="flex min-h-11 items-center gap-2 text-sm font-medium text-stone-700"><Settings2 size={15}/>Settings</Link>{user ? <><Link to="/dashboard" onClick={close} className="flex min-h-11 items-center text-sm font-medium text-stone-700">My dashboard</Link>{user.role==='admin'&&<Link to="/admin" onClick={close} className="flex min-h-11 items-center text-sm font-medium text-stone-700">Admin dashboard</Link>}</> : <Link to="/login" onClick={close} className="flex min-h-11 items-center text-sm font-medium text-stone-700">Sign in</Link>}<Link to="/submit" onClick={close} className="btn-primary mt-2">List a property<ArrowUpRight size={15}/></Link>{user&&<button className="min-h-11 text-left text-sm font-medium text-stone-500" onClick={()=>{logout();close();nav('/')}}>Sign out</button>}</nav></div>}
  </header>
}
