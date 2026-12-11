# EasyEnglish — Estudio de Inglés A1

Aplicación web 100% estática para el curso de Inglés A1 (Estudio a cuaderno abierto, Práctica Diaria y Flashcards), con arquitectura modular por unidades y audio pre-generado con voz neuronal (`en-US-AndrewNeural`, vía `edge-tts`). Si un MP3 falta, se usa la voz del navegador como respaldo.

## Requisitos

- Node.js 20+
- Python 3.10+ y `edge-tts` (solo para regenerar o ampliar los MP3 en `public/audio/`)

## Comandos principales

```bash
npm install            # dependencias web
npm run dev            # desarrollo local
npm run typecheck      # verificación de tipos (tsc --noEmit, modo strict)
npm run build          # build estático en dist/
npm run audio:generate # genera solo los MP3 nuevos o cambiados (idempotente)
```

## Estructura

```
src/
  data/
    units/            # contenido del curso (una unidad por archivo) + index.ts
    studyNav.ts       # árbol del menú, derivado de las unidades
    types.ts          # contrato de datos (UnitDefinition)
  components/         # UI: no contiene contenido del curso
  hooks/              # useAudioPlaying, useMediaQuery
  utils/              # audio, storage (localStorage con migración), answers, theme
scripts/generate_audio.py
public/audio/         # MP3 por slug (ver slugifyAudioText en src/utils/audio.ts)
```

## Cómo agregar una nueva unidad (ej. Unidad 3)

1. Crea `src/data/units/unit-03-<tema>.ts` exportando un `UnitDefinition` (ver `src/data/types.ts`). Las secciones son opcionales: verbos, matriz de pronombres, fichas (`cheatSheet`), vocabulario (categorías libres), lecturas, lectura con huecos, modelo de writing, ejercicios y mazos propios.
2. Regístrala en `src/data/units/index.ts` dentro de `UNITS`. El menú, los selectores de unidad, la práctica y las flashcards la incorporan sin tocar la UI.
3. Ejecuta `npm run audio:generate` para sintetizar solo los textos nuevos.
4. Ejecuta `npm run build` y despliega.

Opcionales útiles en los datos: `defaultOpen` en una ficha para mostrarla desplegada, `acceptedSentences` en ejercicios de reordenar con más de un orden válido, `excludeFromEdQuiz` en verbos ambiguos para el quiz de sonido -ed.

## Modo sin conexión (PWA)

En la versión publicada, la app se instala como PWA y funciona sin internet:

- `tools/offlinePlugin.ts` genera en cada build `dist/sw.js` (service worker con la lista exacta de archivos) y `dist/offline-audio.json` (los MP3 de `public/audio/`).
- La app completa (código, estilos, fuentes autoalojadas e íconos) se guarda en la primera visita. El audio se guarda al escucharlo, o completo desde el menú ☰ → *Uso sin conexión*.
- Al publicar una versión nueva, los usuarios ven el aviso "Hay una versión nueva · Actualizar".
- Si regeneras los MP3 con cambios, sube `AUDIO_CACHE_VERSION` en `src/offline/config.ts` para invalidar el audio guardado.
- En `npm run dev` el service worker no se registra; para probarlo usa `npm run build && npm run preview`.

## Datos guardados en el dispositivo

`localStorage` guarda racha, historial, progreso de flashcards y respuestas de la lectura con huecos (`english_a1_state_v1`), el tema elegido (`easyenglish_theme`) y el estado del índice lateral (`easyenglish_sidebar_collapsed`). Al cargar, el estado se valida campo por campo; si el JSON está corrupto se respalda en `english_a1_state_v1__backup_corrupt` antes de reiniciarlo.

Despliegue en Vercel: https://easyenglish-ivory.vercel.app
