import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { applyThemePreference, readThemePreference } from './utils/theme';

applyThemePreference(readThemePreference());

createRoot(document.getElementById('root')!).render(<App />);
