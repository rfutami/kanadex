import { useEffect, useState } from 'react'
import { TabBar, type Tab } from './TabBar'
import { PokedexScreen } from './screens/PokedexScreen'
import { RutasScreen } from './screens/RutasScreen'
import { ReviewScreen } from './screens/ReviewScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { LessonScreen } from './screens/LessonScreen'
import { CaptureOverlay } from './screens/CaptureOverlay'
import { loadSettings, saveSettings } from '../state/db'
import { DEFAULT_SETTINGS, type Settings } from '../state/settings'
import type { PokemonData } from '../data/pokemon'
import type { LessonTarget } from './types'

export default function App() {
  const [tab, setTab] = useState<Tab>('pokedex')
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [lesson, setLesson] = useState<LessonTarget | null>(null)
  const [caughtQueue, setCaughtQueue] = useState<PokemonData[]>([])

  useEffect(() => {
    void loadSettings().then((s) => {
      if (s) setSettings(s)
    })
  }, [])

  const updateSettings = (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      void saveSettings(next)
      return next
    })
  }

  if (caughtQueue.length > 0) {
    return (
      <CaptureOverlay
        pokemon={caughtQueue[0]}
        count={caughtQueue.length}
        onNext={() => setCaughtQueue((q) => q.slice(1))}
        onClose={() => setCaughtQueue([])}
      />
    )
  }

  if (lesson) {
    return (
      <LessonScreen
        target={lesson}
        settings={settings}
        onClose={() => setLesson(null)}
        onCaught={(list) => setCaughtQueue(list)}
      />
    )
  }

  return (
    <div className="app">
      <main className="app-main">
        {tab === 'pokedex' && <PokedexScreen settings={settings} onPractice={setLesson} />}
        {tab === 'rutas' && <RutasScreen settings={settings} onPractice={setLesson} />}
        {tab === 'repaso' && <ReviewScreen settings={settings} onPractice={setLesson} />}
        {tab === 'ajustes' && <SettingsScreen settings={settings} onChange={updateSettings} />}
      </main>
      <TabBar tab={tab} onChange={setTab} />
    </div>
  )
}
