import { createHash } from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Écrit sw.js à la fin de la compilation : il garde tous les fichiers de
// l'appli sur le téléphone pour qu'elle s'ouvre sans réseau.
function horsLigne(): Plugin {
  const publics = ['manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png'];
  return {
    name: 'hors-ligne',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const fichiers = ['./', ...Object.keys(bundle).filter((f) => f !== 'index.html' && !f.endsWith('.map')), ...publics];
      const empreinte = createHash('sha256');
      for (const f of Object.values(bundle)) empreinte.update(f.type === 'chunk' ? f.code : f.source);
      const version = empreinte.digest('hex').slice(0, 10);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = 'muscu-${version}';
const FICHIERS = ${JSON.stringify(fichiers)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('muscu-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const cle = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(cle, { ignoreVary: true })).then((r) => r || fetch(e.request)));
});
`
      });
    }
  };
}

// Chemins relatifs : l'appli marche à la racine d'un site comme dans un sous-dossier.
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(new Date().toISOString()) },
  plugins: [react(), horsLigne()]
});
