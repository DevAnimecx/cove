import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { everywhere } from './store.svelte';

/**
 * Everywhere companion entry.
 *
 * Registers the generated offline service worker in production builds and
 * mounts the app after local storage (and the IndexedDB read-later store) have
 * been loaded and migrated. No network requests are made by the app itself.
 */
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(new URL('sw.js', document.baseURI), { scope: new URL('./', document.baseURI).pathname })
      .catch(() => {
        // Offline support is progressive enhancement; the app still runs online.
      });
  });
}

const target = document.getElementById('app');
if (target) {
  everywhere
    .init()
    .catch(() => {
      everywhere.loaded = true;
    })
    .finally(() => {
      mount(App, { target });
    });
}
