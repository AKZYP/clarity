'use client'

import { useState } from 'react'
import { useThoughts } from '@/lib/thoughts-context'
import type { Thought, Topic } from '@/lib/types'
import { MessageSquare, Trash2, Link2, GitBranch, FolderX, Search } from 'lucide-react'

const COLORS = [
  '#3b82f6', '#60a5fa', '#2563eb', '#93c5fd', '#1d4ed8', '#bfdbfe', '#1e40af',
]

export function ThreadView() {
  const { topics, thoughts, getThoughtsByTopic, getThoughtChildren, deleteThought, deleteTopic } = useThoughts()
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null)
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set())
  const [topicToDelete, setTopicToDelete] = useState<Topic | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Filter topics based on search, exclude 'none' and 'general' topics
  const filteredTopics = (searchQuery.trim() 
    ? topics.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase().trim()))
    : topics
  ).filter(t => t.name.toLowerCase() !== 'none' && t.name.toLowerCase() !== 'general')

  // Get uncategorized thoughts (those in 'none' or 'general' topics)
  const uncategorizedThoughts = thoughts.filter(t => {
    const topicName = t.topic.toLowerCase()
    return topicName === 'none' || topicName === 'general'
  })

  const topicThoughts = selectedTopic 
    ? (selectedTopic.id === 'uncategorized' 
        ? uncategorizedThoughts 
        : getThoughtsByTopic(selectedTopic.name))
    : []

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) return 'today'
    if (diffDays === 1) return 'yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
    return `${Math.floor(diffDays / 30)} months ago`
  }

  // Build hierarchical structure
  const buildHierarchy = (thoughts: Thought[]) => {
    const rootThoughts: Thought[] = []
    const childrenMap = new Map<string, Thought[]>()

    thoughts.forEach(thought => {
      if (!thought.parentId) {
        rootThoughts.push(thought)
      } else {
        const siblings = childrenMap.get(thought.parentId) || []
        siblings.push(thought)
        childrenMap.set(thought.parentId, siblings)
      }
    })

    return { rootThoughts, childrenMap }
  }

  const toggleExpand = (thoughtId: string) => {
    setExpandedParents(prev => {
      const newSet = new Set(prev)
      if (newSet.has(thoughtId)) {
        newSet.delete(thoughtId)
      } else {
        newSet.add(thoughtId)
      }
      return newSet
    })
  }

  // Recursive component for rendering thought with children
  const ThoughtItem = ({ 
    thought, 
    index, 
    depth = 0,
    childrenMap 
  }: { 
    thought: Thought
    index: number
    depth?: number
    childrenMap: Map<string, Thought[]>
  }) => {
    const children = childrenMap.get(thought.id) || []
    const hasChildren = children.length > 0
    const isExpanded = expandedParents.has(thought.id)
    const isChild = depth > 0

    return (
      <div className={isChild ? 'mt-4' : ''}>
        <div 
          className={`group border-l-2 transition-colors ${
            isChild 
              ? 'border-blue-300 pl-6 border-l-[1.5px]' 
              : 'border-slate-200 pl-6 hover:border-blue-400'
          }`}
          style={{ marginLeft: isChild ? `${depth * 24}px` : '0' }}
        >
          <div className="flex items-start justify-between gap-4 mb-2">
            <div className="flex items-center gap-2">
              {isChild && (
                <GitBranch className="w-3 h-3 text-blue-400 flex-shrink-0" />
              )}
              <span className={`text-xs font-medium ${isChild ? 'text-blue-400' : 'text-slate-400'}`}>
                {isChild ? '↳ child' : `#${String(index + 1).padStart(2, '0')}`}
              </span>
              {thought.connections && thought.connections.length > 0 && (
                <span className="flex items-center gap-0.5 text-xs text-slate-400">
                  <Link2 className="w-3 h-3" />
                  {thought.connections.length}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">{formatDate(thought.createdAt)}</span>
              {hasChildren && (
                <button
                  onClick={() => toggleExpand(thought.id)}
                  className="text-xs text-blue-500 hover:text-blue-600 font-medium"
                >
                  {isExpanded ? 'Hide' : `Show ${children.length}`}
                </button>
              )}
              <button
                onClick={() => deleteThought(thought.id)}
                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
                title="Delete thought"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className={`leading-relaxed ${isChild ? 'text-slate-600 text-base' : 'text-slate-700 text-lg'}`}>
            {thought.content}
          </p>
        </div>

        {/* Render children if expanded */}
        {hasChildren && isExpanded && (
          <div className="mt-2">
            {children.map((child, childIndex) => (
              <ThoughtItem
                key={child.id}
                thought={child}
                index={childIndex}
                depth={depth + 1}
                childrenMap={childrenMap}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  if (topics.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center">
          <MessageSquare className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-500 text-lg mb-2">No threads yet</p>
          <p className="text-slate-400 text-sm">Go to Dump and add your first thought</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex bg-white">
      {/* Topics sidebar - goes to top */}
      <div className="w-72 border-r border-slate-100 flex flex-col bg-slate-50/50">
        <div className="p-4 border-b border-slate-100">
          <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wide mb-3">Themes</h2>
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search themes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <span className="sr-only">Clear</span>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {filteredTopics.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-400 text-sm">No themes found</p>
            </div>
          ) : filteredTopics.map((topic, i) => {
            const count = getThoughtsByTopic(topic.name).length
            const isSelected = selectedTopic?.id === topic.id
            const color = COLORS[i % COLORS.length]
            
            return (
              <div
                key={topic.id}
                className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all ${
                  isSelected 
                    ? 'bg-blue-600 text-white' 
                    : 'hover:bg-blue-50'
                }`}
              >
                <button
                  onClick={() => setSelectedTopic(topic)}
                  className={`flex-1 flex items-center gap-3 text-left min-w-0 ${
                    isSelected ? 'text-white' : 'hover:text-blue-600'
                  }`}
                >
                  <div 
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: isSelected ? 'currentColor' : color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{topic.name}</p>
                  </div>
                  <span className={`text-xs ${isSelected ? 'text-white/60' : 'text-slate-400'}`}>
                    {count}
                  </span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setTopicToDelete(topic)
                  }}
                  className={`opacity-0 group-hover:opacity-100 p-1.5 rounded-lg transition-all ${
                    isSelected 
                      ? 'text-white/70 hover:text-white hover:bg-white/20' 
                      : 'text-slate-400 hover:text-red-500 hover:bg-red-50'
                  }`}
                  title="Delete theme"
                >
                  <FolderX className="w-4 h-4" />
                </button>
              </div>
            )
          })}
          
          {/* Uncategorized section */}
          {uncategorizedThoughts.length > 0 && !searchQuery && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              <button
                onClick={() => setSelectedTopic({ id: 'uncategorized', name: 'Uncategorized', color: '#94a3b8', thoughtCount: uncategorizedThoughts.length })}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all ${
                  selectedTopic?.id === 'uncategorized'
                    ? 'bg-slate-600 text-white' 
                    : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${selectedTopic?.id === 'uncategorized' ? 'bg-white/60' : 'bg-slate-400'}`} />
                <span className="flex-1 text-left text-sm font-medium">Uncategorized</span>
                <span className={`text-xs ${selectedTopic?.id === 'uncategorized' ? 'text-white/60' : 'text-slate-400'}`}>
                  {uncategorizedThoughts.length}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Thoughts list - has padding for nav bar */}
      <div className="flex-1 overflow-hidden pt-20">
        {selectedTopic ? (
          <div className="max-w-3xl mx-auto py-10 px-8">
            <div className="mb-10">
              <h1 className="text-3xl font-semibold text-slate-900 mb-2">{selectedTopic.name}</h1>
              <p className="text-sm text-slate-500">
                {topicThoughts.length} thought{topicThoughts.length !== 1 ? 's' : ''} captured
              </p>
            </div>
            
            <div className="space-y-8">
              {(() => {
                const { rootThoughts, childrenMap } = buildHierarchy(topicThoughts)
                
                return rootThoughts.map((thought, index) => (
                  <ThoughtItem
                    key={thought.id}
                    thought={thought}
                    index={index}
                    depth={0}
                    childrenMap={childrenMap}
                  />
                ))
              })()}
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <p className="text-slate-400 text-lg mb-2">Select a theme</p>
              <p className="text-slate-300 text-sm">Choose from the sidebar to explore your thoughts</p>
            </div>
          </div>
        )}
      </div>

      {/* Delete Topic Confirmation Dialog */}
      {topicToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl p-6 max-w-sm mx-4 shadow-2xl">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete Theme?</h3>
            <p className="text-sm text-slate-500 mb-4">
              This will delete "{topicToDelete.name}" and all {getThoughtsByTopic(topicToDelete.name).length} thought(s) in it. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setTopicToDelete(null)}
                className="flex-1 px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteTopic(topicToDelete.name)
                  if (selectedTopic?.id === topicToDelete.id) {
                    setSelectedTopic(null)
                  }
                  setTopicToDelete(null)
                }}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors text-sm font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
