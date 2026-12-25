import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'
import { notifySavedSearchMatches } from './savedSearch.js'

const fields = ['title', 'description', 'purpose', 'type', 'city', 'locality', 'price', 'beds', 'baths', 'area', 'images', 'videos', 'nearby_facilities', 'amenities', 'latitude', 'longitude', 'availability']

const pick = (body, keys = fields) => Object.fromEntries(keys.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]))


const columns = { title: 'title', description: 'description', purpose: 'purpose', type: 'type', city: 'city', locality: 'locality', price: 'price', beds: 'beds', baths: 'baths', area: 'area', images: 'images', videos: 'videos', nearby_facilities: 'nearby_facilities', amenities: 'amenities', latitude: 'latitude', longitude: 'longitude', availability: 'availability', featured: 'featured', status: 'status' }


function valuesFor(obj) { return Object.entries(obj).map(([key, value]) => [columns[key], value]) }

function validateMapPoint(latitude, longitude) {
  if (latitude == null || longitude == null || latitude === '' || longitude === '') throw httpError(400, 'A map location is required')
  const lat = Number(latitude), lon = Number(longitude)
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) throw httpError(400, 'Enter a valid map location')
}
function validateImages(images) {
  if (!Array.isArray(images) || images.length < 1) throw httpError(400, 'Upload at least one property image')
  if (images.length > 10) throw httpError(400, 'A listing can have up to 10 images')
}


async function insertProperty(obj, owner, status) {
  const entries = [...valuesFor(obj), ['owner_id', owner], ['status', status]]
  const names = entries.map(([name]) => name)
  const vals = entries.map(([, value]) => value)
  return (await query(`INSERT INTO properties (${names.join(',')}) VALUES (${vals.map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`, vals)).rows[0]
}

// Indexed, parameterized server-side property search. Query parameters are composable.
export const list = wrap(async (req, res) => {
  const { purpose, city, area: locality, type, beds, baths, minBeds, minBaths, minPrice, maxPrice, minArea, maxArea, q, sort, featured, amenity, nearby } = req.query
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50)
  const where = ["p.status = 'approved'", "p.availability = 'available'"]
  const params = []
  const add = (sql, value) => { params.push(value); where.push(sql.replace('?', `$${params.length}`)) }
  if (purpose) add('p.purpose = ?', String(purpose))
  if (city) add('lower(p.city) = lower(?)', String(city).trim())
  if (locality) add("to_tsvector('simple', coalesce(p.locality, '')) @@ plainto_tsquery('simple', ?)", String(locality).trim())
  if (type) add('p.type = ?', String(type))
  if (beds || minBeds) add('p.beds >= ?', Number(beds || minBeds))
  if (baths || minBaths) add('p.baths >= ?', Number(baths || minBaths))
  if (minPrice) add('p.price >= ?', Number(minPrice))
  if (maxPrice) add('p.price <= ?', Number(maxPrice))
  if (minArea) add('p.area >= ?', Number(minArea))
  if (maxArea) add('p.area <= ?', Number(maxArea))
  if (featured === 'true') where.push('p.featured = true')
  if (amenity) add('EXISTS (SELECT 1 FROM unnest(p.amenities) AS items(value) WHERE lower(value) = lower(?))', String(amenity).trim())
  if (nearby) add('EXISTS (SELECT 1 FROM unnest(p.nearby_facilities) AS facilities(value) WHERE lower(value) = lower(?))', String(nearby).trim())
  if (q) { params.push(String(q).trim()); const n = params.length; where.push(`to_tsvector('simple', coalesce(p.title, '') || ' ' || coalesce(p.description, '') || ' ' || coalesce(p.city, '') || ' ' || coalesce(p.locality, '')) @@ websearch_to_tsquery('simple', $${n})`) }
  const order = ({ low: 'p.price ASC', high: 'p.price DESC', newest: 'p.created_at DESC', popular: 'p.views DESC, p.created_at DESC' })[sort] || 'p.created_at DESC'
  const clause = where.join(' AND ')
  const [items, count] = await Promise.all([
    query(`SELECT p.*, u.name AS owner_name,u.phone AS owner_phone,u.profile_role AS owner_profile_role,u.agency AS owner_agency,u.bio AS owner_bio,u.location AS owner_location FROM properties p JOIN users u ON u.id=p.owner_id WHERE ${clause} ORDER BY ${order} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, limit, (page - 1) * limit]),
    query(`SELECT count(*)::int AS total FROM properties p WHERE ${clause}`, params),
  ])
  const total = count.rows[0].total
  res.json({ properties: items.rows, total, page, pages: Math.ceil(total / limit) })
})

export const getOne = wrap(async (req, res) => {
  const result = await query(`SELECT p.*, u.name AS owner_name, u.phone AS owner_phone, u.profile_role AS owner_profile_role, u.agency AS owner_agency,u.bio AS owner_bio,u.location AS owner_location FROM properties p JOIN users u ON u.id=p.owner_id WHERE p.id=$1`, [req.params.id])
  const p = result.rows[0]; const canSee = req.user && (req.user.role === 'admin' || String(p?.owner_id) === String(req.user.id))
  if (!p || (p.status !== 'approved' && !canSee)) throw httpError(404, 'Property not found')
  const isOwner = req.user && String(req.user.id) === String(p.owner_id)
  const isAdmin = req.user?.role === 'admin'
  if (!isOwner && !isAdmin) await query('UPDATE properties SET views=views+1 WHERE id=$1', [p.id])
  res.json(p)
})
export const compare = wrap(async (req, res) => {
  const rawIds = String(req.query.ids || '').split(',').map((id) => id.trim()).filter(Boolean)
  const ids = [...new Set(rawIds)]
  if (ids.length < 2 || ids.length > 4 || ids.some((id) => !/^\d+$/.test(id))) throw httpError(400, 'Choose between 2 and 4 valid property IDs to compare')
  const result = await query(`SELECT p.*,u.name AS owner_name,u.profile_role AS owner_profile_role,u.agency AS owner_agency
    FROM properties p JOIN users u ON u.id=p.owner_id
    WHERE p.id=ANY($1::bigint[]) AND p.status='approved' AND p.availability='available'
    ORDER BY array_position($1::bigint[],p.id)`, [ids])
  res.json(result.rows)
})
export const mine = wrap(async (req, res) => res.json((await query('SELECT * FROM properties WHERE owner_id=$1 ORDER BY created_at DESC', [req.user.id])).rows))
export const create = wrap(async (req, res) => {
  const obj = pick(req.body)
  validateMapPoint(obj.latitude, obj.longitude)
  validateImages(obj.images)
  const status = req.user.role === 'admin' ? 'approved' : 'pending'
  const property = await insertProperty(obj, req.user.id, status)
  if (status === 'approved') {
    try { await notifySavedSearchMatches(property) } catch (error) { console.error('Saved-search notification failed:', error.message) }
  }
  res.status(201).json(property)
})
async function owned(req) {
  const result = await query('SELECT * FROM properties WHERE id=$1', [req.params.id]); const p = result.rows[0]
  if (!p) throw httpError(404, 'Property not found')
  if (req.user.role !== 'admin' && String(p.owner_id) !== String(req.user.id)) throw httpError(403, 'Not your listing')
  return p
}
export const update = wrap(async (req, res) => {
  const p = await owned(req), obj = pick(req.body); const entries = valuesFor(obj)
  validateMapPoint(obj.latitude ?? p.latitude, obj.longitude ?? p.longitude)
  validateImages(obj.images ?? p.images)
  if (req.user.role !== 'admin') entries.push(['status', 'pending'])
  if (!entries.length) return res.json(p)
  const vals = entries.map(([, v]) => v); const sets = entries.map(([c], i) => `${c}=$${i + 1}`)
  res.json((await query(`UPDATE properties SET ${sets.join(',')}, updated_at=now() WHERE id=$${vals.length + 1} RETURNING *`, [...vals, p.id])).rows[0])
})
export const setAvailability = wrap(async (req, res) => {
  const p = await owned(req)
  const { availability } = req.body
  if (!['available', 'sold', 'rented'].includes(availability)) throw httpError(400, 'Availability must be available, sold, or rented')
  const updated = await query('UPDATE properties SET availability=$1, updated_at=now() WHERE id=$2 RETURNING *', [availability, p.id])
  res.json(updated.rows[0])
})
export const remove = wrap(async (req, res) => { const p = await owned(req); await query('DELETE FROM properties WHERE id=$1', [p.id]); res.json({ message: 'Property deleted' }) })
export const setStatus = wrap(async (req, res) => {
  const obj = pick(req.body, ['status', 'featured']), entries = valuesFor(obj); if (!entries.length) throw httpError(400, 'No status fields provided')
  if (obj.status !== undefined && !['pending', 'approved', 'rejected'].includes(obj.status)) throw httpError(400, 'Status must be pending, approved, or rejected')
  if (obj.featured !== undefined && typeof obj.featured !== 'boolean') throw httpError(400, 'Featured must be true or false')
  const vals = entries.map(([, v]) => v), sets = entries.map(([c], i) => `${c}=$${i + 1}`)
  const result = await query(`UPDATE properties SET ${sets.join(',')}, updated_at=now() WHERE id=$${vals.length + 1} RETURNING *`, [...vals, req.params.id])
  if (!result.rowCount) throw httpError(404, 'Property not found')
  if (result.rows[0].status === 'approved' && result.rows[0].availability === 'available') {
    try { await notifySavedSearchMatches(result.rows[0]) } catch (error) { console.error('Saved-search notification failed:', error.message) }
  }
  res.json(result.rows[0])
})
export const pending = wrap(async (_req, res) => res.json((await query("SELECT p.*,u.name AS owner_name,u.email AS owner_email FROM properties p JOIN users u ON u.id=p.owner_id WHERE p.status='pending' ORDER BY p.created_at ASC")).rows))
