import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'
import { normalizeCriteria } from './savedSearch.js'

const same = (left, right) => String(left ?? '').trim().toLowerCase() === String(right ?? '').trim().toLowerCase()
const daysAgo = (value) => Math.max(0, (Date.now() - new Date(value).getTime()) / 86_400_000)

function searchMatch(property, criteria) {
  let score = 0
  if (criteria.purpose) {
    if (!same(property.purpose, criteria.purpose)) return 0
    score += 5
  }
  if (criteria.city) score += same(property.city, criteria.city) ? 5 : 0
  if (criteria.area && String(property.locality || '').toLowerCase().includes(String(criteria.area).toLowerCase())) score += 6
  if (criteria.type && same(property.type, criteria.type)) score += 3
  const price = Number(property.price)
  if (criteria.minPrice && price < Number(criteria.minPrice)) return 0
  if (criteria.maxPrice && price > Number(criteria.maxPrice)) return 0
  if (criteria.minPrice || criteria.maxPrice) score += 3
  if (criteria.beds && Number(property.beds) >= Number(criteria.beds)) score += 1
  if (criteria.baths && Number(property.baths) >= Number(criteria.baths)) score += 1
  if (criteria.amenity && (property.amenities || []).some((item) => same(item, criteria.amenity))) score += 2
  if (criteria.nearby && (property.nearby_facilities || []).some((item) => same(item, criteria.nearby))) score += 2
  return score
}

function propertySimilarity(candidate, source) {
  if (!same(candidate.purpose, source.purpose)) return 0
  let score = 2
  if (same(candidate.city, source.city)) score += 3
  if (same(candidate.locality, source.locality)) score += 3
  if (same(candidate.type, source.type)) score += 2
  const a = Number(candidate.price), b = Number(source.price)
  if (a > 0 && b > 0 && Math.abs(a - b) / Math.max(a, b) <= 0.25) score += 2
  if (Math.abs(Number(candidate.beds || 0) - Number(source.beds || 0)) <= 1) score += 1
  return score
}

function savedHomeSimilarity(candidate, source) {
  let score = 0
  if (same(candidate.purpose, source.purpose)) score += 4
  if (same(candidate.city, source.city)) score += 3
  if (same(candidate.locality, source.locality)) score += 3
  if (same(candidate.type, source.type)) score += 2
  const a = Number(candidate.price), b = Number(source.price)
  if (a > 0 && b > 0 && Math.abs(a - b) / Math.max(a, b) <= 0.25) score += 2
  if (Math.abs(Number(candidate.beds || 0) - Number(source.beds || 0)) <= 1) score += 1
  return score
}

export const recordSearch = wrap(async (req, res) => {
  const criteria = normalizeCriteria(req.body?.criteria)
  await query(`INSERT INTO recommendation_searches(user_id, criteria)
    SELECT $1, $2::jsonb
    WHERE NOT EXISTS (
      SELECT 1 FROM recommendation_searches
      WHERE user_id=$1 AND criteria=$2::jsonb AND created_at > now() - interval '5 minutes'
    )`, [req.user.id, JSON.stringify(criteria)])
  await query(`DELETE FROM recommendation_searches WHERE user_id=$1 AND (
    created_at < now() - interval '180 days' OR id NOT IN (
      SELECT id FROM recommendation_searches WHERE user_id=$1 ORDER BY created_at DESC, id DESC LIMIT 100
    )
  )`, [req.user.id])
  res.json({ recorded: true })
})

export const recordPropertyView = wrap(async (req, res) => {
  const propertyId = String(req.body?.propertyId || '')
  const duration = Number(req.body?.durationSeconds)
  if (!/^\d+$/.test(propertyId)) throw httpError(400, 'A valid property is required')
  if (!Number.isInteger(duration) || duration < 5 || duration > 3600) throw httpError(400, 'Viewing time must be between 5 seconds and 1 hour')
  const inserted = await query(`INSERT INTO property_view_events(user_id, property_id, duration_seconds)
    SELECT $1, p.id, $3 FROM properties p
    WHERE p.id=$2 AND p.status='approved' AND p.availability='available' AND p.owner_id<>$1
    RETURNING id`, [req.user.id, propertyId, duration])
  if (!inserted.rowCount) throw httpError(404, 'Property not found')
  await query(`DELETE FROM property_view_events WHERE user_id=$1 AND (
    created_at < now() - interval '180 days' OR id NOT IN (
      SELECT id FROM property_view_events WHERE user_id=$1 ORDER BY created_at DESC, id DESC LIMIT 300
    )
  )`, [req.user.id])
  res.json({ recorded: true })
})

export const getRecommendations = wrap(async (req, res) => {
  const userId = req.user.id
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
  const limit = Math.min(24, Math.max(1, Number.parseInt(req.query.limit, 10) || 12))
  const [searches, savedSearches, views, savedHomes, candidates] = await Promise.all([
    query(`SELECT criteria, created_at FROM recommendation_searches
      WHERE user_id=$1 AND created_at > now() - interval '180 days'
      ORDER BY created_at DESC LIMIT 50`, [userId]),
    query('SELECT criteria, created_at FROM saved_searches WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30', [userId]),
    query(`SELECT p.*, v.duration_seconds, v.created_at AS viewed_at FROM property_view_events v
      JOIN properties p ON p.id=v.property_id
      WHERE v.user_id=$1 AND v.created_at > now() - interval '90 days'
      ORDER BY v.created_at DESC LIMIT 100`, [userId]),
    query(`SELECT p.* FROM saved_properties s JOIN properties p ON p.id=s.property_id
      WHERE s.user_id=$1 ORDER BY s.created_at DESC LIMIT 50`, [userId]),
    query(`SELECT p.* FROM properties p
      WHERE p.status='approved' AND p.availability='available' AND p.owner_id<>$1
      ORDER BY p.featured DESC, p.views DESC, p.created_at DESC LIMIT 3001`, [userId]),
  ])

  const recentSearches = searches.rows
  const savedSearchCriteria = savedSearches.rows
  const viewed = views.rows
  const saved = savedHomes.rows
  const viewedIds = new Set(viewed.map((property) => String(property.id)))
  const savedIds = new Set(saved.map((property) => String(property.id)))

  const candidatePoolTruncated = candidates.rows.length > 3000
  const ranked = candidates.rows.slice(0, 3000)
    .filter((property) => !viewedIds.has(String(property.id)) && !savedIds.has(String(property.id)))
    .map((property) => {
      let searchScore = 0
      let searchReason = ''
      for (let i = 0; i < recentSearches.length; i += 1) {
        const entry = recentSearches[i]
        const recency = Math.exp(-daysAgo(entry.created_at) / 30)
        const score = searchMatch(property, entry.criteria) * recency * (1 / (1 + i * 0.08))
        if (score > searchScore) {
          searchScore = score
          searchReason = entry.criteria.city ? `From your recent ${entry.criteria.city} search` : 'From your recent property searches'
        }
      }
      for (const entry of savedSearchCriteria) {
        const score = searchMatch(property, entry.criteria) * 1.3 * Math.exp(-daysAgo(entry.created_at) / 120)
        if (score > searchScore) {
          searchScore = score
          searchReason = entry.criteria.city ? `Matches your saved ${entry.criteria.city} search` : 'Matches one of your saved searches'
        }
      }

      let interestScore = 0
      let interestReason = ''
      for (const source of viewed) {
        const dwellWeight = Math.min(1.8, 0.35 + Number(source.duration_seconds || 0) / 60)
        const recency = Math.exp(-daysAgo(source.viewed_at) / 45)
        const score = propertySimilarity(property, source) * dwellWeight * recency
        if (score > interestScore) {
          interestScore = score
          interestReason = `Similar to a home you viewed in ${source.city}`
        }
      }

      let savedScore = 0
      for (const source of saved) savedScore = Math.max(savedScore, savedHomeSimilarity(property, source))
      const score = searchScore + interestScore + savedScore
      let reason = 'Popular and recently listed'
      if (searchScore >= interestScore && searchScore >= savedScore && searchScore > 0) reason = searchReason
      else if (interestScore >= savedScore && interestScore > 0) reason = interestReason
      else if (savedScore > 0) reason = 'Similar to a home you saved'
      return { property, score, reason }
    })
    .sort((a, b) => b.score - a.score || Number(b.property.views || 0) - Number(a.property.views || 0) || new Date(b.property.created_at) - new Date(a.property.created_at))
  const total = ranked.length
  const pages = Math.max(1, Math.ceil(total / limit))
  const start = (page - 1) * limit
  const recommendations = ranked.slice(start, start + limit)

  res.json({
    recommendations: recommendations.map(({ property, score, reason }) => ({ ...property, recommendation_score: Math.round(score * 10) / 10, recommendation_reason: reason })),
    total,
    page,
    pages,
    personalized: recentSearches.length > 0 || savedSearchCriteria.length > 0 || viewed.length > 0 || saved.length > 0,
    candidatePoolTruncated,
  })
})
