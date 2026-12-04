// Material Symbols from the `material-symbols` font: <md-icon> draws the glyph whose name it contains (ligature).
// Use inside a button with `has-icon`.
import 'material-symbols/outlined.css';

const names = {
  search: 'search',
  close: 'close',
  chevronLeft: 'chevron_left',
  chevronRight: 'chevron_right',
  add: 'add',
  delete: 'delete',
  refresh: 'refresh',
  error: 'error',
  inbox: 'inbox',
  searchOff: 'search_off',
};

export function Icon({ name, slot = 'icon' }: { name: keyof typeof names; slot?: string }) {
  return <md-icon slot={slot}>{names[name]}</md-icon>;
}
