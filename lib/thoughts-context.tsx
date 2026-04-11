'use client'

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import type { Thought, Topic } from './types'
import { 
  isSupabaseConfigured,
  fetchThoughts, 
  fetchTopics, 
  addThoughtToDB, 
  deleteThoughtFromDB, 
  getOrCreateTopic, 
  decrementTopicCount,
  clearAllData,
  fetchConnections,
  addConnection
} from './supabase-client'

interface ThoughtsContextType {
  thoughts: Thought[]
  topics: Topic[]
  connections: {sourceId: string, targetId: string, strength: number}[]
  addThought: (content: string, topic: string, parentId?: string | null) => Promise<Thought | null>
  addConnection: (sourceId: string, targetId: string, strength?: number) => Promise<boolean>
  deleteThought: (id: string) => Promise<void>
  deleteTopic: (topicName: string) => Promise<void>
  getThoughtsByTopic: (topicName: string) => Thought[]
  getThoughtChildren: (parentId: string) => Thought[]
  getThoughtsByDepth: (depth: number) => Thought[]
  getRelatedThoughts: (thoughtId: string) => string[]
  clearAll: () => Promise<void>
  isLoading: boolean
}

const ThoughtsContext = createContext<ThoughtsContextType | null>(null)

export function useThoughts() {
  const context = useContext(ThoughtsContext)
  if (!context) {
    throw new Error('useThoughts must be used within a ThoughtsProvider')
  }
  return context
}

const TOPIC_COLORS = [
  '#3b82f6', // blue
  '#60a5fa', // light blue
  '#93c5fd', // softer blue
  '#2563eb', // darker blue
  '#1d4ed8', // deep blue
  '#1e40af', // navy blue
  '#dbeafe', // pale blue
  '#bfdbfe', // lighter blue
  '#60a5fa', // sky blue
  '#3b82f6', // primary blue
]

function getTopicColor(index: number): string {
  return TOPIC_COLORS[index % TOPIC_COLORS.length]
}

const STORAGE_KEY = 'clarity-thoughts'

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

export function ThoughtsProvider({ children }: { children: ReactNode }) {
  const [thoughts, setThoughts] = useState<Thought[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [connections, setConnections] = useState<{sourceId: string, targetId: string, strength: number}[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const useSupabase = isSupabaseConfigured()

  // Load data on mount
  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        if (useSupabase) {
          const [fetchedThoughts, fetchedTopics, fetchedConnections] = await Promise.all([
            fetchThoughts(),
            fetchTopics(),
            fetchConnections()
          ])
          setThoughts(fetchedThoughts)
          setTopics(fetchedTopics)
          setConnections(fetchedConnections)
        } else {
          // Fallback to localStorage
          const stored = localStorage.getItem(STORAGE_KEY)
          if (stored) {
            try {
              const { thoughts: sThoughts, topics: sTopics, connections: sConnections } = JSON.parse(stored)
              setThoughts(sThoughts || [])
              setTopics(sTopics || [])
              setConnections(sConnections || [])
            } catch {
              setThoughts([])
              setTopics([])
              setConnections([])
            }
          }
        }
      } catch (error) {
        console.error('Error loading data:', error)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [useSupabase])

  // Persist to localStorage when not using Supabase
  useEffect(() => {
    if (!useSupabase && !isLoading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ thoughts, topics, connections }))
    }
  }, [thoughts, topics, connections, useSupabase, isLoading])

  const addThought = useCallback(async (content: string, topicName: string, parentId?: string | null): Promise<Thought | null> => {
    const trimmedTopic = topicName.trim()
    const color = getTopicColor(topics.length)

    // Calculate depth based on parent
    let depth = 0
    if (parentId) {
      const parent = thoughts.find(t => t.id === parentId)
      if (parent) {
        depth = (parent.depth || 0) + 1
      }
    }

    if (useSupabase) {
      const topic = await getOrCreateTopic(trimmedTopic, color)
      if (!topic) return null

      const newThought = await addThoughtToDB(content, topic.name, parentId)
      if (!newThought) return null

      setThoughts(prev => [newThought, ...prev])
      setTopics(prev => {
        const exists = prev.find(t => t.name.toLowerCase() === topic.name.toLowerCase())
        if (exists) {
          return prev.map(t => 
            t.name.toLowerCase() === topic.name.toLowerCase()
              ? { ...t, thoughtCount: t.thoughtCount + 1 }
              : t
          )
        }
        return [...prev, topic]
      })

      return newThought
    }

    // localStorage fallback
    let existingTopic = topics.find(t => t.name.toLowerCase() === trimmedTopic.toLowerCase())
    if (!existingTopic) {
      const newTopic: Topic = {
        id: generateId(),
        name: trimmedTopic,
        color,
        thoughtCount: 1,
      }
      setTopics(prev => [...prev, newTopic])
      existingTopic = newTopic
    } else {
      setTopics(prev => prev.map(t => 
        t.id === existingTopic!.id 
          ? { ...t, thoughtCount: t.thoughtCount + 1 }
          : t
      ))
    }

    const newThought: Thought = {
      id: generateId(),
      content,
      topic: existingTopic.name,
      parentId: parentId || null,
      depth,
      connections: [],
      createdAt: new Date().toISOString(),
    }

    setThoughts(prev => [newThought, ...prev])
    return newThought
  }, [topics, thoughts, useSupabase])

  const deleteThought = useCallback(async (id: string) => {
    const thought = thoughts.find(t => t.id === id)
    if (!thought) return

    if (useSupabase) {
      const success = await deleteThoughtFromDB(id)
      if (!success) return
      await decrementTopicCount(thought.topic)
    }

    setThoughts(prev => prev.filter(t => t.id !== id))
    setTopics(prev => {
      const updated = prev.map(t => 
        t.name.toLowerCase() === thought.topic.toLowerCase()
          ? { ...t, thoughtCount: Math.max(0, t.thoughtCount - 1) }
          : t
      )
      return updated.filter(t => t.thoughtCount > 0)
    })
  }, [thoughts, useSupabase])

  const addThoughtConnection = useCallback(async (sourceId: string, targetId: string, strength: number = 0.5): Promise<boolean> => {
    if (useSupabase) {
      const success = await addConnection(sourceId, targetId, strength)
      if (!success) return false
    }

    setConnections(prev => [...prev, { sourceId, targetId, strength }])
    
    // Update thoughts with connections
    setThoughts(prev => prev.map(t => {
      if (t.id === sourceId) {
        return { ...t, connections: [...(t.connections || []), targetId] }
      }
      if (t.id === targetId) {
        return { ...t, connections: [...(t.connections || []), sourceId] }
      }
      return t
    }))

    return true
  }, [useSupabase])

  const getThoughtsByTopic = useCallback((topicName: string) => {
    return thoughts.filter(t => t.topic.toLowerCase() === topicName.toLowerCase())
  }, [thoughts])

  const getThoughtChildren = useCallback((parentId: string) => {
    return thoughts.filter(t => t.parentId === parentId).sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
  }, [thoughts])

  const getThoughtsByDepth = useCallback((depth: number) => {
    return thoughts.filter(t => (t.depth || 0) === depth)
  }, [thoughts])

  const getRelatedThoughts = useCallback((thoughtId: string) => {
    const thought = thoughts.find(t => t.id === thoughtId)
    return thought?.connections || []
  }, [thoughts])

  const deleteTopic = useCallback(async (topicName: string) => {
    // Delete all thoughts in this topic first
    const thoughtsToDelete = thoughts.filter(t => t.topic.toLowerCase() === topicName.toLowerCase())
    
    if (useSupabase) {
      // Delete thoughts from DB
      for (const thought of thoughtsToDelete) {
        await deleteThoughtFromDB(thought.id)
      }
    }

    // Update local state
    setThoughts(prev => prev.filter(t => t.topic.toLowerCase() !== topicName.toLowerCase()))
    setTopics(prev => prev.filter(t => t.name.toLowerCase() !== topicName.toLowerCase()))
  }, [thoughts, useSupabase])

  const clearAll = useCallback(async () => {
    if (useSupabase) {
      const success = await clearAllData()
      if (!success) return
    }
    setThoughts([])
    setTopics([])
    setConnections([])
  }, [useSupabase])

  return (
    <ThoughtsContext.Provider value={{
      thoughts,
      topics,
      connections,
      addThought,
      addConnection: addThoughtConnection,
      deleteThought,
      deleteTopic,
      getThoughtsByTopic,
      getThoughtChildren,
      getThoughtsByDepth,
      getRelatedThoughts,
      clearAll,
      isLoading,
    }}>
      {children}
    </ThoughtsContext.Provider>
  )
}
