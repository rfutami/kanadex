# KanaDex

PWA para aprender a escribir hiragana y katakana dibujando en pantalla, capturando los 151 Pokémon de Gen 1 al dominar los kana de sus nombres.

## Desarrollo

```bash
npm install
npm run build:data   # genera kana-data.json y pokemon-data.json (requiere red la primera vez)
npm run dev
```

## Verificación

```bash
npm test             # vitest
npm run lint         # oxlint
npm run build        # typecheck + build PWA
```

## Uso en móvil

Con `npm run build && npx vite preview`, abre la URL en el móvil y usa "Añadir a pantalla de inicio" para instalarla como app. El service worker cachea los sprites de PokeAPI para uso offline.

## Fuentes de datos

- Trazos: KanjiVG (CC BY-SA 3.0, https://kanjivg.tagaini.net/) — atribución también visible en la pantalla de Ajustes de la app
- Pokémon: PokéAPI (https://pokeapi.co/) — sprites de https://github.com/PokeAPI/sprites
- Fuentes de los iconos: SVG propio (pokeball) generado con `npm run icons`

Uso personal y educativo, sin fines comerciales.
