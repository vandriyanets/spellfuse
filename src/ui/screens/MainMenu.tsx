import { BookOpen, Layers, Settings, Swords, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ELEMENTS } from '../../content/schema';
import { ElementIcon } from '../components/ElementIcon';
import { useStore } from '../store';

export function MainMenu() {
  const { t } = useTranslation();
  const go = useStore((s) => s.go);
  const arena = useStore((s) => s.arena);
  return (
    <div className="menu">
      <div>
        <h1 className="logo">Spellfuse</h1>
        <p className="tag">{t('menu.tagline')}</p>
        <div className="menu-buttons">
          <button type="button" className="btn primary" onClick={() => go('quick')}>
            <Swords size={18} /> {t('menu.quick')}
          </button>
          <button type="button" className="btn" onClick={() => go('arena')}>
            <Trophy size={18} />{' '}
            {arena && arena.status !== 'done' ? t('menu.arenaContinue') : t('menu.arena')}
          </button>
          <button type="button" className="btn" onClick={() => go('library')}>
            <Layers size={18} /> {t('menu.library')}
          </button>
          <button type="button" className="btn" onClick={() => go('howto')}>
            <BookOpen size={18} /> {t('menu.howto')}
          </button>
          <button type="button" className="btn ghost" onClick={() => go('settings')}>
            <Settings size={18} /> {t('menu.settings')}
          </button>
        </div>
        <div className="el-row" aria-hidden>
          {ELEMENTS.map((e) => (
            <span key={e} data-el={e}>
              <ElementIcon element={e} size={22} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
