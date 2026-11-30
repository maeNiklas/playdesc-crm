import { requireAdmin } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { stages as loadStages } from '@/lib/queries';
import { ActionForm } from '@/app/components/ActionForm';
import { saveStage } from '../../actions';
import { StageDelete } from '../users/client';

export async function generateMetadata() { return { title: (await i18n()).t.settings.stages }; }

const KINDS = ['open', 'won', 'lost'];

export default async function Pipeline() {
  const [, { t }, stages] = await Promise.all([requireAdmin(), i18n(), loadStages()]);
  const nextPos = (stages.at(-1)?.position ?? 0) + 1;
  const kindSelect = (v: string) => (
    <select name="kind" defaultValue={v} aria-label={t.settings.kind}>{KINDS.map((k) => <option key={k} value={k}>{t.stageKind[k]}</option>)}</select>
  );
  return (
    <section className="card">
      <h2>{t.settings.stages}</h2>
      <p className="muted small">{t.settings.stagesHelp}</p>
      {stages.map((s) => (
        <div key={s.id} style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
          <ActionForm action={saveStage} className="form" extra={<StageDelete id={s.id} name={s.name} />}>
            <input type="hidden" name="id" value={s.id} />
            <div className="row">
              <input name="position" type="number" defaultValue={s.position} aria-label={t.settings.order} style={{ width: 64 }} />
              <input name="name" defaultValue={s.name} aria-label={t.common.name} required style={{ flex: 1, minWidth: 140 }} />
              <input name="probability" type="number" min={0} max={100} defaultValue={s.probability} aria-label={t.settings.probabilityPct} style={{ width: 72 }} />
              <span className="muted small">%</span>
              {kindSelect(s.kind)}
            </div>
          </ActionForm>
        </div>
      ))}
      <h2 style={{ marginTop: 16 }}>{t.settings.newStage}</h2>
      <ActionForm action={saveStage} resetOnOk submit={t.settings.addStage}>
        <div className="row">
          <input name="position" type="number" defaultValue={nextPos} aria-label={t.settings.order} style={{ width: 64 }} />
          <input name="name" placeholder={t.common.name} aria-label={t.common.name} required style={{ flex: 1, minWidth: 140 }} />
          <input name="probability" type="number" min={0} max={100} defaultValue={50} aria-label={t.settings.probabilityPct} style={{ width: 72 }} />
          <span className="muted small">%</span>
          {kindSelect('open')}
        </div>
      </ActionForm>
    </section>
  );
}
