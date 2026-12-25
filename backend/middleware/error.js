export const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next)

export const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })

export const errorHandler = (err, _req, res, _next) => {
  let status = err.status || 500
  let message = err.message
  if (err.name === 'MulterError') { status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400; message = err.code === 'LIMIT_FILE_SIZE' ? 'Image upload limit is 8 MB and video upload limit is 50 MB per file' : err.message }
  else if (err.message?.startsWith('Upload JPG') || err.message?.startsWith('Upload MP4')) status = 400
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(', ') }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid id' }
  else if (err.code === 11000 || err.code === '23505') { status = 409; message = 'Email is already registered' }
  if (status === 500) console.error(err)
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : message })
}

export const httpError = (status, message) => Object.assign(new Error(message), { status })
