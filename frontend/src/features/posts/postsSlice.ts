import { createSlice, createAsyncThunk, createSelector, type PayloadAction } from '@reduxjs/toolkit';
import * as postsApi from './postsApi';
import type { Post, NewPost } from './types';

export const PAGE_SIZE = 5;

type LoadStatus = 'loading' | 'succeeded' | 'failed';

interface PostsState {
  items: Post[];
  filter: string;
  page: number;         // 1-based; selectPagination clamps it to the pages that exist
  status: LoadStatus;   // load of the list (App starts it on its first render)
  creating: boolean;
  // The post being deleted, from the click until its row has faded out (only one at a time: everything else is
  // locked meanwhile). `leaving`: deleted on the server, the row is fading out (postRemoved takes it out of items).
  deleting: { id: number; leaving: boolean } | null;
  createdId: number | null; // the post just created, so its row can play the enter animation once
}

export const fetchPosts = createAsyncThunk('posts/fetch', () => postsApi.getAll());
export const createPost = createAsyncThunk('posts/create', (post: NewPost) => postsApi.create(post));
export const deletePost = createAsyncThunk('posts/delete', (id: number) => postsApi.remove(id));

const initialState: PostsState = {
  items: [], filter: '', page: 1, status: 'loading', creating: false, deleting: null, createdId: null,
};

// The filter and pagination run in the browser over the full list (the API returns all posts in one call).
const matches = (p: Post, filter: string) => p.name.toLowerCase().includes(filter.toLowerCase());
const pageCountOf = (count: number) => Math.max(1, Math.ceil(count / PAGE_SIZE));

// Memoized so components don't re-render on unrelated state changes.
const selectFiltered = createSelector(
  [(s: PostsState) => s.items, (s: PostsState) => s.filter],
  (items, filter) => items.filter((p) => matches(p, filter)),
);

const selectPage = createSelector([selectFiltered, (s: PostsState) => s.page], (posts, wanted) => {
  const pageCount = pageCountOf(posts.length);
  const page = Math.min(Math.max(wanted, 1), pageCount); // e.g. after deleting the last post of the last page
  const start = (page - 1) * PAGE_SIZE;
  return { items: posts.slice(start, start + PAGE_SIZE), page, pageCount, start, total: posts.length };
});

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    // A new search starts again from the first page.
    setFilter: (state, action: PayloadAction<string>) => { state.filter = action.payload; state.page = 1; },
    setPage: (state, action: PayloadAction<number>) => { state.page = action.payload; },
    // The deleted row finished fading out: now take it out of the list (and end the delete lock).
    postRemoved: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter((p) => p.id !== action.payload);
      state.deleting = null;
    },
    // The new row finished its enter animation (so it doesn't replay when the row mounts again).
    createdShown: (state) => { state.createdId = null; },
  },
  extraReducers: (b) => b
    .addCase(fetchPosts.pending, (s) => { s.status = 'loading'; })
    .addCase(fetchPosts.fulfilled, (s, a) => { s.items = a.payload; s.status = 'succeeded'; })
    .addCase(fetchPosts.rejected, (s) => { s.status = 'failed'; })
    .addCase(createPost.pending, (s) => { s.creating = true; })
    .addCase(createPost.fulfilled, (s, a) => {
      s.items.push(a.payload);
      s.creating = false;
      s.createdId = a.payload.id;
      s.page = pageCountOf(s.items.filter((p) => matches(p, s.filter)).length); // go to the last page, where the new post is
    })
    .addCase(createPost.rejected, (s) => { s.creating = false; })
    .addCase(deletePost.pending, (s, a) => { s.deleting = { id: a.meta.arg, leaving: false }; })
    // Deleted on the server: keep the row while it fades out; PostTable dispatches postRemoved when it's done.
    .addCase(deletePost.fulfilled, (s) => { if (s.deleting) s.deleting.leaving = true; })
    .addCase(deletePost.rejected, (s) => { s.deleting = null; }),
  selectors: {
    selectPagination: selectPage, // the current page of the filtered posts + page info
    selectStatus: (s) => s.status,
    selectCreating: (s) => s.creating,
    selectDeleting: (s) => s.deleting,
    selectIsDeletingAny: (s) => s.deleting !== null,
    selectCreatedId: (s) => s.createdId,
    selectFilter: (s) => s.filter,              // the applied filter (what Buscar searched for)
    selectHasPosts: (s) => s.items.length > 0, // any posts at all, ignoring the filter
  },
});

export const { setFilter, setPage, postRemoved, createdShown } = postsSlice.actions;
export const {
  selectPagination, selectStatus, selectCreating, selectDeleting, selectIsDeletingAny,
  selectCreatedId, selectFilter, selectHasPosts,
} = postsSlice.selectors;
export default postsSlice;
