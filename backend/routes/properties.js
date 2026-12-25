import { Router } from 'express'
import { list, compare, getOne, mine, create, update, remove, setStatus, setAvailability, pending } from '../controllers/property.js'
import { protect, optionalAuth, adminOnly } from '../middleware/auth.js'
import { imageUpload, videoUpload } from '../middleware/uploads.js'

const router = Router()
router.get('/', list)
router.get('/mine', protect, mine)
router.get('/pending', protect, adminOnly, pending)
router.get('/compare', compare)
router.post('/images', protect, imageUpload.array('images', 10), (req, res) => {
  if (!req.files?.length) return res.status(400).json({ message: 'Choose at least one image' })
  res.status(201).json({ images: req.files.map((file) => `/uploads/${file.filename}`) })
})
router.post('/videos', protect, videoUpload.array('videos', 5), (req,res)=>{
  if (!req.files?.length) return res.status(400).json({message:'Choose at least one video'})
  res.status(201).json({videos:req.files.map((file)=>`/uploads/videos/${file.filename}`)})
})
router.post('/', protect, create)
router.get('/:id', optionalAuth, getOne)
router.put('/:id', protect, update)
router.patch('/:id/availability', protect, setAvailability)
router.delete('/:id', protect, remove)
router.patch('/:id/status', protect, adminOnly, setStatus)
export default router
