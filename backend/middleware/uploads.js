import multer from 'multer'
import path from 'node:path'
import { mkdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

export const uploadsDir = path.resolve('uploads')
mkdirSync(uploadsDir, { recursive: true })
const videosDir = path.join(uploadsDir, 'videos')
mkdirSync(videosDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
})
const images = multer({
  storage,
  limits: { files: 10, fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg','image/png','image/webp','image/avif'].includes(file.mimetype)) return cb(new Error('Upload JPG, PNG, WebP or AVIF images only'))
    cb(null, true)
  },
})
const videos = multer({
  storage: multer.diskStorage({ destination: (_req,_file,cb)=>cb(null,videosDir), filename: (_req,file,cb)=>cb(null,`${randomUUID()}${path.extname(file.originalname).toLowerCase()}`) }),
  limits: { files: 5, fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req,file,cb)=>['video/mp4','video/webm','video/quicktime'].includes(file.mimetype)?cb(null,true):cb(new Error('Upload MP4, WebM or MOV videos only')),
})
export const imageUpload = images
export const videoUpload = videos
