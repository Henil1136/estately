import { Router } from 'express'
import { overview,users,updateUser,reports,updateReport,contactMessages,updateContactMessage } from '../controllers/admin.js'
import { protect,adminOnly } from '../middleware/auth.js'
const router=Router()
router.use(protect,adminOnly)
router.get('/overview',overview)
router.get('/users',users)
router.patch('/users/:id',updateUser)
router.get('/reports',reports)
router.patch('/reports/:id',updateReport)
router.get('/contact-messages',contactMessages)
router.patch('/contact-messages/:id',updateContactMessage)
export default router
