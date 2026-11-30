'use client';

import { useState, useTransition } from 'react';
import { ActionForm } from '@/app/components/ActionForm';
import { useI18n } from '@/app/components/I18n';
import { FIELD_TYPES, type CustomField, type FieldObject } from '@/lib/fields';
import { deleteField, moveField, saveField } from '../../actions';

export function AddField({ object }: { object: FieldObject }) {
  const { t } = useI18n();
  const [type, setType] = useState<string>('text');
  return (
    <ActionForm action={saveField} resetOnOk submit={t.fields.add} pendingLabel={t.task.adding} key={object}>
      <input type="hidden" name="object" value={object} />
      <div className="fields">
        <label>{t.fields.label}<input name="label" required maxLength={80} /></label>
        <label>{t.fields.type}
          <select name="type" value={type} onChange={(e) => setType(e.target.value)}>
            {FIELD_TYPES.map((x) => <option key={x} value={x}>{t.fields.types[x]}</option>)}
          </select>
        </label>
        {type === 'select' && <label className="wide">{t.fields.options} <span className="muted">({t.fields.optionsHelp})</span><textarea name="options" rows={3} required /></label>}
      </div>
    </ActionForm>
  );
}

export function FieldRow({ field, first, last }: { field: CustomField; first: boolean; last: boolean }) {
  const { t } = useI18n();
  const [edit, setEdit] = useState(false);
  const [pending, start] = useTransition();
  if (edit) return (
    <tr><td colSpan={4} style={{ padding: 12, whiteSpace: 'normal' }}>
      <ActionForm action={async (s, f) => { const r = await saveField(s, f); if (r?.ok) setEdit(false); return r; }}
        extra={<button type="button" className="btn" onClick={() => setEdit(false)}>{t.common.cancelEdit}</button>}>
        <input type="hidden" name="id" value={field.id} />
        <input type="hidden" name="object" value={field.object} />
        <div className="fields">
          <label>{t.fields.label}<input name="label" defaultValue={field.label} required maxLength={80} /></label>
          {field.type === 'select' && <label className="wide">{t.fields.options} <span className="muted">({t.fields.optionsHelp})</span>
            <textarea name="options" rows={3} defaultValue={field.options.join('\n')} required /></label>}
        </div>
      </ActionForm>
    </td></tr>
  );
  return (
    <tr>
      <td><span className="name">{field.label}</span></td>
      <td className="muted">{t.fields.types[field.type]}{field.type === 'select' ? `: ${field.options.join(', ')}` : ''}</td>
      <td className="muted"><code>{field.key}</code></td>
      <td className="num">
        <span className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
          <button type="button" className="btn btn-sm" disabled={pending || first} aria-label={t.fields.up} onClick={() => start(() => moveField(field.id, -1))}>↑</button>
          <button type="button" className="btn btn-sm" disabled={pending || last} aria-label={t.fields.down} onClick={() => start(() => moveField(field.id, 1))}>↓</button>
          <button type="button" className="btn btn-sm" onClick={() => setEdit(true)}>{t.common.edit}</button>
          <button type="button" className="linkbtn" disabled={pending} onClick={() => { if (confirm(t.fields.confirmDelete(field.label))) start(() => deleteField(field.id)); }}>{t.common.delete}</button>
        </span>
      </td>
    </tr>
  );
}
