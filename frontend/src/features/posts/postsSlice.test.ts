import { describe, it, expect } from 'vitest';
import postsSlice, {
  fetchPosts, createPost, deletePost, setFilter, setPage, selectDeleting, selectIsDeletingAny,
  selectPagination, PAGE_SIZE, postRemoved, createdShown,
} from './postsSlice';

const reducer = postsSlice.reducer;
const a = { id: 1, name: 'Alfa', description: 'x' };
const b = { id: 2, name: 'Beta', description: 'y' };
const init = reducer(undefined, { type: '@@init' });

describe('postsSlice reducer', () => {
  it('starts loading and empty', () => {
    expect(init).toEqual({
      items: [], filter: '', page: 1, status: 'loading', creating: false, deleting: null, createdId: null,
    });
  });

  it('tracks the list load status', () => {
    const loading = reducer(init, fetchPosts.pending('r', undefined));
    expect(loading.status).toBe('loading');
    expect(reducer(loading, fetchPosts.fulfilled([a], 'r', undefined))).toMatchObject({ status: 'succeeded', items: [a] });
    expect(reducer(loading, fetchPosts.rejected(new Error('down'), 'r', undefined)).status).toBe('failed');
  });

  it('sets creating while a post is being created', () => {
    const arg = { name: 'Beta', description: 'y' };
    const pending = reducer(init, createPost.pending('r', arg));
    expect(pending.creating).toBe(true);
    expect(reducer(pending, createPost.fulfilled(b, 'r', arg))).toMatchObject({ creating: false, items: [b] });
    expect(reducer(pending, createPost.rejected(new Error('x'), 'r', arg))).toMatchObject({ creating: false, items: [] });
  });

  it('tracks which post is being deleted', () => {
    const loaded = reducer(init, fetchPosts.fulfilled([a, b], 'r', undefined));
    const pending = reducer(loaded, deletePost.pending('r', 1));
    expect(pending.deleting).toEqual({ id: 1, leaving: false });
    expect(reducer(pending, deletePost.rejected(new Error('x'), 'r', 1))).toMatchObject({ items: [a, b], deleting: null });
  });

  it('keeps a deleted post while its row fades out, then removes it', () => {
    const loaded = reducer(init, fetchPosts.fulfilled([a, b], 'r', undefined));
    const deleted = reducer(reducer(loaded, deletePost.pending('r', 1)), deletePost.fulfilled(a, 'r', 1));
    // still listed and still locked, but marked as leaving (the row plays its fade-out)
    expect(deleted).toMatchObject({ items: [a, b], deleting: { id: 1, leaving: true } });
    expect(reducer(deleted, postRemoved(1))).toMatchObject({ items: [b], deleting: null });
  });

  it('remembers the post just created until its row has played the enter animation', () => {
    const arg = { name: 'Beta', description: 'y' };
    const created = reducer(init, createPost.fulfilled(b, 'r', arg));
    expect(created.createdId).toBe(2);
    expect(reducer(created, createdShown()).createdId).toBeNull();
  });
});

describe('postsSlice selectors', () => {
  const root = (s: typeof init) => ({ posts: s });

  it('filters posts by name, case-insensitively', () => {
    const loaded = reducer(init, fetchPosts.fulfilled([a, b], 'r', undefined));
    expect(selectPagination(root(reducer(loaded, setFilter('alf')))).items).toEqual([a]);
    expect(selectPagination(root(loaded)).items).toEqual([a, b]);
  });

  it('returns the same array when nothing changed (memoized)', () => {
    const state = root(reducer(init, fetchPosts.fulfilled([a], 'r', undefined)));
    expect(selectPagination(state)).toBe(selectPagination(state));
  });

  it('exposes the post being deleted', () => {
    expect(selectDeleting(root(reducer(init, deletePost.pending('r', 9))))).toEqual({ id: 9, leaving: false });
  });

  it('tells whether any post is being deleted', () => {
    expect(selectIsDeletingAny(root(init))).toBe(false);
    expect(selectIsDeletingAny(root(reducer(init, deletePost.pending('r', 9))))).toBe(true);
  });
});

describe('pagination (in the browser)', () => {
  const root = (s: typeof init) => ({ posts: s });
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `post ${i + 1}`, description: 'x' }));
  const loaded = (n: number) => reducer(init, fetchPosts.fulfilled(many(n), 'r', undefined));

  it(`shows ${PAGE_SIZE} posts per page`, () => {
    const p1 = selectPagination(root(loaded(12)));
    expect(p1).toMatchObject({ page: 1, pageCount: 3, start: 0, total: 12 });
    expect(p1.items.map((p) => p.id)).toEqual([1, 2, 3, 4, 5]);
    const p3 = selectPagination(root(reducer(loaded(12), setPage(3))));
    expect(p3.items.map((p) => p.id)).toEqual([11, 12]);
  });

  it('has one (empty) page when there are no posts', () => {
    expect(selectPagination(root(init))).toMatchObject({ page: 1, pageCount: 1, items: [], total: 0 });
  });

  it('paginates the filtered list and goes back to page 1 on a new search', () => {
    const onPage2 = reducer(loaded(12), setPage(2));
    const searched = reducer(onPage2, setFilter('post 1')); // post 1, 10, 11, 12
    expect(searched.page).toBe(1);
    expect(selectPagination(root(searched))).toMatchObject({ pageCount: 1, total: 4 });
  });

  it('clamps to the last page when that page empties (e.g. after a delete)', () => {
    const onPage3 = reducer(loaded(11), setPage(3)); // page 3 holds only post 11
    const deleted = reducer(reducer(onPage3, deletePost.fulfilled(many(11)[10], 'r', 11)), postRemoved(11));
    expect(selectPagination(root(deleted))).toMatchObject({ page: 2, pageCount: 2 });
  });

  it('jumps to the last page after creating a post, where the new post is', () => {
    const arg = { name: 'nuevo', description: 'x' };
    const created = reducer(loaded(5), createPost.fulfilled({ id: 6, ...arg }, 'r', arg));
    expect(created.page).toBe(2);
    expect(selectPagination(root(created)).items.map((p) => p.id)).toEqual([6]);
  });
});
