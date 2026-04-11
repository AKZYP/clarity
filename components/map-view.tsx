'use client'

import { useThoughts } from '@/lib/thoughts-context'
import { useMemo, useState, useCallback } from 'react'
import type { Thought, Topic } from '@/lib/types'
import dynamic from 'next/dynamic'

// Dynamic import for react-force-graph to avoid SSR issues
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false })

const SOFT_BLUE_COLORS = [
  '#60a5fa', // blue-400
  '#3b82f6', // blue-500
  '#2563eb', // blue-600
  '#93c5fd', // blue-300
  '#bfdbfe', // blue-200
  '#1e40af', // blue-800
]

const TOPIC_COLORS: Record<string, string> = {}

interface GraphNode {
  id: string
  name: string
  val: number
  color: string
  type: 'thought' | 'topic'
  data: Thought | Topic
  parentId?: string | null
  depth?: number
  fx?: number
  fy?: number
  x?: number
  y?: number
  vx?: number
  vy?: number
}

interface GraphLink {
  source: string
  target: string
  color: string
  width: number
  type: 'parent' | 'related'
}

export function MapView() {
  const { thoughts, topics, connections, getThoughtsByTopic, getThoughtChildren, getRelatedThoughts } = useThoughts()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  // Get color for topic
  const getTopicColor = useCallback((topicName: string, index: number) => {
    if (!TOPIC_COLORS[topicName]) {
      TOPIC_COLORS[topicName] = SOFT_BLUE_COLORS[index % SOFT_BLUE_COLORS.length]
    }
    return TOPIC_COLORS[topicName]
  }, [])

  // Build graph data - topics as parent nodes with thoughts attached
  const graphData = useMemo(() => {
    const nodes: GraphNode[] = []
    const links: GraphLink[] = []
    
    // Create topic nodes (larger) - will use radial force for circular layout
    topics.forEach((topic, i) => {
      const count = getThoughtsByTopic(topic.name).length
      
      nodes.push({
        id: topic.id,
        name: topic.name,
        val: Math.max(35, Math.min(75, 35 + count * 2)),
        color: getTopicColor(topic.name, i),
        type: 'topic',
        data: topic,
        // No fx/fy - use radial force for circular arrangement
      })
    })
    
    // Create thought nodes - with initial orbital positions around their topic
    const thoughtsByTopic: Record<string, number> = {}
    thoughts.forEach((thought) => {
      const topicIndex = topics.findIndex(t => t.name === thought.topic)
      const topicColor = getTopicColor(thought.topic, topicIndex)
      const topic = topics.find(t => t.name === thought.topic)
      
      // Track count per topic for orbital positioning
      const topicKey = thought.topic
      thoughtsByTopic[topicKey] = (thoughtsByTopic[topicKey] || 0) + 1
      const thoughtIndexInTopic = thoughtsByTopic[topicKey] - 1
      
      // Calculate orbital position around the topic's position in circle
      const topicAngle = (topicIndex / Math.max(topics.length, 1)) * Math.PI * 2
      const topicRadius = Math.max(250, topics.length * 40)
      const topicX = Math.cos(topicAngle) * topicRadius
      const topicY = Math.sin(topicAngle) * topicRadius
      
      // Orbital offset from topic center
      const orbitAngle = (thoughtIndexInTopic % 12) * (Math.PI * 2 / 12) + (Math.random() * 0.5)
      const orbitRadius = 80 + (thought.depth || 0) * 25 + Math.random() * 40
      
      nodes.push({
        id: thought.id,
        name: thought.content.slice(0, 50) + (thought.content.length > 50 ? '...' : ''),
        val: Math.max(8, Math.min(16, 8 + thought.content.length / 30)),
        color: topicColor,
        type: 'thought',
        data: thought,
        parentId: thought.parentId,
        depth: thought.depth || 0,
        // Initial orbital position around topic - will float freely via physics
        x: topicX + Math.cos(orbitAngle) * orbitRadius,
        y: topicY + Math.sin(orbitAngle) * orbitRadius,
      })
      
      // Link thought to its topic (strong pull)
      if (topic) {
        links.push({
          source: topic.id,
          target: thought.id,
          color: topicColor + '40',
          width: 1,
          type: 'parent'
        })
      }
      
      // Link thought to its parent thought (if exists)
      if (thought.parentId && thoughts.find(t => t.id === thought.parentId)) {
        links.push({
          source: thought.parentId,
          target: thought.id,
          color: '#3b82f6',
          width: 2,
          type: 'parent'
        })
      }
    })
    
    // Add cross-topic connections for related thoughts
    connections.forEach(conn => {
      const sourceThought = thoughts.find(t => t.id === conn.sourceId)
      const targetThought = thoughts.find(t => t.id === conn.targetId)
      
      // Only add if both thoughts exist and are in different topics
      if (sourceThought && targetThought && sourceThought.topic !== targetThought.topic) {
        links.push({
          source: conn.sourceId,
          target: conn.targetId,
          color: '#f59e0b', // Amber color for cross-topic connections
          width: 1.5,
          type: 'related'
        })
      }
    })
    
    return { nodes, links }
  }, [thoughts, topics, connections, getThoughtsByTopic, getTopicColor])

  // Custom node canvas drawing - clean visual, text only on select/hover
  const nodeCanvasObject = useCallback((node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
    // Skip if node position not initialized yet
    if (!Number.isFinite(node.x) || !Number.isFinite(node.y)) return
    
    const isSelected = selectedId === node.id
    const isHovered = hoveredId === node.id
    const isTopic = node.type === 'topic'
    const size = node.val * (isSelected ? 1.3 : isHovered ? 1.15 : 1)
    
    // Glow effect for selected/hovered
    if (isSelected || isHovered) {
      ctx.shadowColor = node.color
      ctx.shadowBlur = 30 / globalScale
      ctx.shadowOffsetX = 0
      ctx.shadowOffsetY = 0
    }
    
    if (isTopic) {
      // Topic nodes - gradient filled circles
      const gradient = ctx.createRadialGradient(
        node.x - size * 0.3, node.y - size * 0.3, 0,
        node.x, node.y, size
      )
      gradient.addColorStop(0, node.color)
      gradient.addColorStop(1, node.color + '80')
      
      ctx.beginPath()
      ctx.arc(node.x, node.y, size, 0, Math.PI * 2)
      ctx.fillStyle = gradient
      ctx.globalAlpha = isSelected ? 1 : 0.85
      ctx.fill()
      ctx.globalAlpha = 1
      
      // Reset shadow
      ctx.shadowBlur = 0
      
      // Border
      ctx.beginPath()
      ctx.arc(node.x, node.y, size, 0, Math.PI * 2)
      ctx.strokeStyle = isSelected ? '#ffffff' : node.color
      ctx.lineWidth = isSelected ? 3 / globalScale : 1.5 / globalScale
      ctx.stroke()
      
      // ONLY show topic name when selected or hovered
      if (isSelected || isHovered) {
        const fontSize = 14 / globalScale
        ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(node.name, node.x, node.y)
      }
    } else {
      // Thought nodes - clean dots with depth-based sizing
      const depth = node.depth || 0
      const baseSize = size + depth * 1.5
      
      // Outer glow ring for selected
      if (isSelected) {
        ctx.beginPath()
        ctx.arc(node.x, node.y, baseSize + 4, 0, Math.PI * 2)
        ctx.fillStyle = node.color + '30'
        ctx.fill()
      }
      
      // Main dot
      ctx.beginPath()
      ctx.arc(node.x, node.y, baseSize, 0, Math.PI * 2)
      ctx.fillStyle = node.color
      ctx.globalAlpha = isSelected ? 0.9 : isHovered ? 0.75 : 0.5
      ctx.fill()
      ctx.globalAlpha = 1
      
      // Inner highlight
      ctx.beginPath()
      ctx.arc(node.x - baseSize * 0.3, node.y - baseSize * 0.3, baseSize * 0.25, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.globalAlpha = 0.4
      ctx.fill()
      ctx.globalAlpha = 1
      
      // White border
      ctx.shadowBlur = 0
      ctx.beginPath()
      ctx.arc(node.x, node.y, baseSize, 0, Math.PI * 2)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = isSelected ? 2 / globalScale : 1 / globalScale
      ctx.stroke()
      
      // Show thought text only when zoomed in enough OR selected/hovered
      if (globalScale > 2.5 || isSelected) {
        const fontSize = 11 / globalScale
        ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`
        ctx.fillStyle = '#0f172a'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        
        // Background for text readability
        const textWidth = ctx.measureText(node.name).width + 10 / globalScale
        const textHeight = fontSize + 6 / globalScale
        ctx.fillStyle = '#ffffff'
        ctx.globalAlpha = 0.9
        ctx.beginPath()
        ctx.roundRect(
          node.x - textWidth / 2, 
          node.y + baseSize + 4 / globalScale,
          textWidth,
          textHeight,
          4 / globalScale
        )
        ctx.fill()
        ctx.globalAlpha = 1
        
        // Text
        ctx.fillStyle = '#0f172a'
        ctx.fillText(node.name, node.x, node.y + baseSize + 7 / globalScale)
      }
    }
  }, [selectedId, hoveredId])

  const handleNodeClick = useCallback((node: any) => {
    setSelectedId(selectedId === node.id ? null : node.id)
  }, [selectedId])

  const handleNodeHover = useCallback((node: any) => {
    setHoveredId(node ? node.id : null)
  }, [])

  const selectedNode = useMemo(() => {
    return graphData.nodes.find((n: GraphNode) => n.id === selectedId)
  }, [graphData.nodes, selectedId])

  if (thoughts.length === 0 && topics.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
            <div className="w-8 h-8 rounded-full bg-blue-200" />
          </div>
          <p className="text-foreground/60 text-lg mb-2">Your map is empty</p>
          <p className="text-muted-foreground/50 text-sm">Go to Dump and add your first thought</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full h-full bg-white">
      {/* Force Graph */}
      <ForceGraph2D
        graphData={graphData}
        nodeCanvasObject={nodeCanvasObject}
        nodePointerAreaPaint={(node: any, color: string, ctx: CanvasRenderingContext2D) => {
          ctx.fillStyle = color
          const size = (node.val || 10) * 2
          ctx.beginPath()
          ctx.arc(node.x, node.y, size, 0, Math.PI * 2)
          ctx.fill()
        }}
        onNodeClick={handleNodeClick}
        onNodeHover={handleNodeHover}
        backgroundColor="#ffffff"
        linkColor={(link: any) => link.color}
        linkWidth={(link: any) => link.width}
        linkDirectionalArrowLength={0}
        linkDirectionalArrowRelPos={1}
        linkDirectionalArrowColor={() => '#3b82f6'}
        linkLineDash={(link: any) => link.type === 'related' ? [5, 5] : []}
        warmupTicks={150}
        cooldownTicks={30}
        d3VelocityDecay={0.12}
        d3AlphaMin={0.001}
        enableZoomInteraction={true}
        enablePanInteraction={true}
        minZoom={0.1}
        maxZoom={5}
      />

      {/* Info panel */}
      {selectedNode && (
        <div className="absolute right-6 top-6 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-5 z-10">
          {selectedNode.type === 'thought' ? (
            <>
              <div className="flex items-center gap-3 mb-3">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: selectedNode.color }}
                />
                <span className="text-xs text-slate-500 uppercase tracking-wide">Idea</span>
              </div>
              <p className="text-sm text-slate-900 mb-3 leading-relaxed">{(selectedNode.data as Thought).content}</p>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">
                  {(selectedNode.data as Thought).topic}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-4">
                <div 
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: selectedNode.color }}
                />
                <h3 className="font-semibold text-lg text-foreground">{(selectedNode.data as Topic).name}</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                {getThoughtsByTopic((selectedNode.data as Topic).name).length} idea{getThoughtsByTopic((selectedNode.data as Topic).name).length !== 1 ? 's' : ''} attached
              </p>
            </>
          )}
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-6 left-6 bg-white/80 backdrop-blur-sm border border-slate-200 rounded-xl px-4 py-3">
        <p className="text-xs text-muted-foreground">
          <span className="inline-block w-3 h-3 rounded-full bg-blue-400 mr-1"></span>
          Topics (larger) with attached ideas (smaller)
        </p>
        <p className="text-xs text-muted-foreground mt-2">Click a node to see details</p>
      </div>
    </div>
  )
}
