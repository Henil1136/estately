import { query } from '../db.js'

const API_KEY = process.env.OPENAI_API_KEY || ''
const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || '').replace(/\/$/, '')
const AI_PROVIDER = OLLAMA_BASE_URL ? 'ollama' : API_KEY ? 'openai' : 'local'
const AI_ENDPOINT = OLLAMA_BASE_URL
  ? `${OLLAMA_BASE_URL}/responses`
  : 'https://api.openai.com/v1/responses'
const MODEL = process.env.AI_MODEL || process.env.OPENAI_MODEL || (AI_PROVIDER === 'ollama' ? 'qwen3:8b' : 'gpt-4.1-mini')
const AI_ENABLED = AI_PROVIDER !== 'local'
const allowedFilters = [
  'purpose', 'city', 'area', 'type', 'minPrice', 'maxPrice', 'minBeds',
  'minBaths', 'minArea', 'maxArea', 'amenity', 'nearby', 'q', 'sort',
]

function cleanFilters(input = {}) {
  const filters = {}
  for (const key of allowedFilters) {
    const value = input[key]
    if (value === undefined || value === null || value === '') continue
    filters[key] = typeof value === 'string' ? value.trim().slice(0, 100) : value
  }

  for (const key of ['minPrice', 'maxPrice', 'minBeds', 'minBaths', 'minArea', 'maxArea']) {
    if (filters[key] !== undefined && (!Number.isFinite(Number(filters[key])) || Number(filters[key]) < 0)) {
      delete filters[key]
    }
  }
  if (!['buy', 'rent'].includes(String(filters.purpose || '').toLowerCase())) delete filters.purpose
  if (!['low', 'high', 'newest', 'popular'].includes(filters.sort)) delete filters.sort
  return filters
}

function extractLocalFilters(text, previous = {}) {
  const filters = { ...previous }
  const lowerText = text.toLowerCase()

  if (/\b(rent|rental|lease|renting)\b/.test(lowerText)) filters.purpose = 'rent'
  if (/\b(buy|purchase|own|buying)\b/.test(lowerText)) filters.purpose = 'buy'

  const budget = lowerText.match(/(?:under|below|up ?to|maximum?|budget)[^0-9]*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(crore|cr|lakh|lac|k|m)?/i)
    || lowerText.match(/(?:₹|rs\.?\s*)([0-9][0-9,]*(?:\.[0-9]+)?)\s*(crore|cr|lakh|lac|k|m)?/i)
  if (budget) {
    const number = Number(budget[1].replace(/,/g, ''))
    const unit = (budget[2] || '').toLowerCase()
    const multiplier = ['cr', 'crore'].includes(unit) ? 10000000
      : ['lakh', 'lac'].includes(unit) ? 100000
        : unit === 'k' ? 1000 : unit === 'm' ? 1000000 : 1
    filters.maxPrice = Math.round(number * multiplier)
  }

  const bedrooms = lowerText.match(/(\d+)\s*(?:bed(?:room)?s?|bhk)/)
  const bathrooms = lowerText.match(/(\d+)\s*bath(?:room)?s?/)
  if (bedrooms) filters.minBeds = Number(bedrooms[1])
  if (bathrooms) filters.minBaths = Number(bathrooms[1])

  const cities = ['mumbai', 'delhi', 'bengaluru', 'bangalore', 'hyderabad', 'pune', 'chennai', 'kolkata', 'ahmedabad', 'jaipur', 'kochi', 'gurugram', 'gurgaon', 'noida']
  const city = cities.find((name) => lowerText.includes(name))
  if (city) filters.city = city === 'bangalore' ? 'Bengaluru' : city === 'gurgaon' ? 'Gurugram' : city[0].toUpperCase() + city.slice(1)

  const type = ['apartment', 'flat', 'house', 'villa', 'plot', 'office', 'commercial'].find((name) => lowerText.includes(name))
  if (type) filters.type = type === 'flat' ? 'Apartment' : type[0].toUpperCase() + type.slice(1)
  return cleanFilters(filters)
}

async function searchProperties(input) {
  const filters = cleanFilters(input)
  const conditions = ["p.status = 'approved'", "p.availability = 'available'"]
  const values = []
  const add = (condition, value) => {
    values.push(value)
    conditions.push(condition.replace('?', `$${values.length}`))
  }

  if (filters.purpose) add('lower(p.purpose) = lower(?)', filters.purpose)
  if (filters.city) add('lower(p.city) = lower(?)', filters.city)
  if (filters.area) add("to_tsvector('simple', coalesce(p.locality, '')) @@ plainto_tsquery('simple', ?)", filters.area)
  if (filters.type) add('lower(p.type) = lower(?)', filters.type)
  if (filters.minPrice !== undefined) add('p.price >= ?', Number(filters.minPrice))
  if (filters.maxPrice !== undefined) add('p.price <= ?', Number(filters.maxPrice))
  if (filters.minBeds !== undefined) add('p.beds >= ?', Number(filters.minBeds))
  if (filters.minBaths !== undefined) add('p.baths >= ?', Number(filters.minBaths))
  if (filters.minArea !== undefined) add('p.area >= ?', Number(filters.minArea))
  if (filters.maxArea !== undefined) add('p.area <= ?', Number(filters.maxArea))
  if (filters.amenity) add('EXISTS (SELECT 1 FROM unnest(p.amenities) AS item(value) WHERE lower(value) = lower(?))', filters.amenity)
  if (filters.nearby) add('EXISTS (SELECT 1 FROM unnest(p.nearby_facilities) AS item(value) WHERE lower(value) = lower(?))', filters.nearby)
  if (filters.q) add("to_tsvector('simple', concat_ws(' ', p.title, p.description, p.city, p.locality)) @@ websearch_to_tsquery('simple', ?)", filters.q)

  const orderBy = ({ low: 'p.price ASC', high: 'p.price DESC', popular: 'p.views DESC, p.created_at DESC' })[filters.sort] || 'p.created_at DESC'
  const result = await query(`
    SELECT p.id, p.title, p.city, p.locality, p.type, p.purpose, p.price,
      p.beds, p.baths, p.area, p.amenities, p.nearby_facilities, p.images
    FROM properties p
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderBy}
    LIMIT 24
  `, values)
  return result.rows
}

const agentInstructions = `You are Estately's home finder. Help people search for real property listings in India. Ask one concise follow-up when important preferences are missing; otherwise call search_properties. Never invent a listing, price, feature, availability, or neighborhood fact. Use only fields returned by the tool. Search only property-related requests. Do not infer or filter by protected personal traits. Do not contact owners or book viewings.`
const searchTool = {
  type: 'function',
  name: 'search_properties',
  description: 'Search approved and available Estately properties.',
  parameters: {
    type: 'object',
    properties: {
      purpose: { type: 'string', enum: ['buy', 'rent'] }, city: { type: 'string' }, area: { type: 'string' },
      type: { type: 'string' }, minPrice: { type: 'number' }, maxPrice: { type: 'number' },
      minBeds: { type: 'integer' }, minBaths: { type: 'integer' }, minArea: { type: 'number' },
      maxArea: { type: 'number' }, amenity: { type: 'string' }, nearby: { type: 'string' },
      q: { type: 'string' }, sort: { type: 'string', enum: ['low', 'high', 'newest', 'popular'] },
    },
    additionalProperties: false,
  },
}

async function answerWithAI(messages, state) {
  let input = messages.slice(-10).map((message) => ({
    role: message.role === 'assistant' ? 'assistant' : 'user',
    content: String(message.content || '').slice(0, 1800),
  }))
  let properties = []
  let lastCriteria = state.lastCriteria || {}

  for (let round = 0; round < 3; round += 1) {
    const instructions = Object.keys(lastCriteria).length
      ? `${agentInstructions}\nCurrent search preferences: ${JSON.stringify(lastCriteria)}`
      : agentInstructions
    const response = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: {
        ...(AI_PROVIDER === 'openai' ? { authorization: `Bearer ${API_KEY}` } : {}),
        'content-type': 'application/json',
      },
      body: JSON.stringify({ model: MODEL, instructions, input, tools: [searchTool], tool_choice: 'auto', max_output_tokens: 650 }),
      signal: AbortSignal.timeout(45000),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error?.message || `AI service returned ${response.status}`)

    const calls = (data.output || []).filter((item) => item.type === 'function_call' && item.name === 'search_properties')
    if (!calls.length) {
      return { reply: data.output_text || 'What else would help narrow your search?', properties, state: { lastCriteria }, mode: 'ai' }
    }

    input.push(...data.output)
    for (const call of calls) {
      let criteria = {}
      try { criteria = cleanFilters(JSON.parse(call.arguments)) } catch { /* Invalid tool arguments return no filters. */ }
      lastCriteria = criteria
      properties = await searchProperties(criteria)
      input.push({
        type: 'function_call_output',
        call_id: call.call_id,
        output: JSON.stringify({ total: properties.length, properties: properties.slice(0, 16) }),
      })
    }
  }
  return { reply: 'I found some listings. What would you like to refine next?', properties, state: { lastCriteria }, mode: 'ai' }
}

export async function chat(req, res) {
  const messages = Array.isArray(req.body.messages) ? req.body.messages.slice(-10) : []
  const lastMessage = String(messages.at(-1)?.content || '').trim()
  if (!lastMessage) return res.status(400).json({ message: 'Write what you are looking for first.' })

  const state = req.body.state && typeof req.body.state === 'object' ? req.body.state : {}
  try {
    if (AI_ENABLED) return res.json(await answerWithAI(messages, state))

    const criteria = extractLocalFilters(lastMessage, state.lastCriteria || {})
    const hasCriteria = Object.keys(criteria).length > 0
    const properties = hasCriteria ? await searchProperties(criteria) : []
    const missingPreference = !criteria.purpose ? 'whether you are buying or renting'
      : !criteria.city ? 'which city you prefer' : !criteria.maxPrice ? 'your budget' : ''
    const reply = !hasCriteria
      ? 'Tell me what kind of home you have in mind. For example: “Rent a 2 bedroom apartment in Pune under ₹35,000.”'
      : missingPreference
        ? `I noted ${Object.entries(criteria).map(([key, value]) => `${key}: ${value}`).join(', ')}. ${missingPreference[0].toUpperCase()}${missingPreference.slice(1)}?`
        : properties.length
          ? `I found ${properties.length} available listing${properties.length === 1 ? '' : 's'} matching those details.`
          : 'No current listings match those details. Try a higher budget, a nearby area, or fewer bedrooms.'
    return res.json({ reply, properties, state: { lastCriteria: criteria }, mode: 'local' })
  } catch (error) {
    console.error('AI home finder failed:', error.message)
    return res.status(502).json({ message: 'The home finder could not complete that search. Please try again.' })
  }
}

export function status(_req, res) {
  res.json({ mode: AI_PROVIDER, provider: AI_PROVIDER, model: AI_ENABLED ? MODEL : null, apiConfigured: AI_ENABLED })
}
