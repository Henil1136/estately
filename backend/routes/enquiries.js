import { Router } from 'express'
import { create,mine,received,setStatus,report } from '../controllers/enquiry.js'
import { protect } from '../middleware/auth.js'
const router=Router()
router.use(protect)
router.post('/',create)
router.get('/mine',mine)
router.get('/received',received)
router.patch('/:id/status',setStatus)
router.post('/report/:propertyId',report)
export default router
