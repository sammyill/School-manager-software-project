import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from '@school-manager/i18n';
import '@school-manager/ui/styles.css';
import { webApi } from './api';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App api={webApi} />
    </I18nProvider>
  </StrictMode>,
);
