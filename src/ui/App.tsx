import { useEffect } from 'react';
import { ArenaScreen } from './screens/Arena';
import { BattleScreen } from './screens/Battle';
import { HowToPlay } from './screens/HowToPlay';
import { Library } from './screens/Library';
import { MainMenu } from './screens/MainMenu';
import { QuickMatch } from './screens/QuickMatch';
import { SettingsScreen } from './screens/Settings';
import { reducedMotion, useStore } from './store';

export function App() {
  const screen = useStore((s) => s.screen);
  const battle = useStore((s) => s.battle);
  const settings = useStore((s) => s.settings);
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    root.dataset.motion = reducedMotion(settings) ? 'off' : 'on';
    root.lang = settings.language;
  }, [settings]);
  switch (screen) {
    case 'battle':
      return battle ? <BattleScreen /> : <MainMenu />;
    case 'quick':
      return <QuickMatch />;
    case 'arena':
      return <ArenaScreen />;
    case 'library':
      return <Library />;
    case 'settings':
      return <SettingsScreen />;
    case 'howto':
      return <HowToPlay />;
    default:
      return <MainMenu />;
  }
}
