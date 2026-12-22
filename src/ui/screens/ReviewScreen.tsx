import type { Settings } from '../../state/settings'
import type { LessonTarget } from '../types'

interface ReviewScreenProps {
  settings: Settings
  onPractice(target: LessonTarget): void
}

export function ReviewScreen(_props: ReviewScreenProps) {
  return <div className="screen">Repaso (próximamente)</div>
}
