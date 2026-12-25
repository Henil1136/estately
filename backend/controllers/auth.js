import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { query, seedDemoAccount } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'

const PROFILE_ROLES = ['buyer', 'seller', 'agent']
const PROFILE_FIELDS = ['name', 'phone', 'bio', 'agency', 'location', 'profile_role']

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    profile_role: user.profile_role || 'buyer',
    bio: user.bio,
    agency: user.agency,
    location: user.location,
  }
}

function sendLoginResponse(res, user, status = 200) {
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' })
  res.status(status).json({ token, user: publicUser(user) })
}

function demoCredentials() {
  return [
    [
      (process.env.DEMO_EMAIL || 'demo@estately.com').toLowerCase(),
      process.env.DEMO_PASSWORD || '123456',
    ],
    [
      (process.env.DEMO_ADMIN_EMAIL || 'admin@estately.com').toLowerCase(),
      process.env.DEMO_ADMIN_PASSWORD || '123456',
    ],
  ]
}

export const register = wrap(async (req, res) => {
  const { name, email, password, phone } = req.body
  const profileRole = PROFILE_ROLES.includes(req.body.profile_role)
    ? req.body.profile_role
    : 'buyer'

  if (!name || !email || !password || password.length < 6) {
    throw httpError(400, 'Name, email and a password of at least 6 characters are required')
  }

  const normalizedEmail = email.trim().toLowerCase()
  const isAdminEmail = normalizedEmail === process.env.ADMIN_EMAIL?.toLowerCase()
  const role = isAdminEmail ? 'admin' : 'user'
  const hashedPassword = await bcrypt.hash(password, 10)

  const result = await query(`
    INSERT INTO users (name, email, password, phone, role, profile_role)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING id, name, email, phone, role, profile_role
  `, [name.trim(), normalizedEmail, hashedPassword, phone || null, role, profileRole])

  sendLoginResponse(res, result.rows[0], 201)
})

export const login = wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  const isDemoLogin = demoCredentials().some(
    ([demoEmail, demoPassword]) => email === demoEmail && password === demoPassword,
  )
  if (process.env.DEMO_MODE === 'true' && isDemoLogin) {
    await seedDemoAccount()
  }

  const result = await query('SELECT * FROM users WHERE email = $1', [email])
  const user = result.rows[0]
  const passwordIsValid = user && await bcrypt.compare(password, user.password)
  if (!user || !user.is_active || !passwordIsValid) {
    throw httpError(401, 'Invalid email or password')
  }

  sendLoginResponse(res, user)
})

export const me = (req, res) => res.json(publicUser(req.user))

export const updateProfile = wrap(async (req, res) => {
  const entries = PROFILE_FIELDS
    .filter((field) => req.body[field] !== undefined)
    .map((field) => [field, req.body[field]])

  if (!entries.length) return res.json(publicUser(req.user))

  const invalidProfileRole = entries.some(
    ([field, value]) => field === 'profile_role' && !PROFILE_ROLES.includes(value),
  )
  if (invalidProfileRole) {
    throw httpError(400, 'Profile type must be buyer, seller, or agent')
  }

  const missingName = entries.some(
    ([field, value]) => field === 'name' && !String(value).trim(),
  )
  if (missingName) throw httpError(400, 'Name is required')

  const values = entries.map(([field, value]) => (
    field === 'name' ? String(value).trim() : value || null
  ))
  const assignments = entries.map(([field], index) => `${field} = $${index + 1}`)
  values.push(req.user.id)

  const result = await query(`
    UPDATE users
    SET ${assignments.join(', ')}
    WHERE id = $${values.length}
    RETURNING id, name, email, phone, role, profile_role, bio, agency, location
  `, values)

  res.json(publicUser(result.rows[0]))
})
