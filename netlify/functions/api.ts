// Netlify Function that serves the CoastWatch Express API.
// netlify.toml rewrites /api/* to this function; data lives in Supabase.
import serverless from 'serverless-http';
import app from '../../apps/api/src/index';

export const handler = serverless(app, {
  request(req: { url?: string }) {
    // Depending on how the function is invoked, the path may arrive with the
    // function prefix; Express routes are all mounted under /api.
    if (req.url?.startsWith('/.netlify/functions/api')) {
      req.url = req.url.replace('/.netlify/functions/api', '/api');
    }
  }
});
