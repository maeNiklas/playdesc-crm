import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { activitiesFor, tasksFor, type Ref } from '@/lib/queries';
import { Timeline } from './Timeline';
import { ActivityComposer, TaskComposer, TaskList } from './client';

type Hide = 'company' | 'contact' | 'deal';

/** Logga aktivitet + historik för en post. */
export async function RelatedActivity({ refs, hide }: { refs: Ref; hide: Hide }) {
  const [activities, { t }] = await Promise.all([activitiesFor(refs), i18n()]);
  return <>
    <section className="card">
      <h2>{t.activity.log}</h2>
      <ActivityComposer refs={refs} />
    </section>
    <section className="card">
      <h2>{t.activity.history}</h2>
      <Timeline items={activities} hide={hide} />
    </section>
  </>;
}

/** Uppgifter kopplade till en post. */
export async function RelatedTasks({ refs, hide }: { refs: Ref; hide: Hide }) {
  const [{ me }, members, tasks, { t }] = await Promise.all([requireMember(), listMembers(), tasksFor(refs), i18n()]);
  return (
    <section className="card">
      <h2>{t.task.title}</h2>
      <TaskList tasks={tasks} hide={hide} showAssignee />
      <div style={{ marginTop: 12 }}><TaskComposer refs={refs} members={members} me={me.email} /></div>
    </section>
  );
}
