# KanaDex — Especificación de diseño

Fecha: 2026-12-21
Estado: aprobada por el usuario

## 1. Visión general

**KanaDex** es una PWA para aprender a escribir hiragana y katakana mediante la práctica de escritura en pantalla (táctil en móvil, ratón en escritorio), usando los 151 Pokémon de Generación 1 como hilo conductor.

- **Público:** el usuario (adulto autodidacta) y sus hijos. Uso personal, no comercial.
- **Meta del juego:** completar el Pokédex capturando Pokémon. Cada Pokémon se captura dominando los kana que componen su nombre.
- **Alcance de caracteres:** solo kana — 46 hiragana + 46 katakana (los nombres de Pokémon están en katakana).
- **Plataformas:** web y móvil vía una única PWA instalable con soporte offline.
- **Sin backend:** todo el progreso es local (IndexedDB), sin cuentas ni sincronización.

### Flujo principal

1. **Rutas (currículo):** los kana se aprenden en orden clásico gojūon (あいうえお → かきくけこ → …). Cada ruta cubre una fila de kana y promete como recompensa los Pokémon cuyos nombres usan esos kana. Hiragana y katakana son rutas separadas y seleccionables. El silabario por defecto es **katakana** (los nombres de Pokémon están en katakana); se cambia en Ajustes o con el selector de la cabecera de Rutas.
2. **Lección por kana:** se presenta el kana con su romaji, sonido (TTS japonés) y un Pokémon objetivo. El usuario practica en dos modos:
   - **Trazado guiado:** el kana aparece como plantilla con números de orden de trazos; el usuario calca encima. Feedback inmediato por trazo (orden y dirección); se puede reintentar.
   - **Escritura libre:** lienzo vacío, se escribe sin ayuda; al pulsar "Terminar" se evalúa y se muestra la nota con los trazos marcados en verde/naranja/rojo.
3. **Captura:** al dominar un kana (nota ≥80 en 3 intentos libres distintos o 5 guiados), los Pokémon pendientes cuyo último kana era ese se capturan con una pantalla de celebración (artwork + nombre leído en voz alta).
4. **Pokédex (pantalla principal):** grid de los 151 Pokémon con sprites reales. Capturados: sprite y nombre visibles. No capturados: silueta negra (`filter: brightness(0)`) y nombre oculto. Los que están a un solo kana de capturarse se destacan con borde azul y "X kana restantes".
5. **Repaso:** sección con kana flojos (peores notas) y repetición espaciada simple.

## 2. Arquitectura

**Stack:** React 18 + TypeScript + Vite + vite-plugin-pwa. Sin backend.

```
src/
  engine/        # Motor de evaluación de trazos (TS puro, sin React)
    ink.ts       # Captura: puntos → resampleado → suavizado
    match.ts     # Comparación geométrica (tipo DTW) vs KanjiVG
    rules.ts     # Reglas: nº de trazos, orden, dirección
    score.ts     # Puntuación combinada por kana
  data/
    kanjivg/     # 92 kana convertidos de SVG a JSON en build time
    pokemon/     # gen1.json: nombres JP/EN/romaji, id, URLs de sprites
  state/         # Progreso en IndexedDB (sin cuentas)
  audio/         # TTS japonés (Web Speech API)
  ui/
    canvas/      # Componente Canvas (Pointer Events, táctil)
    screens/     # Pokédex (home), Rutas, Lección, Repaso, Ajustes
  pwa/           # Manifest, service worker, cache de imágenes
```

**Decisión clave:** el motor de evaluación es TypeScript puro con tests unitarios; la UI consume sus resultados. Esto permite calibrar la severidad de la evaluación sin tocar la interfaz.

## 3. Motor de evaluación

### Captura (ink.ts)
Cada trazo es una serie de puntos con timestamps (pointerdown → move → up). Se normaliza al lienzo, se resamplea a ~40 puntos equidistantes y se suaviza (media móvil) para reducir el temblor del dedo.

### Comparación (match.ts)
El trazo del usuario se compara con el trazo de referencia de KanjiVG con distancia de trayectoria normalizada (similar a DTW / $1 recognizer):
- **Forma:** distancia media punto-a-trayectoria. Umbrales calibrables → 0-100.
- **Dirección:** producto escalar de vectores de dirección en tramos equivalentes; penaliza trazos invertidos.
- **Posición/tamaño:** el trazo debe ocupar la zona correcta del lienzo (escala y offset normalizados).

### Reglas (rules.ts)
- **Nº de trazos:** esperado vs dibujados (p. ej. か tiene 3).
- **Orden:** el trazo i-ésimo del usuario debe corresponder al trazo i-ésimo de la referencia.
- **Trazos rotos:** un trazo partido en dos cuenta como error de nº de trazos.

### Puntuación (score.ts)
Por trazo → promedio ponderado: forma 50%, dirección 20%, posición 20%, orden/nº 10% → nota del kana 0-100.

- **Modo guiado:** feedback inmediato por trazo — verde si forma+dirección correctas, naranja con pista si no; reintento permitido.
- **Modo libre:** evaluación al pulsar "Terminar"; nota y trazos marcados en verde/naranja/rojo sobre la escritura.
- **Dominio:** nota ≥80 en 3 intentos libres distintos (o 5 guiados) → kana dominado → desbloqueo de capturas.

Los umbrales viven en una constante de calibración ajustable tras pruebas reales (dedo vs stylus).

## 4. UI

Mobile-first, 4 pantallas con tab bar inferior (Pokédex, Rutas, Repaso, Ajustes):

1. **Pokédex (home):** header rojo con contador "N / 151"; grid 3 columnas con sprites reales; capturados con nombre en katakana + nombre occidental (ej. Bulbasaur), no capturados como silueta negra y nombres ocultos; capturables destacados con borde azul y "X kana restantes". Al tocar un Pokémon capturado, ficha de detalle con ambos nombres (katakana, romaji japonés, occidental) y botón para practicar su nombre completo.
2. **Lección (misión):** cabecera "Misión: capturar X"; tarjeta con artwork oficial grande del Pokémon, su nombre en katakana con el kana objetivo resaltado, y debajo los dos nombres: el japonés romanizado (ej. Fushigidane) y el occidental (ej. Bulbasaur) — el occidental siempre visible para que el niño reconozca al Pokémon; el romaji japonés se oculta con el ajuste de romaji; chips de los kana del nombre mostrando progreso; canvas de práctica debajo; botón "¡Capturar!".
3. **Celebración de captura:** artwork en círculo, "¡ピカチュウ capturado!", contador del Pokédex, botones "Ver Pokédex" / "Siguiente misión".
4. **Rutas:** lista de rutas (filas de kana) con estado (hecha / en progreso / bloqueada) y los Pokémon de recompensa de cada una.

**Ajustes:** romaji on/off (afecta al romaji japonés; el nombre occidental del Pokémon permanece visible), orden de trazos on/off, audio on/off, severidad (modo niño más permisivo / adulto estricto), script activo (hiragana/katakana).

**Imágenes reales:** sprites y artwork oficial vía PokéAPI (raw.githubusercontent.com/PokeAPI/sprites), cacheados por el service worker para offline.

## 5. Datos y flujo

### Datos embebidos (build time)
- `kana-data.json`: 92 kana generados desde KanjiVG (trayectorias SVG → puntos normalizados, nº de trazos, orden, romaji, lectura).
- `pokemon-data.json`: 151 Pokémon de Gen 1 { id, generación, nombreJP, nombreJP-romaji, nombreOccidental, spriteURL, artworkURL }. Los nombres se muestran siempre como par: japonés romanizado + occidental (ej. フシギダネ → Fushigidane · Bulbasaur).
- Relación kana↔Pokémon: derivada automáticamente (Pokémon cuyo nombre contiene el kana).
- Equivalencia entre silabarios: los nombres de Pokémon están en katakana; para la captura, dominar un kana en hiragana cuenta como su equivalente katakana (p. ej. あ ≡ ア). El progreso se guarda por silabario (あ y ア son entradas distintas) y se canoniza a katakana al derivar capturas (`masteredKanaIds` en `state/progress`).

### Flujo en runtime
```
UI (React) → engine (TS puro) → resultado {trazo, nota, errores}
                                      ↓
                            state (IndexedDB) → re-render
```
- `progress`: { kanaId, estado, mejorNota, intentos, últimaPráctica }
- `pokedex`: { pokemonId, capturado, fecha }
- `settings`: { romaji, ordenTrazos, audio, severidad }

**Captura:** al dominar el último kana pendiente de un Pokémon → evento de captura (celebración + TTS del nombre) → `pokedex` actualizado.

### Imágenes y offline
El service worker cachea sprites/artwork en Cache API al primer uso; la app funciona offline una vez vistas. Fallback: pokeball placeholder mientras carga o si no está cacheada.

## 6. Manejo de errores

- **Sin red / imágenes:** fallback pokeball; la app nunca bloquea la práctica por falta de imágenes.
- **Canvas táctil:** Pointer Events con `touch-action: none` para evitar scroll; un solo puntero activo (rechazo de palma); lienzo responsive.
- **TTS:** Web Speech API con `lang="ja-JP"`; si no hay voz japonesa disponible, el botón de audio se oculta con aviso.
- **IndexedDB no disponible:** la app usa `localStorage` como respaldo (y memoria como último recurso) para que la práctica nunca se bloquee.

## 7. Testing

- **Unit (Vitest):** engine con trazos sintéticos — correctos, orden cambiado, dirección invertida, nº de trazos erróneo, trazo partido; reglas de captura; derivación kana↔Pokémon.
- **Componentes:** smoke tests de las 4 pantallas con Testing Library.
- **Calibración:** los umbrales del motor se ajustan tras probar en móvil real (dedo) y escritorio (ratón).

## 8. Notas legales, de alcance y extensibilidad

- Uso personal (el usuario y sus hijos), no comercial: se usan imágenes y nombres de Pokémon oficiales vía PokéAPI.
- KanjiVG: CC BY-SA 3.0 (atribución en créditos de la app).
- Fuera de alcance (v1): kanji, cuentas/sincronización, ranking/redes sociales, multijugador.

### Extensibilidad a más generaciones
- `pokemon-data.json` incluye el campo `generación`; añadir generaciones es añadir entradas al JSON (los datos de Gen 1+ vienen de PokéAPI con el mismo esquema de URLs).
- Toda la lógica (captura por kana del nombre, silueta, relación kana↔Pokémon) es genérica por nombre, sin hardcodear Pokémon concretos.
- Las rutas se calculan desde los datos (filas gojūon), no están fijas en código.
- El Pokédex mostrará el total de la generación activa (v1: 151); una futura UI podrá filtrar por generación.
