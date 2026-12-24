import { useEffect, useState } from 'react'
import { loadProgress } from '../../state/db'
import { masteredKanaIds } from '../../state/progress'
import { isPokemonCaught } from '../../data/derive'
import { POKEMON } from '../../data/pokemon'
import type { PokemonData } from '../../data/pokemon'
import { similarNames } from '../../data/nameVariants'
import { toHiragana, toKatakana } from '../../data/kana'
import type { Settings } from '../../state/settings'
import { Sprite } from '../Sprite'
import { playSfx } from '../../audio/sfx'
import { pickNextIndex } from '../pickNextIndex'

interface FreeQuizScreenProps {
  settings: Settings
}

interface Question {
  pokemon: PokemonData
  correct: string
  options: string[]
}

function decodeName(name: string, script: Settings['script']): string {
  return script === 'hiragana' ? toHiragana(name) : toKatakana(name)
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function buildQuestion(pokemon: PokemonData, caught: PokemonData[], script: Settings['script']): Question {
  const correct = decodeName(pokemon.nameJP, script)
  const others = caught.filter((p) => p.id !== pokemon.id).map((p) => decodeName(p.nameJP, script))
  const wrong = similarNames(pokemon.nameJP, 3, others).map((n) => decodeName(n, script))
  return { pokemon, correct, options: shuffle([correct, ...wrong]) }
}

export function FreeQuizScreen({ settings }: FreeQuizScreenProps) {
  const [loaded, setLoaded] = useState(false)
  const [caught, setCaught] = useState<PokemonData[]>([])
  const [question, setQuestion] = useState<Question | null>(null)
  const [prevIndex, setPrevIndex] = useState<number | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [round, setRound] = useState(1)

  useEffect(() => {
    void loadProgress().then((progress) => {
      const list = POKEMON.filter((mon) => isPokemonCaught(mon, masteredKanaIds(progress)))
      setCaught(list)
      if (list.length > 0) {
        const idx = pickNextIndex(list.length, null)
        setPrevIndex(idx)
        setQuestion(buildQuestion(list[idx], list, settings.script))
      }
      setLoaded(true)
    })
  }, [settings.script])

  const answer = (opt: string) => {
    if (!question || chosen) return
    setChosen(opt)
    const ok = opt === question.correct
    if (ok) setCorrectCount((c) => c + 1)
    if (settings.audio) playSfx(ok ? 'correct' : 'wrong')
  }

  const next = () => {
    if (!question || caught.length === 0) return
    const idx = pickNextIndex(caught.length, prevIndex)
    setPrevIndex(idx)
    setQuestion(buildQuestion(caught[idx], caught, settings.script))
    setChosen(null)
    setRound((r) => r + 1)
  }

  if (!loaded) {
    return (
      <div className="screen">
        <h2 className="screen-title title-prueba">Prueba</h2>
      </div>
    )
  }

  if (!question) {
    return (
      <div className="screen">
        <h2 className="screen-title title-prueba">Prueba</h2>
        <p className="empty">Aún no has capturado ningún Pokémon. Completa una ruta y vuelve.</p>
      </div>
    )
  }

  return (
    <div className="screen free-quiz">
      <h2 className="screen-title title-prueba">Prueba</h2>
      <p className="pokedex-sub">¿Cómo se llama este Pokémon en japonés?</p>
      <div className="quiz-progress">
        <span className="lesson-step">Ronda {round}</span>
        <span className="lesson-step">Aciertos: {correctCount}</span>
      </div>
      <div className="quiz-pokemon">
        <Sprite src={question.pokemon.artworkUrl} alt={question.pokemon.nameOccidental} className="quiz-pokemon-artwork" />
        <div className="lesson-pokemon-name">{question.pokemon.nameOccidental}</div>
      </div>
      <div className="quiz-options">
        {question.options.map((opt) => {
          const cls = chosen
            ? opt === question.correct
              ? 'quiz-option-correct'
              : opt === chosen
                ? 'quiz-option-wrong'
                : ''
            : ''
          return (
            <button
              key={opt}
              type="button"
              className={`quiz-option ${cls}`}
              disabled={chosen !== null}
              onClick={() => answer(opt)}
            >
              {opt}
            </button>
          )
        })}
      </div>
      {chosen && (
        <div className="result-panel">
          <p className="quiz-verdict">
            {chosen === question.correct
              ? '¡Correcto! 🎉'
              : `Era ${question.correct}${settings.romaji ? ` (${question.pokemon.nameJPromaji})` : ''}`}
          </p>
          <div className="btn-group">
            <button type="button" className="btn btn-danger" onClick={next}>Siguiente →</button>
          </div>
        </div>
      )}
    </div>
  )
}
