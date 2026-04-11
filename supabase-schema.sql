-- Create thoughts table
CREATE TABLE IF NOT EXISTS thoughts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  topic TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_id UUID
);

-- Create topics table
CREATE TABLE IF NOT EXISTS topics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#3b82f6',
  thought_count INTEGER DEFAULT 1,
  user_id UUID
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_thoughts_topic ON thoughts(topic);
CREATE INDEX IF NOT EXISTS idx_thoughts_created_at ON thoughts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_topics_name ON topics(name);

-- Enable RLS (Row Level Security) - optional but recommended
ALTER TABLE thoughts ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (for demo purposes)
-- In production, you'd want user-specific policies
CREATE POLICY "Allow all" ON thoughts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON topics FOR ALL USING (true) WITH CHECK (true);
