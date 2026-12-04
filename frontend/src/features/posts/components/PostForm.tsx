import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { createPost, selectCreating, selectIsDeletingAny } from '../postsSlice';
import { Icon } from '../../../shared/ui/icons';
import { Busy } from '../../../shared/ui/Busy';
import { submitOnEnter } from '../../../shared/ui/submitOnEnter';

const valueOf = (e: FormEvent<HTMLElement>) => (e.currentTarget as HTMLInputElement).value;

export function PostForm() {
  const dispatch = useAppDispatch();
  const creating = useAppSelector(selectCreating);
  const deleting = useAppSelector(selectIsDeletingAny); // Crear waits while a post is being deleted
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const canSubmit = Boolean(name.trim() && description.trim()) && !creating && !deleting;

  async function onCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    try {
      await dispatch(createPost({ name, description })).unwrap();
      setName('');
      setDescription('');
      toast.success('Post guardado exitosamente.');
    } catch (err) {
      toast.error(`No se pudo guardar el post: ${(err as Error).message}.`);
    }
  }

  return (
    <form className="row" onSubmit={onCreate} onKeyDown={submitOnEnter}>
      <md-outlined-text-field label="Nombre" name="name" value={name}
        onInput={(e) => setName(valueOf(e))} disabled={creating} />
      <md-outlined-text-field label="Descripción" name="description" value={description}
        onInput={(e) => setDescription(valueOf(e))} disabled={creating} />
      <Busy busy={creating} label="Guardando…">
        <md-filled-button has-icon disabled={!canSubmit}><Icon name="add" />Crear</md-filled-button>
      </Busy>
    </form>
  );
}
