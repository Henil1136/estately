import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { getRecommendations, recordPropertyView, recordSearch } from '../controllers/recommendation.js'

const router = Router()
router.use(protect)
router.get('/', getRecommendations)
router.post('/searches', recordSearch)
router.post('/views', recordPropertyView)
export default router
