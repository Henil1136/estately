import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const Ctx = createContext(null)
const API_BASE = import.meta.env.VITE_API_URL || ''

const normalizeProperty = (property) => ({
  ...property,
  id: property.id || property._id,
  images: Array.isArray(property.images) ? property.images.map((src) => src.startsWith('/uploads/') && import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}${src}` : src) : [],
  amenities: Array.isArray(property.amenities) ? property.amenities : [],
  videos: Array.isArray(property.videos) ? property.videos.map((src) => src.startsWith('/uploads/') && import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}${src}` : src) : [],
  nearby_facilities: Array.isArray(property.nearby_facilities) ? property.nearby_facilities : [],
})

const api = async (path, options = {}) => {
  const token = localStorage.getItem('token')
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Request failed')
  return data
}

const defaultPreferences = { theme: 'system', reduceMotion: false, defaultPurpose: 'any' }

function loadPreferences() {
  try {
    return { ...defaultPreferences, ...JSON.parse(localStorage.getItem('estatelyPreferences') || '{}') }
  } catch {
    return defaultPreferences
  }
}

export function AppProvider({ children }) {
  const [preferences, setPreferences] = useState(loadPreferences)
  const [user, setUser] = useState(null)
  const [properties, setProperties] = useState([])
  const [propertyTotal, setPropertyTotal] = useState(0)
  const [saved, setSaved] = useState([])
  const [savedProperties, setSavedProperties] = useState([])
  const [viewings, setViewings] = useState([])
  const [mine, setMine] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [receivedEnquiries, setReceivedEnquiries] = useState([])
  const [conversations, setConversations] = useState([])
  const [contactedProperties, setContactedProperties] = useState([])
  const [savedSearches, setSavedSearches] = useState([])
  const [notifications, setNotifications] = useState([])
  const [comparisonIds, setComparisonIds] = useState(() => {
    try { const value = JSON.parse(localStorage.getItem('comparisonIds') || '[]'); return Array.isArray(value) ? value.slice(0, 4).map(String) : [] }
    catch { return [] }
  })
  const [toast, setToast] = useState('')
  const [propertiesLoading, setPropertiesLoading] = useState(true)
  const [propertiesError, setPropertiesError] = useState('')
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t) } }, [toast])

  useEffect(() => {
    localStorage.setItem('estatelyPreferences', JSON.stringify(preferences))
    const root = document.documentElement
    const colorScheme = window.matchMedia?.('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const useDarkTheme = preferences.theme === 'dark' || (preferences.theme === 'system' && colorScheme?.matches)
      root.classList.toggle('dark', Boolean(useDarkTheme))
      root.classList.toggle('reduce-motion', preferences.reduceMotion)
      root.style.colorScheme = useDarkTheme ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', useDarkTheme ? '#141a17' : '#F8F7F4')
    }
    applyTheme()
    if (preferences.theme === 'system') colorScheme?.addEventListener?.('change', applyTheme)
    return () => colorScheme?.removeEventListener?.('change', applyTheme)
  }, [preferences])

  const updatePreferences = (changes) => {
    setPreferences((current) => ({ ...current, ...changes }))
  }

  useEffect(() => {
    const load = async () => {
      setPropertiesLoading(true)
      setPropertiesError('')
      try {
        const propertyData = await api('/api/properties')
        setProperties((propertyData.properties || []).map(normalizeProperty))
        setPropertyTotal(propertyData.total || 0)
      } catch (error) {
        setProperties([])
        setPropertyTotal(0)
        setPropertiesError(error.message)
      } finally {
        setPropertiesLoading(false)
      }

      if (!localStorage.getItem('token')) return

      try {
        const [currentUser, savedProperties, viewingData, mineProperties, myEnquiries, inboxEnquiries, messageThreads, contacts, savedSearchData, notificationData] = await Promise.all([
          api('/api/auth/me'),
          api('/api/saved'),
          api('/api/viewings/mine'),
          api('/api/properties/mine'),
          api('/api/enquiries/mine'),
          api('/api/enquiries/received'),
          api('/api/messages'),
          api('/api/contacted'),
          api('/api/saved-searches'),
          api('/api/notifications'),
        ])

        setUser(currentUser)
        const normalizedSaved = savedProperties.map(normalizeProperty)
        setSavedProperties(normalizedSaved)
        setSaved(normalizedSaved.map((property) => property.id))
        setViewings(viewingData.map((viewing) => ({
          ...viewing,
          id: viewing.id,
          propertyId: viewing.property?.id,
          title: viewing.property?.title,
        })))
        setMine(mineProperties.map(normalizeProperty))
        setEnquiries(myEnquiries)
        setReceivedEnquiries(inboxEnquiries)
        setConversations(messageThreads)
        setContactedProperties(contacts)
        setSavedSearches(savedSearchData)
        setNotifications(notificationData)
      } catch {
        localStorage.removeItem('token')
        setUser(null)
      }
    }
    load()
  }, [])

  const reloadProperties = async () => {
    setPropertiesLoading(true)
    setPropertiesError('')
    try {
      const propertyData = await api('/api/properties')
      setProperties((propertyData.properties || []).map(normalizeProperty))
      setPropertyTotal(propertyData.total || 0)
    } catch (error) {
      setProperties([])
      setPropertyTotal(0)
      setPropertiesError(error.message)
    } finally {
      setPropertiesLoading(false)
    }
  }

  const searchProperties = useCallback(async (params) => {
    const data = await api(`/api/properties?${params.toString()}`)
    return { ...data, properties: (data.properties || []).map(normalizeProperty) }
  }, [])

  const getProperty = useCallback(async (id) => normalizeProperty(await api(`/api/properties/${id}`)), [])
  const getRecommendations = useCallback(async ({ page = 1, limit = 12 } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) })
    const data = await api(`/api/recommendations?${params}`)
    return { ...data, properties: (data.recommendations || []).map(normalizeProperty) }
  }, [])
  const recordRecommendationSearch = useCallback(async (criteria) => {
    try { await api('/api/recommendations/searches', { method: 'POST', body: JSON.stringify({ criteria }) }) }
    catch { /* Search activity is best-effort and must never interrupt browsing. */ }
  }, [])
  const recordPropertyView = useCallback(async (propertyId, durationSeconds) => {
    try {
      await api('/api/recommendations/views', {
        method: 'POST',
        body: JSON.stringify({ propertyId, durationSeconds }),
        keepalive: true,
      })
    } catch { /* Viewing activity is best-effort and must never interrupt browsing. */ }
  }, [])

  const login = async (u, token) => {
    if (token) localStorage.setItem('token', token)
    setUser(u)

    try {
      const [savedProperties, viewingData, mineProperties, myEnquiries, inboxEnquiries, messageThreads, contacts, savedSearchData, notificationData] = await Promise.all([
        api('/api/saved'),
        api('/api/viewings/mine'),
        api('/api/properties/mine'),
        api('/api/enquiries/mine'),
        api('/api/enquiries/received'),
        api('/api/messages'),
        api('/api/contacted'),
        api('/api/saved-searches'),
        api('/api/notifications'),
      ])
      const normalizedSaved = savedProperties.map(normalizeProperty)
      setSavedProperties(normalizedSaved)
      setSaved(normalizedSaved.map((property) => property.id))
      setViewings(viewingData.map((viewing) => ({
        ...viewing,
        id: viewing.id,
        propertyId: viewing.property?.id,
        title: viewing.property?.title,
      })))
      setMine(mineProperties.map(normalizeProperty))
      setEnquiries(myEnquiries)
      setReceivedEnquiries(inboxEnquiries)
      setConversations(messageThreads)
      setContactedProperties(contacts)
      setSavedSearches(savedSearchData)
      setNotifications(notificationData)
    } catch (error) {
      setToast(error.message)
    }

    setToast(`Welcome, ${u.name}`)
  }

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
    setSaved([])
    setSavedProperties([])
    setViewings([])
    setMine([])
    setEnquiries([])
    setReceivedEnquiries([])
    setConversations([])
    setContactedProperties([])
    setSavedSearches([])
    setNotifications([])
    setToast('Signed out')
  }

  const toggleSave = async (id) => {
    if (!user) {
      setToast('Please sign in to save properties')
      return
    }
    try {
      const result = await api(`/api/saved/${id}`, { method: 'POST' })
      setSaved((current) => result.saved
        ? [...current.filter((savedId) => savedId !== id), id]
        : current.filter((savedId) => savedId !== id))
      const savedData = await api('/api/saved')
      const normalizedSaved = savedData.map(normalizeProperty)
      setSavedProperties(normalizedSaved)
      setSaved(normalizedSaved.map((property) => property.id))
      setToast(result.saved ? 'Saved' : 'Removed from saved')
    } catch (error) {
      setToast(error.message)
    }
  }

  const addViewing = async (viewing) => {
    try {
      await api('/api/viewings', {
        method: 'POST',
        body: JSON.stringify(viewing),
      })
      const viewingData = await api('/api/viewings/mine')
      setViewings(viewingData.map((item) => ({
        ...item,
        id: item.id,
        propertyId: item.property?.id,
        title: item.property?.title,
      })))
      setToast('Viewing requested')
      return true
    } catch (error) {
      setToast(error.message)
      return false
    }
  }

  const addListing = async (property) => {
    try {
      const created = await api('/api/properties', {
        method: 'POST',
        body: JSON.stringify(property),
      })
      setMine((current) => [normalizeProperty(created), ...current])
      setToast('Listing submitted for review')
      return true
    } catch (error) {
      setToast(error.message)
      return false
    }
  }

  const uploadImages = async (files) => {
    const body = new FormData()
    files.forEach((file) => body.append('images', file))
    const result = await api('/api/properties/images', { method: 'POST', body })
    return result.images
  }

  const uploadVideos = async (files) => {
    const body = new FormData()
    files.forEach((file) => body.append('videos', file))
    const result = await api('/api/properties/videos', { method: 'POST', body })
    return result.videos
  }

  const updateProfile = async (profile) => {
    try { const updated=await api('/api/auth/profile',{method:'PUT',body:JSON.stringify(profile)});setUser(updated);setToast('Profile updated');return true }
    catch(error){setToast(error.message);return false}
  }

  const createEnquiry = async (data) => {
    try { await api('/api/enquiries',{method:'POST',body:JSON.stringify(data)});setEnquiries(await api('/api/enquiries/mine'));setToast('Enquiry sent');return true }
    catch(error){setToast(error.message);return false}
  }

  const sendMessage = async (propertyId, body, recipientId) => {
    const message=await api(`/api/messages/${propertyId}`,{method:'POST',body:JSON.stringify({body,recipientId})})
    setConversations(await api('/api/messages'))
    return message
  }
  const refreshConversations = useCallback(async () => {
    const latest = await api('/api/messages')
    setConversations(latest)
    return latest
  }, [])
  const getConversation = useCallback(async (propertyId, peerId) => api(`/api/messages/${propertyId}?peerId=${encodeURIComponent(peerId)}`), [])
  const reportProperty = async (propertyId, reason, details='') => {
    try { await api(`/api/enquiries/report/${propertyId}`,{method:'POST',body:JSON.stringify({reason,details})});setToast('Report sent to the moderation team');return true }
    catch(error){setToast(error.message);return false}
  }
  const recordContact = async (propertyId, contact_type) => {
    try { await api(`/api/contacted/${propertyId}`,{method:'POST',body:JSON.stringify({contact_type})});setContactedProperties(await api('/api/contacted')) }
    catch(error){setToast(error.message)}
  }
  const submitContact = async (message) => api('/api/contact',{method:'POST',body:JSON.stringify(message)})
  const setEnquiryStatus = async (id,status) => {
    try { await api(`/api/enquiries/${id}/status`,{method:'PATCH',body:JSON.stringify({status})});setReceivedEnquiries(await api('/api/enquiries/received')) }
    catch(error){setToast(error.message)}
  }
  const adminRequest = useCallback((path,options) => api(`/api/admin${path}`,options),[])
  const propertyAdminRequest = useCallback((id,options) => api(`/api/properties/${id}`,options),[])
  const viewingAdminRequest = useCallback((path = '', options) => api(`/api/viewings${path}`, options), [])

  const toggleCompare = (id) => {
    const propertyId = String(id)
    const exists = comparisonIds.includes(propertyId)
    if (!exists && comparisonIds.length >= 4) { setToast('You can compare up to four homes at a time'); return }
    const next = exists ? comparisonIds.filter((item) => item !== propertyId) : [...comparisonIds, propertyId]
    setComparisonIds(next)
    localStorage.setItem('comparisonIds', JSON.stringify(next))
    setToast(exists ? 'Removed from comparison' : 'Added to comparison')
  }
  const clearComparison = () => { setComparisonIds([]); localStorage.removeItem('comparisonIds') }
  const compareProperties = useCallback(async (ids) => {
    const data = await api(`/api/properties/compare?ids=${encodeURIComponent(ids.join(','))}`)
    return data.map(normalizeProperty)
  }, [])

  const saveSearch = async (name, criteria) => {
    try {
      const created = await api('/api/saved-searches', { method: 'POST', body: JSON.stringify({ name, criteria }) })
      setSavedSearches((current) => [created, ...current])
      setToast('Search saved. We’ll alert you when a matching home is approved.')
      return true
    } catch (error) { setToast(error.message); return false }
  }
  const refreshSearchAlerts = useCallback(async () => {
    try {
      const [searchData, notificationData] = await Promise.all([api('/api/saved-searches'), api('/api/notifications')])
      setSavedSearches(searchData)
      setNotifications(notificationData)
    } catch (error) { setToast(error.message) }
  }, [])
  const removeSavedSearch = async (id) => {
    try {
      await api(`/api/saved-searches/${id}`, { method: 'DELETE' })
      setSavedSearches((current) => current.filter((item) => String(item.id) !== String(id)))
      setNotifications((current) => current.filter((item) => String(item.saved_search?.id) !== String(id)))
      setToast('Saved search removed')
    } catch (error) { setToast(error.message) }
  }
  const markNotificationRead = async (id) => {
    try {
      const updated = await api(`/api/notifications/${id}/read`, { method: 'PATCH' })
      setNotifications((current) => current.map((item) => String(item.id) === String(id) ? { ...item, read_at: updated.read_at } : item))
    } catch (error) { setToast(error.message) }
  }
  const markAllNotificationsRead = async () => {
    try {
      await api('/api/notifications/read-all', { method: 'PATCH' })
      setNotifications((current) => current.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })))
    } catch (error) { setToast(error.message) }
  }

  const updateListing = async (id, property) => {
    try {
      const updated = await api(`/api/properties/${id}`, { method: 'PUT', body: JSON.stringify(property) })
      setMine((current) => current.map((item) => item.id === id ? normalizeProperty(updated) : item))
      setToast('Listing updated')
      return true
    } catch (error) { setToast(error.message); return false }
  }

  const removeListing = async (id) => {
    try {
      await api(`/api/properties/${id}`, { method: 'DELETE' })
      setMine((current) => current.filter((item) => item.id !== id))
      setToast('Listing removed')
      return true
    } catch (error) { setToast(error.message); return false }
  }

  const setAvailability = async (id, availability) => {
    try {
      const updated = await api(`/api/properties/${id}/availability`, { method: 'PATCH', body: JSON.stringify({ availability }) })
      setMine((current) => current.map((item) => item.id === id ? normalizeProperty(updated) : item))
    } catch (error) { setToast(error.message) }
  }

  const value = {
    user, toast, saved, savedProperties, viewings, mine, enquiries, receivedEnquiries, conversations, contactedProperties, savedSearches, notifications, comparisonIds, preferences,
    properties, propertyTotal,
    propertiesLoading,
    propertiesError,
    reloadProperties,
    searchProperties,
    getProperty,
    getRecommendations,
    recordRecommendationSearch,
    recordPropertyView,
    login,
    logout,
    toggleSave,
    addViewing,
    addListing,
    uploadImages,
    uploadVideos,
    updateListing,
    removeListing,
    setAvailability,
    updateProfile, createEnquiry, sendMessage, refreshConversations, getConversation, setEnquiryStatus, reportProperty, recordContact, submitContact,
    adminRequest, propertyAdminRequest, viewingAdminRequest, toggleCompare, clearComparison, compareProperties,
    saveSearch, refreshSearchAlerts, removeSavedSearch, markNotificationRead, markAllNotificationsRead, updatePreferences,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useApp = () => useContext(Ctx)
