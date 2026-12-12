import { useEffect } from 'react';
import { BattleScreen } from './battle/BattleScreen';
import { ArenaScreen } from './screens/arena/ArenaScreen';
import { HowToPlay } from './screens/howto/HowToPlay';
import { LibraryScreen } from './screens/library/LibraryScreen';
import { MainMenu } from './screens/menu/MainMenu';
import { QuickMatch } from './screens/quick/QuickMatch';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { reducedMotion, useStore } from './store';

/** Applies theme / motion / language to <html> and shows the current screen. */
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
      return battle ? <BattleScreen battle={battle} /> : <MainMenu />;
    case 'quick':
      return <QuickMatch />;
    case 'arena':
      return <ArenaScreen />;
    case 'library':
      return <LibraryScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'howto':
      return <HowToPlay />;
    default:
      return <MainMenu />;
  }
}
