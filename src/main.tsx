import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
import './styles.css';
import { App } from './App';
import { surveillerVersion } from './miseAJour';

createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD) surveillerVersion();
// Demande au téléphone de ne pas effacer l'historique pour faire de la place.
void navigator.storage?.persist?.();
