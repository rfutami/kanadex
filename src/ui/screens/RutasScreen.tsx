import { useEffect, useState } from 'react'
import { rowsFor, allKanaChars, toKatakana } from '../../data/kana'
import { kanaToPokemonMap } from '../../data/derive'
import { POKEMON, byId } from '../../data/pokemon'
import { loadProgress } from '../../state/db'
import type { KanaProgress } from '../../state/progress'
import type { Settings } from '../../state/settings'
import type { LessonTarget } from '../types'
import { getKana } from '../../data/kana-data'

interface RutasScreenProps {
  settings: Settings
  onPractice(target: LessonTarget): void
}

export function RutasScreen({ settings, onPractice }: RutasScreenProps) {
  const [progress, setProgress] = useState<Record<string, KanaProgress>>({})

  useEffect(() => {
    void loadProgress().then(setProgress)
  }, [])

  const rows = rowsFor(settings.script)
  const kanaMap = kanaToPokemonMap(POKEMON)
  const firstIncomplete = rows.findIndex((row) => row.some(([c]) => progress[c]?.status !== 'mastered'))

  const startRow = (rowIndex: number) => {
    const row = rows[rowIndex]
    const target = row.find(([c]) => progress[c]?.status !== 'mastered') ?? row[0]
    const kana = getKana(target[0])
    if (!kana) return
    const rewards = new Set<number>()
    for (const [c] of row) {
      for (const id of kanaMap.get(toKatakana(c)) ?? []) rewards.add(id)
    }
    const firstReward = [...rewards].sort((a, b) => a - b).map((id) => byId(id))[0]
    onPractice({ kana, pokemon: firstReward })
  }

  return (
    <div className="screen">
      <h2>Rutas · {settings.script === 'hiragana' ? 'Hiragana' : 'Katakana'}</h2>
      <p className="pokedex-sub">Cada ruta enseña una fila de kana. Al completarla, sus Pokémon pueden capturarse.</p>
      {rows.map((row, i) => {
        const status = i < firstIncomplete ? 'done' : i === firstIncomplete ? 'active' : 'locked'
        const rewards = new Set<number>()
        for (const [c] of row) {
          for (const id of kanaMap.get(toKatakana(c)) ?? []) rewards.add(id)
        }
        const rewardPokemon = [...rewards].sort((a, b) => a - b).slice(0, 3).map((id) => byId(id))
        return (
          <div key={row.map(([c]) => c).join('')} className={`route-card route-${status}`}>
            <div className="route-title">
              <strong>Ruta {i + 1} — {row.map(([c]) => c).join(' ')}</strong>
              {status === 'done' && <span className="route-status-done">✓ hecha</span>}
              {status === 'active' && <span className="route-status-active">En curso</span>}
              {status === 'locked' && <span className="route-status-locked">🔒</span>}
            </div>
            <div className="route-kana">
              {row.map(([c]) => {
                const p = progress[c]
                const cls = p?.status === 'mastered' ? 'chip-mastered' : status === 'active' && !p ? 'chip-current' : 'chip-locked'
                return <span key={c} className={`kana-chip ${cls}`}>{c}</span>
              })}
            </div>
            {rewardPokemon.length > 0 && (
              <div className="route-rewards">
                Recompensa: {rewardPokemon.filter(Boolean).map((p) => `${p!.nameJP} (${p!.nameOccidental})`).join(', ')}
              </div>
            )}
            {status === 'active' && (
              <div className="btn-group">
                <button type="button" className="btn btn-primary" onClick={() => startRow(i)}>
                  Empezar ruta
                </button>
              </div>
            )}
          </div>
        )
      })}
      <p className="pokedex-sub">Total: {allKanaChars(settings.script).length} kana</p>
    </div>
  )
}
