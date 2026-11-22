import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
]);

const server = createServer(async (request, response) => {
  const asset = assets.get(request.url);
  if (!asset) {
    response.writeHead(404).end();
    return;
  }

  const [file, contentType] = asset;
  try {
    const body = await readFile(new URL(`./app/${file}`, import.meta.url));
    response.writeHead(200, { 'Content-Type': `${contentType}; charset=utf-8` });
    response.end(body);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
});

const host = process.env.TAKENLIJST_HOST ?? '127.0.0.1';
server.listen(Number(process.env.TAKENLIJST_PORT ?? 8000), host, () => {
  const { address, port, family } = server.address();
  console.log(`Takenlijst: http://${family === 'IPv6' ? `[${address}]` : address}:${port}/`);
});
