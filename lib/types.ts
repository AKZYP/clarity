export interface Thought {
  id: string
  content: string
  topic: string
  createdAt: string
  parentId?: string | null
  connections?: string[] // IDs of connected thoughts (for graph relationships)
  depth?: number // How deep in the hierarchy (0 = root, 1 = child, etc.)
}

export interface ThoughtConnection {
  sourceId: string
  targetId: string
  strength: number // 0-1, how related they are
}

export interface Topic {
  id: string
  name: string
  color: string
  thoughtCount: number
}
