import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { type CORE_ELEMENTS, ELEMENTS, KEYWORDS } from '../../content/schema';
import { effectsText, infusionText, reactionText } from '../../content/text';
import { ElementIcon } from '../components/ElementIcon';
import { db, useStore } from '../store';

export function HowToPlay() {
  const { t } = useTranslation();
  const go = useStore((s) => s.go);
  const r = db.rules;
  return (
    <div className="page howto" style={{ maxWidth: 900 }}>
      <div className="page-head">
        <button
          type="button"
          className="btn small ghost"
          onClick={() => go('menu')}
          aria-label={t('common.back')}
        >
          <ArrowLeft size={18} />
        </button>
        <h1>{t('howto.title')}</h1>
      </div>
      <section className="panel" style={{ padding: 18 }}>
        <h2>{t('howto.goalTitle')}</h2>
        <p>{t('howto.goal', { hp: r.startingHealth, deck: r.deckSize })}</p>
        <h2>{t('howto.turnTitle')}</h2>
        <ol>
          <li>{t('howto.turn1', { max: r.maxMana })}</li>
          <li>{t('howto.turn2')}</li>
          <li>{t('howto.turn3', { board: r.boardSize, power: r.heroPowerCost })}</li>
          <li>{t('howto.turn4')}</li>
        </ol>
        <p className="muted">{t('howto.second', { card: db.cards.get(r.secondPlayerBonusCard)?.name })}</p>
      </section>
      <section className="panel" style={{ padding: 18 }}>
        <h2>{t('howto.fusionTitle')}</h2>
        <p>{t('howto.fusion', { discount: r.fusionDiscount })}</p>
        <table>
          <thead>
            <tr>
              <th>{t('howto.pair')}</th>
              <th>{t('howto.reaction')}</th>
              <th>{t('howto.effect')}</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(db.elements.reactions).map(([k, rx]) => (
              <tr key={k}>
                <td>
                  {k.split('+').map((e, i) => (
                    <span key={i} data-el={e} style={{ color: 'var(--el)', marginRight: 4 }}>
                      <ElementIcon element={e as (typeof CORE_ELEMENTS)[number]} size={16} />{' '}
                      {t(`rules:element.${e}`)}
                    </span>
                  ))}
                </td>
                <td>
                  <b>{rx.name}</b>
                </td>
                <td>{reactionText(db, rx)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>{t('howto.arcane')}</p>
      </section>
      <section className="panel" style={{ padding: 18 }}>
        <h2>{t('howto.infusionTitle')}</h2>
        <p>{t('howto.infusion', { cost: r.infusionCost, max: r.maxInfusions })}</p>
        <table>
          <tbody>
            {ELEMENTS.map((e) => (
              <tr key={e}>
                <td data-el={e} style={{ color: 'var(--el)', fontWeight: 800 }}>
                  <ElementIcon element={e} size={16} /> {t(`rules:element.${e}`)}
                </td>
                <td>{infusionText(db, e)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel" style={{ padding: 18 }}>
        <h2>{t('howto.magicTitle')}</h2>
        <ul>
          <li>
            <b>{t('rules:kw.echo')}:</b> {t('rules:kwHelp.echo', { n: r.echoCostIncrease })}
          </li>
          <li>
            <b>Overcharge:</b> {t('rules:kwHelp.overcharge', { n: 'N' })}
          </li>
          <li>
            <b>Attunement:</b> {t('rules:kwHelp.attunement', { n: 'N' })}
          </li>
          <li>
            <b>{t('card.glyph')}:</b> {t('rules:kwHelp.glyph')} {t('howto.glyphs', { max: r.maxGlyphs })}
          </li>
        </ul>
        <h2>{t('howto.keywordsTitle')}</h2>
        <table>
          <tbody>
            {KEYWORDS.map((k) => (
              <tr key={k}>
                <td>
                  <b>{t(`rules:kw.${k}`)}</b>
                </td>
                <td>{t(`rules:kwHelp.${k}`)}</td>
              </tr>
            ))}
            {(['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'] as const).map((k) => (
              <tr key={k}>
                <td>
                  <b>{t(`rules:trigger.${k}`)}</b>
                </td>
                <td>{t(`rules:kwHelp.${k}`)}</td>
              </tr>
            ))}
            {(['frozen', 'hushed'] as const).map((k) => (
              <tr key={k}>
                <td>
                  <b>{t(`rules:kw.${k}`)}</b>
                </td>
                <td>{t(`rules:kwHelp.${k}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel" style={{ padding: 18 }}>
        <h2>{t('howto.heroesTitle')}</h2>
        <table>
          <tbody>
            {db.heroList.map((h) => (
              <tr key={h.id}>
                <td data-el={h.element} style={{ color: 'var(--el)', fontWeight: 800 }}>
                  {h.name}
                </td>
                <td>
                  <b>{h.power.name}</b> ({r.heroPowerCost}): {effectsText(db, h.power.effects)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>{t('howto.controls')}</p>
      </section>
    </div>
  );
}
