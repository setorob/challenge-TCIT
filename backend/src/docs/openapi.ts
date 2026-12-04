// OpenAPI 3.0 spec for the API, served by Swagger UI at /api/docs (raw JSON at /api/docs.json).
const post = { $ref: '#/components/schemas/Post' };
const error = (description: string, example: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' }, example: { error: example } } },
});
const serverError = error('Unexpected error (e.g. the database is down)', 'internal server error');

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Challenge API', version: '1.0.0', description: 'Posts with a name and a description.' },
  paths: {
    '/api/posts': {
      get: {
        tags: ['posts'],
        summary: 'List all posts, oldest first',
        responses: {
          200: { description: 'All posts', content: { 'application/json': { schema: { type: 'array', items: post } } } },
          500: serverError,
        },
      },
      post: {
        tags: ['posts'],
        summary: 'Create a post',
        requestBody: {
          required: true,
          content: { 'application/json': {
            schema: { $ref: '#/components/schemas/NewPost' },
            example: { name: 'Hola', description: 'Mi primer post' },
          } },
        },
        responses: {
          201: { description: 'The created post', content: { 'application/json': { schema: post } } },
          400: error('Missing or blank name/description, or malformed JSON', 'name and description are required'),
          500: serverError,
        },
      },
    },
    '/api/posts/{id}': {
      delete: {
        tags: ['posts'],
        summary: 'Delete a post',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'The deleted post', content: { 'application/json': { schema: post } } },
          404: error('No post with that id', 'post not found'),
          500: serverError,
        },
      },
    },
  },
  components: {
    schemas: {
      NewPost: {
        type: 'object',
        required: ['name', 'description'],
        properties: {
          name: { type: 'string', minLength: 1, description: 'Trimmed; must not be blank' },
          description: { type: 'string', minLength: 1, description: 'Trimmed; must not be blank' },
        },
      },
      Post: {
        allOf: [
          { type: 'object', required: ['id'], properties: { id: { type: 'integer', example: 1 } } },
          { $ref: '#/components/schemas/NewPost' },
        ],
      },
      Error: { type: 'object', required: ['error'], properties: { error: { type: 'string' } } },
    },
  },
};
