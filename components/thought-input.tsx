'use client'

import { useState, useRef, useEffect } from 'react'
import { useThoughts } from '@/lib/thoughts-context'
import { Spinner } from '@/components/ui/spinner'

interface Props {
  onThoughtAdded?: (thoughtId: string) => void
}

export function ThoughtInput({ onThoughtAdded }: Props) {
  const [input, setInput] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const { addThought, topics } = useThoughts()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    
    const thought = input.trim()
    if (!thought || isProcessing) return

    setIsProcessing(true)

    try {
      const res = await fetch('/api/categorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          thought,
          existingTopics: topics.map(t => t.name),
        }),
      })

      const { topic } = await res.json()
      const newThought = await addThought(thought, topic)
      setInput('')
      if (newThought) {
        onThoughtAdded?.(newThought.id)
      }
    } catch (error) {
      // Fallback to general topic if categorization fails
      const newThought = await addThought(thought, 'general')
      setInput('')
      if (newThought) {
        onThoughtAdded?.(newThought.id)
      }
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

  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px'
    }
  }, [input])

  return (
    <form onSubmit={handleSubmit} className="relative">
      <textarea
        ref={textareaRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="What's on your mind?"
        disabled={isProcessing}
        rows={1}
        className="w-full bg-secondary border-0 rounded-xl px-4 py-3.5 pr-14 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/50 resize-none text-base leading-relaxed transition-shadow"
        autoFocus
      />
      <button
        type="submit"
        disabled={!input.trim() || isProcessing}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-opacity hover:bg-blue-700"
      >
        {isProcessing ? (
          <Spinner className="w-4 h-4" />
        ) : (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        )}
      </button>
    </form>
  )
}
