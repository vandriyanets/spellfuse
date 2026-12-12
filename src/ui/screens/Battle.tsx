import clsx from 'clsx';
import { Flag, Home, Sparkles, Zap } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CardDef, Effect } from '../../content/schema';
import { cardRulesText, effectsText, infusionText, reactionText } from '../../content/text';
import {
  canAttack,
  costOf,
  fusionCost,
  pickCandidates,
  pickSpecOf,
  reactionFor,
  type SourceKind,
  sameRef,
  spellCost,
  unitRef,
} from '../../engine';
import type { CardInst, GameState, TargetRef } from '../../engine/types';
import { type Draft, fusionPartners, nextStep, reactionKeyOfDraft, type Step } from '../battle/drafts';
import { CardView } from '../components/CardView';
import { ElementIcon } from '../components/ElementIcon';
import { HeroView } from '../components/HeroView';
import { ManaBar } from '../components/ManaBar';
import { UnitView } from '../components/UnitView';
import { AI, db, HUMAN, useStore } from '../store';

const hasTargets = (s: GameState, effects: Effect[], kind: SourceKind) => {
  const spec = pickSpecOf(effects);
  return !spec || pickCandidates(db, s, HUMAN, spec.target, { kind, filter: spec.filter }).length > 0;
};

interface ChipSpec {
  label: string;
  disabled?: string;
  draft?: Draft;
  primary?: boolean;
}

/** The actions offered for a selected hand card. */
function chipsFor(
  s: GameState,
  inst: CardInst,
  def: CardDef,
  t: (k: string, o?: Record<string, unknown>) => string,
): ChipSpec[] {
  const p = s.players[HUMAN];
  const rules = db.rules;
  const chips: ChipSpec[] = [];
  const notEnough = t('chip.noMana');
  const infuse = (): ChipSpec => ({
    label: t('chip.infuse', { n: rules.infusionCost }),
    disabled:
      p.mana < rules.infusionCost
        ? notEnough
        : !p.board.some((u) => u.infusions.length < rules.maxInfusions)
          ? t('step.noUnit')
          : undefined,
    draft: { kind: 'infuse', uid: inst.uid },
  });
  if (def.type === 'unit') {
    const cost = costOf(db, inst);
    chips.push({
      label: t('chip.play', { n: cost }),
      primary: true,
      disabled:
        p.mana < cost ? notEnough : p.board.length >= rules.boardSize ? t('chip.boardFull') : undefined,
      draft: { kind: 'playUnit', uid: inst.uid },
    });
  } else if (def.type === 'spell') {
    const cost = spellCost(db, p, inst);
    chips.push({
      label: t('chip.cast', { n: cost }),
      primary: true,
      disabled:
        p.mana < cost ? notEnough : !hasTargets(s, def.effects, 'spell') ? t('chip.noTarget') : undefined,
      draft: { kind: 'castSpell', uid: inst.uid, overcharge: false },
    });
    if (def.overcharge) {
      chips.push({
        label: t('chip.overcharge', { n: cost, lock: def.overcharge.lock }),
        disabled:
          p.mana < cost
            ? notEnough
            : !hasTargets(s, def.overcharge.effects, 'spell')
              ? t('chip.noTarget')
              : undefined,
        draft: { kind: 'castSpell', uid: inst.uid, overcharge: true },
      });
    }
    if (!def.noFuse && def.cost > 0) {
      chips.push({
        label: t('chip.fuse'),
        disabled:
          p.fusionsThisTurn >= rules.fusionsPerTurn
            ? t('chip.fusedAlready')
            : !fusionPartners(db, s, HUMAN, inst.uid).length
              ? t('step.noPartner')
              : undefined,
        draft: { kind: 'fuse', a: inst.uid, overA: false, overB: false },
      });
    }
    chips.push(infuse());
  } else {
    const cost = costOf(db, inst);
    chips.push({
      label: t('chip.setGlyph', { n: cost }),
      primary: true,
      disabled:
        p.mana < cost
          ? notEnough
          : p.glyphs.length >= rules.maxGlyphs
            ? t('chip.glyphsFull')
            : p.glyphs.some((g) => g.cardId === def.id)
              ? t('chip.glyphDup')
              : undefined,
    });
    chips.push(infuse());
  }
  return chips;
}

function isPlayable(s: GameState, inst: CardInst): boolean {
  const p = s.players[HUMAN];
  const def = db.cards.get(inst.cardId);
  if (!def) return false;
  if (def.type === 'unit') return costOf(db, inst) <= p.mana && p.board.length < db.rules.boardSize;
  if (def.type === 'spell') return spellCost(db, p, inst) <= p.mana && hasTargets(s, def.effects, 'spell');
  return costOf(db, inst) <= p.mana && p.glyphs.length < db.rules.maxGlyphs;
}

export function BattleScreen() {
  const { t } = useTranslation();
  const battle = useStore((s) => s.battle)!;
  const draft = useStore((s) => s.draft);
  const selected = useStore((s) => s.selected);
  const banner = useStore((s) => s.banner);
  const toast = useStore((s) => s.toast);
  const {
    selectCard,
    beginDraft,
    fillDraft,
    updateDraft,
    cancelDraft,
    dispatch,
    mulligan,
    concede,
    leaveBattle,
  } = useStore.getState();
  const [hover, setHover] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const game = battle.game;
  const me = game.players[HUMAN];
  const opp = game.players[AI];
  const myTurn = game.phase === 'main' && game.active === HUMAN && !battle.aiThinking;
  const step: Step | null = draft && myTurn ? nextStep(db, game, HUMAN, draft, t) : null;
  const targetCands: TargetRef[] = step?.t === 'target' ? step.candidates : [];
  const isCand = (r: TargetRef) => targetCands.some((c) => sameRef(c, r));
  const unitCands = step?.t === 'unit' ? step.candidates : [];
  const spellCands = step?.t === 'secondSpell' ? step.candidates : [];
  const hero = db.heroes.get(me.heroId)!;
  const powerReady =
    myTurn &&
    !me.heroPowerUsed &&
    me.mana >= db.rules.heroPowerCost &&
    hasTargets(game, hero.power.effects, 'power');
  const anyMove =
    myTurn &&
    (me.hand.some((c) => isPlayable(game, c)) || me.board.some((u) => canAttack(game, u)) || powerReady);

  // Keyboard: Esc cancels, E ends the turn, 1-9 select hand cards.
  const keyState = useRef({ myTurn, draft, hand: me.hand });
  keyState.current = { myTurn, draft, hand: me.hand };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = keyState.current;
      if (e.key === 'Escape') cancelDraft();
      else if ((e.key === 'e' || e.key === 'E') && k.myTurn && !k.draft) dispatch({ type: 'endTurn' });
      else if (/^[1-9]$/.test(e.key) && k.myTurn && !k.draft) {
        const c = k.hand[Number(e.key) - 1];
        if (c) selectCard(c.uid);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cancelDraft, dispatch, selectCard]);

  const clickUnit = (uid: number, mine: boolean) => {
    const ref: TargetRef = { kind: 'unit', uid };
    if (step?.t === 'target' && isCand(ref)) return fillDraft(step.field, ref);
    if (step?.t === 'unit' && unitCands.includes(uid)) return fillDraft('unit', uid);
    if (!draft && myTurn && mine) {
      const u = me.board.find((x) => x.uid === uid);
      if (u && canAttack(game, u)) beginDraft({ kind: 'attack', attacker: uid });
    }
  };
  const clickHero = (player: 0 | 1) => {
    const ref: TargetRef = { kind: 'hero', player };
    if (step?.t === 'target' && isCand(ref)) fillDraft(step.field, ref);
  };
  const clickHand = (uid: number) => {
    if (step?.t === 'secondSpell') {
      if (spellCands.includes(uid)) fillDraft('b', uid);
      return;
    }
    if (!draft && myTurn) selectCard(selected === uid ? null : uid);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const uid = Number(e.dataTransfer.getData('text/plain'));
    const inst = me.hand.find((c) => c.uid === uid);
    const def = inst && db.cards.get(inst.cardId);
    if (!inst || !def || !myTurn || draft) return;
    if (def.type === 'unit') beginDraft({ kind: 'playUnit', uid });
    else if (def.type === 'spell') beginDraft({ kind: 'castSpell', uid, overcharge: false });
    else dispatch({ type: 'setGlyph', uid });
  };

  const previewId = hover ?? (selected ? me.hand.find((c) => c.uid === selected)?.cardId : null);
  const preview = previewId ? db.cards.get(previewId) : null;

  return (
    <div className="battle">
      <main
        className="table"
        onContextMenu={(e) => {
          if (draft || selected) {
            e.preventDefault();
            cancelDraft();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {/* opponent */}
        <div className="side top">
          <HeroView
            player={opp}
            candidate={isCand({ kind: 'hero', player: AI })}
            onClick={() => clickHero(AI)}
          />
          <div className="glyphs" role="group" aria-label={t('battle.enemyGlyphs', { n: opp.glyphs.length })}>
            {Array.from({ length: db.rules.maxGlyphs }, (_, i) => (
              <span
                key={i}
                className={clsx('glyph-slot', i < opp.glyphs.length && 'on')}
                title={t('battle.hiddenGlyph')}
              >
                {i < opp.glyphs.length && '?'}
              </span>
            ))}
          </div>
          <div className="spacer" />
          <div className="opp-hand" role="img" aria-label={t('battle.enemyHand', { n: opp.hand.length })}>
            {opp.hand.map((c) => (
              <span key={c.uid} className="card-back" />
            ))}
          </div>
          <ManaBar player={opp} />
        </div>

        <div className="lane theirs">
          <AnimatePresence mode="popLayout">
            {opp.board.map((u) => (
              <UnitView
                key={u.uid}
                unit={u}
                enemy
                candidate={isCand(unitRef(u))}
                onClick={() => clickUnit(u.uid, false)}
                onHover={setHover}
              />
            ))}
          </AnimatePresence>
          {!opp.board.length && <span className="empty">{t('battle.emptyBoard')}</span>}
        </div>

        <div className={clsx('lane mine', dragOver && 'drop-hint')}>
          <AnimatePresence mode="popLayout">
            {me.board.map((u) => (
              <UnitView
                key={u.uid}
                unit={u}
                canAttack={!draft && myTurn && canAttack(game, u)}
                candidate={isCand(unitRef(u)) || unitCands.includes(u.uid)}
                selected={draft?.kind === 'attack' && draft.attacker === u.uid}
                onClick={() => clickUnit(u.uid, true)}
                onHover={setHover}
              />
            ))}
          </AnimatePresence>
          {!me.board.length && <span className="empty">{t('battle.dropHint')}</span>}
        </div>

        {/* me */}
        <div className="side bottom">
          <HeroView
            player={me}
            candidate={isCand({ kind: 'hero', player: HUMAN })}
            onClick={() => clickHero(HUMAN)}
          />
          <button
            type="button"
            className={clsx('power', powerReady && !draft && 'ready')}
            data-el={hero.element}
            disabled={!powerReady || !!draft}
            onClick={() => beginDraft({ kind: 'heroPower' })}
            title={`${hero.power.name} (${db.rules.heroPowerCost}): ${effectsText(db, hero.power.effects)}`}
            aria-label={`${hero.power.name} (${db.rules.heroPowerCost})`}
          >
            <ElementIcon element={hero.element} size={26} />
            <span className="pc">{db.rules.heroPowerCost}</span>
          </button>
          <div className="glyphs" role="group" aria-label={t('battle.myGlyphs', { n: me.glyphs.length })}>
            {Array.from({ length: db.rules.maxGlyphs }, (_, i) => {
              const g = me.glyphs[i];
              const def = g ? db.cards.get(g.cardId) : null;
              return (
                <span
                  key={i}
                  className={clsx('glyph-slot', g && 'on')}
                  data-el={def?.element}
                  title={def ? `${def.name}: ${cardRulesText(db, def).join(' ')}` : t('battle.emptyGlyph')}
                  onMouseEnter={() => def && setHover(def.id)}
                  onMouseLeave={() => setHover(null)}
                >
                  {def && <Sparkles size={14} />}
                </span>
              );
            })}
          </div>
          <div className="spacer" />
          {battle.aiThinking && <span className="thinking">{t('battle.thinking')}</span>}
          <ManaBar player={me} />
          <button
            type="button"
            className={clsx('btn primary end-turn', myTurn && !anyMove && !draft && 'urgent')}
            disabled={!myTurn || !!draft}
            onClick={() => dispatch({ type: 'endTurn' })}
          >
            {myTurn ? t('battle.endTurn') : t('battle.enemyTurn')}
          </button>
        </div>

        <div className="hand">
          {me.hand.map((inst) => {
            const def = db.cards.get(inst.cardId);
            if (!def) return null;
            const cost = def.type === 'spell' ? spellCost(db, me, inst) : costOf(db, inst);
            const isSel = selected === inst.uid;
            const isPartner = spellCands.includes(inst.uid);
            const inDraft =
              draft && 'uid' in draft
                ? draft.uid === inst.uid
                : draft?.kind === 'fuse' && (draft.a === inst.uid || draft.b === inst.uid);
            return (
              <div
                key={inst.uid}
                className={clsx('slot', isSel && 'sel')}
                style={{ margin: `0 ${me.hand.length <= 6 ? 4 : me.hand.length <= 8 ? -10 : -20}px` }}
                draggable={myTurn && !draft}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', String(inst.uid))}
              >
                {isSel && myTurn && (
                  <div className="chips">
                    {chipsFor(game, inst, def, (k, o) => String(t(k, o ?? {}))).map((c) => (
                      <button
                        key={c.label}
                        type="button"
                        className={clsx('btn small', c.primary && 'primary')}
                        disabled={!!c.disabled}
                        title={c.disabled}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (c.draft) beginDraft(c.draft);
                          else dispatch({ type: 'setGlyph', uid: inst.uid });
                        }}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
                <CardView
                  def={def}
                  size="sm"
                  cost={cost}
                  className={clsx(
                    myTurn && !draft && isPlayable(game, inst) && 'playable',
                    (isSel || inDraft) && 'selected',
                    isPartner && 'candidate',
                    step?.t === 'secondSpell' && !isPartner && !inDraft && 'dim',
                  )}
                  onClick={() => clickHand(inst.uid)}
                  onMouseEnter={() => setHover(def.id)}
                  onMouseLeave={() => setHover(null)}
                />
              </div>
            );
          })}
        </div>

        {/* step prompts */}
        {step &&
          (step.t === 'target' || step.t === 'unit' || step.t === 'secondSpell') &&
          draft?.kind !== 'fuse' && (
            <div className="prompt-bar" role="status">
              <span>
                {step.prompt}
                {draft?.kind === 'infuse' && step.t === 'unit' && <InfusePreview uid={draft.uid} />}
              </span>
              {step.t === 'target' && step.optional && (
                <button type="button" className="btn small" onClick={() => fillDraft(step.field, null)}>
                  {t('step.skip')}
                </button>
              )}
              <button type="button" className="btn small" onClick={cancelDraft}>
                {t('step.cancel')}
              </button>
            </div>
          )}
        {draft?.kind === 'fuse' && myTurn && <FusionTray draft={draft} step={step} onUpdate={updateDraft} />}
        {step?.t === 'prism' && <PrismPicker onPick={(k) => fillDraft('prism', k)} onCancel={cancelDraft} />}

        <AnimatePresence>
          {banner && (
            <motion.div
              key={banner.id}
              className="banner"
              data-el={banner.element}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
            >
              <div className="t">{banner.title}</div>
              {banner.subtitle && <div>{banner.subtitle}</div>}
            </motion.div>
          )}
        </AnimatePresence>

        {game.phase === 'mulligan' && !me.mulliganed && <Mulligan onConfirm={mulligan} />}
        {battle.result && <GameOver />}
        {toast && <div className="toast">{toast}</div>}
      </main>

      <aside className="sidebar">
        <div className="preview">
          {preview ? (
            <CardView def={preview} size="md" flavor />
          ) : (
            <p className="muted" style={{ textAlign: 'center' }}>
              {t('battle.previewHint')}
            </p>
          )}
        </div>
        <Log />
        <div className="tools">
          <button type="button" className="btn small" onClick={concede} disabled={!!battle.result}>
            <Flag size={14} /> {t('battle.concede')}
          </button>
          <button type="button" className="btn small ghost" onClick={leaveBattle}>
            <Home size={14} /> {t('battle.leave')}
          </button>
        </div>
      </aside>
    </div>
  );
}

function InfusePreview({ uid }: { uid: number }) {
  const { t } = useTranslation();
  const inst = useStore((s) => s.battle?.game.players[HUMAN].hand.find((c) => c.uid === uid));
  const def = inst && db.cards.get(inst.cardId);
  if (!def) return null;
  return (
    <span style={{ color: '#f3e7cf', marginLeft: 8, opacity: 0.85 }}>
      ({t('step.infuseGives', { trait: infusionText(db, def.element) })})
    </span>
  );
}

function FusionTray({
  draft,
  step,
  onUpdate,
}: {
  draft: Extract<Draft, { kind: 'fuse' }>;
  step: Step | null;
  onUpdate: (d: Draft) => void;
}) {
  const { t } = useTranslation();
  const game = useStore((s) => s.battle!.game);
  const { cancelDraft, fillDraft } = useStore.getState();
  const p = game.players[HUMAN];
  const A = p.hand.find((c) => c.uid === draft.a);
  const B = draft.b !== undefined ? p.hand.find((c) => c.uid === draft.b) : undefined;
  const defA = A && db.cards.get(A.cardId);
  const defB = B && db.cards.get(B.cardId);
  const key = reactionKeyOfDraft(db, game, HUMAN, draft);
  const reaction = key ? reactionFor(db, key, draft.prism) : null;
  const cost = A && B ? fusionCost(db, p, A, B) : null;
  if (!defA) return null;
  if (draft.confirmed && step) {
    // Compact bar while choosing targets, so the board stays visible.
    return (
      <div className="prompt-bar" role="status">
        <span>
          {reaction ? `${t('fusion.reaction', { name: reaction.name })} · ` : ''}
          {step.prompt}
        </span>
        {step.t === 'target' && step.optional && (
          <button type="button" className="btn small" onClick={() => fillDraft(step.field, null)}>
            {t('step.skip')}
          </button>
        )}
        <button type="button" className="btn small" onClick={cancelDraft}>
          {t('step.cancel')}
        </button>
      </div>
    );
  }
  return (
    <motion.div className="fusion-tray panel" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <div className="grid" style={{ justifyItems: 'center', gap: 6 }}>
        <CardView def={defA} size="sm" />
        {defA.overcharge && (
          <label className="chip">
            <input
              type="checkbox"
              checked={draft.overA}
              onChange={(e) => onUpdate({ ...draft, overA: e.target.checked, ta: undefined })}
            />
            <Zap size={12} /> {t('chip.overchargeShort', { n: defA.overcharge.lock })}
          </label>
        )}
      </div>
      <span className="plus">+</span>
      {defB ? (
        <div className="grid" style={{ justifyItems: 'center', gap: 6 }}>
          <CardView def={defB} size="sm" />
          {defB.overcharge && (
            <label className="chip">
              <input
                type="checkbox"
                checked={draft.overB}
                onChange={(e) => onUpdate({ ...draft, overB: e.target.checked, tb: undefined })}
              />
              <Zap size={12} /> {t('chip.overchargeShort', { n: defB.overcharge.lock })}
            </label>
          )}
        </div>
      ) : (
        <div className="placeholder-card">{t('step.secondSpell')}</div>
      )}
      <span className="plus">=</span>
      <div className="reaction">
        {reaction ? (
          <>
            <h3 style={{ margin: 0 }}>{t('fusion.reaction', { name: reaction.name })}</h3>
            <p style={{ margin: '4px 0' }}>{reactionText(db, reaction)}</p>
          </>
        ) : (
          <p className="muted">{t('fusion.pickSecond')}</p>
        )}
        {cost !== null && <p className="chip">{t('fusion.cost', { n: cost })}</p>}
        {step && step.t !== 'confirm' && step.t !== 'secondSpell' && (
          <p style={{ fontWeight: 800 }}>{step.prompt}</p>
        )}
        <div className="row" style={{ marginTop: 8 }}>
          {step?.t === 'confirm' && (
            <button type="button" className="btn primary" onClick={() => fillDraft('confirmed', true)}>
              {t('fusion.go')}
            </button>
          )}
          {step?.t === 'target' && step.optional && (
            <button type="button" className="btn small" onClick={() => fillDraft(step.field, null)}>
              {t('step.skip')}
            </button>
          )}
          <button type="button" className="btn small" onClick={cancelDraft}>
            {t('step.cancel')}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function PrismPicker({ onPick, onCancel }: { onPick: (k: string) => void; onCancel: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="overlay">
      <div className="panel">
        <h2>{t('step.prism')}</h2>
        <div className="pick-grid">
          {Object.entries(db.elements.reactions).map(([k, r]) => (
            <button key={k} type="button" className="pick" onClick={() => onPick(k)}>
              <div>
                <h3>{r.name}</h3>
                <div className="muted">{reactionText(db, r)}</div>
              </div>
            </button>
          ))}
        </div>
        <button type="button" className="btn" style={{ marginTop: 14 }} onClick={onCancel}>
          {t('step.cancel')}
        </button>
      </div>
    </div>
  );
}

function Mulligan({ onConfirm }: { onConfirm: (uids: number[]) => void }) {
  const { t } = useTranslation();
  const hand = useStore((s) => s.battle!.game.players[HUMAN].hand);
  const first = useStore((s) => s.battle!.game.firstPlayer === HUMAN);
  const [replace, setReplace] = useState<number[]>([]);
  return (
    <div className="overlay">
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{first ? t('mulligan.first') : t('mulligan.second')}</h2>
        <p className="muted">{t('mulligan.help')}</p>
        <div className="draft-row" style={{ margin: '14px 0' }}>
          {hand.map((c) => {
            const def = db.cards.get(c.cardId)!;
            const out = replace.includes(c.uid);
            return (
              <div key={c.uid} style={{ position: 'relative' }}>
                <CardView
                  def={def}
                  size="md"
                  className={clsx(out && 'dim')}
                  onClick={() => setReplace(out ? replace.filter((x) => x !== c.uid) : [...replace, c.uid])}
                />
                {out && (
                  <span
                    className="chip"
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      background: 'var(--bad)',
                      color: '#fff',
                    }}
                  >
                    {t('mulligan.replace')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <button type="button" className="btn primary" onClick={() => onConfirm(replace)}>
          {replace.length ? t('mulligan.confirmN', { count: replace.length }) : t('mulligan.keep')}
        </button>
      </div>
    </div>
  );
}

function GameOver() {
  const { t } = useTranslation();
  const battle = useStore((s) => s.battle!);
  const arena = useStore((s) => s.arena);
  const { leaveBattle, startBattle } = useStore.getState();
  const stats = battle.game.players[HUMAN].stats;
  const won = battle.result === 'win';
  return (
    <div className="overlay">
      <motion.div className="panel" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <h1 style={{ margin: 0, color: won ? 'var(--good)' : 'var(--bad)' }}>
          {won ? t('over.win') : battle.result === 'draw' ? t('over.draw') : t('over.loss')}
        </h1>
        <p className="muted">
          {t('over.stats', {
            turns: Math.ceil(battle.game.turn / 2),
            fusions: stats.fusions,
            infusions: stats.infusions,
            glyphs: stats.glyphsFired,
          })}
        </p>
        {battle.config.mode === 'arena' && arena && (
          <p>{t('over.arenaRecord', { w: arena.wins, l: arena.losses })}</p>
        )}
        <div className="row" style={{ justifyContent: 'center' }}>
          {battle.config.mode === 'quick' && (
            <button type="button" className="btn primary" onClick={() => startBattle(battle.config)}>
              {t('over.rematch')}
            </button>
          )}
          <button type="button" className="btn" onClick={leaveBattle}>
            {battle.config.mode === 'arena' ? t('over.backToArena') : t('over.menu')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function Log() {
  const log = useStore((s) => s.battle?.log ?? []);
  const ref = useRef<HTMLDivElement>(null);
  const items = useMemo(() => log.slice(-80), [log]);
  useEffect(() => {
    if (items.length) ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [items]);
  return (
    <div className="log" ref={ref} aria-live="polite">
      {items.map((l) => (
        <div key={l.id} className={l.player === HUMAN ? 'p0' : l.player === AI ? 'p1' : undefined}>
          {l.text}
        </div>
      ))}
    </div>
  );
}
