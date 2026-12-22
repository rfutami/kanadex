import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react'
import type { PointerEvent } from 'react'
import { CALIBRATION } from '../../engine/calibration'
import type { KanaData, Stroke, StrokeResult } from '../../engine/types'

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

function toLocal(e: PointerEvent<HTMLCanvasElement>): { x: number; y: number } {
  const rect = e.currentTarget.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.left) / rect.width) * SIZE,
    y: ((e.clientY - rect.top) / rect.height) * SIZE,
  }
}

function strokeColor(r: StrokeResult): string {
  if (r.overall >= 70) return '#2b8a3e'
  if (r.overall >= 40) return '#f08c00'
  return '#e03131'
}

export const WritingCanvas = forwardRef<WritingCanvasHandle, WritingCanvasProps>(
  function WritingCanvas({ kana, mode, showStrokeOrder, feedback, onStrokesChange }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const strokesRef = useRef<Stroke[]>([])
    const currentRef = useRef<Stroke | null>(null)

    const redraw = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const dpr = window.devicePixelRatio || 1
      if (canvas.width !== SIZE * dpr) {
        canvas.width = SIZE * dpr
        canvas.height = SIZE * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, SIZE, SIZE)

      if (kana && mode === 'guided') {
        for (const s of kana.strokes) {
          ctx.beginPath()
          s.points.forEach((p, i) => {
            const x = p.x * SIZE
            const y = p.y * SIZE
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          })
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
        ctx.beginPath()
        stroke.forEach((p, j) => {
          if (j === 0) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
        })
        ctx.strokeStyle = feedback?.[i] ? strokeColor(feedback[i]) : '#212529'
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke()
      })

      if (currentRef.current && currentRef.current.length > 0) {
        ctx.beginPath()
        currentRef.current.forEach((p, j) => {
          if (j === 0) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
        })
        ctx.strokeStyle = '#212529'
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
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
        onStrokesChange?.([])
        redraw()
      },
      undo() {
        strokesRef.current.pop()
        onStrokesChange?.(strokesRef.current.slice())
        redraw()
      },
      getStrokes() {
        return strokesRef.current
      },
    }))

    const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
      if (currentRef.current) return
      e.currentTarget.setPointerCapture?.(e.pointerId)
      currentRef.current = [toLocal(e)]
      redraw()
    }

    const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
      if (!currentRef.current) return
      currentRef.current.push(toLocal(e))
      redraw()
    }

    const onPointerUp = () => {
      if (!currentRef.current) return
      if (currentRef.current.length > 1) {
        strokesRef.current.push(currentRef.current)
        onStrokesChange?.(strokesRef.current.slice())
      }
      currentRef.current = null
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
          onPointerCancel={onPointerUp}
        />
      </div>
    )
  },
)
