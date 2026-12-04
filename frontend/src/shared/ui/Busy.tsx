import type { ReactNode } from 'react';

// While `busy`, a spinner takes the place of the button (children). The button is only hidden
// (visibility), so it keeps its space and nothing around it moves; screen readers announce the spinner's label.
export function Busy({ busy, label, children }: { busy: boolean; label: string; children: ReactNode }) {
  return (
    <span className={busy ? 'busy-slot busy' : 'busy-slot'}>
      {children}
      {busy && <md-circular-progress indeterminate aria-label={label} />}
    </span>
  );
}
