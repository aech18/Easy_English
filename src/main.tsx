import { createRoot } from 'react-dom/client';
// Fuentes autoalojadas: se empaquetan con la app y funcionan sin conexión.
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource-variable/plus-jakarta-sans/index.css';
import App from './App.tsx';
import './index.css';
import { registerServiceWorker } from './offline/serviceWorker';

createRoot(document.getElementById('root')!).render(<App />);

registerServiceWorker();
