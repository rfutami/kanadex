import type { Settings } from '../../state/settings'
import type { LessonTarget } from '../types'

interface RutasScreenProps {
  settings: Settings
  onPractice(target: LessonTarget): void
}

export function RutasScreen(_props: RutasScreenProps) {
  return <div className="screen">Rutas (próximamente)</div>
}
