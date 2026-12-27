import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/glass.css';
import { registerServiceWorker } from './services/notificationService';

if (import.meta.env.PROD) registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
