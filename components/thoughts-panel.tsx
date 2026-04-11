'use client'

import { useThoughts } from '@/lib/thoughts-context'
import type { Topic } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Focus } from 'lucide-react'

interface Props {
  selectedTopic: Topic | null
  onClose: () => void
  onEnterFocus?: (topic: Topic) => void
}

export function ThoughtsPanel({ selectedTopic, onClose, onEnterFocus }: Props) {
  const { getThoughtsByTopic, deleteThought } = useThoughts()

  if (!selectedTopic) return null

  const thoughts = getThoughtsByTopic(selectedTopic.name)

  return (
    <div className="absolute right-0 top-0 bottom-0 w-80 bg-card border-l border-border flex flex-col shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div 
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: selectedTopic.color }}
          />
          <div>
            <h2 className="font-semibold text-foreground">{selectedTopic.name}</h2>
            <p className="text-xs text-muted-foreground">{thoughts.length} thought{thoughts.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onEnterFocus && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEnterFocus(selectedTopic)}
              className="gap-2 rounded-full"
            >
              <Focus className="w-3.5 h-3.5" />
              Focus
            </Button>
          )}
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Thoughts list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {thoughts.map((thought) => (
          <div 
            key={thought.id} 
            className="group relative bg-secondary rounded-xl p-4"
          >
            <p className="text-sm text-foreground leading-relaxed pr-6">{thought.content}</p>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-muted-foreground">
                {new Date(thought.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
            <button
              onClick={() => deleteThought(thought.id)}
              className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        ))}

        {thoughts.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-muted-foreground">No thoughts in this topic yet.</p>
          </div>
        )}
      </div>
    </div>
  )
}
