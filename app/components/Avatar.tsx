import { colorFor, initials } from '@/lib/format';

export function Avatar({ label, round }: { label: string; round?: boolean }) {
  return <span className={`av${round ? ' round' : ''}`} style={{ background: colorFor(label) }}>{initials(label)}</span>;
}
