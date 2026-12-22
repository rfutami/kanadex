import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react'
import type { PointerEvent } from 'react'
import { CALIBRATION } from '../../engine/calibration'
import type { KanaData, Point, Stroke, StrokeResult } from '../../engine/types'

export interface WritingCanvasHandle {
  clear(): void
  undo(): void
  getStrokes(): Stroke[]
}

interface WritingCanvasProps {
  kana: KanaData | null
  mode: 'guided' | 'free'
  showStrokeOrder: boolean
  feedback?: StrokeResult[] | null
  onStrokesChange?(strokes: Stroke[]): void
}

const SIZE = CALIBRATION.CANVAS_SIZE

function toLocal(e: PointerEvent<HTMLCanvasElement>): Point {
  const rect = e.currentTarget.getBoundingClientRect()
  const w = rect.width || SIZE
  const h = rect.height || SIZE
  return {
    x: ((e.clientX - rect.left) / w) * SIZE,
    y: ((e.clientY - rect.top) / h) * SIZE,
  }
}

function strokeColor(r: StrokeResult): string {
  if (r.overall >= 70) return '#2b8a3e'
  if (r.overall >= 40) return '#f08c00'
  return '#e03131'
}

function drawPath(ctx: CanvasRenderingContext2D, points: Point[]): void {
  ctx.beginPath()
  points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  })
}

export const WritingCanvas = forwardRef<WritingCanvasHandle, WritingCanvasProps>(
  function WritingCanvas({ kana, mode, showStrokeOrder, feedback, onStrokesChange }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const strokesRef = useRef<Stroke[]>([])
    const currentRef = useRef<Stroke | null>(null)
    const activePointerRef = useRef<number | null>(null)

    const redraw = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const dpr = window.devicePixelRatio || 1
      const px = Math.round(SIZE * dpr)
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px
        canvas.height = px
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, SIZE, SIZE)

      if (kana && mode === 'guided') {
        for (const s of kana.strokes) {
          drawPath(ctx, s.points.map((p) => ({ x: p.x * SIZE, y: p.y * SIZE })))
          ctx.strokeStyle = '#e9ecef'
          ctx.lineWidth = 10
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.stroke()
          if (showStrokeOrder && s.points.length > 0) {
            const start = s.points[0]
            ctx.fillStyle = '#f08c00'
            ctx.font = 'bold 16px system-ui'
            ctx.fillText(String(s.number), start.x * SIZE + 4, start.y * SIZE + 16)
          }
        }
      }

      strokesRef.current.forEach((stroke, i) => {
        drawPath(ctx, stroke)
        ctx.strokeStyle = feedback?.[i] ? strokeColor(feedback[i]) : '#212529'
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke()
      })

      if (currentRef.current && currentRef.current.length > 0) {
        drawPath(ctx, currentRef.current)
        ctx.strokeStyle = '#212529'
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke()
      }
    }, [kana, mode, showStrokeOrder, feedback])

    useEffect(() => {
      redraw()
    }, [redraw])

    useImperativeHandle(ref, () => ({
      clear() {
        strokesRef.current = []
        currentRef.current = null
        activePointerRef.current = null
        onStrokesChange?.([])
        redraw()
      },
      undo() {
        strokesRef.current.pop()
        onStrokesChange?.(strokesRef.current.slice())
        redraw()
      },
      getStrokes() {
        return strokesRef.current.slice()
      },
    }))

    const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
      if (currentRef.current !== null || activePointerRef.current !== null) return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      e.currentTarget.setPointerCapture?.(e.pointerId)
      activePointerRef.current = e.pointerId
      currentRef.current = [toLocal(e)]
      redraw()
    }

    const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
      if (currentRef.current === null || e.pointerId !== activePointerRef.current) return
      currentRef.current.push(toLocal(e))
      redraw()
    }

    const onPointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
      if (currentRef.current === null || e.pointerId !== activePointerRef.current) return
      if (currentRef.current.length > 1) {
        strokesRef.current.push(currentRef.current)
        onStrokesChange?.(strokesRef.current.slice())
      }
      currentRef.current = null
      activePointerRef.current = null
      redraw()
    }

    const onPointerCancel = (e: PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerId !== activePointerRef.current) return
      currentRef.current = null
      activePointerRef.current = null
      redraw()
    }

    return (
      <div className="canvas-wrap">
        <canvas
          ref={canvasRef}
          className="writing-canvas"
          role="img"
          aria-label="lienzo de escritura"
          style={{ touchAction: 'none' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        />
      </div>
    )
  },
)
