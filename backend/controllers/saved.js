import { query } from '../db.js'
import { wrap, httpError } from '../middleware/error.js'
export const list=wrap(async(req,res)=>res.json((await query(`SELECT p.* FROM saved_properties s JOIN properties p ON p.id=s.property_id WHERE s.user_id=$1 AND p.status='approved' ORDER BY s.created_at DESC`,[req.user.id])).rows))
export const toggle=wrap(async(req,res)=>{
  const id=req.params.id
  const exists=await query('SELECT id FROM properties WHERE id=$1 AND status=$2',[id,'approved'])
  if(!exists.rowCount) throw httpError(404,'Property not found')
  const deleted=await query('DELETE FROM saved_properties WHERE user_id=$1 AND property_id=$2 RETURNING property_id',[req.user.id,id])
  if(deleted.rowCount) return res.json({saved:false})
  await query('INSERT INTO saved_properties(user_id,property_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[req.user.id,id]); res.json({saved:true})
})
