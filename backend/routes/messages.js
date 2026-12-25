import { Router } from 'express'
import { threads,conversation,send } from '../controllers/messages.js'
import { protect } from '../middleware/auth.js'
const router=Router()
router.use(protect)
router.get('/',threads)
router.get('/:propertyId',conversation)
router.post('/:propertyId',send)
export default router
