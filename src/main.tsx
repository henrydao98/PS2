import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { LangProvider } from './lib/i18n';
import { OnboardingProvider } from './lib/onboarding';
import { StoreProvider } from './lib/store';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <StoreProvider>
          <OnboardingProvider>
            <App />
          </OnboardingProvider>
        </StoreProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>,
);
