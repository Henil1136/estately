import { useEffect } from 'react'
import { Routes, Route, useLocation, Link } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { useApp } from './context/AppContext'
import Home from './pages/Home'
import Properties from './pages/Properties'
import PropertyDetail from './pages/PropertyDetail'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import SubmitProperty from './pages/SubmitProperty'
import Contact from './pages/Contact'
import AdminDashboard from './pages/AdminDashboard'
import CompareProperties from './pages/CompareProperties'
import AIFinder from './pages/AIFinder'
import ForYou from './pages/ForYou'
import Settings from './pages/Settings'

export default function App() {
  const { toast } = useApp()
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/properties" element={<Properties />} />
          <Route path="/properties/:id" element={<PropertyDetail />} />
          <Route path="/compare" element={<CompareProperties />} />
          <Route path="/ai-finder" element={<AIFinder />} />
          <Route path="/for-you" element={<ForYou />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/submit" element={<SubmitProperty />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<div className="container-x py-24 text-center"><h1 className="text-2xl font-bold">Page not found</h1><Link to="/" className="btn-primary mt-6">Go home</Link></div>} />
        </Routes>
      </main>
      <Footer />
      {toast && <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-stone-900 px-5 py-2.5 text-sm text-white shadow-lg">{toast}</div>}
    </>
  )
}
