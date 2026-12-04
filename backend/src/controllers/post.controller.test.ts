import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import * as Post from '../models/post.model.ts';
import { app } from '../app.ts';

vi.mock('../models/post.model.ts', () => ({ findAll: vi.fn(), create: vi.fn(), remove: vi.fn() }));
const model = vi.mocked(Post);

beforeEach(() => vi.resetAllMocks());

describe('GET /api/posts', () => {
  it('returns every post from the model', async () => {
    model.findAll.mockResolvedValue([{ id: 1, name: 'a', description: 'b' }]);
    const res = await request(app).get('/api/posts');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 1, name: 'a', description: 'b' }]);
  });
});

describe('POST /api/posts', () => {
  it('creates a post with trimmed fields and returns 201', async () => {
    model.create.mockResolvedValue({ id: 7, name: 'Hola', description: 'Mundo' });
    const res = await request(app).post('/api/posts').send({ name: '  Hola ', description: ' Mundo  ' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 7, name: 'Hola', description: 'Mundo' });
    expect(model.create).toHaveBeenCalledWith({ name: 'Hola', description: 'Mundo' });
  });

  it.each([
    ['missing body', undefined],
    ['missing description', { name: 'a' }],
    ['blank name', { name: '   ', description: 'b' }],
    ['non-string name', { name: 5, description: 'b' }],
  ])('rejects %s with 400', async (_case, body) => {
    const res = await request(app).post('/api/posts').send(body);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'name and description are required' });
    expect(model.create).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/posts/:id', () => {
  it('returns the deleted post', async () => {
    model.remove.mockResolvedValue({ id: 3, name: 'a', description: 'b' });
    const res = await request(app).delete('/api/posts/3');
    expect(res.status).toBe(200);
    expect(model.remove).toHaveBeenCalledWith(3);
  });

  it('returns 404 when the post does not exist', async () => {
    model.remove.mockResolvedValue(undefined);
    const res = await request(app).delete('/api/posts/99');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'post not found' });
  });

  it('treats a non-numeric id as missing', async () => {
    model.remove.mockResolvedValue(undefined);
    const res = await request(app).delete('/api/posts/abc');
    expect(res.status).toBe(404);
    expect(model.remove).toHaveBeenCalledWith(0);
  });
});
