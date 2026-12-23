import { createRoot } from 'react-dom/client';
import { initPWAInstallListener } from './hooks/usePWAInstall';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Capture browser's native install prompt immediately before rendering
initPWAInstallListener();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
