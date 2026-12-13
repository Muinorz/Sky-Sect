import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initPWAUpdates} from './hooks/usePWAInstall.ts';
import './index.css';

initPWAUpdates();

createRoot(document.getElementById('root')!).render(<App />);
