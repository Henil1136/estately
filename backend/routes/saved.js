import { Router } from 'express'
import { list, toggle } from '../controllers/saved.js'
import { protect } from '../middleware/auth.js'

const router = Router()
router.use(protect)
router.get('/', list)
router.post('/:id', toggle)
export default router
