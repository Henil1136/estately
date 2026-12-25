import jwt from 'jsonwebtoken'
import { query } from '../db.js'

const getUser=async(req)=>{
  const token=req.headers.authorization?.split(' ')[1]; if(!token) return null
  try { const {id}=jwt.verify(token,process.env.JWT_SECRET); return (await query('SELECT id,name,email,phone,role,profile_role,bio,agency,location,is_active FROM users WHERE id=$1 AND is_active=true',[id])).rows[0]||null } catch { return null }
}
export const optionalAuth=async(req,_res,next)=>{ try { req.user=await getUser(req); next() } catch(error){ next(error) } }
export const protect=async(req,res,next)=>{ try { req.user=await getUser(req); if(!req.user) return res.status(401).json({message:'Please sign in'}); next() } catch(error){ next(error) } }
export const adminOnly=(req,res,next)=>req.user?.role==='admin'?next():res.status(403).json({message:'Admins only'})
