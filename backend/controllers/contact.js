import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'

const MAX_NAME_LENGTH = 120
const MAX_EMAIL_LENGTH = 254
const MAX_MESSAGE_LENGTH = 5000
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function cleanContactDetails(body) {
  return {
    name: String(body.name || '').trim(),
    email: String(body.email || '').trim().toLowerCase(),
    message: String(body.message || '').trim(),
  }
}

function validateContactDetails({ name, email, message }) {
  if (!name || !email || !message) {
    throw httpError(400, 'Name, email, and message are required')
  }

  if (
    name.length > MAX_NAME_LENGTH ||
    email.length > MAX_EMAIL_LENGTH ||
    message.length > MAX_MESSAGE_LENGTH
  ) {
    throw httpError(400, 'Please shorten your message and try again')
  }

  if (!EMAIL_PATTERN.test(email)) {
    throw httpError(400, 'Enter a valid email address')
  }
}

export const create = wrap(async (req, res) => {
  const contactDetails = cleanContactDetails(req.body)
  validateContactDetails(contactDetails)

  const { name, email, message } = contactDetails
  const result = await query(
    `INSERT INTO contact_messages (name, email, message)
     VALUES ($1, $2, $3)
     RETURNING id, created_at`,
    [name, email, message],
  )

  res.status(201).json({
    message: 'Your message has been sent',
    ...result.rows[0],
  })
})
