import { useEffect, useState } from 'react'
import { rowsFor, allKanaChars, toKatakana } from '../../data/kana'
import type { Script } from '../../data/kana'
import { kanaToPokemonMap } from '../../data/derive'
import { POKEMON, byId } from '../../data/pokemon'
import type { PokemonData } from '../../data/pokemon'
import { loadProgress } from '../../state/db'
import type { KanaProgress } from '../../state/progress'
import { routeScore } from '../../state/progress'
import type { Settings } from '../../state/settings'
import type { LessonTarget } from '../types'
import { getKana } from '../../data/kana-data'
import type { KanaData } from '../../engine/types'

interface RutasScreenProps {
  settings: Settings
  onPractice(target: LessonTarget): void
  onScriptChange?(script: Script): void
}

const KANA_MAP = kanaToPokemonMap(POKEMON)

function rewardsForRow(row: ReadonlyArray<readonly [string, string]>): PokemonData[] {
  const rewards = new Set<number>()
  for (const [c] of row) {
    for (const id of KANA_MAP.get(toKatakana(c)) ?? []) rewards.add(id)
  }
  return [...rewards]
    .sort((a, b) => a - b)
    .map((id) => byId(id))
    .filter((p): p is PokemonData => p !== undefined)
}

export function RutasScreen({ settings, onPractice, onScriptChange }: RutasScreenProps) {
  const [progress, setProgress] = useState<Record<string, KanaProgress>>({})

  useEffect(() => {
    void loadProgress().then(setProgress)
  }, [])

  const rows = rowsFor(settings.script)
  const firstIncomplete = rows.findIndex((row) => row.some(([c]) => progress[c]?.status !== 'mastered'))

  const startRow = (rowIndex: number, repeat = false) => {
    const row = rows[rowIndex]
    const chars = row.map(([c]) => c)
    const pending = chars.filter((c) => progress[c]?.status !== 'mastered')
    const queue = repeat ? chars : pending
    const first = queue[0] ?? chars[0]
    if (!first) return
    const kana = getKana(first)
    if (!kana) return
    const kanaQueue = queue
      .map((c) => getKana(c))
      .filter((k): k is KanaData => k !== undefined)
    const kanaGroup = row
      .map(([c]) => getKana(c))
      .filter((k): k is KanaData => k !== undefined)
    const objectiveId = KANA_MAP.get(toKatakana(first))?.[0]
    const pokemon = objectiveId !== undefined ? byId(objectiveId) : undefined
    onPractice({
      kana,
      pokemon,
      kanaQueue: kanaQueue.length > 0 ? kanaQueue : undefined,
      kanaGroup,
    })
  }

  return (
    <div className="screen">
      <h2 className="screen-title title-rutas">Rutas</h2>
      <div className="btn-group script-switch" role="group" aria-label="Silabario">
        <button
          type="button"
          className={`btn ${settings.script === 'hiragana' ? 'btn-primary' : ''}`}
          aria-pressed={settings.script === 'hiragana'}
          onClick={() => onScriptChange?.('hiragana')}
        >
          Hiragana
        </button>
        <button
          type="button"
          className={`btn ${settings.script === 'katakana' ? 'btn-primary' : ''}`}
          aria-pressed={settings.script === 'katakana'}
          onClick={() => onScriptChange?.('katakana')}
        >
          Katakana
        </button>
      </div>
      <p className="pokedex-sub">Cada ruta enseña una fila de kana. Al completarla, sus Pokémon pueden capturarse.</p>
      {rows.map((row, i) => {
        const status =
          firstIncomplete === -1 || i < firstIncomplete ? 'done' : i === firstIncomplete ? 'active' : 'locked'
        const rewardPokemon = rewardsForRow(row).slice(0, 3)
        return (
          <div key={row.map(([c]) => c).join('')} className={`route-card route-${status}`}>
            <div className="route-title">
              <strong>Ruta {i + 1} — {row.map(([c]) => c).join(' ')}</strong>
              {status === 'done' && <span className="route-status-done">✓ hecha</span>}
              {status === 'active' && <span className="route-status-active">En curso</span>}
              {status === 'locked' && <span className="route-status-locked" aria-label="Bloqueada">🔒</span>}
            </div>
            <div className="route-score">Puntuación: {routeScore(row, progress)}/100</div>
            <div className="route-kana">
              {row.map(([c]) => {
                const p = progress[c]
                const cls = p?.status === 'mastered' ? 'chip-mastered' : status === 'active' ? 'chip-current' : 'chip-locked'
                return <span key={c} className={`kana-chip ${cls}`}>{c}</span>
              })}
            </div>
            {rewardPokemon.length > 0 && (
              <div className="route-rewards">
                Recompensa: {rewardPokemon.map((p) => `${p.nameJP} (${p.nameOccidental})`).join(', ')}
              </div>
            )}
            {status !== 'locked' && (
              <div className="btn-group">
                {status === 'active' && (
                  <button type="button" className="btn btn-primary" onClick={() => startRow(i)}>
                    Empezar ruta
                  </button>
                )}
                <button
                  type="button"
                  className={`btn ${status === 'done' ? 'btn-primary' : ''}`}
                  onClick={() => startRow(i, true)}
                >
                  Repetir ruta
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
