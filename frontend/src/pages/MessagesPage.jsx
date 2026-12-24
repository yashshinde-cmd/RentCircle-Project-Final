import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MessageSquare, Send } from 'lucide-react'
import { api, timeAgo } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export function MessagesPage() {
  const { user, refreshCounts } = useAuth()
  const { toast } = useToast()
  const [params] = useSearchParams()

  const [convs, setConvs] = useState([])
  const [activeKey, setActiveKey] = useState(params.get('key') || '')
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')

  const loadConvs = async () => {
    try {
      const res = await api.get('/users/messages/conversations')
      const list = res.data.conversations || []
      setConvs(list)
      if (!activeKey && list.length) setActiveKey(list[0].conversation_key)
    } catch {
      // silent
    }
  }

  useEffect(() => {
    if (user) loadConvs()
  }, [user])

  useEffect(() => {
    if (!user || !activeKey) return
    api.get(`/users/messages/${activeKey}`)
      .then((res) => {
        setMessages(res.data.messages || [])
        refreshCounts()
      })
      .catch(() => {})
  }, [user, activeKey])

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <MessageSquare className="w-10 h-10 text-ink-soft mx-auto mb-3" />
        <h2 className="font-display text-2xl text-navy">Sign in to view your messages</h2>
        <Link to="/login" className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold">Login</Link>
      </div>
    )
  }

  const activeConv = convs.find((c) => c.conversation_key === activeKey)

  const handleSend = async (e) => {
    e.preventDefault()
    if (!draft.trim() || !activeConv?.other_user) return
    try {
      const res = await api.post('/users/messages', {
        receiver_id: activeConv.other_user.id,
        product_id: activeConv.product_id,
        body: draft.trim(),
      })
      setMessages((prev) => [...prev, res.data.message])
      setDraft('')
      loadConvs()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className="max-w-market mx-auto px-4 sm:px-6 py-8">
      <h1 className="font-display text-3xl text-navy mb-5">Messages</h1>
      <div className="bg-white rounded-3xl border border-surface-line shadow-card overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
        {/* Sidebar */}
        <div className="md:col-span-4 border-r border-surface-line overflow-y-auto">
          {convs.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">No conversations yet. Message a product owner from any listing!</div>
          ) : (
            convs.map((c) => (
              <button
                key={c.conversation_key}
                onClick={() => setActiveKey(c.conversation_key)}
                className={`w-full text-left p-4 flex items-start gap-3 border-b border-surface-line/60 hover:bg-surface-low transition-colors ${
                  activeKey === c.conversation_key ? 'bg-teal-soft/30' : ''
                }`}
              >
                <img src={c.other_user?.avatar_url || '/images/avatar-alex.png'} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm text-navy truncate">{c.other_user?.full_name}</span>
                    <span className="text-[10px] text-ink-soft">{timeAgo(c.last_message_at)}</span>
                  </div>
                  {c.product_title && <div className="text-[11px] font-medium text-teal truncate">{c.product_title}</div>}
                  <div className="text-xs text-ink-muted truncate mt-0.5">{c.last_message}</div>
                </div>
                {c.unread_count > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-teal text-white text-[10px] font-bold flex items-center justify-center">
                    {c.unread_count}
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        {/* Chat Window */}
        <div className="md:col-span-8 flex flex-col">
          {activeConv ? (
            <>
              <div className="p-4 border-b border-surface-line flex items-center gap-3">
                <img src={activeConv.other_user?.avatar_url || '/images/avatar-alex.png'} alt="" className="w-9 h-9 rounded-full object-cover" />
                <div>
                  <div className="font-semibold text-sm text-navy">{activeConv.other_user?.full_name}</div>
                  {activeConv.product_title && (
                    <Link to={`/products/${activeConv.product_id}`} className="text-xs text-teal hover:underline">
                      Re: {activeConv.product_title}
                    </Link>
                  )}
                </div>
              </div>
              <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-surface/60">
                {messages.map((m) => {
                  const mine = m.sender_id === user.id
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${mine ? 'bg-navy text-white rounded-br-sm' : 'bg-white border border-surface-line text-ink rounded-bl-sm'}`}>
                        <div>{m.body}</div>
                        <div className={`text-[10px] mt-1 ${mine ? 'text-slate-300' : 'text-ink-soft'}`}>{timeAgo(m.created_at)}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
              <form onSubmit={handleSend} className="p-4 border-t border-surface-line flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 rounded-xl border-surface-line text-sm focus:border-teal focus:ring-teal"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-teal-accent hover:bg-teal text-white font-semibold text-sm inline-flex items-center gap-1.5">
                  <Send className="w-4 h-4" /> Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-ink-muted">Select a conversation to start chatting.</div>
          )}
        </div>
      </div>
    </div>
  )
}
