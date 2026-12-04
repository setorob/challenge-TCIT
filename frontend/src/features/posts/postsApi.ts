import { request } from '../../shared/api/client';
import type { CreatePostRequest, ListPostsResponse, PostResponse } from './types';

const base = '/api/posts';

export const getAll = () => request<ListPostsResponse>(base);
export const create = (post: CreatePostRequest) =>
  request<PostResponse>(base, { method: 'POST', body: JSON.stringify(post) });
export const remove = (id: number) => request<PostResponse>(`${base}/${id}`, { method: 'DELETE' });
