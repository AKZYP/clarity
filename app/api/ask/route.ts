export async function POST(req: Request) {
  try {
    const { question, thoughts, topics, attachedTopics, personality } = await req.json()
    const openRouterKey = process.env.OPENROUTER_API_KEY

    // Build context from thoughts
    const thoughtsContext = thoughts.map((t: any) => 
      `[${t.topic}] ${t.content}`
    ).join('\n')

    const topicsContext = topics.map((t: any) => 
      `${t.name} (${t.thoughtCount} thoughts)`
    ).join(', ')

    // Build attached topics context
    let attachedContext = ''
    if (attachedTopics && attachedTopics.length > 0) {
      attachedContext = `Referenced themes: ${attachedTopics.map((t: any) => t.name).join(', ')}`
    }

    // Build personality context
    let personalityContext = ''
    if (personality) {
      const traits = personality.traits ? Object.entries(personality.traits).map(([k, v]) => `${k}: ${v}%`).join(', ') : ''
      const interests = personality.interests?.join(', ') || ''
      const goals = personality.goals?.join(', ') || ''
      const values = personality.values?.join(', ') || ''
      const workStyle = personality.work_style ? Object.entries(personality.work_style).map(([k, v]) => `${k}: ${v}`).join(', ') : ''
      const commStyle = personality.communication_style ? Object.entries(personality.communication_style).map(([k, v]) => `${k}: ${v}`).join(', ') : ''
      
      personalityContext = `User Profile:
${traits ? `Traits: ${traits}` : ''}
${interests ? `Interests: ${interests}` : ''}
${goals ? `Goals: ${goals}` : ''}
${values ? `Values: ${values}` : ''}
${workStyle ? `Work Style: ${workStyle}` : ''}
${commStyle ? `Communication: ${commStyle}` : ''}
${personality.ai_summary ? `Summary: ${personality.ai_summary}` : ''}`
    }

    // Check for resource recommendations
    const resourceRecommendation = generateResourceRecommendations(question, topics, personality)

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
Help them see patterns they might have missed.
Use markdown formatting like **bold** for emphasis on key insights.
Tailor your recommendations to the user's personality, interests, and goals when provided.`
              },
              {
                role: 'user',
                content: `The user has captured these thoughts:

${thoughtsContext}

Themes: ${topicsContext}
${attachedContext ? `\n${attachedContext}` : ''}
${personalityContext ? `\n${personalityContext}` : ''}

Question: "${question}"

Answer based on their thoughts and personality profile. Be insightful and quote specific thoughts when relevant.
Use **bold text** to highlight important insights or patterns.
When recommending resources (articles, videos, books), consider their interests and learning style.`
              }
            ],
            temperature: 0.7,
            max_tokens: 600
          })
        })

        if (response.ok) {
          const data = await response.json()
          let answer = data.choices?.[0]?.message?.content?.trim()
          if (answer) {
            // Append resource recommendations if available
            if (resourceRecommendation) {
              answer += '\n\n' + resourceRecommendation
            }
            return Response.json({ answer })
          }
        }
      } catch (error) {
        console.error('OpenRouter error:', error)
      }
    }

    // Fallback response
    let answer = generateFallbackResponse(question, thoughts, topics)
    if (resourceRecommendation) {
      answer += '\n\n' + resourceRecommendation
    }
    return Response.json({ answer })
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
    
    return `**Looking at your thoughts, you return to these themes most often:**\n\n${top3.map((t, i) => 
      `${i + 1}. "${t.name}" (${t.thoughtCount} thoughts)`
    ).join('\n')}\n\nThere's a pattern here. What connects these themes for you?`
  }
  
  if (q.includes('pattern') || q.includes('see') || q.includes('notice')) {
    if (topics.length === 0) return "Add some thoughts first and I'll help you see patterns!"
    
    return `I notice you have **${topics.length} themes** in your thinking. The most active ones are: ${topics.slice(0, 3).map(t => `"${t.name}"`).join(', ')}.\n\nWhat would you like to explore deeper?`
  }
  
  if (q.includes('best') || q.includes('good idea') || q.includes('favorite')) {
    return "That's a great question. Looking at your thoughts, I can see you've been exploring several directions. Would you like me to summarize what you've written about any specific theme?"
  }
  
  if (thoughts.length === 0) {
    return "You haven't added any thoughts yet. Go to the Dump and start capturing what's on your mind!"
  }
  
  return `You've captured **${thoughts.length} thoughts** across **${topics.length} themes**. Ask me something specific like "what do I keep coming back to?" or tell me which theme you'd like to explore.`
}

// Resource recommendations based on question content and personality
function generateResourceRecommendations(question: string, topics: any[], personality?: any): string | null {
  const q = question.toLowerCase()
  const topicNames = topics.map((t: any) => t.name.toLowerCase())
  
  // Marketing strategy recommendations
  if (q.includes('marketing') || q.includes('strategy') || topicNames.some((t: string) => t.includes('marketing') || t.includes('business'))) {
    return `**Recommended resources:**
• **YouTube:** "Marketing Strategy Fundamentals" by Harvard Business Review
• **YouTube:** "How to Create a Marketing Strategy" by HubSpot
• **Article:** "The 4Ps of Marketing" - MarketingWeek.com
• **Book:** "Contagious" by Jonah Berger`
  }
  
  // Productivity / Focus recommendations
  if (q.includes('productivity') || q.includes('focus') || q.includes('time management') || q.includes('habit')) {
    return `**Recommended resources:**
• **YouTube:** "Atomic Habits Summary" by Thomas Frank
• **YouTube:** "Deep Work by Cal Newport" - productivity strategies
• **Article:** "The Productivity Guide" - James Clear
• **Book:** "Atomic Habits" by James Clear`
  }
  
  // Learning / Education recommendations
  if (q.includes('learn') || q.includes('study') || q.includes('skill') || q.includes('education')) {
    return `**Recommended resources:**
• **YouTube:** "Learning How to Learn" by Barbara Oakley (Coursera)
• **YouTube:** "The Feynman Technique" by Thomas Frank
• **Article:** "How to Learn Anything Faster" - Farnam Street Blog
• **Book:** "Ultralearning" by Scott Young`
  }
  
  // Writing / Creativity recommendations
  if (q.includes('writing') || q.includes('creative') || q.includes('content')) {
    return `**Recommended resources:**
• **YouTube:** "Writing Advice from Neil Gaiman"
• **YouTube:** "The Craft of Writing Effectively" - University of Chicago
• **Article:** "How to Write Better" - Paul Graham's Essays
• **Book:** "On Writing" by Stephen King`
  }
  
  // Health / Wellness recommendations
  if (q.includes('health') || q.includes('fitness') || q.includes('wellness') || q.includes('exercise')) {
    return `**Recommended resources:**
• **YouTube:** "The Science of Exercise" by Dr. Rhonda Patrick
• **YouTube:** "How to Build Healthy Habits" by Thomas Frank
• **Article:** "The Ultimate Guide to Health" - Examine.com
• **Book:** "Why We Sleep" by Matthew Walker`
  }
  
  // Startup / Entrepreneurship recommendations
  if (q.includes('startup') || q.includes('entrepreneur') || q.includes('business idea') || q.includes('side hustle')) {
    return `**Recommended resources:**
• **YouTube:** "How to Start a Startup" by Y Combinator
• **YouTube:** "The Lean Startup Summary"
• **Article:** "Startup Playbook" by Sam Altman
• **Book:** "The Lean Startup" by Eric Ries`
  }
  
  // Design / UX recommendations
  if (q.includes('design') || q.includes('ux') || q.includes('ui') || q.includes('user experience')) {
    return `**Recommended resources:**
• **YouTube:** "Design Principles" by Figma
• **YouTube:** "UX Design Fundamentals" by Google
• **Article:** "Laws of UX" - lawsofux.com
• **Book:** "Don't Make Me Think" by Steve Krug`
  }
  
  return null
}
