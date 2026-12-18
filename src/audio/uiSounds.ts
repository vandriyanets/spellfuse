import { type CueId, isCueId } from './cues';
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
/** The sound a click on `control` makes, if any. */
function clickCue(control: Element): CueId | null {
  if (control.matches(':disabled, [aria-disabled="true"]')) {
    return null;
  }
  const named = control.getAttribute('data-sound');
  if (named) {
    return isCueId(named) ? named : null;
  }
  if (control.matches('[role="group"] > button[aria-pressed], [data-pick]')) {
    return 'ui.toggle';
  }
  return control.matches('button[data-variant]') ? 'ui.click' : null;
}

export function installUiSounds(toggleMute: () => void): void {
  const unlock = (): void => {
    unlockAudio();
    startMusic();
  };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });

  document.addEventListener(
    'click',
    (event) => {
      const control = (event.target as Element | null)?.closest?.('[data-sound], button');
      const cue = control ? clickCue(control) : null;
      if (cue) {
        playCue(cue);
      }
    },
    true,
  );

  let hovered: Element | null = null;
  document.addEventListener('pointerover', (event) => {
    const pointed =
      (event.target as Element | null)?.closest?.('[data-hand-card], [data-pick], [data-tilt]') ?? null;
    if (pointed && pointed !== hovered) {
      playCue('ui.hover');
    }
    hovered = pointed;
  });

  window.addEventListener('keydown', (event) => {
    const focused = event.target as HTMLElement | null;
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (focused?.closest('input, textarea, select, [contenteditable="true"]')) {
      return;
    }
    if (event.key.toLowerCase() === 'm' || event.code === 'KeyM') {
      toggleMute();
    }
  });
}
