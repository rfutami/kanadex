export type Tab = 'pokedex' | 'rutas' | 'repaso' | 'ajustes'

interface TabBarProps {
  tab: Tab
  onChange(tab: Tab): void
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'pokedex', label: 'Pokédex' },
  { id: 'rutas', label: 'Rutas' },
  { id: 'repaso', label: 'Repaso' },
  { id: 'ajustes', label: 'Ajustes' },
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
          {t.label}
        </button>
      ))}
    </nav>
  )
}
