'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { SignInButton, Show } from '@clerk/nextjs'
import { ArrowRight, Circle, Sparkles, Map, Brain, MessageSquare } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100 animate-fade-in">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-semibold text-xl tracking-tight text-slate-900 hover:opacity-80 transition-opacity">
            clarity
          </Link>
          <div className="flex items-center gap-4">
            <Show when="signed-out">
              <SignInButton mode="modal" forceRedirectUrl="/app">
                <Button size="sm" variant="ghost" className="text-sm font-normal hover:bg-slate-100 transition-colors">
                  Sign in
                </Button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <Link href="/app">
                <Button size="sm" className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-5 transition-all hover:scale-105">
                  Dashboard
                </Button>
              </Link>
            </Show>
            <Show when="signed-out">
              <SignInButton mode="modal" forceRedirectUrl="/app">
                <Button size="sm" className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-5 transition-all hover:scale-105">
                  Get started
                </Button>
              </SignInButton>
            </Show>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-50/30 via-white to-white pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center relative animate-fade-in-up">
          <p className="text-sm text-slate-400 mb-6 tracking-wide uppercase">Your second brain, actually remembered</p>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-semibold tracking-tight leading-[1.08] mb-6">
            AI that remembers
            <br />
            <span className="text-blue-600">everything you think.</span>
          </h1>
          <p className="text-xl text-slate-500 leading-relaxed mb-10 max-w-2xl mx-auto">
            Dump your thoughts. Watch them connect. Discover patterns in your own thinking you never knew existed.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Show when="signed-out">
              <SignInButton mode="modal" forceRedirectUrl="/app">
                <Button size="lg" className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-8 h-12 text-base transition-all hover:scale-105 hover:shadow-lg hover:shadow-blue-200">
                  Start for free
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <Link href="/app">
                <Button size="lg" className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-8 h-12 text-base transition-all hover:scale-105 hover:shadow-lg hover:shadow-blue-200">
                  Open app
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </Show>
          </div>
        </div>
      </section>

      {/* Product Preview */}
      <section className="px-6 pb-24">
        <div className="max-w-5xl mx-auto">
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-8 md:p-12 hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-500">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                <h2 className="text-3xl font-semibold mb-4">One input. Infinite connections.</h2>
                <p className="text-slate-500 mb-8 leading-relaxed text-lg">
                  Type whatever is on your mind. The AI categorizes, connects, and surfaces patterns automatically.
                </p>
                <div className="space-y-4">
                  <Step n={1} text="Dump your thought" />
                  <Step n={2} text="AI finds themes & connections" />
                  <Step n={3} text="Discover patterns over time" />
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-lg shadow-slate-200/50 hover:shadow-xl hover:shadow-slate-200/60 transition-all duration-500 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Circle className="w-2 h-2 fill-blue-400" />
                    <span>just now</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">"The meeting went better than expected. I should follow up on the design feedback before Friday."</p>
                  <div className="flex gap-2 pt-2">
                    <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">work</span>
                    <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">design</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-20 border-t border-slate-100">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            <Feature
              icon={Sparkles}
              title="Automatic themes"
              description="Every thought gets categorized instantly. No folders, no tags, no friction."
              delay="0s"
            />
            <Feature
              icon={Map}
              title="Visual map"
              description="See your mind as floating bubbles. Click any theme to explore deeper."
              delay="0.1s"
            />
            <Feature
              icon={MessageSquare}
              title="Ask anything"
              description="Chat with your own thinking. Get insights from patterns you never noticed."
              delay="0.2s"
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-20 bg-slate-50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-semibold mb-12 text-center">Four ways to explore</h2>
          <div className="space-y-4">
            <ViewCard
              icon={Brain}
              title="Dump"
              desc="A single text box. No organization. Just type and go."
              delay="0s"
            />
            <ViewCard
              icon={Map}
              title="Map"
              desc="See all your themes at once, connected like constellations."
              delay="0.1s"
            />
            <ViewCard
              icon={Sparkles}
              title="Thread"
              desc="Dive into any theme. See thoughts chronologically."
              delay="0.2s"
            />
            <ViewCard
              icon={MessageSquare}
              title="Ask"
              desc="Questions about your own thinking, answered by AI."
              delay="0.3s"
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-white via-blue-50/20 to-white pointer-events-none" />
        <div className="max-w-2xl mx-auto text-center relative">
          <h2 className="text-4xl font-semibold mb-4">Your mind, organized.</h2>
          <p className="text-slate-500 mb-8 text-lg">Stop losing your best ideas.</p>
          <Show when="signed-out">
            <SignInButton mode="modal" forceRedirectUrl="/app">
              <Button size="lg" className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-10 h-12 text-base transition-all hover:scale-105 hover:shadow-lg hover:shadow-blue-200">
                Start for free
              </Button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            <Link href="/app">
              <Button size="lg" className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-10 h-12 text-base transition-all hover:scale-105 hover:shadow-lg hover:shadow-blue-200">
                Open app
              </Button>
            </Link>
          </Show>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 border-t border-slate-100">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <span className="text-sm text-slate-400">clarity</span>
          <span className="text-sm text-slate-400">© 2026</span>
        </div>
      </footer>
    </div>
  )
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <div className="flex items-center gap-3 group">
      <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-semibold group-hover:bg-blue-600 group-hover:text-white transition-all duration-300">
        {n}
      </span>
      <span className="text-sm text-slate-600">{text}</span>
    </div>
  )
}

function Feature({ icon: Icon, title, description, delay }: { icon: React.ComponentType<{ className?: string }>; title: string; description: string; delay: string }) {
  return (
    <div className="group p-6 rounded-2xl hover:bg-slate-50 transition-all duration-300 animate-fade-in-up" style={{ animationDelay: delay }}>
      <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors duration-300">
        <Icon className="w-6 h-6 text-blue-600" />
      </div>
      <h3 className="font-semibold text-lg mb-2 text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{description}</p>
    </div>
  )
}

function ViewCard({ icon: Icon, title, desc, delay }: { icon: React.ComponentType<{ className?: string }>; title: string; desc: string; delay: string }) {
  return (
    <div className="group bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between hover:border-blue-200 hover:shadow-md transition-all duration-300 cursor-pointer animate-fade-in-up" style={{ animationDelay: delay }}>
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors duration-300">
          <Icon className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{desc}</p>
        </div>
      </div>
      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all duration-300" />
    </div>
  )
}
