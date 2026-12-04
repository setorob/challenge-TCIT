import { db } from '../config/db.ts';

export interface Post { id: number; name: string; description: string }
export type NewPost = Omit<Post, 'id'>;

export async function findAll(): Promise<Post[]> {
  const { rows } = await db.query<Post>('SELECT id, name, description FROM posts ORDER BY id');
  return rows;
}

export async function create({ name, description }: NewPost): Promise<Post> {
  const { rows } = await db.query<Post>(
    'INSERT INTO posts (name, description) VALUES ($1, $2) RETURNING *', [name, description]);
  return rows[0];
}

export async function remove(id: number): Promise<Post | undefined> {
  const { rows } = await db.query<Post>('DELETE FROM posts WHERE id = $1 RETURNING *', [id]);
  return rows[0];
}
