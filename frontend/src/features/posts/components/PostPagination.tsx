import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectPagination, selectIsDeletingAny, setPage } from '../postsSlice';
import { Icon } from '../../../shared/ui/icons';

// Previous/next page controls under the table. Always rendered, so it can fade/collapse in and out (CSS)
// when the list grows past one page or shrinks back to one; while collapsed it is hidden from screen readers (aria-hidden) and focus (inert).
export function PostPagination() {
  const dispatch = useAppDispatch();
  const { items, page, pageCount, start, total } = useAppSelector(selectPagination);
  const locked = useAppSelector(selectIsDeletingAny); // stay on this page until the delete finishes
  const shown = pageCount > 1;

  return (
    <div className={shown ? 'pagination-wrap' : 'pagination-wrap collapsed'} aria-hidden={!shown} inert={!shown}>
      <div className="pagination-clip">
        <nav className="pagination md-typescale-body-medium" aria-label="Paginación">
          <span className="range">{start + 1}–{start + items.length} de {total}</span>
          <md-icon-button aria-label="Página anterior" disabled={locked || page === 1} onClick={() => dispatch(setPage(page - 1))}>
            <Icon name="chevronLeft" slot="" />
          </md-icon-button>
          <span>Página {page} de {pageCount}</span>
          <md-icon-button aria-label="Página siguiente" disabled={locked || page === pageCount} onClick={() => dispatch(setPage(page + 1))}>
            <Icon name="chevronRight" slot="" />
          </md-icon-button>
        </nav>
      </div>
    </div>
  );
}
