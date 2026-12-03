---
name: course-content
description: Esquema modular de datos y mecánicas de práctica para escalar el curso de Inglés A1 unidad por unidad sin reescribir la UI.
---

# Arquitectura Escalable del Curso de Inglés

## 1. Principio Data-Driven (Cero contenido hardcodeado en componentes)
- Toda la teoría, vocabulario, verbos y ejercicios viven en `src/data/` bajo interfaces TypeScript estrictas.
- Cada tema nuevo se registra como un módulo independiente en `src/data/units/` (ej. `unit-01-basics.ts`, `unit-02-pronouns-past.ts`) y se exporta en un índice central `src/data/units/index.ts`.
- La UI lee dinámicamente el arreglo de unidades para generar pestañas, filtros de práctica, mazos de flashcards y la vista de "Taller a cuaderno abierto".

## 2. Tipos de Bloques Soportados por Unidad
Cada unidad puede declarar opcionalmente:
- `cheatSheet`: Tarjetas cortas de fórmulas (`+`, `-`, `?`), tablas comparativas (ej. matriz de pronombres) y reglas clave.
- `vocabulary`: Lista de términos `{ en, es, phonetic?, category }` con soporte para `window.speechSynthesis` (`en-US`).
- `verbs`: Lista `{ base, past, participle, es, regular, edSound?: '/id/' | '/t/' | '/d/' }`.
- `exercises`: Arreglo tipado con 4 mecánicas reutilizables:
  1. `error-hunt` (detectar y corregir el error en la oración).
  2. `reorder` (ordenar palabras para formar la oración).
  3. `fill-blank` (completar huecos / opción múltiple).
  4. `phonetic-sort` (clasificar sonido `-ed` o pronunciación).

## 3. Persistencia y Hábito (Offline-First)
- Progreso, racha diaria (`streak`) y estado de flashcards guardados en `localStorage` bajo una clave versionada (`english_a1_state_v1`) para que futuras unidades no borren el progreso de los usuarios.
- Botón de compartir resumen diario en texto plano optimizado para WhatsApp.