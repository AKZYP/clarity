'use client'

import { useState, useRef, useEffect } from 'react'
import { useThoughts } from '@/lib/thoughts-context'
import { useAuth } from '@clerk/nextjs'
import { supabase } from '@/lib/supabase'
import { Send, Sparkles, Link2, Paperclip, X, Plus, MessageSquare, Trash2 } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface Conversation {
  id: string
  title: string
  date: string
}

interface PersonalityData {
  traits: Record<string, number>
  interests: string[]
  goals: string[]
  values: string[]
  work_style: Record<string, string>
  communication_style: Record<string, string>
  ai_summary: string
}

const SUGGESTED_QUESTIONS = [
  "What do I keep coming back to?",
  "What patterns do you see in my thinking?",
  "What are my main themes?",
  "What should I focus on?",
]

export function AskView() {
  const { thoughts, topics } = useThoughts()
  const { userId } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [attachedTopics, setAttachedTopics] = useState<any[]>([])
  const [showAttachmentPicker, setShowAttachmentPicker] = useState(false)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const [dbError, setDbError] = useState<string | null>(null)
  const [personality, setPersonality] = useState<PersonalityData | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const isSavingRef = useRef(false)
  const pendingConversationIdRef = useRef<string | null>(null)

  // Load conversations and personality from Supabase on mount
  useEffect(() => {
    if (!userId || !supabase) return
    
    const loadConversations = async () => {
      if (!supabase) return
      const { data, error } = await supabase
        .from('conversations')
        .select('id, title, updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
      
      if (error) {
        console.error('Failed to load conversations:', JSON.stringify(error, null, 2))
        const errMsg = error.message || error.details || ''
        if (errMsg.includes('does not exist') || errMsg.includes('relation') || error.code === '42P01') {
          setDbError('Database not set up. Run the SQL schema in Supabase.')
        }
        return
      }
      setDbError(null)
      
      setConversations(data?.map(c => ({
        id: c.id,
        title: c.title,
        date: c.updated_at
      })) || [])
    }

    const loadPersonality = async () => {
      if (!supabase) return
      const { data, error } = await supabase
        .from('user_personality')
        .select('*')
        .eq('user_id', userId)
        .single()
      
      if (error && error.code !== 'PGRST116') {
        console.error('Failed to load personality:', error)
        return
      }
      
      if (data) {
        setPersonality({
          traits: data.traits || {},
          interests: data.interests || [],
          goals: data.goals || [],
          values: data.values || [],
          work_style: data.work_style || {},
          communication_style: data.communication_style || {},
          ai_summary: data.ai_summary || ''
        })
      }
    }
    
    loadConversations()
    loadPersonality()
  }, [userId])

  // Save current conversation to Supabase
  const saveCurrentConversationFromArray = async (msgsToSave: Message[]) => {
    if (msgsToSave.length === 0 || !userId || !supabase) return
    if (isSavingRef.current) return // Prevent duplicate saves
    
    isSavingRef.current = true
    
    const title = msgsToSave.find(m => m.role === 'user')?.content.slice(0, 50) || 'New Conversation'
    // Use pending ID if we already generated one, or existing, or generate new
    const conversationId = currentConversationId || pendingConversationIdRef.current || crypto.randomUUID()
    
    // Store the ID for future saves in this session
    if (!currentConversationId && !pendingConversationIdRef.current) {
      pendingConversationIdRef.current = conversationId
    }
    
    try {
      // Upsert conversation
      const { error: convError } = await supabase
        .from('conversations')
        .upsert({
          id: conversationId,
          user_id: userId,
          title,
          updated_at: new Date().toISOString()
        })
      
      if (convError) {
        console.error('Failed to save conversation:', JSON.stringify(convError, null, 2))
        // Check if table doesn't exist
        if (convError.message?.includes('does not exist') || convError.code === '42P01') {
          setDbError('Database table missing. Run SQL schema in Supabase.')
        }
        return
      }
      
      // Delete old messages for this conversation
      await supabase
        .from('messages')
        .delete()
        .eq('conversation_id', conversationId)
        .eq('user_id', userId)
      
      // Insert all messages
      const { error: msgError } = await supabase
        .from('messages')
        .insert(msgsToSave.map(m => ({
          conversation_id: conversationId,
          user_id: userId,
          role: m.role,
          content: m.content
        })))
      
      if (msgError) {
        console.error('Failed to save messages:', JSON.stringify(msgError, null, 2))
        return
      }
      
      // Update local state
      setConversations(prev => {
        const existing = prev.find(c => c.id === conversationId)
        const newConv = { id: conversationId, title, date: new Date().toISOString() }
        if (existing) {
          return [newConv, ...prev.filter(c => c.id !== conversationId)]
        }
        return [newConv, ...prev]
      })
      
      if (!currentConversationId) {
        setCurrentConversationId(conversationId)
      }
    } catch (error) {
      console.error('Error saving conversation:', error)
    } finally {
      isSavingRef.current = false
    }
  }

  const saveCurrentConversation = () => saveCurrentConversationFromArray(messages)

  const loadConversation = async (conversation: Conversation) => {
    if (!userId || !supabase) return
    
    const { data, error } = await supabase
      .from('messages')
      .select('id, role, content')
      .eq('conversation_id', conversation.id)
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
    
    if (error) {
      console.error('Failed to load messages:', error)
      return
    }
    
    setMessages(data?.map(m => ({
      id: m.id,
      role: m.role as 'user' | 'assistant',
      content: m.content
    })) || [])
    setCurrentConversationId(conversation.id)
  }

  const startNewConversation = () => {
    // Save current before starting new
    if (messages.length > 0 && !isSavingRef.current) {
      saveCurrentConversation()
    }
    setMessages([])
    setCurrentConversationId(null)
    pendingConversationIdRef.current = null
    setInput('')
    setAttachedTopics([])
  }

  const deleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!userId || !supabase) return
    
    const { error } = await supabase
      .from('conversations')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
    
    if (error) {
      console.error('Failed to delete conversation:', error)
      return
    }
    
    setConversations(prev => prev.filter(c => c.id !== id))
    if (currentConversationId === id) {
      setMessages([])
      setCurrentConversationId(null)
    }
  }

  // Extract YouTube video ID from URL
  const getYouTubeVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s?]+)/,
      /youtube\.com\/watch\?.*v=([^&\s]+)/
    ]
    for (const pattern of patterns) {
      const match = url.match(pattern)
      if (match) return match[1]
    }
    return null
  }

  // Format message content with markdown-like styling and YouTube embeds
  const formatMessage = (content: string) => {
    // Split by lines to process each line
    const lines = content.split('\n')
    const elements: React.ReactElement[] = []
    let key = 0

    for (const line of lines) {
      // Check if line contains a YouTube URL
      const youtubeMatch = line.match(/(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=[^\s]+|youtu\.be\/[^\s]+))/)
      
      if (youtubeMatch) {
        const videoUrl = youtubeMatch[1]
        const videoId = getYouTubeVideoId(videoUrl)
        if (videoId) {
          elements.push(
            <div key={key++} className="my-3">
              <div className="relative w-full max-w-md aspect-video rounded-lg overflow-hidden bg-slate-900 shadow-md">
                <iframe
                  src={`https://www.youtube.com/embed/${videoId}`}
                  title="YouTube video player"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 w-full h-full"
                />
              </div>
              <a 
                href={videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:text-blue-800 hover:underline mt-1 inline-block truncate max-w-md"
              >
                Watch on YouTube ↗
              </a>
            </div>
          )
          continue
        }
      }

      // Process bold text and regular text
      const parts = line.split(/(\*\*.*?\*\*)/g)
      const lineElements = parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>
        }
        return part
      })

      elements.push(<div key={key++}>{lineElements}</div>)
    }

    return elements
  }

  const toggleAttachment = (topic: any) => {
    setAttachedTopics(prev => {
      const exists = prev.find(t => t.id === topic.id)
      if (exists) {
        return prev.filter(t => t.id !== topic.id)
      }
      return [...prev, topic]
    })
  }

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = async (questionText?: string) => {
    const question = questionText || input.trim()
    if (!question || isLoading) return

    if (!questionText) setInput('')

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: question
    }

    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          thoughts: thoughts.slice(0, 50),
          topics,
          attachedTopics,
          personality
        }),
      })

      if (res.ok) {
        const { answer } = await res.json()
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: answer
        }
        setMessages(prev => {
          const newMessages = [...prev, assistantMessage]
          // Auto-save after state update
          setTimeout(() => saveCurrentConversationFromArray(newMessages), 0)
          return newMessages
        })
      } else {
        const fallbackMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: generateFallbackResponse(question, thoughts, topics)
        }
        setMessages(prev => {
          const newMessages = [...prev, fallbackMessage]
          setTimeout(() => saveCurrentConversationFromArray(newMessages), 0)
          return newMessages
        })
      }
    } catch (error) {
      const fallbackMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: generateFallbackResponse(question, thoughts, topics)
      }
      setMessages(prev => {
        const newMessages = [...prev, fallbackMessage]
        setTimeout(() => saveCurrentConversationFromArray(newMessages), 0)
        return newMessages
      })
    } finally {
      setIsLoading(false)
      setAttachedTopics([])
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  // Show suggested questions if no messages yet
  const showSuggestions = messages.length === 0 && thoughts.length > 0

  return (
    <div className="h-full flex bg-white overflow-hidden">
      {/* Sidebar - Previous Conversations */}
      <div className="w-64 flex-shrink-0 border-r border-slate-200 bg-slate-50/50 flex flex-col h-full overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex-shrink-0">
          <button
            onClick={startNewConversation}
            className="w-full flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Thought
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 min-h-0">
          {dbError ? (
            <div className="text-center py-8 px-4">
              <MessageSquare className="w-8 h-8 text-amber-300 mx-auto mb-2" />
              <p className="text-xs text-amber-600 font-medium mb-1">Database Setup Needed</p>
              <p className="text-xs text-slate-400">Run SQL schema in Supabase to enable chat history</p>
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-8 px-4">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-400">No previous conversations</p>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => loadConversation(conv)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors group cursor-pointer ${
                    currentConversationId === conv.id
                      ? 'bg-blue-100 text-blue-700'
                      : 'hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate font-medium">{conv.title}</span>
                    <button
                      onClick={(e) => deleteConversation(conv.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-100 hover:text-red-600 rounded transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {new Date(conv.date).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden pt-20">
        {/* Messages - only this area scrolls */}
        <div className="flex-1 overflow-y-auto min-h-0 scroll-smooth pt-4">
        {showSuggestions ? (
          <div className="h-full flex items-center justify-center px-6">
            <div className="max-w-lg w-full">
              <div className="text-center mb-8">
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-6 h-6 text-blue-500" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Ask about your thoughts</h3>
                <p className="text-sm text-slate-500">
                  The AI answers from your captured thoughts, not the internet
                </p>
              </div>
              
              <div className="space-y-2">
                {SUGGESTED_QUESTIONS.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleSubmit(q)}
                    className="w-full text-left px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-white transition-all text-sm text-slate-700"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="px-6 py-8">
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.length === 0 && thoughts.length === 0 && (
                <div className="text-center py-20">
                  <Sparkles className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-500 mb-2">No thoughts yet</p>
                  <p className="text-slate-400 text-sm">Go to Dump and add some thoughts first</p>
                </div>
              )}
              
              {messages.map((message) => (
                <div key={message.id} className={`flex gap-4 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.role === 'user' 
                      ? 'bg-slate-100 text-slate-700' 
                      : 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white'
                  }`}>
                    {message.role === 'user' ? (
                      <span className="text-xs font-medium">You</span>
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                  </div>
                  <div className={`flex-1 ${message.role === 'user' ? 'text-right' : ''}`}>
                    <div className={`inline-block max-w-[85%] text-sm leading-relaxed whitespace-pre-wrap ${
                      message.role === 'user' 
                        ? 'text-slate-900' 
                        : 'text-slate-600'
                    }`}>
                      {message.role === 'assistant' ? formatMessage(message.content) : message.content}
                    </div>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="inline-block text-sm text-slate-400">
                      analyzing your thoughts...
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </div>
        )}
      </div>

      {/* Attachment Picker */}
      {showAttachmentPicker && (
        <div className="flex-shrink-0 border-t border-slate-100 bg-slate-50/50 px-6 py-3">
          <div className="max-w-3xl mx-auto flex flex-col" style={{ maxHeight: '200px' }}>
            {/* Fixed Header */}
            <div className="flex items-center justify-between mb-2 flex-shrink-0">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Attach themes for reference</span>
              <button
                onClick={() => setShowAttachmentPicker(false)}
                className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* Scrollable Theme List */}
            <div className="overflow-y-auto flex-1 -mx-2 px-2">
              <div className="flex flex-wrap gap-2 pb-1">
                {topics.map((topic) => {
                  const isAttached = attachedTopics.find(t => t.id === topic.id)
                  return (
                    <button
                      key={topic.id}
                      onClick={() => toggleAttachment(topic)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs transition-all ${
                        isAttached
                          ? 'bg-blue-50 border-blue-300 text-blue-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-blue-200'
                      }`}
                    >
                      <p className="truncate font-medium max-w-[150px]">{topic.name}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Attached Themes Bar */}
      {attachedTopics.length > 0 && (
        <div className="flex-shrink-0 border-t border-slate-100 bg-blue-50/50 px-6 py-1">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-2 overflow-x-auto pl-11">
              <Paperclip className="w-4 h-4 text-blue-500 flex-shrink-0" />
              <span className="text-xs text-blue-600 font-medium flex-shrink-0">Attached themes:</span>
              {attachedTopics.map((topic) => (
                <button
                  key={topic.id}
                  onClick={() => toggleAttachment(topic)}
                  className="flex-shrink-0 inline-flex items-center gap-1.5 px-2 py-1 bg-white rounded-lg border border-blue-200 text-xs text-blue-700 hover:bg-blue-50"
                >
                  <span className="truncate max-w-[150px]">{topic.name}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="flex-shrink-0 border-t border-slate-100 px-6 py-3 pb-4">
        <div className="max-w-3xl mx-auto">
          <div className="relative flex items-center gap-2">
            {/* Attach button */}
            <button
              onClick={() => setShowAttachmentPicker(!showAttachmentPicker)}
              className={`flex-shrink-0 p-2 rounded-lg transition-colors ${
                showAttachmentPicker || attachedTopics.length > 0
                  ? 'bg-blue-100 text-blue-600'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
              title="Attach themes"
            >
              <Link2 className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your thoughts..."
              className="flex-1 bg-slate-50 rounded-xl px-4 py-3 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 h-12 min-w-0"
            />
            <button
              onClick={() => handleSubmit()}
              disabled={!input.trim() || isLoading}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center disabled:opacity-30 transition-opacity hover:bg-blue-700"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}

// Generate a fallback response when API fails
function generateFallbackResponse(question: string, thoughts: any[], topics: any[]): string {
  const q = question.toLowerCase()
  
  if (q.includes('come back') || q.includes('often') || q.includes('frequent')) {
    if (topics.length === 0) return "You haven't added any thoughts yet. Go to Dump and start writing!"
    
    const sortedTopics = [...topics].sort((a, b) => b.thoughtCount - a.thoughtCount)
    const top3 = sortedTopics.slice(0, 3)
    
    return `Looking at your thoughts, you return to these themes most often:\n\n${top3.map((t, i) => 
      `${i + 1}. "${t.name}" (${t.thoughtCount} thoughts)`
    ).join('\n')}\n\nThere's a pattern here. What connects these themes for you?`
  }
  
  if (q.includes('pattern') || q.includes('see') || q.includes('notice')) {
    if (topics.length === 0) return "Add some thoughts first and I'll help you see patterns!"
    
    return `I notice you have ${topics.length} themes in your thinking. The most active ones are: ${topics.slice(0, 3).map(t => `"${t.name}"`).join(', ')}.\n\nWhat would you like to explore deeper?`
  }
  
  if (q.includes('best') || q.includes('good idea') || q.includes('favorite')) {
    return "That's a great question. Looking at your thoughts, I can see you've been exploring several directions. Would you like me to summarize what you've written about any specific theme?"
  }
  
  if (thoughts.length === 0) {
    return "You haven't added any thoughts yet. Go to the Dump and start capturing what's on your mind!"
  }
  
  return `You've captured ${thoughts.length} thoughts across ${topics.length} themes. Ask me something specific like "what do I keep coming back to?" or tell me which theme you'd like to explore.`
}
