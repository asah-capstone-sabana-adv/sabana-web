import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { applyStylePreset, readStylePreset } from './utils/theme';
import { initInstallPromptListener, registerServiceWorker } from './utils/pwa';

applyStylePreset(readStylePreset());
initInstallPromptListener();
registerServiceWorker(import.meta.env.PROD);

createRoot(document.getElementById('root')!).render(<App />);
