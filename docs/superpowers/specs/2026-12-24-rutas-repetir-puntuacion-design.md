# Rutas repetibles con puntuación

## Objetivo

Permitir repetir las rutas ya hechas o en curso desde la pantalla Rutas y mostrar bajo el título de cada ruta su puntuación media, para ver de un vistazo en qué estado está.

## Comportamiento

- **Puntuación**: debajo del título de cada ruta se muestra `Puntuación: NN/100`, donde `NN` es la media redondeada de `bestScore` de todos los kana de la fila. Los kana sin intentos cuentan como 0. Se muestra en todas las rutas (las bloqueadas quedan en 0/100).
- **Ruta activa**: mantiene el botón `Empezar ruta` (practica solo los kana pendientes, como hasta ahora) y añade `Repetir ruta` (practica toda la fila, incluidos los kana ya dominados).
- **Ruta hecha**: muestra el botón `Repetir ruta`, que practica toda la fila incluidos los kana dominados.
- **Ruta bloqueada**: sin botones.
- **Al repetir**: se envía toda la fila como `kanaQueue` y `kanaGroup`, empezando por el primer kana. Al terminar, el flujo actual continúa hacia la prueba de la ruta. Los Pokémon ya capturados no se vuelven a capturar.

## Implementación

- `src/state/progress.ts`: función pura `routeScore(row, progress)` que calcula la media redondeada de `bestScore` (0 si no hay entrada).
- `src/ui/screens/RutasScreen.tsx`:
  - `startRow(rowIndex, repeat)` para elegir entre cola de pendientes o fila completa.
  - Render de la puntuación bajo el título.
  - Botones según estado de la ruta.
- `src/styles.css`: clase `.route-score`.
- Tests: `src/state/progress.test.ts` (cálculo de la media) y `src/ui/screens/RutasScreen.test.tsx` (puntuación visible, repetir en hecha y activa, bloqueada sin botones).
