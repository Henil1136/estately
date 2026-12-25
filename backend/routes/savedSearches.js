import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { createSavedSearch, listSavedSearches, removeSavedSearch } from '../controllers/savedSearch.js'

const router = Router()
router.use(protect)
router.get('/', listSavedSearches)
router.post('/', createSavedSearch)
router.delete('/:id', removeSavedSearch)
export default router
