import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import * as Post from '../models/post.model.ts';
import { app } from '../app.ts';

vi.mock('../models/post.model.ts', () => ({ findAll: vi.fn(), create: vi.fn(), remove: vi.fn() }));

describe('error handling', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'not found' });
  });

  it('returns JSON 400 for a malformed JSON body', async () => {
    const res = await request(app).post('/api/posts').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('returns a generic JSON 500 and hides internal details', async () => {
    vi.mocked(Post.findAll).mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:55432'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(app).get('/api/posts');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'internal server error' });
    expect(log).toHaveBeenCalled();
  });
});
