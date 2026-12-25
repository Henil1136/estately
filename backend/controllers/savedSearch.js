import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'

const criteriaFields = ['purpose', 'city', 'area', 'type', 'beds', 'baths', 'minPrice', 'maxPrice', 'minArea', 'maxArea', 'amenity', 'nearby', 'q', 'featured']

export function normalizeCriteria(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw httpError(400, 'Search criteria are required')
  const criteria = {}
  for (const key of criteriaFields) {
    const value = input[key]
    if (value === undefined || value === null || value === '') continue
    if (key === 'featured') {
      if (value === true || value === 'true') criteria.featured = true
      continue
    }
    const normalized = String(value).trim()
    if (!normalized) continue
    if (normalized.length > 200) throw httpError(400, `${key} is too long`)
    if (['beds', 'baths', 'minPrice', 'maxPrice', 'minArea', 'maxArea'].includes(key) && (!Number.isFinite(Number(normalized)) || Number(normalized) < 0)) throw httpError(400, `${key} must be a non-negative number`)
    criteria[key] = normalized
  }
  if (!Object.keys(criteria).length) throw httpError(400, 'Add at least one filter before saving this search')
  if (criteria.minPrice && criteria.maxPrice && Number(criteria.minPrice) > Number(criteria.maxPrice)) throw httpError(400, 'Minimum price must not exceed maximum price')
  if (criteria.minArea && criteria.maxArea && Number(criteria.minArea) > Number(criteria.maxArea)) throw httpError(400, 'Minimum area must not exceed maximum area')
  return criteria
}

const wordsMatch = (phrase, text) => String(phrase).toLowerCase().split(/\s+/).filter(Boolean).every((word) => String(text).toLowerCase().includes(word))

export function propertyMatchesCriteria(property, criteria) {
  if (criteria.purpose && String(property.purpose).toLowerCase() !== criteria.purpose.toLowerCase()) return false
  if (criteria.city && String(property.city).toLowerCase() !== criteria.city.toLowerCase()) return false
  if (criteria.area && !wordsMatch(criteria.area, property.locality)) return false
  if (criteria.type && String(property.type).toLowerCase() !== criteria.type.toLowerCase()) return false
  if (criteria.beds && Number(property.beds) < Number(criteria.beds)) return false
  if (criteria.baths && Number(property.baths) < Number(criteria.baths)) return false
  if (criteria.minPrice && Number(property.price) < Number(criteria.minPrice)) return false
  if (criteria.maxPrice && Number(property.price) > Number(criteria.maxPrice)) return false
  if (criteria.minArea && Number(property.area) < Number(criteria.minArea)) return false
  if (criteria.maxArea && Number(property.area) > Number(criteria.maxArea)) return false
  if (criteria.amenity && !(property.amenities || []).some((item) => String(item).toLowerCase() === criteria.amenity.toLowerCase())) return false
  if (criteria.nearby && !(property.nearby_facilities || []).some((item) => String(item).toLowerCase() === criteria.nearby.toLowerCase())) return false
  if (criteria.featured && !property.featured) return false
  if (criteria.q) {
    const searchable = [property.title, property.description, property.city, property.locality].join(' ')
    if (!wordsMatch(criteria.q, searchable)) return false
  }
  return true
}

export const listSavedSearches = wrap(async (req, res) => {
  const rows = await query('SELECT id,name,criteria,created_at FROM saved_searches WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id])
  res.json(rows.rows)
})

export const createSavedSearch = wrap(async (req, res) => {
  const criteria = normalizeCriteria(req.body.criteria)
  const name = String(req.body.name || '').trim().slice(0, 100) || Object.entries(criteria).map(([key, value]) => `${key}: ${value}`).slice(0, 3).join(' · ')
  const count = await query('SELECT count(*)::int AS total FROM saved_searches WHERE user_id=$1', [req.user.id])
  if (count.rows[0].total >= 30) throw httpError(400, 'You can save up to 30 searches')
  const exists = await query('SELECT id FROM saved_searches WHERE user_id=$1 AND criteria=$2::jsonb LIMIT 1', [req.user.id, JSON.stringify(criteria)])
  if (exists.rowCount) throw httpError(409, 'You already saved this search')
  const result = await query('INSERT INTO saved_searches(user_id,name,criteria) VALUES($1,$2,$3::jsonb) RETURNING id,name,criteria,created_at', [req.user.id, name, JSON.stringify(criteria)])
  res.status(201).json(result.rows[0])
})

export const removeSavedSearch = wrap(async (req, res) => {
  const result = await query('DELETE FROM saved_searches WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id])
  if (!result.rowCount) throw httpError(404, 'Saved search not found')
  res.json({ removed: true })
})

export const listNotifications = wrap(async (req, res) => {
  const rows = await query(`SELECT n.id,n.title,n.body,n.read_at,n.created_at,
    json_build_object('id',p.id,'title',p.title,'images',p.images,'city',p.city,'locality',p.locality,'price',p.price,'purpose',p.purpose) AS property,
    json_build_object('id',s.id,'name',s.name) AS saved_search
    FROM notifications n JOIN properties p ON p.id=n.property_id JOIN saved_searches s ON s.id=n.saved_search_id
    WHERE n.user_id=$1 ORDER BY n.created_at DESC LIMIT 100`, [req.user.id])
  res.json(rows.rows)
})

export const markNotificationRead = wrap(async (req, res) => {
  const result = await query('UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE id=$1 AND user_id=$2 RETURNING id,read_at', [req.params.id, req.user.id])
  if (!result.rowCount) throw httpError(404, 'Notification not found')
  res.json(result.rows[0])
})

export const markAllNotificationsRead = wrap(async (req, res) => {
  const result = await query('UPDATE notifications SET read_at=now() WHERE user_id=$1 AND read_at IS NULL', [req.user.id])
  res.json({ updated: result.rowCount })
})

export async function notifySavedSearchMatches(property) {
  if (property.status !== 'approved' || property.availability !== 'available') return
  const searches = await query('SELECT id,user_id,name,criteria FROM saved_searches')
  for (const savedSearch of searches.rows) {
    if (!propertyMatchesCriteria(property, savedSearch.criteria)) continue
    const location = [property.locality, property.city].filter(Boolean).join(', ')
    await query(`INSERT INTO notifications(user_id,saved_search_id,property_id,title,body)
      VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id,saved_search_id,property_id) DO NOTHING`,
    [savedSearch.user_id, savedSearch.id, property.id, 'A new home matches your search', `${property.title}${location ? ` · ${location}` : ''}`])
  }
}
