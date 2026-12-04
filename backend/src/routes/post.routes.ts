import { Router } from 'express';
import * as posts from '../controllers/post.controller.ts';

export const postRoutes = Router()
  .get('/', posts.list)
  .post('/', posts.create)
  .delete('/:id', posts.remove);
