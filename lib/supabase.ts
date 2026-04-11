import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabase: SupabaseClient | null = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null as unknown as SupabaseClient

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey)

// Types for database tables
export interface ThoughtRow {
  id: string
  content: string
  topic: string
  created_at: string
  user_id?: string
}

export interface TopicRow {
  id: string
  name: string
  color: string
  thought_count: number
  user_id?: string
}
