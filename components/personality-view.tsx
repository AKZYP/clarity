'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@clerk/nextjs'
import { supabase } from '@/lib/supabase'
import { useThoughts } from '@/lib/thoughts-context'
import { Sparkles, Edit2, Save, X, Brain, Target, Heart, Briefcase, MessageCircle, RefreshCw, Calendar, Mail, Database, CheckCircle2 } from 'lucide-react'

interface PersonalityData {
  id?: string
  traits: Record<string, number>
  interests: string[]
  goals: string[]
  values: string[]
  work_style: Record<string, string>
  communication_style: string
  ai_summary: string
  last_analyzed_at?: string
  manually_edited_at?: string
}

const DEFAULT_PERSONALITY: PersonalityData = {
  traits: {
    'Analytical': 50,
    'Creative': 50,
    'Extroverted': 50,
    'Detail-oriented': 50,
    'Strategic': 50,
  },
  interests: [],
  goals: [],
  values: [],
  work_style: {
    'Environment': '',
    'Peak Hours': '',
    'Decision Style': '',
  },
  communication_style: '',
  ai_summary: '',
}

export function PersonalityView() {
  const { userId } = useAuth()
  const { thoughts, topics } = useThoughts()
  const [personality, setPersonality] = useState<PersonalityData>(DEFAULT_PERSONALITY)
  const [isEditing, setIsEditing] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [editForm, setEditForm] = useState<PersonalityData>(DEFAULT_PERSONALITY)

  // Load personality from Supabase
  useEffect(() => {
    if (!userId || !supabase) return

    const loadPersonality = async () => {
      if (!supabase) {
        setHasLoaded(true)
        return
      }
      
      try {
        const { data, error } = await supabase
          .from('user_personality')
          .select('*')
          .eq('user_id', userId)
          .single()
        
        if (error && error.code !== 'PGRST116') {
          console.error('Failed to load personality:', error)
        }
        
        if (data) {
          setPersonality({
            traits: data.traits || DEFAULT_PERSONALITY.traits,
            interests: data.interests || [],
            goals: data.goals || [],
            values: data.values || [],
            work_style: data.work_style || DEFAULT_PERSONALITY.work_style,
            communication_style: data.communication_style || '',
            ai_summary: data.ai_summary || '',
            last_analyzed_at: data.last_analyzed_at,
            manually_edited_at: data.manually_edited_at,
          })
        }
      } catch (err) {
        console.error('Error loading personality:', err)
      } finally {
        setHasLoaded(true)
      }
    }
    

    loadPersonality()
  }, [userId])

  // Save personality to Supabase
  const savePersonality = useCallback(async (data: PersonalityData) => {
    if (!userId || !supabase) return

    const { error } = await supabase
      .from('user_personality')
      .upsert({
        user_id: userId,
        traits: data.traits,
        interests: data.interests,
        goals: data.goals,
        values: data.values,
        work_style: data.work_style,
        communication_style: data.communication_style,
        ai_summary: data.ai_summary,
        last_analyzed_at: data.last_analyzed_at,
        manually_edited_at: data.manually_edited_at,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })

    if (error) {
      console.error('Failed to save personality:', error)
    }
  }, [userId])

  // AI analysis of thoughts to generate personality insights
  const analyzeThoughts = async () => {
    if (thoughts.length === 0 || isAnalyzing) return
    setIsAnalyzing(true)

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: `Analyze my personality based on my ${thoughts.length} thoughts and ${topics.length} topics. Provide:
1. Top 5 personality traits (0-100 scale)
2. Key interests (list of 5-10)
3. Likely goals (list of 3-5)
4. Core values (list of 3-5)
5. Work style preferences (environment, peak hours, decision making style)
6. Communication preferences
7. A 2-3 sentence summary of who I am professionally and personally

Format as JSON with keys: traits, interests, goals, values, work_style, communication_style, summary`,
          thoughts: thoughts.slice(0, 50),
          topics,
        }),
      })

      if (res.ok) {
        const { answer } = await res.json()
        
        // Try to parse JSON from the response
        try {
          const jsonMatch = answer.match(/\{[\s\S]*\}/)
          const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null
          
          if (parsed) {
            const newPersonality: PersonalityData = {
              traits: parsed.traits || personality.traits,
              interests: parsed.interests || personality.interests,
              goals: parsed.goals || personality.goals,
              values: parsed.values || personality.values,
              work_style: parsed.work_style || personality.work_style,
              communication_style: parsed.communication_style || personality.communication_style,
              ai_summary: parsed.summary || personality.ai_summary,
              last_analyzed_at: new Date().toISOString(),
            }
            setPersonality(newPersonality)
            await savePersonality(newPersonality)
          }
        } catch (e) {
          console.error('Failed to parse AI analysis:', e)
        }
      }
    } catch (error) {
      console.error('Analysis failed:', error)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const startEditing = () => {
    setEditForm(personality)
    setIsEditing(true)
  }

  const saveEdit = async () => {
    const updated = {
      ...editForm,
      manually_edited_at: new Date().toISOString(),
    }
    setPersonality(updated)
    await savePersonality(updated)
    setIsEditing(false)
  }

  const cancelEdit = () => {
    setIsEditing(false)
    setEditForm(personality)
  }

  const updateTrait = (trait: string, value: number) => {
    setEditForm(prev => ({
      ...prev,
      traits: { ...prev.traits, [trait]: value }
    }))
  }

  const updateArrayField = (field: 'interests' | 'goals' | 'values', index: number, value: string) => {
    setEditForm(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) => i === index ? value : item)
    }))
  }

  const addArrayItem = (field: 'interests' | 'goals' | 'values') => {
    setEditForm(prev => ({
      ...prev,
      [field]: [...prev[field], '']
    }))
  }

  const removeArrayItem = (field: 'interests' | 'goals' | 'values', index: number) => {
    setEditForm(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }))
  }

  // Generate identity statement from personality data
  const generateIdentityStatement = (p: PersonalityData): string | null => {
    if (!p.ai_summary && (!p.traits || Object.keys(p.traits).length === 0)) return null
    
    const topTraits = getTopTraits(p.traits, 2)
    const interests = p.interests?.slice(0, 3) || []
    const values = p.values?.slice(0, 2) || []
    
    let statement = ''
    
    if (topTraits.length > 0) {
      statement += `A ${topTraits.join(', ').toLowerCase()} individual`
    } else {
      statement += 'Someone'
    }
    
    if (interests.length > 0) {
      statement += ` passionate about ${interests.join(', ').toLowerCase()}`
    }
    
    if (values.length > 0) {
      statement += ` who values ${values.join(' and ').toLowerCase()}`
    }
    
    if (p.goals && p.goals.length > 0) {
      statement += `. Working toward ${p.goals[0].toLowerCase()}`
    }
    
    return statement || p.ai_summary || null
  }

  // Get top trait by value
  const getTopTrait = (traits: Record<string, number>): string => {
    const entries = Object.entries(traits)
    if (entries.length === 0) return ''
    return entries.sort((a, b) => b[1] - a[1])[0]?.[0] || ''
  }

  // Get top N traits
  const getTopTraits = (traits: Record<string, number>, n: number): string[] => {
    return Object.entries(traits)
      .filter(([key]) => key !== 'Identity Label' && key !== 'Label Name')
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([key]) => key)
  }

  // Format bold text **bold** as actual bold
  const formatBoldText = (content: string): React.ReactNode => {
    const parts = content.split(/(\*\*.*?\*\*)/g)
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>
      }
      return part
    })
  }

  if (!hasLoaded) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    )
  }

  return (
    <div className="h-full bg-white overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Profile</h2>
            <p className="text-sm text-slate-500">
              {personality.last_analyzed_at 
                ? `Updated ${new Date(personality.last_analyzed_at).toLocaleDateString()}`
                : 'Define who you are'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {thoughts.length > 0 && (
              <button
                onClick={analyzeThoughts}
                disabled={isAnalyzing}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
                {isAnalyzing ? 'Analyzing...' : 'Auto-Analyze'}
              </button>
            )}
            {!isEditing ? (
              <button
                onClick={startEditing}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={cancelEdit}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors"
                >
                  <X className="w-4 h-4" />
                  Cancel
                </button>
                <button
                  onClick={saveEdit}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  Save
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          {/* About You - Compact Section */}
          <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-slate-700">About You</span>
            </div>
            {isEditing ? (
              <textarea
                value={editForm.ai_summary}
                onChange={(e) => setEditForm(prev => ({ ...prev, ai_summary: e.target.value }))}
                placeholder="Describe who you are..."
                className="w-full bg-white rounded-lg px-3 py-2 text-sm text-slate-700 border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[60px] resize-y"
              />
            ) : (
              <div>
                {personality.ai_summary ? (
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {formatBoldText(personality.ai_summary)}
                  </p>
                ) : (
                  <p className="text-sm text-slate-500 italic">Add a description about yourself or click Auto-Analyze to generate one from your thoughts.</p>
                )}
                {/* Quick Stats */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {personality.traits && Object.keys(personality.traits).length > 0 && (
                    <span className="px-2 py-0.5 bg-white rounded text-xs text-slate-600 border border-slate-200">
                      {getTopTrait(personality.traits)}
                    </span>
                  )}
                  {personality.interests && personality.interests.length > 0 && (
                    <span className="px-2 py-0.5 bg-white rounded text-xs text-slate-600 border border-slate-200">
                      {personality.interests.length} interests
                    </span>
                  )}
                  {personality.goals && personality.goals.length > 0 && (
                    <span className="px-2 py-0.5 bg-white rounded text-xs text-slate-600 border border-slate-200">
                      {personality.goals.length} goals
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sync Status */}
          <div className="mb-6 p-3 bg-green-50 rounded-xl border border-green-100">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-800">Synced</span>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white rounded-lg border border-green-200">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M19 4H5a2 2 0 00-2 2v12a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2z" fill="#4285F4"/>
                  <path d="M7 12h10M7 8h10M7 16h6" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <span className="text-xs text-slate-700">Google Calendar</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white rounded-lg border border-green-200">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <rect width="20" height="16" x="2" y="4" rx="2" fill="#EA4335"/>
                  <path d="M2 8l10 6 10-6" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
                </svg>
                <span className="text-xs text-slate-700">Gmail</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white rounded-lg border border-green-200">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M6 14l6 3 8-4-6-3-8 4z" fill="#0066DA"/>
                  <path d="M6 10l6 3 8-4-6-3-8 4z" fill="#00AC47"/>
                  <path d="M6 14v4l6 3v-4L6 14z" fill="#EA4335"/>
                  <path d="M20 10v8l-6 3v-8l6-3z" fill="#FFBA00"/>
                  <path d="M6 14l6 3 8-4-6-3-8 4z" fill="#2684FC"/>
                </svg>
                <span className="text-xs text-slate-700">Google Drive</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Personality Traits */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-900">Personality Traits</h3>
            </div>
            <div className="space-y-3">
              {Object.entries(isEditing ? editForm.traits : personality.traits).map(([trait, value]) => (
                <div key={trait}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-slate-700">{trait}</span>
                    <span className="text-xs font-medium text-slate-500">{value}%</span>
                  </div>
                  {isEditing ? (
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={value}
                      onChange={(e) => updateTrait(trait, parseInt(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                  ) : (
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Interests */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <Heart className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-900">Interests</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {(isEditing ? editForm.interests : personality.interests).map((interest, i) => (
                isEditing ? (
                  <div key={i} className="flex items-center gap-1">
                    <input
                      type="text"
                      value={interest}
                      onChange={(e) => updateArrayField('interests', i, e.target.value)}
                      className="px-2 py-1 bg-white rounded border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-32"
                      placeholder="Add interest..."
                    />
                    <button
                      onClick={() => removeArrayItem('interests', i)}
                      className="p-1 text-slate-400 hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <span 
                    key={i}
                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium"
                  >
                    {interest}
                  </span>
                )
              ))}
              {isEditing && (
                <button
                  onClick={() => addArrayItem('interests')}
                  className="px-3 py-1 border border-dashed border-slate-300 text-slate-500 rounded-full text-sm hover:border-blue-400 hover:text-blue-600"
                >
                  + Add
                </button>
              )}
            </div>
          </div>

          {/* Goals */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <Target className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-900">Goals</h3>
            </div>
            <div className="space-y-2">
              {(isEditing ? editForm.goals : personality.goals).map((goal, i) => (
                isEditing ? (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={goal}
                      onChange={(e) => updateArrayField('goals', i, e.target.value)}
                      className="flex-1 px-3 py-2 bg-white rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Add a goal..."
                    />
                    <button
                      onClick={() => removeArrayItem('goals', i)}
                      className="p-1 text-slate-400 hover:text-red-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div key={i} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                    <span className="text-sm text-slate-700">{goal}</span>
                  </div>
                )
              ))}
              {isEditing && (
                <button
                  onClick={() => addArrayItem('goals')}
                  className="flex items-center gap-1 px-3 py-2 text-sm text-slate-500 hover:text-blue-600"
                >
                  + Add goal
                </button>
              )}
            </div>
          </div>

          {/* Values */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <Heart className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-900">Core Values</h3>
            </div>
            <div className="space-y-2">
              {(isEditing ? editForm.values : personality.values).map((value, i) => (
                isEditing ? (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={value}
                      onChange={(e) => updateArrayField('values', i, e.target.value)}
                      className="flex-1 px-3 py-2 bg-white rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Add a value..."
                    />
                    <button
                      onClick={() => removeArrayItem('values', i)}
                      className="p-1 text-slate-400 hover:text-red-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div key={i} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0" />
                    <span className="text-sm text-slate-700">{value}</span>
                  </div>
                )
              ))}
              {isEditing && (
                <button
                  onClick={() => addArrayItem('values')}
                  className="flex items-center gap-1 px-3 py-2 text-sm text-slate-500 hover:text-blue-600"
                >
                  + Add value
                </button>
              )}
            </div>
          </div>

          {/* Work Style */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <Briefcase className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-900">Work Style</h3>
            </div>
            <div className="space-y-3">
              {Object.entries(isEditing ? editForm.work_style : personality.work_style).map(([key, value]) => (
                <div key={key}>
                  <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">{key}</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={value}
                      onChange={(e) => setEditForm(prev => ({
                        ...prev,
                        work_style: { ...prev.work_style, [key]: e.target.value }
                      }))}
                      className="w-full mt-1 px-3 py-2 bg-white rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder={`Your ${key.toLowerCase()}...`}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-slate-700">{value || 'Not set'}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Communication Style */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <MessageCircle className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-900">Communication Style</h3>
            </div>
            {isEditing ? (
              <textarea
                value={editForm.communication_style}
                onChange={(e) => setEditForm(prev => ({ ...prev, communication_style: e.target.value }))}
                placeholder="How do you communicate? (e.g., direct, collaborative, thoughtful...)"
                className="w-full px-3 py-2 bg-white rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px] resize-y"
              />
            ) : (
              <p className="text-sm text-slate-700">{personality.communication_style || 'Not set'}</p>
            )}
          </div>
        </div>

        {/* Empty State */}
        {!personality.ai_summary && thoughts.length === 0 && (
          <div className="text-center py-12">
            <Brain className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-500 mb-2">No personality profile yet</p>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              Add some thoughts in the Dump section, then come back here to analyze your personality
            </p>
          </div>
        )}
      </div>
    </div>
  </div>
  )
}
