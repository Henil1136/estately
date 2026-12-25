import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'

export const create = wrap(async (req,res)=>{
  const { propertyId, subject, message }=req.body
  if(!subject?.trim()||!message?.trim()) throw httpError(400,'Subject and message are required')
  const prop=await query("SELECT id,owner_id FROM properties WHERE id=$1 AND status='approved' AND availability='available'",[propertyId])
  if(!prop.rowCount) throw httpError(404,'Property not found')
  if(String(prop.rows[0].owner_id)===String(req.user.id)) throw httpError(400,'You cannot enquire about your own listing')
  const row=await query('INSERT INTO enquiries(property_id,buyer_id,owner_id,subject,message) VALUES($1,$2,$3,$4,$5) RETURNING *',[propertyId,req.user.id,prop.rows[0].owner_id,subject.trim(),message.trim()])
  res.status(201).json(row.rows[0])
})
export const mine=wrap(async(req,res)=>res.json((await query(`SELECT e.*,json_build_object('id',p.id,'title',p.title,'images',p.images,'city',p.city,'locality',p.locality) AS property,json_build_object('id',u.id,'name',u.name,'phone',u.phone,'profile_role',u.profile_role) AS owner FROM enquiries e JOIN properties p ON p.id=e.property_id JOIN users u ON u.id=e.owner_id WHERE e.buyer_id=$1 ORDER BY e.created_at DESC`,[req.user.id])).rows))
export const received=wrap(async(req,res)=>res.json((await query(`SELECT e.*,json_build_object('id',p.id,'title',p.title) AS property,json_build_object('id',u.id,'name',u.name,'email',u.email) AS buyer FROM enquiries e JOIN properties p ON p.id=e.property_id JOIN users u ON u.id=e.buyer_id WHERE e.owner_id=$1 ORDER BY e.created_at DESC`,[req.user.id])).rows))
export const setStatus=wrap(async(req,res)=>{
  if(!['replied','closed'].includes(req.body.status)) throw httpError(400,'Invalid enquiry status')
  const row=await query('UPDATE enquiries SET status=$1 WHERE id=$2 AND owner_id=$3 RETURNING *',[req.body.status,req.params.id,req.user.id])
  if(!row.rowCount) throw httpError(404,'Enquiry not found')
  res.json(row.rows[0])
})

export const report=wrap(async(req,res)=>{
  const {reason,details}=req.body
  if(!reason?.trim()) throw httpError(400,'A report reason is required')
  const result=await query("INSERT INTO property_reports(property_id,reporter_id,reason,details) SELECT id,$2,$3,$4 FROM properties WHERE id=$1 AND status='approved' RETURNING *",[req.params.id,req.user.id,reason.trim(),details?.trim()||null])
  if(!result.rowCount) throw httpError(404,'Property not found')
  res.status(201).json(result.rows[0])
})

export const contactHistory=wrap(async(req,res)=>res.json((await query(`SELECT DISTINCT ON (p.id) p.id AS property_id,p.title,p.images,p.city,p.locality,p.purpose,p.price,c.contact_type,c.created_at AS contacted_at FROM contact_events c JOIN properties p ON p.id=c.property_id WHERE c.user_id=$1 ORDER BY p.id,c.created_at DESC`,[req.user.id])).rows))
export const trackContact=wrap(async(req,res)=>{
  const type=req.body.contact_type
  if(!['phone','email'].includes(type)) throw httpError(400,'Invalid contact type')
  const result=await query("INSERT INTO contact_events(user_id,property_id,contact_type) SELECT $2,id,$3 FROM properties WHERE id=$1 AND status='approved' RETURNING *",[req.params.propertyId,req.user.id,type])
  if(!result.rowCount) throw httpError(404,'Property not found')
  res.status(201).json(result.rows[0])
})
