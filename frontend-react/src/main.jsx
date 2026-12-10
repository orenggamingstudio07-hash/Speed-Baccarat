import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import baccaratTableBg from './assets/baccarat-table-bg.webp';
import dealerHandLeft from './assets/dealer-hand-left.webp';
import dealerHandRight from './assets/dealer-hand-right.webp';
import { preloadImageWithRetry } from './utils/preload';

preloadImageWithRetry(baccaratTableBg, 3);
preloadImageWithRetry(dealerHandLeft, 3);
preloadImageWithRetry(dealerHandRight, 3);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
