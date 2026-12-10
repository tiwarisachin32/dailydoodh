import {createRoot} from 'react-dom/client';
import './i18n/index.ts';
import App from './App.tsx';
import './index.css';
import {triggerGuardedChunkReload} from './utils/lazyChunkRecovery.ts';

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    triggerGuardedChunkReload();
  });
}

createRoot(document.getElementById('root')!).render(<App />);
