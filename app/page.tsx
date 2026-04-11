'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { SignInButton, Show } from '@clerk/nextjs'
import { Brain, Sparkles, MessageSquare, Map, ArrowRight, Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-bold text-slate-900 text-2xl md:text-3xl tracking-tight">
            clarity
          </Link>
          <div className="flex items-center gap-8">
            <a href="#features" className="text-sm text-slate-500 hover:text-slate-900 transition-colors hidden sm:block">
              Features
            </a>
            <a href="#how-it-works" className="text-sm text-slate-500 hover:text-slate-900 transition-colors hidden sm:block">
              How it works
            </a>
            <a href="#faq" className="text-sm text-slate-500 hover:text-slate-900 transition-colors hidden sm:block">
              FAQ
            </a>
            <Show when="signed-in">
              <Link href="/app">
                <Button size="sm" className="rounded-full px-6 bg-blue-600 text-white hover:bg-blue-700 h-9">
                  Go to Dashboard
                </Button>
              </Link>
            </Show>
            <Show when="signed-out">
              <SignInButton mode="modal" forceRedirectUrl="/app">
                <Button size="sm" className="rounded-full px-6 bg-blue-600 text-white hover:bg-blue-700 h-9">
                  Get Started
                </Button>
              </SignInButton>
            </Show>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-50/50 via-white to-white pointer-events-none" />
        
        <div className="max-w-4xl mx-auto text-center relative">
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-slate-900 tracking-tight leading-[1.08] mb-6">
            AI That Remembers,
            <br />
            <span className="text-blue-600">Ideas that Stay.</span>
          </h1>
          
          <p className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed mb-10">
            Thought-first AI that remembers every idea you've ever had.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Show when="signed-in">
              <Link href="/app">
                <Button size="lg" className="text-base px-8 rounded-full h-12 bg-blue-600 text-white hover:bg-blue-700">
                  Go to Dashboard
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </Show>
            <Show when="signed-out">
              <SignInButton mode="modal" forceRedirectUrl="/app">
                <Button size="lg" className="text-base px-8 rounded-full h-12 bg-blue-600 text-white hover:bg-blue-700">
                  Start for free
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </SignInButton>
              <span className="text-sm text-slate-400">Sign up in seconds</span>
            </Show>
          </div>
        </div>
      </section>

      {/* The Problem */}
      <section className="px-6 py-24 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-4">
            <span className="text-xs text-blue-600 font-semibold uppercase tracking-[0.2em]">The Problem</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 text-center leading-tight mb-8 max-w-3xl mx-auto">
            You consume more than any generation in history.
            <span className="text-blue-600"> None of it sticks.</span>
          </h2>
          <div className="max-w-2xl mx-auto space-y-4 text-center">
            <p className="text-slate-500 leading-relaxed text-lg">
              You watch a video that changes how you think. 48 hours later, it's gone. 
              You highlight every page of a book and never look at it again.
            </p>
            <p className="text-slate-500 leading-relaxed text-lg">
              Your best ideas die in scattered notes apps, voice memos, and browser tabs.
            </p>
            <p className="text-slate-900 font-medium leading-relaxed text-lg mt-6">
              The problem isn't access to knowledge. It's that nothing compounds. 
              <span className="text-blue-600">Clarity changes that.</span>
            </p>
          </div>
        </div>
      </section>

      {/* How it works - descriptive section like Relatide */}
      <section className="px-6 py-24">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-4">
            <span className="text-xs text-blue-600 font-semibold uppercase tracking-[0.2em]">How It Works</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 text-center leading-tight mb-4">
            Dump your thoughts,
            <span className="text-blue-600"> let AI do the rest.</span>
          </h2>
          <p className="text-slate-500 text-center max-w-2xl mx-auto mb-16 text-lg">
            Capture ideas in seconds. The AI categorizes, connects, and surfaces patterns automatically.
          </p>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-lg hover:border-blue-200 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-5">
                <Brain className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Dump</h3>
              <p className="text-slate-500 leading-relaxed">
                Type whatever is on your mind. A thought, idea, feeling, anything. Hit enter. No organization needed.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-lg hover:border-blue-200 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-5">
                <Map className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Connect</h3>
              <p className="text-slate-500 leading-relaxed">
                The AI reads your thought, finds similar ones, and creates themes automatically. See your mind mapped as bubbles.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-lg hover:border-blue-200 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-5">
                <Sparkles className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Discover</h3>
              <p className="text-slate-500 leading-relaxed">
                Over time, patterns emerge. Explore your Map, dive into Threads, Ask questions about your own thinking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features - Built for smarter thinking */}
      <section id="features" className="px-6 py-24 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-4">
            <span className="text-xs text-blue-600 font-semibold uppercase tracking-[0.2em]">Features</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 text-center leading-tight mb-4">
            Built for
            <span className="text-blue-600"> smarter thinking</span>
          </h2>
          <p className="text-slate-500 text-center max-w-2xl mx-auto mb-16 text-lg">
            Everything you need to capture, connect, and discover your best ideas.
          </p>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-lg hover:border-blue-200 transition-all duration-300">
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Every thought builds context</h3>
              <p className="text-slate-500 leading-relaxed">
                Your AI remembers every idea, connection, and theme, delivering truly personalised insights the more you use it.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-lg hover:border-blue-200 transition-all duration-300">
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Connected to your mind</h3>
              <p className="text-slate-500 leading-relaxed">
                Thoughts flow between themes automatically. See how your ideas about work, relationships, and creativity intersect.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-lg hover:border-blue-200 transition-all duration-300">
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Insights at scale</h3>
              <p className="text-slate-500 leading-relaxed">
                Track recurring themes, spot patterns, and surface actionable insights from your own thinking over time.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Four Views Section */}
      <section id="how-it-works" className="px-6 py-24">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-4">
            <span className="text-xs text-blue-600 font-semibold uppercase tracking-[0.2em]">Four Views</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 text-center leading-tight mb-4">
            Let us handle the capture,
            <span className="text-blue-600"> so you can handle the ideas.</span>
          </h2>
          <p className="text-slate-500 text-center max-w-2xl mx-auto mb-16 text-lg">
            Scale your thinking with intelligent organization.
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            <ViewCard
              icon={Brain}
              title="The Dump"
              description="A single input. No organization. Just type and let the AI figure out where it belongs."
            />
            <ViewCard
              icon={Map}
              title="The Map"
              description="See all your themes at once. Floating bubbles connected by invisible threads. Click to explore."
            />
            <ViewCard
              icon={Sparkles}
              title="The Thread"
              description="Dive into any theme. See every thought in chronological order. Watch ideas evolve over time."
            />
            <ViewCard
              icon={MessageSquare}
              title="Ask"
              description='Chat with your own thoughts. "What do I keep coming back to?" Get real answers from your data.'
            />
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="px-6 py-24 bg-slate-50">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-4">
            <span className="text-xs text-blue-600 font-semibold uppercase tracking-[0.2em]">FAQ</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 text-center mb-12">
            Questions? Answered.
          </h2>

          <div className="space-y-4">
            <FAQItem
              question="Who is Clarity built for?"
              answer="Clarity is designed for anyone who consumes more than they retain — creators, founders, students, researchers. If you've ever had a great idea and lost it, Clarity is for you."
            />
            <FAQItem
              question="Is my data secure?"
              answer="Yes. Your thoughts are stored securely in your own Supabase database. We never access your data. Your thinking is yours alone."
            />
            <FAQItem
              question="How quickly can I get started?"
              answer="Instantly. Sign up with one click, then type your first thought and the AI starts organizing immediately. You'll see patterns within minutes."
            />
            <FAQItem
              question="What makes Clarity different from notes apps?"
              answer="Clarity's key differentiator is AI-powered organization. Unlike notes apps where you manually sort everything, Clarity automatically categorizes your thoughts, finds connections, and surfaces patterns you'd never see on your own."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 leading-tight mb-4">
            We believe that AI-powered thinking
            <span className="text-blue-600"> should be seamless, memorable,</span>
            <br />
            <span className="text-blue-600">and built for long-term clarity.</span>
          </h2>
          <p className="text-lg text-slate-500 mb-8 max-w-xl mx-auto">
            AI that remembers, ideas that stay.
          </p>
          
          <Show when="signed-in">
            <Link href="/app">
              <Button size="lg" className="text-base px-10 rounded-full h-12 bg-blue-600 text-white hover:bg-blue-700">
                Go to Dashboard
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </Show>
          <Show when="signed-out">
            <SignInButton mode="modal" forceRedirectUrl="/app">
              <Button size="lg" className="text-base px-10 rounded-full h-12 bg-blue-600 text-white hover:bg-blue-700">
                Open Clarity
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </SignInButton>
          </Show>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-12 border-t border-slate-100">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start justify-between gap-8">
            <div>
              <span className="font-bold text-slate-900 text-2xl md:text-3xl">clarity</span>
              <p className="text-sm text-slate-400 mt-2">AI that remembers, ideas that stay.</p>
            </div>
            <div className="flex gap-12">
              <div>
                <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-3">Navigate</h4>
                <div className="space-y-2">
                  <a href="#features" className="block text-sm text-slate-500 hover:text-slate-900 transition-colors">Features</a>
                  <a href="#how-it-works" className="block text-sm text-slate-500 hover:text-slate-900 transition-colors">How it works</a>
                  <a href="#faq" className="block text-sm text-slate-500 hover:text-slate-900 transition-colors">FAQ</a>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-3">Get started</h4>
                <div className="space-y-2">
                  <Show when="signed-in">
                    <Link href="/app" className="block text-sm text-slate-500 hover:text-slate-900 transition-colors">Go to Dashboard</Link>
                  </Show>
                  <Show when="signed-out">
                    <SignInButton mode="modal" forceRedirectUrl="/app">
                      <span className="block text-sm text-slate-500 hover:text-slate-900 transition-colors cursor-pointer">Open Clarity</span>
                    </SignInButton>
                  </Show>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-12 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="text-xs text-slate-400">© 2025 Clarity. All rights reserved.</span>
            <span className="text-xs text-slate-400">Your mind, organized.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

function ViewCard({ icon: Icon, title, description }: { 
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}) {
  return (
    <div className="group bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-lg hover:border-blue-200 transition-all duration-300">
      <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-5">
        <Icon className="w-6 h-6 text-blue-600" />
      </div>
      <h3 className="text-xl font-semibold text-slate-900 mb-3">{title}</h3>
      <p className="text-slate-500 leading-relaxed">{description}</p>
    </div>
  )
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all duration-300">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-6 text-left"
      >
        <span className="font-semibold text-slate-900 pr-4">{question}</span>
        <ChevronDown className={`w-5 h-5 text-slate-400 flex-shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-48 pb-6' : 'max-h-0'}`}>
        <p className="px-6 text-slate-500 leading-relaxed">{answer}</p>
      </div>
    </div>
  )
}
