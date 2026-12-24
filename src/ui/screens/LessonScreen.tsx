import { useEffect, useRef, useState } from 'react'
import { CALIBRATION } from '../../engine/calibration'
import { scoreKana } from '../../engine/score'
import { toUnitSpace } from '../../engine/ink'
import { scoreShape, scoreDirection, scorePosition, buildStrokeResult } from '../../engine/match'
import type { KanaResult, Stroke, StrokeResult } from '../../engine/types'
import { WritingCanvas } from '../canvas/WritingCanvas'
import type { WritingCanvasHandle } from '../canvas/WritingCanvas'
import { loadProgress, saveProgress, loadPokedex, savePokedex } from '../../state/db'
import { recordAttempt, isMastered, masteredKanaIds } from '../../state/progress'
import { romajiOf, normalizeNameToBaseKana, toKatakana } from '../../data/kana'
import { isPokemonCaught, kanaToPokemonMap } from '../../data/derive'
import { POKEMON, byId } from '../../data/pokemon'
import type { PokemonData } from '../../data/pokemon'
import { Sprite } from '../Sprite'
import { KnowledgeQuiz } from './KnowledgeQuiz'
import type { LessonTarget } from '../types'
import type { Settings } from '../../state/settings'
import { speak, ttsAvailable } from '../../audio/tts'
import { playSfx } from '../../audio/sfx'

interface LessonScreenProps {
  target: LessonTarget
  settings: Settings
  onClose(): void
  onCaught(list: PokemonData[]): void
}

type Mode = 'guided' | 'free'

const KANA_MAP = kanaToPokemonMap(POKEMON)

export function LessonScreen({ target, settings, onClose, onCaught }: LessonScreenProps) {
  const { pokemon: targetPokemon } = target
  const queue = target.kanaQueue ?? [target.kana]
  const [step, setStep] = useState(0)
  const kana = queue[step] ?? target.kana
  const isNamePractice = Boolean(target.practiceName)
  const isRouteQueue = Boolean(target.kanaQueue) && !isNamePractice
  const objectiveId = isRouteQueue ? KANA_MAP.get(toKatakana(kana.id))?.[0] : undefined
  const pokemon = isRouteQueue
    ? (objectiveId !== undefined ? byId(objectiveId) : undefined)
    : targetPokemon
  const canvasRef = useRef<WritingCanvasHandle>(null)
  const skipEvalRef = useRef(false)
  const busyRef = useRef(false)
  const [mode, setMode] = useState<Mode>('guided')
  const [phase, setPhase] = useState<'lesson' | 'quiz'>('lesson')
  const [pendingCaught, setPendingCaught] = useState<PokemonData[]>([])
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [feedback, setFeedback] = useState<StrokeResult[] | null>(null)
  const [result, setResult] = useState<KanaResult | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [ttsState, setTtsState] = useState<'checking' | 'ok' | 'unavailable'>('checking')

  useEffect(() => {
    if (!settings.audio) return
    let cancelled = false
    void ttsAvailable().then((ok) => {
      if (!cancelled) setTtsState(ok ? 'ok' : 'unavailable')
    })
    return () => {
      cancelled = true
    }
  }, [settings.audio])
  const retryTts = () => {
    if (!settings.audio || ttsState !== 'unavailable') return
    void ttsAvailable().then((ok) => setTtsState(ok ? 'ok' : 'unavailable'))
  }
  const [busy, setBusy] = useState(false)

  const reset = () => {
    setStrokes([])
    setFeedback(null)
    setResult(null)
    setMessage(null)
    canvasRef.current?.clear()
  }

  const changeMode = (m: Mode) => {
    setMode(m)
    reset()
  }

  const onStrokesChange = (next: Stroke[]) => {
    setStrokes(next)
    if (mode !== 'guided' || result || skipEvalRef.current) {
      if (mode === 'free' && result) {
        setResult(null)
        setFeedback(null)
      }
      return
    }
    const i = next.length - 1
    if (i < 0) {
      setFeedback(null)
      setMessage(null)
      return
    }
    if (i >= kana.strokes.length) {
      setMessage('Ya tienes todos los trazos — pulsa Completar')
      skipEvalRef.current = true
      canvasRef.current?.undo()
      skipEvalRef.current = false
      return
    }
    const refStroke = kana.strokes[i]
    const prepared = toUnitSpace([next[i]])[0]
    const shape = scoreShape(prepared, refStroke.points)
    const direction = scoreDirection(prepared, refStroke.points)
    const position = scorePosition(prepared, refStroke.points)
    const strokeResult = buildStrokeResult(i, i, shape, direction, position)
    if (shape >= CALIBRATION.GUIDED_STROKE_PASS && direction >= CALIBRATION.GUIDED_STROKE_PASS) {
      if (settings.audio) playSfx('correct')
      setFeedback((prev) => [...(prev ?? []).slice(0, i), strokeResult])
      setMessage(i + 1 < kana.strokes.length ? `Trazo ${i + 1} correcto — sigue con el ${i + 2}` : '¡Todos los trazos hechos!')
    } else {
      if (settings.audio) playSfx('wrong')
      setMessage(`Trazo ${i + 1}: repasa la forma y la dirección`)
      skipEvalRef.current = true
      canvasRef.current?.undo()
      skipEvalRef.current = false
    }
  }

  const evaluate = () => {
    const s = canvasRef.current?.getStrokes() ?? []
    if (s.length === 0) {
      setMessage('Dibuja al menos un trazo')
      return
    }
    const res = scoreKana(toUnitSpace(s), kana, { severity: settings.severity })
    setResult(res)
    setFeedback(res.strokeResults)
    setMessage(null)
  }

  const commit = async () => {
    if (!result || busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      const progress = await loadProgress()
      const prev = progress[kana.id]
      const next = recordAttempt(prev, kana.id, result.score, mode === 'free' ? 'free' : 'guided')
      progress[kana.id] = next
      await saveProgress(progress)
      const counted = result.score >= CALIBRATION.MASTERY_SCORE
      if (isMastered(next) && (!isNamePractice || counted)) {
        const mastered = masteredKanaIds(progress)
        const pokedex = await loadPokedex()
        const newly = POKEMON.filter((p) => isPokemonCaught(p, mastered) && !pokedex[p.id])
        for (const p of newly) {
          pokedex[p.id] = Date.now()
        }
        await savePokedex(pokedex)
        const routeJustFinished =
          isRouteQueue && step >= queue.length - 1 && Boolean(target.kanaGroup?.length)
        if (newly.length > 0 && !routeJustFinished) {
          if (settings.audio) {
            for (const p of newly) speak(p.nameJP)
          }
          onCaught(newly)
          onClose()
          return
        }
        if (step < queue.length - 1) {
          const nextKana = queue[step + 1]
          setStep(step + 1)
          reset()
          setMessage(`¡${kana.id} dominado! Siguiente: ${nextKana.id}`)
          return
        }
        if (isNamePractice) {
          onClose()
          return
        }
        if (routeJustFinished) {
          if (newly.length > 0) {
            if (settings.audio) {
              for (const p of newly) speak(p.nameJP)
            }
            setPendingCaught(newly)
          }
          setPhase('quiz')
          return
        }
        reset()
        setMessage(isRouteQueue ? '¡Ruta completada! 🎉' : '¡Kana dominado! Ya puedes volver.')
        return
      }
      const needed = mode === 'free' ? CALIBRATION.MASTERY_FREE_ATTEMPTS : CALIBRATION.MASTERY_GUIDED_ATTEMPTS
      const done = mode === 'free' ? next.freeAttempts : next.guidedAttempts
      reset()
      setMessage(counted ? `Intento válido ${done}/${needed}. ¡Sigue practicando!` : 'Nota mínima: 80. ¡Reintenta!')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const nameKana = pokemon ? [...new Set(normalizeNameToBaseKana(pokemon.nameJP))] : []

  if (phase === 'quiz' && target.kanaGroup && target.kanaGroup.length > 0) {
    return (
      <KnowledgeQuiz
        group={target.kanaGroup}
        settings={settings}
        onFinish={() => {
          if (pendingCaught.length > 0) {
            onCaught(pendingCaught)
            onClose()
          } else {
            onClose()
          }
        }}
      />
    )
  }

  return (
    <div className="screen lesson" onPointerDown={retryTts}>
      <header className="lesson-header">
        <button type="button" className="btn" onClick={onClose}>← Volver</button>
        <h2 className="title-leccion">{pokemon ? (isNamePractice ? `Practicar nombre de ${pokemon.nameJP}` : `Misión: capturar ${pokemon.nameJP}`) : `Lección: ${kana.id}`}</h2>
      </header>

      {pokemon && (
        <div className="lesson-pokemon">
          <Sprite src={pokemon.artworkUrl} alt={pokemon.nameOccidental} className="lesson-artwork" />
          <div>
            <div className="lesson-pokemon-name">{pokemon.nameJP}</div>
            <div className="pokedex-sub">
              {settings.romaji && `${pokemon.nameJPromaji} · `}{pokemon.nameOccidental}
            </div>
            <div className="route-kana" style={{ marginTop: 6 }}>
              {nameKana.map((c) => (
                <span key={c} className={`kana-chip ${c === toKatakana(kana.id) ? 'chip-current' : ''}`}>{c}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="lesson-kana">
        <span key={kana.id} className="lesson-kana-char">{kana.id}</span>
        {settings.romaji && <span className="lesson-kana-romaji">{romajiOf(kana.id)}</span>}
        {queue.length > 1 && (
          <span className="lesson-step">Kana {step + 1}/{queue.length}</span>
        )}
        {settings.audio && ttsState === 'ok' && (
          <button type="button" className="btn" aria-label="Escuchar pronunciación" onClick={() => speak(kana.id)}>🔉</button>
        )}
        {settings.audio && ttsState === 'unavailable' && (
          <span className="pokedex-sub">Voz japonesa no disponible</span>
        )}
      </div>

      <div className="btn-group">
        <button type="button" className={`btn ${mode === 'guided' ? 'btn-primary' : ''}`} aria-pressed={mode === 'guided'} onClick={() => changeMode('guided')}>
          Guiado
        </button>
        <button type="button" className={`btn ${mode === 'free' ? 'btn-primary' : ''}`} aria-pressed={mode === 'free'} onClick={() => changeMode('free')}>
          Libre
        </button>
      </div>

      <WritingCanvas
        ref={canvasRef}
        kana={mode === 'guided' ? kana : null}
        mode={mode}
        showStrokeOrder={settings.strokeOrder}
        feedback={feedback}
        onStrokesChange={onStrokesChange}
      />

      {message && <div className="feedback">{message}</div>}

      {result && (
        <div className="result-panel">
          <div className="score-big">{result.score}/100</div>
          {result.errors.length > 0 && (
            <ul>
              {result.errors.map((e, i) => <li key={i}>{e.message}</li>)}
            </ul>
          )}
          <div className="btn-group">
            <button type="button" className="btn" onClick={reset}>Reintentar</button>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void commit()}>Continuar →</button>
          </div>
        </div>
      )}

      {!result && mode === 'free' && (
        <div className="btn-group">
          <button type="button" className="btn btn-primary" onClick={evaluate}>Terminar</button>
        </div>
      )}

      <div className="btn-group">
        <button type="button" className="btn" onClick={() => canvasRef.current?.undo()}>Deshacer</button>
        <button type="button" className="btn" onClick={reset}>Borrar</button>
        {mode === 'guided' && !result && strokes.length >= kana.strokes.length && (
          <button type="button" className="btn btn-danger" onClick={evaluate}>Completar</button>
        )}
      </div>
    </div>
  )
}
