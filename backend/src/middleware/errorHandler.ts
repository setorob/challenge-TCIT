import type { NextFunction, Request, Response } from 'express';
import type { ErrorResponse, HttpError } from '../types/api.ts';

export const notFound = (_req: Request, res: Response<ErrorResponse>) => {
  res.status(404).json({ error: 'not found' });
};

// JSON instead of Express's default HTML error page, so the frontend can always parse the body.
export const errorHandler = (err: HttpError, _req: Request, res: Response<ErrorResponse>, _next: NextFunction) => {
  const status = err.status ?? err.statusCode ?? 500; // e.g. 400 for malformed JSON bodies
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status < 500 ? err.message : 'internal server error' });
};
