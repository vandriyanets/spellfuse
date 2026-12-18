import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { installUiSounds } from './audio/uiSounds';
import { i18n } from './i18n/core';
import { App } from './ui/App';
import { applyCardLocale } from './ui/cardLocale';
import { installDebug } from './ui/debug';
import { applySound, db, reducedMotion, useStore } from './ui/store';
import './ui/styles/global.css';
import './ui/styles/elements.css';
import './ui/styles/motion.css';

function Root() {
  const settings = useStore((state) => state.settings);
  return (
    <MotionConfig reducedMotion={reducedMotion(settings) ? 'always' : 'never'}>
      <App />
    </MotionConfig>
  );
}

const { settings } = useStore.getState();
applyCardLocale(db, settings.language);
void i18n.changeLanguage(settings.language);
applySound(settings);
installUiSounds(() => {
  const { settings: current, setSettings } = useStore.getState();
  setSettings({ sound: current.sound === 'on' ? 'off' : 'on' });
});
installDebug();

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html has no #root element');
}

createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={i18n} defaultNS="ui">
      <Root />
    </I18nextProvider>
  </StrictMode>,
);
