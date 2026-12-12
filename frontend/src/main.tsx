import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { applyStylePreset, readStylePreset } from './utils/theme';
import { readSession } from './utils/authSession';
import { initInstallPromptListener, registerServiceWorker } from './utils/pwa';

const path = window.location.pathname.toLowerCase();
const isCatalogRoute =
  path === '/katalog' ||
  path === '/catalog' ||
  path.startsWith('/katalog/') ||
  path.startsWith('/catalog/');
const hasSession = Boolean(readSession()?.token);

applyStylePreset(!hasSession && !isCatalogRoute ? 'apple-ios-dark' : readStylePreset());
initInstallPromptListener();
registerServiceWorker(import.meta.env.PROD);

createRoot(document.getElementById('root')!).render(<App />);
