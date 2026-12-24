import { useEffect, useRef, useState } from 'react'
import { TabBar } from './TabBar'
import type { Tab } from './TabBar'
import { PokedexScreen } from './screens/PokedexScreen'
import { RutasScreen } from './screens/RutasScreen'
import { FreeQuizScreen } from './screens/FreeQuizScreen'
import { ReviewScreen } from './screens/ReviewScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { LessonScreen } from './screens/LessonScreen'
import { CaptureOverlay } from './screens/CaptureOverlay'
import { playSfx } from '../audio/sfx'
import { loadSettings, saveSettings } from '../state/db'
import { DEFAULT_SETTINGS } from '../state/settings'
import type { Settings } from '../state/settings'
import type { PokemonData } from '../data/pokemon'
import type { LessonTarget } from './types'

export default function App() {
  const [tab, setTab] = useState<Tab>('pokedex')
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [settingsLoaded, setSettingsLoaded] = useState(false)
  const [lesson, setLesson] = useState<LessonTarget | null>(null)
  const [caughtQueue, setCaughtQueue] = useState<PokemonData[]>([])
  const dirtyRef = useRef(false)

  useEffect(() => {
    void loadSettings().then((s) => {
      if (s && !dirtyRef.current) setSettings({ ...DEFAULT_SETTINGS, ...s })
      setSettingsLoaded(true)
    })
  }, [])

  useEffect(() => {
    if (settingsLoaded) void saveSettings(settings)
  }, [settings, settingsLoaded])

  useEffect(() => {
    if (!settings.audio) return
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('button')) playSfx('click')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [settings.audio])

  const updateSettings = (patch: Partial<Settings>) => {
    dirtyRef.current = true
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  if (caughtQueue.length > 0) {
    return (
      <CaptureOverlay
        key={caughtQueue[0].id}
        pokemon={caughtQueue[0]}
        count={caughtQueue.length}
        settings={settings}
        onNext={() => setCaughtQueue((q) => q.slice(1))}
        onClose={() => {
          setCaughtQueue([])
          setTab('pokedex')
        }}
      />
    )
  }

  if (lesson) {
    return (
      <div className="app lesson-mode">
        <main className="app-main">
          <LessonScreen
            target={lesson}
            settings={settings}
            onClose={() => setLesson(null)}
            onCaught={(list) => {
              setLesson(null)
              setCaughtQueue(list)
            }}
          />
        </main>
      </div>
    )
  }

  return (
    <div className={`app tab-${tab}`}>
      <main className="app-main">
        {tab === 'pokedex' && <PokedexScreen settings={settings} onPractice={setLesson} />}
        {tab === 'rutas' && (
          <RutasScreen
            settings={settings}
            onPractice={setLesson}
            onScriptChange={(script) => updateSettings({ script })}
          />
        )}
        {tab === 'prueba' && <FreeQuizScreen settings={settings} />}
        {tab === 'repaso' && <ReviewScreen settings={settings} onPractice={setLesson} />}
        {tab === 'ajustes' && <SettingsScreen settings={settings} onChange={updateSettings} />}
      </main>
      <TabBar tab={tab} onChange={setTab} />
    </div>
  )
}
