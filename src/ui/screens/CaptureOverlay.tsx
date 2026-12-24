import { useEffect, useState } from 'react'
import type { PokemonData } from '../../data/pokemon'
import { Sprite } from '../Sprite'
import { speak, ttsAvailable } from '../../audio/tts'
import { playSfx } from '../../audio/sfx'
import type { Settings } from '../../state/settings'

interface CaptureOverlayProps {
  pokemon: PokemonData
  count: number
  settings: Settings
  onNext(): void
  onClose(): void
}

export function CaptureOverlay({ pokemon, count, settings, onNext, onClose }: CaptureOverlayProps) {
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

  useEffect(() => {
    if (settings.audio) playSfx('capture')
  }, [settings.audio])
  const retryTts = () => {
    if (!settings.audio || ttsState !== 'unavailable') return
    void ttsAvailable().then((ok) => setTtsState(ok ? 'ok' : 'unavailable'))
  }

  return (
    <div className="capture-overlay" onPointerDown={retryTts}>
      <span className="confetti confetti-1" aria-hidden="true">✨</span>
      <span className="confetti confetti-2" aria-hidden="true">⭐</span>
      <span className="confetti confetti-3" aria-hidden="true">🎉</span>
      <span className="confetti confetti-4" aria-hidden="true">✨</span>
      <span className="confetti confetti-5" aria-hidden="true">⭐</span>
      <span className="confetti confetti-6" aria-hidden="true">🎉</span>
      <div
        className="capture-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="capture-title"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose()
        }}
      >
        <div className="capture-title">¡Bien escrito!</div>
        <span className="capture-ball" aria-hidden="true" />
        <Sprite src={pokemon.artworkUrl} alt={pokemon.nameOccidental} className="capture-artwork" />
        <div className="capture-name" id="capture-title">¡{pokemon.nameJP} capturado!</div>
        <div className="capture-sub">
          {settings.romaji ? `${pokemon.nameJPromaji} · ${pokemon.nameOccidental}` : pokemon.nameOccidental}
        </div>
        {count > 1 && <div className="capture-sub">{count} Pokémon nuevos</div>}
        {settings.audio && ttsState === 'ok' && (
          <button type="button" className="btn" onClick={() => speak(pokemon.nameJP)}>🔉 {pokemon.nameJP}</button>
        )}
        {settings.audio && ttsState === 'unavailable' && (
          <div className="capture-sub">Voz japonesa no disponible</div>
        )}
        <div className="btn-group" style={{ marginTop: 12 }}>
          {count > 1 ? (
            <button type="button" className="btn btn-primary" autoFocus onClick={onNext}>Siguiente captura →</button>
          ) : (
            <button type="button" className="btn btn-danger" autoFocus onClick={onClose}>Ver Pokédex</button>
          )}
          {count > 1 && (
            <button type="button" className="btn btn-danger" onClick={onClose}>Ver Pokédex</button>
          )}
        </div>
      </div>
    </div>
  )
}
