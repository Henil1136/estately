import { Router } from 'express'
import { create, mine, all, setStatus } from '../controllers/viewing.js'
import { protect, adminOnly } from '../middleware/auth.js'

const router = Router()
router.use(protect)
router.post('/', create)
router.get('/mine', mine)
router.get('/', adminOnly, all)
router.patch('/:id/status', adminOnly, setStatus)
export default router
