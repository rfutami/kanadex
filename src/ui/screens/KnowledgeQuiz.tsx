import { useRef, useState } from 'react'
import { CALIBRATION } from '../../engine/calibration'
import { scoreKana } from '../../engine/score'
import { toUnitSpace } from '../../engine/ink'
import type { KanaData, KanaResult } from '../../engine/types'
import { romajiOf } from '../../data/kana'
import type { Settings } from '../../state/settings'
import { WritingCanvas } from '../canvas/WritingCanvas'
import type { WritingCanvasHandle } from '../canvas/WritingCanvas'
import { playSfx } from '../../audio/sfx'

const TOTAL_QUESTIONS = 30
const PASS_SCORE = CALIBRATION.MASTERY_SCORE

interface KnowledgeQuizProps {
  group: KanaData[]
  settings: Settings
  onFinish(): void
}

function pickNextIndex(len: number, prev: number | null): number {
  if (len <= 1) return 0
  if (prev === null) return Math.floor(Math.random() * len)
  const r = Math.floor(Math.random() * (len - 1))
  return r >= prev ? r + 1 : r
}

export function KnowledgeQuiz({ group, settings, onFinish }: KnowledgeQuizProps) {
  const canvasRef = useRef<WritingCanvasHandle>(null)
  const [question, setQuestion] = useState(1)
  const [currentIndex, setCurrentIndex] = useState(() => pickNextIndex(group.length, null))
  const [result, setResult] = useState<KanaResult | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)

  const kana = group[currentIndex] ?? group[0]

  const evaluate = () => {
    const strokes = canvasRef.current?.getStrokes() ?? []
    if (strokes.length === 0) {
      setNotice('Dibuja el kana en el lienzo')
      return
    }
    const res = scoreKana(toUnitSpace(strokes), kana, { severity: settings.severity })
    setResult(res)
    setNotice(null)
    const ok = res.score >= PASS_SCORE
    if (ok) setCorrect((c) => c + 1)
    if (settings.audio) playSfx(ok ? 'correct' : 'wrong')
  }

  const next = () => {
    if (question >= TOTAL_QUESTIONS) {
      setFinished(true)
      return
    }
    setCurrentIndex(pickNextIndex(group.length, currentIndex))
    setQuestion((q) => q + 1)
    setResult(null)
    setNotice(null)
    canvasRef.current?.clear()
  }

  if (finished) {
    return (
      <div className="screen quiz">
        <h2 className="title-leccion screen-title">¡Prueba terminada!</h2>
        <div className="result-panel">
          <div className="score-big">{correct}/{TOTAL_QUESTIONS}</div>
          <p className="pokedex-sub">Aciertos en la prueba de la ruta</p>
          <div className="btn-group">
            <button type="button" className="btn btn-primary" onClick={onFinish}>Volver a Rutas</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="screen quiz">
      <header className="lesson-header">
        <button type="button" className="btn" onClick={onFinish}>← Salir</button>
        <h2 className="title-leccion">Prueba de la ruta</h2>
      </header>

      <div className="quiz-progress">
        <span className="lesson-step">Pregunta {question}/{TOTAL_QUESTIONS}</span>
        <span className="lesson-step">Aciertos: {correct}</span>
      </div>

      <div className="quiz-prompt">
        <span className="quiz-romaji">{romajiOf(kana.id)}</span>
        <span className="pokedex-sub">Dibuja este kana en el lienzo</span>
      </div>

      <WritingCanvas
        ref={canvasRef}
        kana={null}
        mode="free"
        showStrokeOrder={false}
        feedback={result?.strokeResults ?? null}
        onStrokesChange={() => {
          if (result) setResult(null)
          if (notice) setNotice(null)
        }}
      />

      {notice && <div className="feedback">{notice}</div>}

      {!result && (
        <div className="btn-group">
          <button type="button" className="btn btn-primary" onClick={evaluate}>Comprobar</button>
        </div>
      )}

      {result && (
        <div className="result-panel">
          <div className="score-big">{result.score}/100</div>
          <p className="quiz-verdict">
            {result.score >= PASS_SCORE ? '¡Correcto! 🎉' : `Casi… era ${kana.id} (${romajiOf(kana.id)})`}
          </p>
          <div className="btn-group">
            <button type="button" className="btn btn-danger" onClick={next}>
              {question >= TOTAL_QUESTIONS ? 'Ver resultado' : 'Siguiente →'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
