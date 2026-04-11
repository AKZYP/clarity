'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { UserButton } from '@clerk/nextjs'
import { useThoughts } from '@/lib/thoughts-context'
import { PenLine, Map, List, MessageCircle, Brain } from 'lucide-react'
import { DumpView } from '@/components/dump-view'
import { MapView } from '@/components/map-view'
import { ThreadView } from '@/components/thread-view'
import { PersonalityView } from '@/components/personality-view'

const AskView = dynamic(() => import('@/components/ask-view').then(mod => mod.AskView), { ssr: false })

type View = 'dump' | 'map' | 'thread' | 'ask' | 'profile'

export default function AppPage() {
  const [activeView, setActiveView] = useState<View>('dump')
  const { thoughts, topics } = useThoughts()

  const navItems = [
    { id: 'dump' as View, label: 'Dump', icon: PenLine },
    { id: 'map' as View, label: 'Map', icon: Map },
    { id: 'thread' as View, label: 'Thread', icon: List },
    { id: 'ask' as View, label: 'Ask', icon: MessageCircle },
    { id: 'profile' as View, label: 'Profile', icon: Brain },
  ]

  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden">
      {/* Floating Island Navigation */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50">
        <nav className="flex items-center gap-1 bg-white/90 backdrop-blur-xl rounded-full p-1.5 shadow-lg border border-slate-200">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm transition-all duration-300 ease-out ${
                  activeView === item.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-500 hover:text-blue-600 hover:bg-blue-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Top Right - User Button (hidden on profile view) */}
      <div className={`absolute top-4 right-4 z-50 transition-opacity duration-300 ${activeView === 'profile' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <UserButton appearance={{ elements: { avatarBox: 'w-10 h-10' } }} />
      </div>

      {/* Top Left - Logo (hidden on thread, ask, and profile views) */}
      <div className={`absolute top-4 left-4 z-50 transition-opacity duration-300 ${activeView === 'thread' || activeView === 'ask' || activeView === 'profile' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <span className="text-2xl md:text-3xl text-slate-900">clarity</span>
      </div>

      {/* Invisible spacer for floating nav - only for dump and map views */}
      {activeView !== 'thread' && activeView !== 'ask' && activeView !== 'profile' && (
        <div className="h-20 flex-shrink-0" />
      )}

      {/* Main Content with smooth transitions */}
      <main className="flex-1 overflow-hidden relative">
        <div 
          className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
            activeView === 'dump' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        >
          <DumpView />
        </div>
        <div 
          className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
            activeView === 'map' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        >
          <MapView />
        </div>
        <div 
          className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
            activeView === 'thread' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        >
          <ThreadView />
        </div>
        <div 
          className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
            activeView === 'ask' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        >
          <AskView />
        </div>
        <div 
          className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
            activeView === 'profile' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        >
          <PersonalityView />
        </div>
      </main>
    </div>
  )
}
