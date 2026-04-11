'use client'

import { useState, useMemo } from 'react'
import { useThoughts } from '@/lib/thoughts-context'
import type { Topic, Thought } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { X, Sparkles, Clock, Brain, Lightbulb } from 'lucide-react'

interface FocusModeProps {
  topic: Topic
  onClose: () => void
}

export function FocusMode({ topic, onClose }: FocusModeProps) {
  const { thoughts, getThoughtsByTopic } = useThoughts()
  const [highlightedThoughtId, setHighlightedThoughtId] = useState<string | null>(null)

  // Get thoughts for this topic
  const topicThoughts = useMemo(() => {
    return getThoughtsByTopic(topic.name)
  }, [getThoughtsByTopic, topic.name])

  // Generate smart suggestions based on content similarity
  const smartSuggestions = useMemo(() => {
    const suggestions: Thought[] = []
    const topicWords = topic.name.toLowerCase().split(' ')
    
    thoughts.forEach(thought => {
      if (thought.topic !== topic.name) {
        const thoughtText = thought.content.toLowerCase()
        const hasMatch = topicWords.some(word => 
          thoughtText.includes(word) && word.length > 3
        )
        if (hasMatch) {
          suggestions.push(thought)
        }
      }
    })
    
    return suggestions.slice(0, 3)
  }, [thoughts, topic])

  return (
    <div className="fixed inset-0 z-50 bg-background animate-in fade-in duration-300">
      {/* Focus Mode Header */}
      <header className="flex items-center justify-between px-6 h-16 border-b border-border bg-card/50">
        <div className="flex items-center gap-4">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
            style={{ backgroundColor: `${topic.color}20` }}
          >
            <span className="text-2xl">{getEmojiForTopic(topic.name)}</span>
          </div>
          <div>
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              Focus: {topic.name}
              <span className="flex items-center gap-1 text-xs text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Active
              </span>
            </h2>
            <p className="text-xs text-muted-foreground">
              {topicThoughts.length} thought{topicThoughts.length !== 1 ? 's' : ''} captured
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="gap-2 text-muted-foreground hover:text-foreground"
        >
          <X className="w-4 h-4" />
          Exit Focus
        </Button>
      </header>

      {/* Focus Mode Content */}
      <div className="h-[calc(100vh-64px)] overflow-hidden">
        <div className="h-full overflow-y-auto p-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4">
              <StatCard 
                icon={<Brain className="w-4 h-4" />}
                value={topicThoughts.length}
                label="Thoughts captured"
              />
              <StatCard 
                icon={<Clock className="w-4 h-4" />}
                value={getTimeRange(topicThoughts)}
                label="Time span"
              />
              <StatCard 
                icon={<Lightbulb className="w-4 h-4" />}
                value={smartSuggestions.length}
                label="Related ideas"
              />
            </div>

            {/* Thoughts List */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                All Thoughts in This Topic
              </h3>
              {topicThoughts.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground bg-secondary/50 rounded-xl">
                  <p>No thoughts in this topic yet.</p>
                  <p className="text-sm mt-1">Exit focus and add some thoughts!</p>
                </div>
              ) : (
                topicThoughts.map((thought, index) => (
                  <ThoughtCard
                    key={thought.id}
                    thought={thought}
                    index={index + 1}
                    isHighlighted={highlightedThoughtId === thought.id}
                    onHover={() => setHighlightedThoughtId(thought.id)}
                    onLeave={() => setHighlightedThoughtId(null)}
                  />
                ))
              )}
            </div>

            {/* Smart Suggestions */}
            {smartSuggestions.length > 0 && (
              <div className="space-y-3 pt-6 border-t border-border">
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Smart Suggestions
                </h3>
                <p className="text-xs text-muted-foreground">
                  AI found these related thoughts from other topics
                </p>
                {smartSuggestions.map(thought => (
                  <div
                    key={thought.id}
                    className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 transition-colors cursor-pointer"
                  >
                    <p className="text-sm text-foreground mb-2">{thought.content}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getEmojiForTopic(thought.topic)}</span>
                      <span className="text-xs text-muted-foreground">From {thought.topic}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return (
    <div className="p-4 rounded-xl bg-secondary/50 border border-border">
      <div className="flex items-center gap-2 text-muted-foreground mb-1">
        {icon}
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-2xl font-bold text-foreground">{value}</div>
    </div>
  )
}

function ThoughtCard({ 
  thought, 
  index, 
  isHighlighted,
  onHover,
  onLeave 
}: { 
  thought: Thought
  index: number
  isHighlighted: boolean
  onHover: () => void
  onLeave: () => void
}) {
  return (
    <div
      className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
        isHighlighted 
          ? 'bg-amber-50 border-amber-300 shadow-md' 
          : 'bg-card border-border hover:border-foreground/20'
      }`}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      <div className="flex items-start gap-3">
        <span className="text-xs font-mono text-muted-foreground mt-0.5">{String(index).padStart(2, '0')}</span>
        <p className="text-sm text-foreground leading-relaxed flex-1">{thought.content}</p>
      </div>
      <div className="flex items-center gap-2 mt-3 pl-6">
        <Clock className="w-3 h-3 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">
          {new Date(thought.createdAt).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </span>
      </div>
    </div>
  )
}

function getEmojiForTopic(name: string): string {
  const emojiMap: Record<string, string> = {
    'work': '💼',
    'personal': '🏠',
    'ideas': '💡',
    'health': '❤️',
    'learning': '📚',
    'books': '📖',
    'projects': '🚀',
    'goals': '🎯',
    'travel': '✈️',
    'finance': '💰',
    'family': '👨‍👩‍👧‍👦',
    'fitness': '💪',
  }
  
  const lowerName = name.toLowerCase()
  for (const [key, emoji] of Object.entries(emojiMap)) {
    if (lowerName.includes(key)) return emoji
  }
  return '📝'
}

function getTimeRange(thoughts: Thought[]): string {
  if (thoughts.length === 0) return '-' 
  if (thoughts.length === 1) return 'Today'
  
  const timestamps = thoughts.map(t => new Date(t.createdAt).getTime())
  const oldest = new Date(Math.min(...timestamps))
  const newest = new Date(Math.max(...timestamps))
  
  const diffDays = Math.ceil((newest.getTime() - oldest.getTime()) / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return '1 day'
  if (diffDays < 30) return `${diffDays} days`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months`
  return `${Math.floor(diffDays / 365)} years`
}

export default FocusMode
