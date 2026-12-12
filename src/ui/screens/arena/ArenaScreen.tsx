import { useTranslation } from 'react-i18next';
import { Page } from '../../kit';
import { useStore } from '../../store';
import { ArenaStart } from './ArenaStart';
import { DraftView } from './DraftView';
import { HeroPick } from './HeroPick';
import { RunHub } from './RunHub';
import { RunRecord } from './RunRecord';

/** Arena Draft: shows the right step of the current run. */
export function ArenaScreen() {
  const { t } = useTranslation();
  const run = useStore((s) => s.arena);
  const go = useStore((s) => s.go);
  const body =
    !run || run.status === 'done' ? (
      <ArenaStart finished={run} />
    ) : run.status === 'hero' ? (
      <HeroPick run={run} />
    ) : run.status === 'draft' ? (
      <DraftView run={run} />
    ) : (
      <RunHub run={run} />
    );
  return (
    <Page
      title={t('arena.title')}
      onBack={() => go('menu')}
      extra={run && <RunRecord wins={run.wins} losses={run.losses} />}
    >
      {body}
    </Page>
  );
}
