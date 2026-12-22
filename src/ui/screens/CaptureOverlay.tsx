import type { PokemonData } from '../../data/pokemon'

interface CaptureOverlayProps {
  pokemon: PokemonData
  count: number
  onNext(): void
  onClose(): void
}

export function CaptureOverlay({ pokemon, count, onNext, onClose }: CaptureOverlayProps) {
  return (
    <div className="overlay">
      <div className="overlay-card">
        <h2>¡{pokemon.nameJP} capturado!</h2>
        <p>{count} nuevo(s)</p>
        <div className="btn-group">
          {count > 1 && <button type="button" onClick={onNext}>Siguiente captura →</button>}
          <button type="button" onClick={onClose}>Ver Pokédex</button>
        </div>
      </div>
    </div>
  )
}
