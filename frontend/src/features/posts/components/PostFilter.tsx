import { useRef, useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectFilter, selectIsDeletingAny, setFilter } from '../postsSlice';
import { Icon } from '../../../shared/ui/icons';
import { submitOnEnter } from '../../../shared/ui/submitOnEnter';

export function PostFilter() {
  const dispatch = useAppDispatch();
  const [filter, setValue] = useState('');
  const fieldRef = useRef<HTMLElement>(null);
  const locked = useAppSelector(selectIsDeletingAny); // the table must not change while a row is being deleted

  // The filter can also be cleared from outside (the table's "Ver todos los posts"): empty the field too.
  // Adjusting state during render is React's recommended way to react to a changed value (no effect needed).
  const applied = useAppSelector(selectFilter);
  const [prevApplied, setPrevApplied] = useState(applied);
  if (applied !== prevApplied) {
    setPrevApplied(applied);
    if (applied === '') setValue('');
  }
  // Buscar only when it would change the table: not during a delete, and not for the filter already applied
  // (this includes an empty field with no filter, where clicking would look like it does nothing).
  const canSearch = !locked && filter.trim() !== applied;

  function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSearch) return; // e.g. Enter pressed in the field during a delete, or nothing new to search
    dispatch(setFilter(filter.trim()));
  }

  // Clearing shows all posts again right away (no need to press Buscar) and keeps focus in the field.
  function onClear() {
    setValue('');
    dispatch(setFilter(''));
    fieldRef.current?.focus();
  }

  return (
    <form className="row" onSubmit={onSearch} onKeyDown={submitOnEnter}>
      <md-outlined-text-field ref={fieldRef} label="Filtro de Nombre" name="filter" value={filter}
        has-trailing-icon={filter !== ''}
        onInput={(e) => setValue((e.currentTarget as HTMLInputElement).value)}>
        {filter !== '' && (
          <md-icon-button slot="trailing-icon" type="button" aria-label="Limpiar filtro" disabled={locked} onClick={onClear}>
            <Icon name="close" slot="" />
          </md-icon-button>
        )}
      </md-outlined-text-field>
      <md-outlined-button has-icon disabled={!canSearch}><Icon name="search" />Buscar</md-outlined-button>
    </form>
  );
}
