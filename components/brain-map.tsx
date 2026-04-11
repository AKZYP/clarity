'use client'

import { useThoughts } from '@/lib/thoughts-context'
import { useEffect, useRef, useState, useCallback } from 'react'
import type { Thought, Topic } from '@/lib/types'

interface BubbleNode {
  id: string
  type: 'topic' | 'thought'
  label: string
  x: number
  y: number
  targetX: number
  targetY: number
  vx: number
  vy: number
  radius: number
  color: string
  parentId?: string
  thought?: Thought
  topic?: Topic
}

interface Props {
  onTopicSelect: (topic: Topic | null) => void
  selectedTopic: Topic | null
  highlightThoughtId?: string | null
  onEnterFocus?: (topic: Topic) => void
}

const TOPIC_COLORS = [
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#22c55e', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#06b6d4', // cyan
  '#ec4899', // pink
  '#14b8a6', // teal
]

export function BrainMap({ onTopicSelect, selectedTopic, highlightThoughtId, onEnterFocus }: Props) {
  const { thoughts, topics, getThoughtsByTopic, deleteThought } = useThoughts()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nodesRef = useRef<BubbleNode[]>([])
  const animationRef = useRef<number>(0)
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })
  const [hoveredNode, setHoveredNode] = useState<BubbleNode | null>(null)
  const [draggingNode, setDraggingNode] = useState<BubbleNode | null>(null)
  const mouseRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const centerX = dimensions.width / 2
    const centerY = dimensions.height / 2
    const newNodes: BubbleNode[] = []

    topics.forEach((topic, i) => {
      const angle = (i / Math.max(topics.length, 1)) * Math.PI * 2 - Math.PI / 2
      const distance = Math.min(dimensions.width, dimensions.height) * 0.22
      const x = centerX + Math.cos(angle) * distance
      const y = centerY + Math.sin(angle) * distance
      
      const existing = nodesRef.current.find(n => n.id === `topic-${topic.id}`)
      const color = TOPIC_COLORS[i % TOPIC_COLORS.length]
      
      newNodes.push({
        id: `topic-${topic.id}`,
        type: 'topic',
        label: topic.name,
        x: existing?.x ?? x,
        y: existing?.y ?? y,
        targetX: x,
        targetY: y,
        vx: existing?.vx ?? 0,
        vy: existing?.vy ?? 0,
        radius: Math.min(55, 28 + topic.thoughtCount * 4),
        color,
        topic: { ...topic, color },
      })

      const topicThoughts = getThoughtsByTopic(topic.name)
      topicThoughts.forEach((thought, j) => {
        const thoughtAngle = angle + ((j - topicThoughts.length / 2) * 0.35)
        const thoughtDistance = distance + 70 + (j % 3) * 25
        const tx = centerX + Math.cos(thoughtAngle) * thoughtDistance
        const ty = centerY + Math.sin(thoughtAngle) * thoughtDistance
        
        const existingThought = nodesRef.current.find(n => n.id === `thought-${thought.id}`)
        
        newNodes.push({
          id: `thought-${thought.id}`,
          type: 'thought',
          label: thought.content.slice(0, 40) + (thought.content.length > 40 ? '...' : ''),
          x: existingThought?.x ?? tx,
          y: existingThought?.y ?? ty,
          targetX: tx,
          targetY: ty,
          vx: existingThought?.vx ?? 0,
          vy: existingThought?.vy ?? 0,
          radius: 6,
          color,
          parentId: `topic-${topic.id}`,
          thought,
        })
      })
    })

    nodesRef.current = newNodes
  }, [topics, thoughts, dimensions, getThoughtsByTopic])

  useEffect(() => {
    const handleResize = () => {
      const container = canvasRef.current?.parentElement
      if (container) {
        setDimensions({
          width: container.clientWidth,
          height: container.clientHeight,
        })
      }
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = dimensions.width * dpr
    canvas.height = dimensions.height * dpr
    ctx.scale(dpr, dpr)

    const animate = () => {
      ctx.fillStyle = '#fafaf9'
      ctx.fillRect(0, 0, dimensions.width, dimensions.height)

      const nodes = nodesRef.current

      nodes.forEach(node => {
        if (draggingNode?.id === node.id) {
          node.x = mouseRef.current.x
          node.y = mouseRef.current.y
          node.vx = 0
          node.vy = 0
          return
        }

        node.vx += (Math.random() - 0.5) * 0.08
        node.vy += (Math.random() - 0.5) * 0.08
        node.vx += (node.targetX - node.x) * 0.008
        node.vy += (node.targetY - node.y) * 0.008
        node.vx *= 0.96
        node.vy *= 0.96
        node.x += node.vx
        node.y += node.vy

        const margin = node.radius + 15
        if (node.x < margin) node.x = margin
        if (node.x > dimensions.width - margin) node.x = dimensions.width - margin
        if (node.y < margin) node.y = margin
        if (node.y > dimensions.height - margin) node.y = dimensions.height - margin
      })

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i]
          const b = nodes[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dist = Math.sqrt(dx * dx + dy * dy)
          const minDist = a.radius + b.radius + 15

          if (dist < minDist && dist > 0) {
            const force = (minDist - dist) / dist * 0.25
            const fx = dx * force
            const fy = dy * force
            a.vx -= fx
            a.vy -= fy
            b.vx += fx
            b.vy += fy
          }
        }
      }

      // Draw connections
      nodes.filter(n => n.type === 'thought').forEach(thought => {
        const parent = nodes.find(n => n.id === thought.parentId)
        if (parent) {
          const isHighlighted = thought.thought?.id === highlightThoughtId
          ctx.strokeStyle = isHighlighted ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 255, 255, 0.08)'
          ctx.lineWidth = isHighlighted ? 1.5 : 1
          ctx.beginPath()
          ctx.moveTo(thought.x, thought.y)
          ctx.lineTo(parent.x, parent.y)
          ctx.stroke()
        }
      })

      // Draw nodes
      nodes.forEach(node => {
        const isHovered = hoveredNode?.id === node.id
        const isSelected = selectedTopic?.id === node.topic?.id
        const isHighlighted = node.thought?.id === highlightThoughtId

        if (node.type === 'topic') {
          // Glow effect for selected
          if (isSelected) {
            ctx.shadowColor = node.color
            ctx.shadowBlur = 20
          }
          
          ctx.beginPath()
          ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2)
          ctx.fillStyle = isHovered || isSelected 
            ? node.color 
            : hexToRgba(node.color, 0.8)
          ctx.fill()
          
          ctx.shadowBlur = 0

          if (isSelected) {
            ctx.strokeStyle = '#ffffff'
            ctx.lineWidth = 2
            ctx.stroke()
          }

          ctx.fillStyle = '#ffffff'
          ctx.font = '600 13px system-ui, -apple-system, sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          
          const displayLabel = node.label.length > 10 ? node.label.slice(0, 9) + '...' : node.label
          ctx.fillText(displayLabel, node.x, node.y - 2)
          
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
          ctx.font = '500 11px system-ui, -apple-system, sans-serif'
          ctx.fillText(`${node.topic?.thoughtCount || 0}`, node.x, node.y + 12)
        } else {
          const radius = isHovered || isHighlighted ? 10 : node.radius
          
          if (isHighlighted) {
            ctx.shadowColor = node.color
            ctx.shadowBlur = 12
          }
          
          ctx.beginPath()
          ctx.arc(node.x, node.y, radius, 0, Math.PI * 2)
          ctx.fillStyle = isHovered || isHighlighted
            ? node.color
            : hexToRgba(node.color, 0.6)
          ctx.fill()
          
          ctx.shadowBlur = 0

          if (isHighlighted) {
            ctx.strokeStyle = '#ffffff'
            ctx.lineWidth = 1.5
            ctx.stroke()
          }
        }
      })

      animationRef.current = requestAnimationFrame(animate)
    }

    animate()
    return () => cancelAnimationFrame(animationRef.current)
  }, [dimensions, hoveredNode, draggingNode, selectedTopic, highlightThoughtId])

  const getNodeAtPosition = useCallback((x: number, y: number) => {
    const nodes = nodesRef.current
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i]
      const dx = node.x - x
      const dy = node.y - y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < node.radius + 5) {
        return node
      }
    }
    return null
  }, [])

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    mouseRef.current = { x, y }

    if (draggingNode) return

    const node = getNodeAtPosition(x, y)
    setHoveredNode(node)
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const node = getNodeAtPosition(x, y)
    if (node) {
      setDraggingNode(node)
    }
  }

  const handleMouseUp = () => {
    if (draggingNode) {
      const node = draggingNode
      setDraggingNode(null)
      
      if (node.type === 'topic') {
        onTopicSelect(selectedTopic?.id === node.topic?.id ? null : node.topic || null)
      }
    }
  }

  const handleMouseLeave = () => {
    setHoveredNode(null)
    setDraggingNode(null)
  }

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const node = getNodeAtPosition(x, y)
    if (node?.type === 'thought' && node.thought) {
      if (confirm('Delete this thought?')) {
        deleteThought(node.thought.id)
      }
    }
  }

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        style={{ width: dimensions.width, height: dimensions.height }}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onDoubleClick={handleDoubleClick}
        className={draggingNode ? 'cursor-grabbing' : hoveredNode ? 'cursor-pointer' : 'cursor-default'}
      />
      
      {/* Tooltip */}
      {hoveredNode?.type === 'thought' && hoveredNode.thought && !draggingNode && (
        <div 
          className="absolute pointer-events-none bg-card border border-border px-3 py-2 rounded-lg shadow-xl max-w-xs z-10"
          style={{
            left: Math.min(hoveredNode.x + 15, dimensions.width - 220),
            top: Math.min(hoveredNode.y + 15, dimensions.height - 80),
          }}
        >
          <p className="text-sm text-foreground leading-relaxed">{hoveredNode.thought.content}</p>
          <p className="text-xs text-muted-foreground mt-1.5">
            {new Date(hoveredNode.thought.createdAt).toLocaleDateString(undefined, { 
              month: 'short', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>
      )}

      {/* Empty state */}
      {topics.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center px-4">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-secondary flex items-center justify-center">
              <svg className="w-6 h-6 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <p className="text-foreground font-medium mb-1">Your mind map is empty</p>
            <p className="text-muted-foreground text-sm">Type a thought above to get started</p>
          </div>
        </div>
      )}
      
      {/* Instructions */}
      {topics.length > 0 && (
        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-center">
          <div className="text-xs text-muted-foreground bg-card/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-border">
            Click topic to expand / Double-click thought to delete / Drag to rearrange
          </div>
        </div>
      )}
    </div>
  )
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
