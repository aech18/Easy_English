/// <reference types="node" />
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { AUDIO_CACHE_NAME, OFFLINE_AUDIO_MANIFEST } from '../src/offline/config.ts';

/**
 * Genera en el build:
 *  - `sw.js`: service worker con la lista exacta de archivos de la app (con hash).
 *  - `offline-audio.json`: lista de MP3 de `public/audio/` para la descarga opcional.
 * Sin dependencias externas: el comportamiento completo vive en `tools/sw-template.js`.
 */

// Fuentes: solo se guardan por adelantado los alfabetos latinos (los demás, al usarse).
const NON_LATIN_FONT = /-(cyrillic|cyrillic-ext|greek|greek-ext|vietnamese|hebrew|math|symbols)-/;

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const toUrlPath = (file: string, root: string) => relative(root, file).split(sep).join('/');

export function offlinePlugin(): Plugin {
  let config: ResolvedConfig;

  return {
    name: 'easyenglish-offline',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved) {
      config = resolved;
    },
    generateBundle(_options, bundle) {
      const base = config.base.endsWith('/') ? config.base : `${config.base}/`;
      const publicDir = config.publicDir;
      const audioDir = join(publicDir, 'audio');

      // 1) Audio disponible para descarga sin conexión
      const audioFiles = walk(audioDir)
        .filter((f) => f.endsWith('.mp3') && !toUrlPath(f, audioDir).includes('/'))
        .map((f) => ({ url: `${base}audio/${toUrlPath(f, audioDir)}`, bytes: statSync(f).size }))
        .sort((a, b) => a.url.localeCompare(b.url));
      const audioManifest = {
        cacheName: AUDIO_CACHE_NAME,
        totalBytes: audioFiles.reduce((sum, f) => sum + f.bytes, 0),
        files: audioFiles,
      };
      this.emitFile({
        type: 'asset',
        fileName: OFFLINE_AUDIO_MANIFEST,
        source: JSON.stringify(audioManifest),
      });

      // 2) Archivos de la app (bundle + public, sin audio)
      const bundleFiles = Object.keys(bundle).filter(
        (file) =>
          !file.endsWith('.map') &&
          !(file.endsWith('.woff2') && NON_LATIN_FONT.test(file)) &&
          !file.endsWith('.woff')
      );
      const publicFiles = walk(publicDir)
        .map((f) => toUrlPath(f, publicDir))
        .filter((f) => !f.startsWith('audio/') && !f.startsWith('.') && f !== 'sw.js');
      const precache = Array.from(
        new Set([...bundleFiles, ...publicFiles, OFFLINE_AUDIO_MANIFEST, 'index.html'])
      )
        .sort()
        .map((file) => `${base}${file}`);

      // 3) Versión: cambia si cambia cualquier archivo de la app
      const hash = createHash('sha256');
      for (const file of Object.keys(bundle).sort()) {
        const item = bundle[file];
        hash.update(file);
        hash.update(item.type === 'chunk' ? item.code : item.source);
      }
      for (const file of publicFiles.sort()) hash.update(readFileSync(join(publicDir, file)));
      hash.update(JSON.stringify(audioManifest));
      const template = readFileSync(new URL('./sw-template.js', import.meta.url), 'utf8');
      hash.update(template);
      const version = hash.digest('hex').slice(0, 12);

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__SW_VERSION__', version)
          .replace('__PRECACHE_URLS__', JSON.stringify(precache))
          .replace('__AUDIO_CACHE__', AUDIO_CACHE_NAME),
      });
    },
  };
}
