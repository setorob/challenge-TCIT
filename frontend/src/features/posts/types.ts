export interface Post { id: number; name: string; description: string }
export type NewPost = Omit<Post, 'id'>;

// Request and response bodies of the posts API (errors: ApiError in shared/api/client.ts).
export type CreatePostRequest = NewPost; // POST /api/posts
export type ListPostsResponse = Post[];  // GET /api/posts
export type PostResponse = Post;         // POST /api/posts (201) and DELETE /api/posts/:id
