import type { Settings } from '../../state/settings'
import type { PokemonData } from '../../data/pokemon'
import type { LessonTarget } from '../types'

interface LessonScreenProps {
  target: LessonTarget
  settings: Settings
  onClose(): void
  onCaught(list: PokemonData[]): void
}

export function LessonScreen({ target, onClose }: LessonScreenProps) {
  return (
    <div className="screen">
      <h2>Lección: {target.kana.id}</h2>
      <button type="button" onClick={onClose}>Volver</button>
    </div>
  )
}
