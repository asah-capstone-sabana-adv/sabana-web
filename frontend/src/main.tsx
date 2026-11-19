import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { applyThemePreference, readThemePreference } from './utils/theme';
import { initInstallPromptListener, registerServiceWorker } from './utils/pwa';

applyThemePreference(readThemePreference());
initInstallPromptListener();
registerServiceWorker(import.meta.env.PROD);

createRoot(document.getElementById('root')!).render(<App />);
