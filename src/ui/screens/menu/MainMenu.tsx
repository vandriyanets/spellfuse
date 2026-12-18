import { BookOpen, Layers, Settings, Swords, Trophy } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { ELEMENTS } from '../../../content/schema';
import { ElementIcon } from '../../components/card/ElementIcon';
import { Button } from '../../kit';
import { useStore } from '../../store';
import styles from './MainMenu.module.css';
import { MenuBackdrop, useMenuScene } from './MenuBackdrop';

export function MainMenu() {
  const { t } = useTranslation();
  const goTo = useStore((state) => state.goTo);
  const arena = useStore((state) => state.arena);
  const scene = useMenuScene();
  return (
    <div className={styles.menu} data-focus={scene?.focus}>
      <MenuBackdrop scene={scene} />
      <div>
        <h1 className={styles.logo}>Spellfuse</h1>
        <p className={styles.tag}>{t('menu.tagline')}</p>
        <div className={styles.buttons} data-stagger>
          <Button variant="primary" size="lg" onClick={() => goTo('quick')}>
            <Swords size={18} /> {t('menu.quick')}
          </Button>
          <Button size="lg" onClick={() => goTo('arena')}>
            <Trophy size={18} />{' '}
            {arena && arena.status !== 'done' ? t('menu.arenaContinue') : t('menu.arena')}
          </Button>
          <Button size="lg" onClick={() => goTo('library')}>
            <Layers size={18} /> {t('menu.library')}
          </Button>
          <Button size="lg" onClick={() => goTo('howto')}>
            <BookOpen size={18} /> {t('menu.howto')}
          </Button>
          <Button size="lg" variant="ghost" onClick={() => goTo('settings')}>
            <Settings size={18} /> {t('menu.settings')}
          </Button>
        </div>
        <div className={styles.elements} aria-hidden>
          {ELEMENTS.map((element, index) => (
            <span key={element} data-el={element} style={{ '--index': index } as CSSProperties}>
              <ElementIcon element={element} size={22} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
