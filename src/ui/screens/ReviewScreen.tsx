import { useEffect, useState } from 'react'
import { allKanaChars, romajiOf } from '../../data/kana'
import { loadProgress } from '../../state/db'
import { isMastered } from '../../state/progress'
import type { KanaProgress } from '../../state/progress'
import type { Settings } from '../../state/settings'
import { getKana } from '../../data/kana-data'
import type { LessonTarget } from '../types'

interface ReviewScreenProps {
  settings: Settings
  onPractice(target: LessonTarget): void
}

const STALE_MS = 3 * 24 * 60 * 60 * 1000

export function ReviewScreen({ settings, onPractice }: ReviewScreenProps) {
  const [progress, setProgress] = useState<Record<string, KanaProgress>>({})
  const [now, setNow] = useState(0)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    void loadProgress().then((p) => {
      setProgress(p)
      setNow(Date.now())
      setLoaded(true)
    })
  }, [])

  const weak = allKanaChars(settings.script)
    .map((c) => ({ char: c, entry: progress[c] }))
    .filter(({ entry }) => entry && entry.status !== 'mastered' && !isMastered(entry))
    .sort((a, b) => {
      const aStale = a.entry!.lastPracticed < now - STALE_MS ? -50 : 0
      const bStale = b.entry!.lastPracticed < now - STALE_MS ? -50 : 0
      return (a.entry!.bestScore + aStale) - (b.entry!.bestScore + bStale)
    })
    .slice(0, 30)

  if (!loaded) {
    return <div className="screen"><h2 className="screen-title title-repaso">Repaso</h2></div>
  }

  if (weak.length === 0) {
    return <div className="screen"><h2 className="screen-title title-repaso">Repaso</h2><p className="empty">¡Nada que repasar por ahora!</p></div>
  }

  return (
    <div className="screen">
      <h2 className="screen-title title-repaso">Repaso</h2>
      <p className="pokedex-sub">Los kana practicados que más necesitas repasar, primero.</p>
      <div className="review-list">
        {weak.map(({ char, entry }) => (
          <button
            key={char}
            type="button"
            className="review-item"
            onClick={() => {
              const kana = getKana(char)
              if (kana) onPractice({ kana })
            }}
          >
            <span className="review-kana">{char}</span>
            <span className="review-romaji">
              {settings.romaji ? `(${romajiOf(char)}) — ` : ''}<span className="review-score">{entry!.bestScore}/100</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
