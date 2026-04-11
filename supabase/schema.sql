-- Supabase Schema for Clarity App
-- Run this in the Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Topics table
CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#3b82f6',
  thought_count INTEGER NOT NULL DEFAULT 0,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Thoughts table with parent-child support
CREATE TABLE IF NOT EXISTS thoughts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content TEXT NOT NULL,
  topic TEXT NOT NULL,
  parent_id UUID REFERENCES thoughts(id) ON DELETE CASCADE,
  depth INTEGER DEFAULT 0,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Thought connections for graph relationships
CREATE TABLE IF NOT EXISTS thought_connections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id UUID NOT NULL REFERENCES thoughts(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES thoughts(id) ON DELETE CASCADE,
  strength FLOAT NOT NULL DEFAULT 0.5 CHECK (strength >= 0 AND strength <= 1),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(source_id, target_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_thoughts_topic ON thoughts(topic);
CREATE INDEX IF NOT EXISTS idx_thoughts_created_at ON thoughts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_thoughts_parent_id ON thoughts(parent_id);
CREATE INDEX IF NOT EXISTS idx_thoughts_depth ON thoughts(depth);
CREATE INDEX IF NOT EXISTS idx_topics_name ON topics(name);
CREATE INDEX IF NOT EXISTS idx_connections_source ON thought_connections(source_id);
CREATE INDEX IF NOT EXISTS idx_connections_target ON thought_connections(target_id);

-- Conversations table for Ask AI chat history
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Messages table for conversation content
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for conversations and messages
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);

-- User Personality/Traits table for AI context
CREATE TABLE IF NOT EXISTS user_personality (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL UNIQUE,
  traits JSONB DEFAULT '{}',
  interests JSONB DEFAULT '[]',
  goals JSONB DEFAULT '[]',
  values JSONB DEFAULT '[]',
  work_style JSONB DEFAULT '{}',
  communication_style JSONB DEFAULT '{}',
  ai_summary TEXT,
  last_analyzed_at TIMESTAMP WITH TIME ZONE,
  manually_edited_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for user lookups
CREATE INDEX IF NOT EXISTS idx_user_personality_user_id ON user_personality(user_id);

-- Row Level Security (RLS) Policies
-- Enable RLS on all tables
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE thoughts ENABLE ROW LEVEL SECURITY;
ALTER TABLE thought_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Policy: Allow anonymous read access (for apps without auth)
CREATE POLICY "Allow anonymous read" ON topics
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous read" ON thoughts
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous read" ON thought_connections
  FOR SELECT USING (true);

-- Policy: Allow anonymous insert/update/delete (for apps without auth)
-- WARNING: Only use this for development/demo apps without authentication
CREATE POLICY "Allow anonymous insert" ON topics
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous update" ON topics
  FOR UPDATE USING (true);

CREATE POLICY "Allow anonymous delete" ON topics
  FOR DELETE USING (true);

CREATE POLICY "Allow anonymous insert" ON thoughts
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous update" ON thoughts
  FOR UPDATE USING (true);

CREATE POLICY "Allow anonymous delete" ON thoughts
  FOR DELETE USING (true);

CREATE POLICY "Allow anonymous insert" ON thought_connections
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous delete" ON thought_connections
  FOR DELETE USING (true);

-- Conversations and messages policies (user-specific, requires auth)
CREATE POLICY "Users can read own conversations" ON conversations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own conversations" ON conversations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations" ON conversations
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own conversations" ON conversations
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can read own messages" ON messages
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own messages" ON messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own messages" ON messages
  FOR DELETE USING (auth.uid() = user_id);

-- If you want user-specific data with auth, use these policies instead:
/*
-- For authenticated apps - replace the anonymous policies above with these:
CREATE POLICY "Users can read own topics" ON topics
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own topics" ON topics
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own topics" ON topics
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own topics" ON topics
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can read own thoughts" ON thoughts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own thoughts" ON thoughts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own thoughts" ON thoughts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own thoughts" ON thoughts
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can read own connections" ON thought_connections
  FOR SELECT USING (
    auth.uid() = (SELECT user_id FROM thoughts WHERE id = source_id)
  );

CREATE POLICY "Users can insert own connections" ON thought_connections
  FOR INSERT WITH CHECK (
    auth.uid() = (SELECT user_id FROM thoughts WHERE id = source_id)
  );

CREATE POLICY "Users can delete own connections" ON thought_connections
  FOR DELETE USING (
    auth.uid() = (SELECT user_id FROM thoughts WHERE id = source_id)
  );
*/

-- User Personality table RLS policies (disabled for Clerk compatibility)
ALTER TABLE user_personality DISABLE ROW LEVEL SECURITY;
