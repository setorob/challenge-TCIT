import { useEffect } from 'react';
import { Toaster } from 'sonner';
import { useAppDispatch, useAppSelector } from './hooks';
import { PostFilter, PostTable, PostPagination, PostForm, fetchPosts, selectStatus } from '../features/posts';
import { Icon } from '../shared/ui/icons';
import '../shared/ui/material';
import './App.css';

export default function App() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectStatus);
  useEffect(() => { dispatch(fetchPosts()); }, [dispatch]);

  return (
    <>
      <header className="top-bar">
        <h1 className="md-typescale-title-large">Challenge TCIT - Posts</h1>
      </header>
      <main>
        <Toaster position="bottom-center" richColors closeButton toastOptions={{ closeButtonAriaLabel: 'Cerrar notificación' }} />
        {status === 'failed' ? (
          <section role="alert" className="card problem">
            <Icon name="error" slot="" />
            <p className="md-typescale-body-large">
              El sitio presenta problemas en este momento. Intenta nuevamente más tarde.
            </p>
            <md-filled-button has-icon onClick={() => dispatch(fetchPosts())}>
              <Icon name="refresh" />Reintentar
            </md-filled-button>
          </section>
        ) : status === 'succeeded' ? (
          <>
            <section className="card"><PostFilter /></section>
            <section className="card table-card delay-1"><PostTable /><PostPagination /></section>
            <section className="card delay-2">
              <h2 className="md-typescale-title-medium">Nuevo post</h2>
              <PostForm />
            </section>
          </>
        ) : (
          <div role="status" className="loading">
            <md-circular-progress indeterminate aria-hidden="true" />
            <span className="md-typescale-body-large">Cargando…</span>
          </div>
        )}
      </main>
    </>
  );
}
