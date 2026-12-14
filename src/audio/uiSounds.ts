import type { CueId } from './cues';
import { playCue, unlockAudio } from './engine';
import { startMusic } from './music';

/**
 * Interface sounds through a few document-level listeners, so components don't each wire them:
 * - a click on a kit `<Button>` (it has data-variant) plays ui.click; a segmented choice, ui.toggle;
 * - any element can set `data-sound="<cue>"`, or `data-sound="none"` to stay silent;
 * - pointing at a hand card or a pick tile plays ui.hover;
 * - the first pointer or key press starts audio and the music (browsers block sound before a gesture);
 * - M toggles mute (outside text fields).
 */
export function installUiSounds(toggleMute: () => void) {
  const unlock = () => {
    unlockAudio();
    startMusic();
  };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });

  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element | null)?.closest?.('[data-sound], button');
      if (!el || el.matches(':disabled, [aria-disabled="true"]')) return;
      const named = el.getAttribute('data-sound');
      if (named === 'none') return;
      if (named) return playCue(named as CueId);
      if (el.matches('[role="group"] > button[aria-pressed]')) return playCue('ui.toggle');
      if (el.matches('[data-pick]')) return playCue('ui.toggle');
      if (el.matches('button[data-variant]')) playCue('ui.click');
    },
    true,
  );

  let hovered: Element | null = null;
  document.addEventListener('pointerover', (e) => {
    const el = (e.target as Element | null)?.closest?.('[data-hand-card], [data-pick], [data-tilt]') ?? null;
    if (el && el !== hovered) playCue('ui.hover');
    hovered = el;
  });

  window.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement | null;
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (t?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (e.key === 'm' || e.key === 'M' || e.code === 'KeyM') toggleMute();
  });
}
