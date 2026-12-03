# Cuaderno A1 — Estudio de Inglés

Aplicación web 100% estática y *offline-first* para el curso de Inglés A1 (Taller a cuaderno abierto, Práctica Diaria y Flashcards), diseñada con arquitectura modular por unidades y audio pre-generado con voz neuronal (`en-US-AvaNeural`).

## Requisitos

- Node.js 18+
- Python 3.10+ y `edge-tts` (solo para regenerar o ampliar los MP3 en `public/audio/`)

## Comandos principales

```bash
# Instalar dependencias web
npm install

# Desarrollo local
npm run dev

# Verificar tipos TypeScript
npm run lint

# Compilar build estático (dist/)
npm run build

# Generar o actualizar audios MP3 faltantes (idempotente)
npm run audio:generate
```

## Cómo agregar una nueva unidad (ej. Unidad 3)

1. Crea `src/data/units/unit-03-<tema>.ts` exportando un objeto `UnitDefinition` (ver `src/data/types.ts`).
2. Registra la nueva unidad en `src/data/units/index.ts` dentro del arreglo `UNITS`.
3. Ejecuta `npm run audio:generate` para sintetizar únicamente los nuevos términos, verbos y oraciones en `public/audio/`.
4. Ejecuta `npm run build` para desplegar en Vercel o GitHub Pages.

Despliegue en Vercel: https://easyenglish-ivory.vercel.app
