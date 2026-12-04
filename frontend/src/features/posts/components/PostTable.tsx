import type { AnimationEvent } from 'react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import {
  PAGE_SIZE, deletePost, postRemoved, createdShown, setFilter, selectFilter, selectHasPosts,
  selectPagination, selectDeleting, selectIsDeletingAny, selectCreating, selectCreatedId,
} from '../postsSlice';
import { Icon } from '../../../shared/ui/icons';
import { Busy } from '../../../shared/ui/Busy';

export function PostTable() {
  const dispatch = useAppDispatch();
  const { items: visible } = useAppSelector(selectPagination); // only the current page
  const deleting = useAppSelector(selectDeleting); // the post being deleted, if any
  const deletingAny = useAppSelector(selectIsDeletingAny); // one delete at a time: the other rows wait
  const creating = useAppSelector(selectCreating); // Eliminar waits while a post is being saved
  const createdId = useAppSelector(selectCreatedId);
  const hasPosts = useAppSelector(selectHasPosts);
  const filter = useAppSelector(selectFilter);

  // Row animations (CSS) end here: a deleted row is removed after fading out; a new row stops being "new".
  function onRowAnimationEnd(e: AnimationEvent<HTMLTableRowElement>, id: number) {
    if (e.target !== e.currentTarget) return; // ignore animations of elements inside the row
    if (deleting?.id === id && deleting.leaving) dispatch(postRemoved(id));
    else if (id === createdId) dispatch(createdShown());
  }

  async function onDelete(id: number) {
    try {
      await dispatch(deletePost(id)).unwrap();
      toast.success('Post eliminado exitosamente.');
    } catch (err) {
      toast.error(`No se pudo eliminar el post: ${(err as Error).message}.`);
    }
  }

  return (
    <table className="posts">
      <colgroup><col className="col-name" /><col /><col className="col-action" /></colgroup>
      <thead><tr><th>Nombre</th><th>Descripción</th><th>Acción</th></tr></thead>
      <tbody>
        {/* Two empty states: no posts at all, or a filter that matched nothing. */}
        {visible.length === 0 && (
          <tr><td colSpan={3} className="empty">
            {hasPosts && filter ? (
              <>
                <div className="empty-icon" aria-hidden="true"><Icon name="searchOff" slot="" /></div>
                <p className="empty-title">No hay posts con ese nombre</p>
                <md-text-button onClick={() => dispatch(setFilter(''))}>Ver todos los posts</md-text-button>
              </>
            ) : (
              <>
                <div className="empty-icon" aria-hidden="true"><Icon name="inbox" slot="" /></div>
                <p className="empty-title">No hay información</p>
                <p className="empty-hint">Crea el primer post con el formulario de abajo.</p>
              </>
            )}
          </td></tr>
        )}
        {visible.map((p) => {
          const isDeleting = deleting?.id === p.id;
          const rowClass = isDeleting && deleting.leaving ? 'row-leave' : p.id === createdId ? 'row-enter' : undefined;
          return (
            // Long text is cut off with "…"; hovering the row shows the whole record (native tooltip).
            <tr key={p.id} className={rowClass} onAnimationEnd={(e) => onRowAnimationEnd(e, p.id)}
              title={`Nombre: ${p.name}\nDescripción: ${p.description}`}>
              <td data-label="Nombre">{p.name}</td>
              <td data-label="Descripción">{p.description}</td>
              <td data-label="Acción">
                <Busy busy={isDeleting} label="Eliminando…">
                  <md-text-button className="danger" has-icon disabled={deletingAny || creating} onClick={() => onDelete(p.id)}>
                    <Icon name="delete" />Eliminar
                  </md-text-button>
                </Busy>
              </td>
            </tr>
          );
        })}
        {/* Empty rows so the table keeps the height of a full page (the "No hay información" row is a full page tall by itself). */}
        {Array.from({ length: visible.length ? PAGE_SIZE - visible.length : 0 }, (_, i) => (
          <tr key={`filler-${i}`} className="filler" aria-hidden="true"><td colSpan={3} /></tr>
        ))}
      </tbody>
    </table>
  );
}
