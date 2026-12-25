import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'

const PROFILE_ROLES = ['buyer', 'seller', 'agent']
const REPORT_STATUSES = ['reviewed', 'dismissed', 'open']
const CONTACT_STATUSES = ['new', 'read', 'closed']

export const overview = wrap(async (_req, res) => {
  const [counts, activity] = await Promise.all([
    query(`
      SELECT
        (SELECT count(*)::int FROM users WHERE role <> 'admin') AS users,
        (SELECT count(*)::int FROM users WHERE is_active = true AND role <> 'admin') AS active_users,
        (SELECT count(*)::int FROM properties) AS listings,
        (SELECT count(*)::int FROM properties WHERE status = 'pending') AS pending_listings,
        (SELECT count(*)::int FROM properties WHERE status = 'approved' AND availability = 'available') AS active_listings,
        (SELECT count(*)::int FROM enquiries) AS enquiries,
        (SELECT count(*)::int FROM viewings) AS viewings,
        (SELECT count(*)::int FROM contact_messages WHERE status = 'new') AS new_contact_messages,
        (SELECT count(*)::int FROM property_reports WHERE status = 'open') AS open_reports
    `),
    query(`
      (SELECT 'listing' AS kind, p.id, p.title AS label, p.created_at
       FROM properties p ORDER BY p.created_at DESC LIMIT 8)
      UNION ALL
      (SELECT 'enquiry', e.id, e.subject, e.created_at
       FROM enquiries e ORDER BY e.created_at DESC LIMIT 8)
      UNION ALL
      (SELECT 'viewing', v.id, p.title, v.created_at
       FROM viewings v JOIN properties p ON p.id = v.property_id
       ORDER BY v.created_at DESC LIMIT 8)
      UNION ALL
      (SELECT 'contact', c.id, c.name, c.created_at
       FROM contact_messages c ORDER BY c.created_at DESC LIMIT 8)
      ORDER BY created_at DESC
      LIMIT 20
    `),
  ])

  res.json({ stats: counts.rows[0], activity: activity.rows })
})

export const users = wrap(async (_req, res) => {
  const result = await query(`
    SELECT id, name, email, phone, role, profile_role, is_active, created_at
    FROM users
    ORDER BY created_at DESC
    LIMIT 500
  `)
  res.json(result.rows)
})

export const updateUser = wrap(async (req, res) => {
  const { is_active: isActive, profile_role: profileRole } = req.body
  if (isActive === undefined && profileRole === undefined) {
    throw httpError(400, 'Provide is_active or profile_role')
  }
  if (profileRole !== undefined && !PROFILE_ROLES.includes(profileRole)) {
    throw httpError(400, 'Invalid profile role')
  }

  const updates = []
  const values = []
  if (isActive !== undefined) {
    values.push(Boolean(isActive))
    updates.push(`is_active = $${values.length}`)
  }
  if (profileRole !== undefined) {
    values.push(profileRole)
    updates.push(`profile_role = $${values.length}`)
  }

  values.push(req.params.id)
  const result = await query(`
    UPDATE users
    SET ${updates.join(', ')}
    WHERE id = $${values.length} AND role <> 'admin'
    RETURNING id, name, email, phone, role, profile_role, is_active, created_at
  `, values)

  if (!result.rowCount) throw httpError(404, 'User not found')
  res.json(result.rows[0])
})

export const reports = wrap(async (_req, res) => {
  const result = await query(`
    SELECT
      r.*,
      json_build_object('id', p.id, 'title', p.title, 'status', p.status, 'city', p.city) AS property,
      json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS reporter
    FROM property_reports r
    JOIN properties p ON p.id = r.property_id
    JOIN users u ON u.id = r.reporter_id
    ORDER BY CASE WHEN r.status = 'open' THEN 0 ELSE 1 END, r.created_at DESC
  `)
  res.json(result.rows)
})

export const updateReport = wrap(async (req, res) => {
  const { status } = req.body
  if (!REPORT_STATUSES.includes(status)) throw httpError(400, 'Invalid report status')

  const result = await query(
    'UPDATE property_reports SET status = $1 WHERE id = $2 RETURNING *',
    [status, req.params.id],
  )
  if (!result.rowCount) throw httpError(404, 'Report not found')
  res.json(result.rows[0])
})

export const contactMessages = wrap(async (_req, res) => {
  const result = await query(`
    SELECT * FROM contact_messages
    ORDER BY CASE WHEN status = 'new' THEN 0 ELSE 1 END, created_at DESC
  `)
  res.json(result.rows)
})

export const updateContactMessage = wrap(async (req, res) => {
  const { status } = req.body
  if (!CONTACT_STATUSES.includes(status)) throw httpError(400, 'Invalid message status')

  const result = await query(
    'UPDATE contact_messages SET status = $1 WHERE id = $2 RETURNING *',
    [status, req.params.id],
  )
  if (!result.rowCount) throw httpError(404, 'Contact message not found')
  res.json(result.rows[0])
})
