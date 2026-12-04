import { configureStore } from '@reduxjs/toolkit';
import { postsSlice } from '../features/posts';

// A factory so tests can create a fresh store each time.
export const makeStore = () => configureStore({ reducer: { [postsSlice.reducerPath]: postsSlice.reducer } });
export const store = makeStore();

type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
