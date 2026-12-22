import type { Settings } from '../../state/settings'
import type { LessonTarget } from '../types'

interface PokedexScreenProps {
  settings: Settings
  onPractice(target: LessonTarget): void
}

export function PokedexScreen(_props: PokedexScreenProps) {
  return <div className="screen">Pokédex (próximamente)</div>
}
