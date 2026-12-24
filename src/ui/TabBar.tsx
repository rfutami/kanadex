export type Tab = 'pokedex' | 'rutas' | 'prueba' | 'repaso' | 'ajustes'

interface TabBarProps {
  tab: Tab
  onChange(tab: Tab): void
}

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'pokedex', label: 'Pokédex', icon: '📕' },
  { id: 'rutas', label: 'Rutas', icon: '🗺️' },
  { id: 'prueba', label: 'Prueba', icon: '🧠' },
  { id: 'repaso', label: 'Repaso', icon: '🔁' },
  { id: 'ajustes', label: 'Ajustes', icon: '⚙️' },
]

export function TabBar({ tab, onChange }: TabBarProps) {
  return (
    <nav className="tabbar" aria-label="Secciones">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`tab ${tab === t.id ? 'tab-active' : ''}`}
          aria-current={tab === t.id ? 'page' : undefined}
          onClick={() => onChange(t.id)}
        >
          <span className="tab-icon" aria-hidden="true">{t.icon}</span>
          <span className="tab-label">{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
