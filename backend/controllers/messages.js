import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'

export const threads=wrap(async(req,res)=>res.json((await query(`
  WITH rows AS (
    SELECT m.*, CASE WHEN m.sender_id=$1 THEN m.recipient_id ELSE m.sender_id END AS peer_id,
      row_number() OVER(PARTITION BY m.property_id, CASE WHEN m.sender_id=$1 THEN m.recipient_id ELSE m.sender_id END ORDER BY m.created_at DESC) AS rn
    FROM messages m WHERE m.sender_id=$1 OR m.recipient_id=$1
  ) SELECT r.property_id,r.peer_id,r.body AS last_message,r.created_at AS last_message_at,
      json_build_object('id',p.id,'title',p.title,'images',p.images) AS property,
      json_build_object('id',u.id,'name',u.name,'profile_role',u.profile_role) AS peer
    FROM rows r JOIN properties p ON p.id=r.property_id JOIN users u ON u.id=r.peer_id WHERE r.rn=1 ORDER BY r.created_at DESC
`,[req.user.id])).rows))

export const conversation=wrap(async(req,res)=>{
  const propertyId=req.params.propertyId, peerId=req.query.peerId
  if(!peerId) throw httpError(400,'peerId is required')
  const access=await query(`SELECT 1 FROM properties p WHERE p.id=$1 AND (
    (p.owner_id=$2 AND ($3<>p.owner_id) AND (EXISTS(SELECT 1 FROM enquiries e WHERE e.property_id=p.id AND e.owner_id=$2 AND e.buyer_id=$3) OR EXISTS(SELECT 1 FROM messages m WHERE m.property_id=p.id AND ((m.sender_id=$2 AND m.recipient_id=$3) OR (m.sender_id=$3 AND m.recipient_id=$2))))) OR
    (p.owner_id=$3 AND (EXISTS(SELECT 1 FROM enquiries e WHERE e.property_id=p.id AND e.owner_id=$3 AND e.buyer_id=$2) OR EXISTS(SELECT 1 FROM messages m WHERE m.property_id=p.id AND m.sender_id=$2 AND m.recipient_id=$3)))
  )`,[propertyId,req.user.id,peerId])
  if(!access.rowCount) throw httpError(403,'No access to this conversation')
  const rows=await query(`SELECT m.*,json_build_object('id',u.id,'name',u.name,'profile_role',u.profile_role) AS sender FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.property_id=$1 AND ((m.sender_id=$2 AND m.recipient_id=$3) OR (m.sender_id=$3 AND m.recipient_id=$2)) ORDER BY m.created_at`,[propertyId,req.user.id,peerId])
  await query('UPDATE messages SET read_at=now() WHERE property_id=$1 AND sender_id=$2 AND recipient_id=$3 AND read_at IS NULL',[propertyId,peerId,req.user.id])
  res.json(rows.rows)
})

export const send=wrap(async(req,res)=>{
  const propertyId=req.params.propertyId, body=String(req.body.body||'').trim()
  if(!body) throw httpError(400,'Message cannot be empty')
  if(body.length>5000) throw httpError(400,'Message is too long')
  const prop=await query("SELECT owner_id FROM properties WHERE id=$1 AND status='approved'",[propertyId])
  if(!prop.rowCount) throw httpError(404,'Property not found')
  const ownerId=prop.rows[0].owner_id
  let recipientId
  if(String(req.user.id)===String(ownerId)) {
    recipientId=req.body.recipientId
    if(!recipientId) throw httpError(400,'recipientId is required when replying as the owner')
    const relation=await query('SELECT 1 FROM enquiries WHERE property_id=$1 AND owner_id=$2 AND buyer_id=$3 UNION SELECT 1 FROM messages WHERE property_id=$1 AND sender_id=$3 AND recipient_id=$2 LIMIT 1',[propertyId,ownerId,recipientId])
    if(!relation.rowCount) throw httpError(403,'This buyer has not contacted you about this property')
  } else {
    recipientId=ownerId
    if(String(req.body.recipientId||ownerId)!==String(ownerId)) throw httpError(400,'Invalid recipient')
  }
  const row=await query('INSERT INTO messages(property_id,sender_id,recipient_id,body) VALUES($1,$2,$3,$4) RETURNING *',[propertyId,req.user.id,recipientId,body])
  res.status(201).json(row.rows[0])
})
