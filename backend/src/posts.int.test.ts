import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { app } from './app.ts';
import { db } from './config/db.ts';

beforeEach(() => db.query('TRUNCATE posts RESTART IDENTITY'));
afterAll(() => db.end());

describe('posts API against a real database', () => {
  it('creates, lists and deletes a post', async () => {
    const created = await request(app).post('/api/posts').send({ name: ' Hola ', description: 'Mundo' });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ id: 1, name: 'Hola', description: 'Mundo' });

    const list = await request(app).get('/api/posts');
    expect(list.body).toEqual([{ id: 1, name: 'Hola', description: 'Mundo' }]);

    const deleted = await request(app).delete('/api/posts/1');
    expect(deleted.status).toBe(200);
    expect((await request(app).get('/api/posts')).body).toEqual([]);
  });

  it('lists posts oldest first', async () => {
    await request(app).post('/api/posts').send({ name: 'first', description: 'x' });
    await request(app).post('/api/posts').send({ name: 'second', description: 'x' });
    const { body } = await request(app).get('/api/posts');
    expect(body.map((p: { name: string }) => p.name)).toEqual(['first', 'second']);
  });

  it('does not store invalid posts', async () => {
    expect((await request(app).post('/api/posts').send({ name: '', description: 'x' })).status).toBe(400);
    expect((await db.query('SELECT count(*)::int AS n FROM posts')).rows[0].n).toBe(0);
  });

  it('stores SQL injection attempts as plain text (parameterized queries)', async () => {
    const name = "x'); DROP TABLE posts; --";
    const description = "' OR '1'='1";
    const created = await request(app).post('/api/posts').send({ name, description });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ id: 1, name, description }); // saved exactly as typed

    // the table still exists and holds only that post
    expect((await request(app).get('/api/posts')).body).toEqual([{ id: 1, name, description }]);
  });

  it('does not run SQL injected through the id in the URL', async () => {
    await request(app).post('/api/posts').send({ name: 'keep me', description: 'x' });
    // "1 OR 1=1" is not a number: becomes 0, so nothing matches and nothing is deleted
    expect((await request(app).delete('/api/posts/1%20OR%201=1')).status).toBe(404);
    expect((await request(app).delete("/api/posts/1;%20DROP%20TABLE%20posts")).status).toBe(404);
    expect((await request(app).get('/api/posts')).body).toHaveLength(1);
  });

  it('returns 404 when deleting a missing post', async () => {
    expect((await request(app).delete('/api/posts/123')).status).toBe(404);
  });

  it('serves the OpenAPI spec and Swagger UI', async () => {
    const spec = await request(app).get('/api/docs.json');
    expect(spec.status).toBe(200);
    expect(Object.keys(spec.body.paths)).toEqual(['/api/posts', '/api/posts/{id}']);
    const ui = await request(app).get('/api/docs/');
    expect(ui.status).toBe(200);
    expect(ui.text).toContain('swagger-ui');
  });
});
