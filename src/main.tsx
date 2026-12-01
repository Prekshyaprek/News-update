import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({
  immediate: true,
  onOfflineReady() {
    // Service worker precache ready for offline reading
  },
});

createRoot(document.getElementById('root')!).render(<App />);
