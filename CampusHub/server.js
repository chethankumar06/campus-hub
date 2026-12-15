const http = require('http');
const fs = require('fs');
const path = require('path');

const root = __dirname;
const dataFile = path.join(root, 'data', 'campushub.json');
const allowedKeys = new Set(['ch_users', 'ch_items', 'ch_orders', 'ch_stock']);
const subscribers = new Set();
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

fs.mkdirSync(path.dirname(dataFile), { recursive: true });
let state = {
  ch_users: [],
  ch_items: [],
  ch_orders: [],
  ch_stock: {}
};

try {
  state = { ...state, ...JSON.parse(fs.readFileSync(dataFile, 'utf8')) };
} catch (error) {
  if (error.code !== 'ENOENT') console.error('Could not read saved data:', error);
}

function writeState() {
  fs.writeFileSync(dataFile, JSON.stringify(state, null, 2));
  subscribers.forEach(response => {
    response.write('data: ' + JSON.stringify(state) + '\n\n');
  });
}

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', chunk => {
      body += chunk;
      if (body.length > 2_000_000) {
        reject(new Error('Request is too large'));
        request.destroy();
      }
    });
    request.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    request.on('error', reject);
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');

  if (url.pathname === '/api/state' && request.method === 'GET') {
    sendJson(response, 200, state);
    return;
  }

  if (url.pathname === '/api/events' && request.method === 'GET') {
    response.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });
    response.write('data: ' + JSON.stringify(state) + '\n\n');
    subscribers.add(response);
    request.on('close', () => subscribers.delete(response));
    return;
  }

  if (url.pathname.startsWith('/api/state/') && request.method === 'POST') {
    const key = decodeURIComponent(url.pathname.slice('/api/state/'.length));
    if (!allowedKeys.has(key)) {
      sendJson(response, 400, { error: 'Unknown shared data key' });
      return;
    }
    try {
      const body = await readJson(request);
      state[key] = body.value;
      writeState();
      sendJson(response, 200, { ok: true, value: state[key] });
    } catch (error) {
      sendJson(response, 400, { error: 'Invalid JSON' });
    }
    return;
  }

  let relativePath = decodeURIComponent(url.pathname);
  if (relativePath === '/') relativePath = '/index.html';
  const filePath = path.resolve(root, '.' + relativePath);
  if (!filePath.startsWith(root + path.sep)) {
    sendJson(response, 403, { error: 'Forbidden' });
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500);
      response.end(error.code === 'ENOENT' ? 'Not found' : 'Server error');
      return;
    }
    response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    response.end(content);
  });
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, () => {
  console.log('CampusHub is running at http://localhost:' + port);
});
