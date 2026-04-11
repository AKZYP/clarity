'use client'

import { useState, useRef, useEffect } from 'react'
import { useThoughts } from '@/lib/thoughts-context'
import { Send, Sparkles } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTED_QUESTIONS = [
  "What do I keep coming back to?",
  "What patterns do you see in my thinking?",
  "What are my main themes?",
  "What should I focus on?",
]

export function AskView() {
  const { thoughts, topics } = useThoughts()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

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
          topics
        }),
      })

      if (res.ok) {
        const { answer } = await res.json()
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: answer
        }
        setMessages(prev => [...prev, assistantMessage])
      } else {
        const fallbackMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: generateFallbackResponse(question, thoughts, topics)
        }
        setMessages(prev => [...prev, fallbackMessage])
      }
    } catch (error) {
      const fallbackMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: generateFallbackResponse(question, thoughts, topics)
      }
      setMessages(prev => [...prev, fallbackMessage])
    } finally {
      setIsLoading(false)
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
    <div className="h-full flex flex-col bg-white overflow-hidden">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto min-h-0">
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
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${
                    message.role === 'user' 
                      ? 'bg-slate-100 text-slate-700' 
                      : 'bg-blue-100 text-blue-600'
                  }`}>
                    {message.role === 'user' ? 'You' : 'AI'}
                  </div>
                  <div className={`flex-1 ${message.role === 'user' ? 'text-right' : ''}`}>
                    <div className={`inline-block max-w-[85%] text-sm leading-relaxed ${
                      message.role === 'user' 
                        ? 'text-slate-900' 
                        : 'text-slate-600'
                    }`}>
                      {message.content}
                    </div>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs text-blue-600">
                    AI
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

      {/* Input */}
      <div className="flex-shrink-0 border-t border-slate-100 px-6 py-4">
        <div className="max-w-3xl mx-auto">
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your thoughts..."
              rows={1}
              className="w-full bg-slate-50 rounded-xl px-4 py-3 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 resize-none"
              style={{ minHeight: '48px', maxHeight: '120px' }}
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
