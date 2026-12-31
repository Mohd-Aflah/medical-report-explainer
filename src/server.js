// Local web server. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { read, explain, UserError } from './report.js';
import { chooser, describe } from './local.js';
import { find } from './files.js';
const MAX = 20 * 1024 * 1024;
/** `client` is a Claude client, a local model, or a function that chooses one for each request. */
export const createServer = (client) => {
  const choose = typeof client === 'function' ? client : async () => client;
  return http.createServer(async (req, res) => {
    const json = (code, data) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(data));
    res.setHeader('x-content-type-options', 'nosniff');
    // An address that cannot be read, such as "//", finds nothing. Unchecked, it would stop the whole server.
    if (!URL.canParse(req.url, 'http://localhost')) return json(404, { error: 'Not found.' });
    const url = new URL(req.url, 'http://localhost'),
      path = url.pathname;
    try {
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? ''))
        return json(403, { error: 'Open this app through localhost.' });
      if (req.method === 'POST' && req.headers.origin && req.headers.origin !== `http://${req.headers.host}`)
        return json(403, { error: 'Request blocked: it came from another site.' });
      if (req.method === 'GET') {
        const file = await find(path);
        if (file) return res.writeHead(200, { 'content-type': file.type }).end(file.body);
        if (path === '/api/ai') return json(200, await describe(await choose()));
      }
      if (req.method === 'POST' && path === '/api/explain') {
        const parts = [];
        let n = 0;
        for await (const c of req) {
          n += c.length;
          if (n > MAX) throw new UserError('That file is too large. The limit is 20 MB.');
          parts.push(c);
        }
        const stop = new AbortController();
        res.on('close', () => stop.abort());
        return json(
          200,
          await read(
            await choose(),
            Buffer.concat(parts),
            url.searchParams.get('language'),
            stop.signal,
            url.searchParams.get('as') === 'text',
          ),
        );
      }
      json(404, { error: 'Not found.' });
    } catch (e) {
      if (!(e instanceof UserError)) console.error(e.name, e.message);
      if (!res.headersSent && !res.destroyed) json(e instanceof UserError ? 422 : 502, { error: explain(e) });
    }
  });
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 3000;
  createServer(chooser(new Anthropic())).listen(port, '127.0.0.1', () =>
    console.log(`Medical report explainer is running at http://localhost:${port}`),
  );
}
