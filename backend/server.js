import 'dotenv/config'
import express from 'express'
import { uploadsDir } from './middleware/uploads.js'
import cors from 'cors'
import { initDb, pool, seedConfiguredAdmin, seedDemoAccount } from './db.js'
import authRoutes from './routes/auth.js'
import propertyRoutes from './routes/properties.js'
import viewingRoutes from './routes/viewings.js'
import savedRoutes from './routes/saved.js'
import enquiryRoutes from './routes/enquiries.js'
import messageRoutes from './routes/messages.js'
import adminRoutes from './routes/admin.js'
import contactedRoutes from './routes/contacted.js'
import contactRoutes from './routes/contact.js'
import savedSearchRoutes from './routes/savedSearches.js'
import notificationRoutes from './routes/notifications.js'
import aiFinderRoutes from './routes/aiFinder.js'
import recommendationRoutes from './routes/recommendations.js'
import { notFound, errorHandler } from './middleware/error.js'

const app = express()
app.use(cors({ origin: process.env.CLIENT_URL }))
app.use(express.json())
app.use('/uploads', express.static(uploadsDir, { maxAge: '30d', immutable: true }))

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', authRoutes)
app.use('/api/properties', propertyRoutes)
app.use('/api/viewings', viewingRoutes)
app.use('/api/saved', savedRoutes)
app.use('/api/enquiries', enquiryRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/contacted', contactedRoutes)
app.use('/api/contact', contactRoutes)
app.use('/api/saved-searches', savedSearchRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/ai', aiFinderRoutes)
app.use('/api/recommendations', recommendationRoutes)
app.use(notFound)
app.use(errorHandler)

try {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')
  await initDb()
  await seedConfiguredAdmin()
  await seedDemoAccount()
  app.listen(process.env.PORT || 4000, () => console.log(`API running on port ${process.env.PORT || 4000}`))
} catch (error) {
  console.error('Database connection failed:', error.message)
  process.exitCode = 1
}

process.on('SIGINT', async () => { await pool.end(); process.exit(0) })
process.on('SIGTERM', async () => { await pool.end(); process.exit(0) })
