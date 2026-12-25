import { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'

export default function AccountPanel(){
  const {user,updateProfile}=useApp()
  const [form,setForm]=useState({name:'',phone:'',profile_role:'buyer',agency:'',location:'',bio:''})
  useEffect(()=>{if(user)setForm({name:user.name||'',phone:user.phone||'',profile_role:user.profile_role||'buyer',agency:user.agency||'',location:user.location||'',bio:user.bio||''})},[user])
  const field=(key,label,props={})=><div><label className="label" htmlFor={`profile-${key}`}>{label}</label><input id={`profile-${key}`} className="input" value={form[key]} onChange={(e)=>setForm({...form,[key]:e.target.value})} {...props}/></div>
  return <form className="grid max-w-2xl gap-4 rounded-2xl border border-stone-200 p-6 sm:grid-cols-2" onSubmit={async(e)=>{e.preventDefault();await updateProfile(form)}}>
    <div className="sm:col-span-2"><h2 className="text-xl font-bold">Your profile</h2><p className="text-sm text-stone-500">{user?.email}</p></div>
    {field('name','Name',{required:true})}{field('phone','Phone',{type:'tel'})}
    <div><label className="label" htmlFor="profile-role">Profile type</label><select id="profile-role" className="input" value={form.profile_role} onChange={(e)=>setForm({...form,profile_role:e.target.value})}><option value="buyer">Buyer</option><option value="seller">Seller</option><option value="agent">Agent</option></select></div>
    {field('agency','Agency / brokerage')}{field('location','Location')}
    <div className="sm:col-span-2"><label className="label" htmlFor="profile-bio">About you</label><textarea id="profile-bio" className="input" rows={4} maxLength={2000} value={form.bio} onChange={(e)=>setForm({...form,bio:e.target.value})}/></div>
    <button className="btn-primary sm:col-span-2">Save profile</button>
  </form>
}
