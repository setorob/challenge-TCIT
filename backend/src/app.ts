import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { postRoutes } from './routes/post.routes.ts';
import { notFound, errorHandler } from './middleware/errorHandler.ts';
import { openapi } from './docs/openapi.ts';

export const app = express()
  .use(express.json())
  .use('/api/posts', postRoutes)
  .get('/api/docs.json', (_req, res) => { res.json(openapi); })
  .use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi))
  .use(notFound)
  .use(errorHandler);
