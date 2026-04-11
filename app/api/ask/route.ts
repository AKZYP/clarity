export async function POST(req: Request) {
  try {
    const { question, thoughts, topics } = await req.json()
    const openRouterKey = process.env.OPENROUTER_API_KEY

    // Build context from thoughts
    const thoughtsContext = thoughts.map((t: any) => 
      `[${t.topic}] ${t.content}`
    ).join('\n')

    const topicsContext = topics.map((t: any) => 
      `${t.name} (${t.thoughtCount} thoughts)`
    ).join(', ')

    if (openRouterKey) {
      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://clarity.app',
            'X-Title': 'Clarity'
          },
          body: JSON.stringify({
            model: 'openai/gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: `You are a reflective AI that helps people understand their own thinking. 
You answer questions based ONLY on the thoughts they've shared with you.
Be insightful but concise. Quote their actual thoughts when relevant.
Help them see patterns they might have missed.`
              },
              {
                role: 'user',
                content: `The user has captured these thoughts:

${thoughtsContext}

Themes: ${topicsContext}

Question: "${question}"

Answer based on their thoughts. Be insightful and quote specific thoughts when relevant.`
              }
            ],
            temperature: 0.7,
            max_tokens: 500
          })
        })

        if (response.ok) {
          const data = await response.json()
          const answer = data.choices?.[0]?.message?.content?.trim()
          if (answer) {
            return Response.json({ answer })
          }
        }
      } catch (error) {
        console.error('OpenRouter error:', error)
      }
    }

    // Fallback response
    return Response.json({ 
      answer: generateFallbackResponse(question, thoughts, topics)
    })
  } catch (error) {
    console.error('Ask API error:', error)
    return Response.json({ 
      answer: "I'm having trouble accessing your thoughts right now. Try again in a moment."
    })
  }
}

function generateFallbackResponse(question: string, thoughts: any[], topics: any[]): string {
  const q = question.toLowerCase()
  
  if (q.includes('come back') || q.includes('often') || q.includes('frequent')) {
    if (topics.length === 0) return "You haven't added any thoughts yet. Go to Dump and start writing!"
    
    const sortedTopics = [...topics].sort((a, b) => b.thoughtCount - a.thoughtCount)
    const top3 = sortedTopics.slice(0, 3)
    
    return `Looking at your thoughts, you return to these themes most often:\n\n${top3.map((t, i) => 
      `${i + 1}. "${t.name}" (${t.thoughtCount} thoughts)`
    ).join('\n')}\n\nThere's a pattern here. What connects these themes for you?`
  }
  
  if (q.includes('pattern') || q.includes('see') || q.includes('notice')) {
    if (topics.length === 0) return "Add some thoughts first and I'll help you see patterns!"
    
    return `I notice you have ${topics.length} themes in your thinking. The most active ones are: ${topics.slice(0, 3).map(t => `"${t.name}"`).join(', ')}.\n\nWhat would you like to explore deeper?`
  }
  
  if (q.includes('best') || q.includes('good idea') || q.includes('favorite')) {
    return "That's a great question. Looking at your thoughts, I can see you've been exploring several directions. Would you like me to summarize what you've written about any specific theme?"
  }
  
  if (thoughts.length === 0) {
    return "You haven't added any thoughts yet. Go to the Dump and start capturing what's on your mind!"
  }
  
  return `You've captured ${thoughts.length} thoughts across ${topics.length} themes. Ask me something specific like "what do I keep coming back to?" or tell me which theme you'd like to explore.`
}
