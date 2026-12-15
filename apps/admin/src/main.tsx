import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from '@school-manager/i18n';
import '@school-manager/ui/styles.css';
import { adminApi } from './api';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App api={adminApi} />
    </I18nProvider>
  </StrictMode>,
);
