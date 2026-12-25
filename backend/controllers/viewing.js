import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'

export const create = wrap(async (req, res) => {
  const { propertyId, name, phone, date, time } = req.body
  const property = await query(
    "SELECT id FROM properties WHERE id = $1 AND status = 'approved'",
    [propertyId],
  )
  if (!property.rowCount) throw httpError(404, 'Property not found')

  const result = await query(`
    INSERT INTO viewings (property_id, user_id, name, phone, date, time)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `, [propertyId, req.user.id, name, phone, date, time])

  res.status(201).json(result.rows[0])
})

export const mine = wrap(async (req, res) => {
  const result = await query(`
    SELECT v.*,
      json_build_object('id', p.id, 'title', p.title, 'images', p.images) AS property
    FROM viewings v
    JOIN properties p ON p.id = v.property_id
    WHERE v.user_id = $1
    ORDER BY v.created_at DESC
  `, [req.user.id])
  res.json(result.rows)
})

export const all = wrap(async (_req, res) => {
  const result = await query(`
    SELECT v.*,
      json_build_object('id', p.id, 'title', p.title) AS property,
      json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS user
    FROM viewings v
    JOIN properties p ON p.id = v.property_id
    JOIN users u ON u.id = v.user_id
    ORDER BY v.created_at DESC
  `)
  res.json(result.rows)
})

export const setStatus = wrap(async (req, res) => {
  const result = await query(`
    UPDATE viewings
    SET status = $1
    WHERE id = $2 AND $1 IN ('confirmed', 'cancelled')
    RETURNING *
  `, [req.body.status, req.params.id])

  if (!result.rowCount) throw httpError(404, 'Viewing not found or invalid status')
  res.json(result.rows[0])
})
