import { Router } from 'express'
import { chat, status } from '../controllers/aiFinder.js'

const router = Router()

router.get('/status', status)
router.post('/chat', chat)

export default router
