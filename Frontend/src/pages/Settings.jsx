import { Check, CircleHelp, Moon, Settings2, Sparkles, Sun, Trash2, UserRound, Laptop } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'

const themes = [
  { id: 'light', label: 'Light', detail: 'A bright appearance', icon: Sun },
  { id: 'dark', label: 'Dark', detail: 'A softer look in low light', icon: Moon },
  { id: 'system', label: 'System', detail: 'Follow your device setting', icon: Laptop },
]

export default function Settings() {
  const { preferences, updatePreferences, comparisonIds, clearComparison } = useApp()

  return <div className="settings-page page-enter min-h-[70vh] bg-gradient-to-b from-forest-50/50 via-stone-50 to-stone-50 py-8 sm:py-12">
    <div className="container-x max-w-4xl">
      <header className="mb-8">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-forest-700"><Settings2 size={15}/> Your experience</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Settings</h1>
        <p className="mt-2 text-sm text-stone-600">Choose how Estately looks and how your searches start. Your preferences are saved on this device.</p>
      </header>

      <section aria-labelledby="appearance-heading" className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-50 text-forest-700"><Sun size={18}/></span><div><h2 id="appearance-heading" className="text-lg font-semibold">Appearance</h2><p className="mt-1 text-sm text-stone-500">Select a theme for the whole website.</p></div></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3" role="group" aria-label="Choose theme">
          {themes.map(({ id, label, detail, icon: Icon }) => {
            const selected = preferences.theme === id
            return <button key={id} type="button" aria-pressed={selected} onClick={() => updatePreferences({ theme: id })} className={`rounded-2xl border p-4 text-left transition ${selected ? 'border-forest-500 bg-forest-50 ring-2 ring-forest-100' : 'border-stone-200 hover:border-forest-300 hover:bg-stone-50'}`}>
              <span className="flex items-center justify-between"><Icon size={19} className="text-forest-700"/>{selected && <Check size={17} className="text-forest-700"/>}</span>
              <strong className="mt-4 block text-sm">{label}</strong>
              <span className="mt-1 block text-xs text-stone-500">{detail}</span>
            </button>
          })}
        </div>
        <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 border-t border-stone-100 pt-5">
          <span><strong className="block text-sm">Reduce motion</strong><span className="mt-1 block text-xs text-stone-500">Limit animated transitions and movement.</span></span>
          <input type="checkbox" className="h-5 w-5 accent-forest-600" checked={preferences.reduceMotion} onChange={(event) => updatePreferences({ reduceMotion: event.target.checked })}/>
        </label>
      </section>

      <section aria-labelledby="search-heading" className="mt-5 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-50 text-forest-700"><Sparkles size={18}/></span><div><h2 id="search-heading" className="text-lg font-semibold">Search preferences</h2><p className="mt-1 text-sm text-stone-500">Choose what to show when you open the full property listings without a specific filter.</p></div></div>
        <label htmlFor="default-purpose" className="label mt-5">Default listing type</label>
        <select id="default-purpose" className="input max-w-sm" value={preferences.defaultPurpose} onChange={(event) => updatePreferences({ defaultPurpose: event.target.value })}>
          <option value="any">Buy or rent</option>
          <option value="Buy">Homes to buy</option>
          <option value="Rent">Homes to rent</option>
        </select>
      </section>

      <section aria-labelledby="account-heading" className="mt-5 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-50 text-forest-700"><UserRound size={18}/></span><div><h2 id="account-heading" className="text-lg font-semibold">Account and saved data</h2><p className="mt-1 text-sm text-stone-500">Open your account tools or clear the current comparison list.</p></div></div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/dashboard" className="btn-ghost">Open dashboard</Link>
          <button type="button" disabled={!comparisonIds.length} onClick={clearComparison} className="btn-ghost disabled:cursor-not-allowed disabled:opacity-50"><Trash2 size={15}/>Clear comparison ({comparisonIds.length})</button>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-stone-500"><CircleHelp size={14} className="mt-0.5 shrink-0"/>Theme and search preferences are stored only in this browser. Saved homes and account data remain in your Estately account.</p>
      </section>
    </div>
  </div>
}
