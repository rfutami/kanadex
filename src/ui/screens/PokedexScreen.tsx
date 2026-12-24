import { useEffect, useState } from 'react'
import { POKEMON } from '../../data/pokemon'
import type { PokemonData } from '../../data/pokemon'
import { isPokemonCaught, remainingKanaForPokemon } from '../../data/derive'
import { loadProgress } from '../../state/db'
import { masteredKanaIds } from '../../state/progress'
import type { KanaProgress } from '../../state/progress'
import type { Settings } from '../../state/settings'
import { Sprite } from '../Sprite'
import type { LessonTarget } from '../types'
import { getKana } from '../../data/kana-data'
import { normalizeNameToBaseKana, toHiragana, toKatakana } from '../../data/kana'
import type { KanaData } from '../../engine/types'

interface PokedexScreenProps {
  settings: Settings
  onPractice(target: LessonTarget): void
}

export function PokedexScreen({ settings, onPractice }: PokedexScreenProps) {
  const [progress, setProgress] = useState<Record<string, KanaProgress>>({})
  const [detail, setDetail] = useState<PokemonData | null>(null)

  useEffect(() => {
    void loadProgress().then(setProgress)
  }, [])

  const mastered = masteredKanaIds(progress)
  const caughtCount = POKEMON.filter((p) => isPokemonCaught(p, mastered)).length

  const toScript = (k: string) => (settings.script === 'hiragana' ? toHiragana(k) : toKatakana(k))

  const startPractice = (p: PokemonData, fullName = false) => {
    const remaining = remainingKanaForPokemon(p, mastered)
    if (fullName) {
      const chars = [...new Set(normalizeNameToBaseKana(p.nameJP))].map(toScript)
      const queue = chars
        .map((c) => getKana(c))
        .filter((k): k is KanaData => k !== undefined)
      if (queue.length > 0) onPractice({ kana: queue[0], pokemon: p, kanaQueue: queue, practiceName: true })
      return
    }
    const nextKana = remaining[0] ?? normalizeNameToBaseKana(p.nameJP)[0]
    const kana = nextKana ? getKana(toScript(nextKana)) : undefined
    if (kana) onPractice({ kana, pokemon: p })
  }

  return (
    <div className="screen">
      <header className="pokedex-header">
        <h2>Pokédex</h2>
        <span className="pokedex-count">{caughtCount} / {POKEMON.length}</span>
      </header>
      <p className="pokedex-sub">Captura Pokémon dominando los kana de su nombre.</p>
      <div className="pokedex-grid">
        {POKEMON.map((p) => {
          const caught = isPokemonCaught(p, mastered)
          const remaining = remainingKanaForPokemon(p, mastered)
          const catchable = !caught && remaining.length === 1
          return (
            <button
              key={p.id}
              type="button"
              className={`pokemon-card ${caught ? 'pokemon-card-caught' : ''} ${catchable ? 'pokemon-card-catchable' : ''}`}
              onClick={() => (caught ? setDetail(p) : catchable ? startPractice(p) : undefined)}
              disabled={!caught && !catchable}
            >
              <Sprite src={p.spriteUrl} alt={caught ? p.nameOccidental : 'Pokémon sin capturar'} silhouette={!caught} />
              {caught ? (
                <>
                  <span className="pokemon-name">{p.nameJP}</span>
                  <span className="pokemon-sub">{p.nameOccidental}</span>
                </>
              ) : (
                <span className="pokemon-name">???</span>
              )}
              {catchable && <span className="badge">1 kana restante</span>}
            </button>
          )
        })}
      </div>

      {detail && (
        <div className="modal-backdrop" onClick={() => setDetail(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pokedex-detail-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setDetail(null)
            }}
          >
            <Sprite src={detail.artworkUrl} alt={detail.nameOccidental} className="modal-artwork" />
            <h3 id="pokedex-detail-title">{detail.nameJP}</h3>
            {settings.romaji && <p>{detail.nameJPromaji}</p>}
            <p>{detail.nameOccidental}</p>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-primary"
                autoFocus
                onClick={() => { setDetail(null); startPractice(detail, true) }}
              >
                Practicar nombre
              </button>
              <button type="button" className="btn" onClick={() => setDetail(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
