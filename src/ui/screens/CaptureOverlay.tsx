import type { PokemonData } from '../../data/pokemon'
import { Sprite } from '../Sprite'
import { speak } from '../../audio/tts'

interface CaptureOverlayProps {
  pokemon: PokemonData
  count: number
  onNext(): void
  onClose(): void
}

export function CaptureOverlay({ pokemon, count, onNext, onClose }: CaptureOverlayProps) {
  return (
    <div className="capture-overlay">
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
        <Sprite src={pokemon.artworkUrl} alt={pokemon.nameOccidental} className="capture-artwork" />
        <div className="capture-name" id="capture-title">¡{pokemon.nameJP} capturado!</div>
        <div className="capture-sub">
          {pokemon.nameJPromaji} · {pokemon.nameOccidental}
        </div>
        {count > 1 && <div className="capture-sub">{count} Pokémon nuevos</div>}
        <button type="button" className="btn" onClick={() => speak(pokemon.nameJP)}>🔉 {pokemon.nameJP}</button>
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
