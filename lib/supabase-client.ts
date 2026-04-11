import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Thought, Topic } from './types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

let _supabase: SupabaseClient | null = null

function getSupabase(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseKey) return null
  if (!_supabase) {
    _supabase = createClient(supabaseUrl, supabaseKey)
  }
  return _supabase
}

export function isSupabaseConfigured(): boolean {
  return !!supabaseUrl && !!supabaseKey
}

// Database types
export interface DatabaseThought extends Thought {
  user_id?: string
  parent_id?: string | null
  depth?: number
}

export interface DatabaseTopic extends Topic {
  user_id?: string
}

// Helper functions for thoughts
export async function fetchThoughts(): Promise<Thought[]> {
  const client = getSupabase()
  if (!client) return []

  const { data, error } = await client
    .from('thoughts')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching thoughts:', error)
    return []
  }

  return (data || []).map(item => ({
    id: item.id,
    content: item.content,
    topic: item.topic,
    createdAt: item.created_at,
    parentId: item.parent_id,
    depth: item.depth || 0
  }))
}

export async function addThoughtToDB(
  content: string, 
  topic: string, 
  parentId?: string | null
): Promise<Thought | null> {
  const client = getSupabase()
  if (!client) return null

  // Calculate depth if parent exists
  let depth = 0
  if (parentId) {
    const { data: parent } = await client
      .from('thoughts')
      .select('depth')
      .eq('id', parentId)
      .single()
    if (parent) {
      depth = (parent.depth || 0) + 1
    }
  }

  const { data, error } = await client
    .from('thoughts')
    .insert([{ content, topic, parent_id: parentId, depth }])
    .select()
    .single()

  if (error) {
    console.error('Error adding thought:', error)
    return null
  }

  return {
    id: data.id,
    content: data.content,
    topic: data.topic,
    createdAt: data.created_at,
    parentId: data.parent_id,
    depth: data.depth
  }
}

export async function deleteThoughtFromDB(id: string): Promise<boolean> {
  const client = getSupabase()
  if (!client) return false

  const { error } = await client
    .from('thoughts')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('Error deleting thought:', error)
    return false
  }

  return true
}

// Thought connections for graph relationships
export async function fetchConnections(): Promise<{sourceId: string, targetId: string, strength: number}[]> {
  const client = getSupabase()
  if (!client) return []

  try {
    const { data, error } = await client
      .from('thought_connections')
      .select('*')

    if (error) {
      // Table might not exist yet - return empty array gracefully
      if (error.code === '42P01') { // PostgreSQL code for undefined_table
        console.warn('thought_connections table not found. Run the updated schema.')
        return []
      }
      console.error('Error fetching connections:', error)
      return []
    }

    return (data || []).map(item => ({
      sourceId: item.source_id,
      targetId: item.target_id,
      strength: item.strength
    }))
  } catch (err) {
    console.error('Unexpected error fetching connections:', err)
    return []
  }
}

export async function addConnection(sourceId: string, targetId: string, strength: number = 0.5): Promise<boolean> {
  const client = getSupabase()
  if (!client) return false

  const { error } = await client
    .from('thought_connections')
    .insert([{ source_id: sourceId, target_id: targetId, strength }])

  if (error) {
    console.error('Error adding connection:', error)
    return false
  }

  return true
}

export async function findRelatedThoughts(thoughtId: string, threshold: number = 0.3): Promise<string[]> {
  const client = getSupabase()
  if (!client) return []

  // Find connections where this thought is source or target
  const { data, error } = await client
    .from('thought_connections')
    .select('*')
    .or(`source_id.eq.${thoughtId},target_id.eq.${thoughtId}`)
    .gte('strength', threshold)

  if (error) {
    console.error('Error finding related thoughts:', error)
    return []
  }

  return (data || []).map(conn =>
    conn.source_id === thoughtId ? conn.target_id : conn.source_id
  )
}

// Helper functions for topics
export async function fetchTopics(): Promise<Topic[]> {
  const client = getSupabase()
  if (!client) return []

  const { data, error } = await client
    .from('topics')
    .select('*')

  if (error) {
    console.error('Error fetching topics:', error)
    return []
  }

  return (data || []).map(item => ({
    id: item.id,
    name: item.name,
    color: item.color,
    thoughtCount: item.thought_count
  }))
}

export async function getOrCreateTopic(name: string, color: string): Promise<Topic | null> {
  const client = getSupabase()
  if (!client) return null

  // Try to find existing topic
  const { data: existing } = await client
    .from('topics')
    .select('*')
    .ilike('name', name)
    .single()

  if (existing) {
    // Increment thought count
    const { data, error } = await client
      .from('topics')
      .update({ thought_count: existing.thought_count + 1 })
      .eq('id', existing.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating topic:', error)
      return null
    }

    return {
      id: data.id,
      name: data.name,
      color: data.color,
      thoughtCount: data.thought_count
    }
  }

  // Create new topic
  const { data, error } = await client
    .from('topics')
    .insert([{ name: name.trim(), color, thought_count: 1 }])
    .select()
    .single()

  if (error) {
    console.error('Error creating topic:', error)
    return null
  }

  return {
    id: data.id,
    name: data.name,
    color: data.color,
    thoughtCount: data.thought_count
  }
}

export async function decrementTopicCount(topicName: string): Promise<void> {
  const client = getSupabase()
  if (!client) return

  const { data: topic } = await client
    .from('topics')
    .select('*')
    .ilike('name', topicName)
    .single()

  if (topic && topic.thought_count > 1) {
    await client
      .from('topics')
      .update({ thought_count: topic.thought_count - 1 })
      .eq('id', topic.id)
  } else if (topic) {
    await client
      .from('topics')
      .delete()
      .eq('id', topic.id)
  }
}

export async function clearAllData(): Promise<boolean> {
  const client = getSupabase()
  if (!client) return false

  // Delete connections first (foreign key constraints)
  const { error: connectionsError } = await client
    .from('thought_connections')
    .delete()
    .neq('id', 'placeholder')

  const { error: thoughtsError } = await client
    .from('thoughts')
    .delete()
    .neq('id', 'placeholder')

  const { error: topicsError } = await client
    .from('topics')
    .delete()
    .neq('id', 'placeholder')

  if (thoughtsError || topicsError) {
    console.error('Error clearing data:', thoughtsError || topicsError)
    return false
  }

  return true
}
