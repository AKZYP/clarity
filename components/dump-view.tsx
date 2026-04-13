'use client'

import { useState, useRef, useEffect } from 'react'
import { useThoughts } from '@/lib/thoughts-context'
import { Loader2, Link2, X, ChevronDown } from 'lucide-react'

export function DumpView() {
  const [input, setInput] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [justFiled, setJustFiled] = useState(false)
  const [topicName, setTopicName] = useState('')
  const [selectedParent, setSelectedParent] = useState<{id: string, content: string} | null>(null)
  const [showParentSelector, setShowParentSelector] = useState(false)
  const { addThought, thoughts, topics } = useThoughts()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-focus the textarea
  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px'
    }
  }, [input])

  const handleSubmit = async () => {
    const thought = input.trim()
    if (!thought || isProcessing) return

    setIsProcessing(true)

    try {
      // Call AI to categorize
      const res = await fetch('/api/categorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          thought,
          existingTopics: topics.map(t => t.name),
        }),
      })

      const { topic, relatedThoughts } = await res.json()
      setTopicName(topic)
      
      // If AI suggests related thoughts and no parent selected, use the most related one
      let parentId = selectedParent?.id || null
      if (!parentId && relatedThoughts && relatedThoughts.length > 0) {
        parentId = relatedThoughts[0].id
      }
      
      await addThought(thought, topic, parentId)
      
      // Show "filed." briefly
      setInput('')
      setJustFiled(true)
      setTimeout(() => {
        setJustFiled(false)
        setTopicName('')
      }, 2000)
    } catch (error) {
      // Fallback to general topic if categorization fails
      await addThought(thought, 'general', selectedParent?.id || null)
      setTopicName('general')
      setInput('')
      setJustFiled(true)
      setTimeout(() => {
        setJustFiled(false)
        setTopicName('')
      }, 2000)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="h-full flex flex-col items-center justify-center px-6 relative bg-white overflow-hidden">
      {/* Main input area */}
      <div className="w-full max-w-2xl flex-1 flex flex-col justify-center">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="What's on your mind?"
          disabled={isProcessing}
          rows={1}
          className="w-full bg-transparent border-0 text-center text-2xl md:text-3xl text-slate-900 placeholder:text-slate-300 focus:outline-none resize-none leading-relaxed"
          autoFocus
        />
        
        {/* Parent selector */}
        <div className="mt-4 flex justify-center">
          {selectedParent ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-full text-xs text-blue-700">
              <Link2 className="w-3 h-3" />
              <span className="truncate max-w-[200px]">
                Linked to: {selectedParent.content.slice(0, 50)}{selectedParent.content.length > 50 ? '...' : ''}
              </span>
              <button
                onClick={() => setSelectedParent(null)}
                className="p-0.5 hover:bg-blue-100 rounded-full transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowParentSelector(!showParentSelector)}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 transition-colors"
            >
              <Link2 className="w-3 h-3" />
              <span>Link to existing thought</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${showParentSelector ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        {/* Parent selector dropdown */}
        {showParentSelector && (
          <div className="mt-2 max-w-md mx-auto max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg">
            {thoughts.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                No thoughts yet. Create your first thought!
              </div>
            ) : (
              thoughts.slice(0, 20).map((thought) => (
                <button
                  key={thought.id}
                  onClick={() => {
                    setSelectedParent({ id: thought.id, content: thought.content })
                    setShowParentSelector(false)
                    textareaRef.current?.focus()
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
                >
                  <p className="text-sm text-slate-700 truncate">{thought.content}</p>
                  <p className="text-xs text-slate-400 mt-0.5">in {thought.topic}</p>
                </button>
              ))
            )}
          </div>
        )}

        {/* Status indicator */}
        <div className="mt-6 text-center h-6">
          {isProcessing ? (
            <div className="flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
              <span className="text-xs text-slate-400">organizing...</span>
            </div>
          ) : justFiled ? (
            <span className="text-xs text-blue-600 animate-in fade-in">
              filed under "{topicName}"{selectedParent ? ' (linked)' : ''}
            </span>
          ) : input.trim() ? (
            <span className="text-xs text-slate-400">
              {selectedParent ? 'Linked thought - press enter to save' : 'press enter to save'}
            </span>
          ) : null}
        </div>
      </div>

      {/* Bottom hint */}
      <div className="pb-6 text-center px-6">
        <span className="text-xs text-slate-300">
          Type freely. The AI categorizes everything automatically.
        </span>
      </div>
    </div>
  )
}
