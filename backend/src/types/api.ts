import type { Post, NewPost } from '../models/post.model.ts';

// Shapes of the HTTP requests and responses of the posts API (also documented in docs/openapi.ts).

/** Body of every error response (400, 404, 500). */
export interface ErrorResponse { error: string }

/**
 * Body of POST /api/posts as it arrives: it comes from the client, so it can't be trusted.
 * Every field may be missing or of any type until the controller validates it.
 */
export type CreatePostRequest = { [K in keyof NewPost]?: unknown };

/** URL parameters of DELETE /api/posts/:id (always strings in Express). */
export interface PostIdParams { id: string }

/** Response bodies. */
export type ListPostsResponse = Post[];
export type PostResponse = Post | ErrorResponse;

/** What an error passed to the error handler may carry (e.g. body-parser sets status 400 on bad JSON). */
export interface HttpError { message: string; status?: number; statusCode?: number }
