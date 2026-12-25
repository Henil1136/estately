import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { useApp } from '../context/AppContext'

const keyOf=(thread)=>`${thread.property_id}-${thread.peer?.id}`
export default function MessagesPanel(){
  const {user,conversations,refreshConversations,getConversation,sendMessage}=useApp()
  const [selected,setSelected]=useState(null),[messages,setMessages]=useState([]),[body,setBody]=useState(''),[error,setError]=useState(''),[refreshing,setRefreshing]=useState(false)
  const thread=conversations.find((item)=>keyOf(item)===selected)||null
  useEffect(()=>{if(!selected&&conversations.length)setSelected(keyOf(conversations[0]))},[selected,conversations])
  useEffect(()=>{if(!thread){setMessages([]);return}let active=true;getConversation(thread.property_id,thread.peer.id).then((rows)=>{if(active)setMessages(rows)}).catch((e)=>{if(active)setError(e.message)});return()=>{active=false}},[selected,thread?.property_id,thread?.peer?.id,getConversation])
  const submit=async(e)=>{e.preventDefault();if(!thread||!body.trim())return;setError('');try{await sendMessage(thread.property_id,body,thread.peer.id);setBody('');setMessages(await getConversation(thread.property_id,thread.peer.id))}catch(e){setError(e.message)}}
  const refresh=async()=>{setRefreshing(true);setError('');try{await refreshConversations()}catch(e){setError(e.message)}finally{setRefreshing(false)}}
  return <div>
    <div className="mb-3 flex items-center justify-between"><p className="text-sm text-stone-500">Talk with buyers and property owners here.</p><button type="button" onClick={refresh} disabled={refreshing} className="btn-ghost min-h-10 px-3"><RefreshCw size={14} className={refreshing?'animate-spin':''}/>{refreshing?'Refreshing':'Refresh inbox'}</button></div>
    {error&&<p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
    {!conversations.length&&<div className="rounded-xl border border-dashed border-forest-200 p-10 text-center text-stone-500"><p>No messages yet.</p><p className="mt-1 text-sm">Send an enquiry from a property page to start a conversation.</p><Link to="/properties" className="btn-primary mt-4">Browse homes</Link></div>}
    {!!conversations.length&&<div className="grid min-h-[480px] overflow-hidden rounded-2xl border border-stone-200 md:grid-cols-[280px_1fr]">
    <div className="border-b border-stone-200 md:border-b-0 md:border-r">{conversations.map((item)=><button key={keyOf(item)} onClick={()=>{setSelected(keyOf(item));setError('')}} className={`block w-full border-b border-stone-100 p-4 text-left ${selected===keyOf(item)?'bg-forest-50':''}`}><span className="block font-semibold">{item.peer?.name}</span><span className="block text-xs text-stone-500">{item.property?.title}</span><span className="mt-1 block truncate text-sm text-stone-600">{item.last_message}</span></button>)}</div>
    <div className="flex min-h-[460px] flex-col"><div className="border-b border-stone-100 p-4 font-semibold">{thread?`${thread.peer?.name} · ${thread.property?.title}`:'Choose a conversation'}</div><div className="flex-1 space-y-3 overflow-y-auto p-4">{messages.map((message)=><div key={message.id} className={`max-w-[85%] rounded-xl p-3 text-sm ${String(message.sender_id)===String(user.id)?'ml-auto bg-forest-100':'bg-stone-100'}`}><p className="mb-1 text-xs font-semibold">{message.sender?.name|| (String(message.sender_id)===String(user.id)?'You':thread?.peer?.name)}</p><p className="whitespace-pre-wrap">{message.body}</p><time className="mt-1 block text-right text-[10px] text-stone-500">{new Date(message.created_at).toLocaleString()}</time></div>)}</div>{error&&<p role="alert" className="px-4 text-sm text-red-700">{error}</p>}{thread&&<form onSubmit={submit} className="flex gap-2 border-t border-stone-100 p-3"><textarea className="input min-h-12" rows={2} maxLength={5000} placeholder="Write a message" value={body} onChange={(e)=>setBody(e.target.value)}/><button className="btn-primary self-end">Send</button></form>}</div>
    </div>}
  </div>
}
