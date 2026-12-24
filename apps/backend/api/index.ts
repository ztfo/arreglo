import { createApp } from '../src/app.js';

const app = createApp();

// Express parses the body itself
export const config = { api: { bodyParser: false } };

export default function handler(req: any, res: any) {
  app(req, res);
}
