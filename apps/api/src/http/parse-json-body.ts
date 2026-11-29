import type { HttpRequest } from '@azure/functions';
import { validationError } from '../services/app-error';

export async function parseJsonBody(request: HttpRequest): Promise<unknown> {
  const text = await request.text();
  if (text.trim() === '') {
    throw validationError('Request body must not be empty');
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw validationError('Request body must be valid JSON');
  }
}
