import type { Request, Response } from 'express';
import * as Post from '../models/post.model.ts';
import type { CreatePostRequest, ListPostsResponse, PostIdParams, PostResponse } from '../types/api.ts';

// Request<Params, ResponseBody, RequestBody> and Response<ResponseBody> type what each handler reads and sends.

export async function list(_req: Request, res: Response<ListPostsResponse>) {
  res.json(await Post.findAll());
}

export async function create(req: Request<object, PostResponse, CreatePostRequest | undefined>, res: Response<PostResponse>) {
  const { name, description } = req.body ?? {}; // unknown until checked below
  if (typeof name !== 'string' || typeof description !== 'string' || !name.trim() || !description.trim()) {
    res.status(400).json({ error: 'name and description are required' });
    return;
  }
  res.status(201).json(await Post.create({ name: name.trim(), description: description.trim() }));
}

export async function remove(req: Request<PostIdParams>, res: Response<PostResponse>) {
  const post = await Post.remove(Number(req.params.id) || 0);
  if (!post) {
    res.status(404).json({ error: 'post not found' });
    return;
  }
  res.json(post);
}
