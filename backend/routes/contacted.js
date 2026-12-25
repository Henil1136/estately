import {Router} from 'express'
import {contactHistory,trackContact} from '../controllers/enquiry.js'
import {protect} from '../middleware/auth.js'
const router=Router()
router.use(protect)
router.get('/',contactHistory)
router.post('/:propertyId',trackContact)
export default router
