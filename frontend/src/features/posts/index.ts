// Public API of the posts feature: import from here, not from inner files.
export { default as postsSlice, fetchPosts, selectStatus } from './postsSlice';
export { PostFilter } from './components/PostFilter';
export { PostTable } from './components/PostTable';
export { PostPagination } from './components/PostPagination';
export { PostForm } from './components/PostForm';
