/**
 * Configuración compartida entre la app, el service worker y el build.
 * Subir AUDIO_CACHE_VERSION invalida el audio en caché del navegador, del CDN
 * y del modo sin conexión cuando se regeneran los MP3.
 */
export const AUDIO_CACHE_VERSION = 'v2';
export const AUDIO_CACHE_NAME = `ee-audio-${AUDIO_CACHE_VERSION}`;
export const OFFLINE_AUDIO_MANIFEST = 'offline-audio.json';
