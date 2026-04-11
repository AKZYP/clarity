// Keyword-based categorization fallback
function categorizeLocally(thought: string, existingTopics: string[]): string {
  const text = thought.toLowerCase()
  
  // Check existing topics first
  for (const topic of existingTopics) {
    if (text.includes(topic.toLowerCase())) {
      return topic
    }
  }
  
  // Keyword patterns
  const patterns: [RegExp, string][] = [
    [/\b(meeting|deadline|project|task|boss|coworker|office|client|work|job|career)\b/i, 'work'],
    [/\b(gym|exercise|health|diet|sleep|workout|run|weight|doctor|medicine)\b/i, 'health'],
    [/\b(money|budget|invest|savings|expense|pay|cost|price|income|finance)\b/i, 'finances'],
    [/\b(idea|think|concept|brainstorm|creative|invent|innovation)\b/i, 'ideas'],
    [/\b(learn|study|read|book|course|skill|practice|tutorial)\b/i, 'learning'],
    [/\b(family|friend|relationship|partner|love|social|people)\b/i, 'relationships'],
    [/\b(goal|plan|future|dream|achieve|milestone|target)\b/i, 'goals'],
    [/\b(remember|todo|task|remind|don't forget|need to)\b/i, 'tasks'],
    [/\b(build|create|make|develop|code|design|app|website)\b/i, 'projects'],
  ]
  
  for (const [pattern, topic] of patterns) {
    if (pattern.test(text)) {
      return topic
    }
  }
  
  return 'general'
}

// Calculate similarity between two strings (simple word overlap)
function calculateSimilarity(str1: string, str2: string): number {
  const words1 = str1.toLowerCase().split(/\s+/).filter(w => w.length > 3)
  const words2 = str2.toLowerCase().split(/\s+/).filter(w => w.length > 3)
  
  if (words1.length === 0 || words2.length === 0) return 0
  
  const intersection = words1.filter(w => words2.includes(w))
  return intersection.length / Math.max(words1.length, words2.length)
}

// Find related thoughts based on content similarity
function findRelatedThoughts(thought: string, existingThoughts: {id: string, content: string}[]): {id: string, content: string, similarity: number}[] {
  if (!existingThoughts || existingThoughts.length === 0) return []
  
  const related = existingThoughts.map(t => ({
    id: t.id,
    content: t.content,
    similarity: calculateSimilarity(thought, t.content)
  })).filter(t => t.similarity > 0.2) // Only return if similarity > 20%
  
  return related.sort((a, b) => b.similarity - a.similarity).slice(0, 5)
}

// OpenRouter AI categorization with related thoughts
async function categorizeWithAI(thought: string, existingTopics: string[], existingThoughts?: {id: string, content: string}[]): Promise<{topic: string, relatedThoughts?: {id: string, content: string}[]}> {
  const apiKey = process.env.OPENROUTER_API_KEY
  
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY not configured')
  }

  const relatedThoughts = existingThoughts ? findRelatedThoughts(thought, existingThoughts) : []

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://clarity.app',
      'X-Title': 'Clarity - Thought Organizer'
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You categorize thoughts into topics and identify related thoughts. Be concise and consistent.

Rules:
- Use existing topics when appropriate (case-insensitive matching)
- Create new topics only when necessary
- Topics should be 1-3 words, lowercase
- Focus on the core theme, not surface details
- Identify if this thought is related to any previous thoughts (parent-child or sibling relationships)

Respond with ONLY the topic name, nothing else. If there are related thoughts, consider suggesting the most relevant one as a parent.`
        },
        {
          role: 'user',
          content: `Categorize this thought into a single topic.

Existing topics: ${existingTopics.length > 0 ? existingTopics.join(', ') : 'none yet'}

Thought: "${thought}"

Return only the topic name (1-3 words, lowercase):`
        }
      ],
      temperature: 0.3,
      max_tokens: 20
    })
  })

  if (!response.ok) {
    throw new Error(`OpenRouter API error: ${response.status}`)
  }

  const data = await response.json()
  const topic = data.choices?.[0]?.message?.content?.trim().toLowerCase() || 'general'
  
  // Clean up the response (remove quotes, periods, etc)
  return {
    topic: topic.replace(/["'.]/g, '').trim() || 'general',
    relatedThoughts: relatedThoughts.length > 0 ? relatedThoughts : undefined
  }
}

export async function POST(req: Request) {
  try {
    const { thought, existingTopics, existingThoughts } = await req.json()

    // Try AI categorization first
    try {
      const result = await categorizeWithAI(thought, existingTopics || [], existingThoughts)
      return Response.json(result)
    } catch (error) {
      console.error('AI categorization failed:', error)
      // AI failed, use local categorization
      const topic = categorizeLocally(thought, existingTopics || [])
      const related = existingThoughts ? findRelatedThoughts(thought, existingThoughts) : []
      return Response.json({
        topic,
        relatedThoughts: related.length > 0 ? related : undefined
      })
    }
  } catch (error) {
    console.error('Categorization error:', error)
    return Response.json({ topic: 'general' })
  }
}
