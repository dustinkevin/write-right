import type { IncomingMessage, ServerResponse } from 'http';
import { handleTranslateKo, serveVercelPost } from '../shared/coachService';

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  await serveVercelPost(req, res, handleTranslateKo);
}
