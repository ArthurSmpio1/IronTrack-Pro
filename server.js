/**
 * Gym Tracker — servidor HTTP nativo (sem dependências externas)
 * Lê e grava arquivos JSON na pasta data/
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  const defaults = {
    'profile.json': {
      name: '', age: null, height: null, weight: null,
      goalWeight: null, objective: 'hipertrofia', notes: '', updatedAt: null
    },
    'exercises.json': [],
    'workouts.json': []
  };

  for (const [file, value] of Object.entries(defaults)) {
    const fp = path.join(DATA_DIR, file);
    if (!fs.existsSync(fp)) {
      fs.writeFileSync(fp, JSON.stringify(value, null, 2), 'utf8');
    }
  }
}

function readJSON(filename) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, filename), 'utf8'));
  } catch {
    return null;
  }
}

function writeJSON(filename, data) {
  try {
    fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
}

function send(res, status, body, contentType = 'application/json; charset=utf-8') {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(payload);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 2e6) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  let filePath = path.join(ROOT, pathname === '/' ? 'index.html' : pathname);
  if (!filePath.startsWith(ROOT)) {
    return send(res, 403, { error: 'Forbidden' });
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(ROOT, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': type });
    res.end(content);
  } catch {
    send(res, 404, { error: 'Not found' });
  }
}

async function handleAPI(req, res, pathname) {
  const method = req.method;

  if (method === 'OPTIONS') {
    return send(res, 204, '');
  }

  try {
    if (pathname === '/api/profile') {
      if (method === 'GET') {
        const data = readJSON('profile.json');
        return data ? send(res, 200, data) : send(res, 500, { error: 'Erro ao ler perfil' });
      }
      if (method === 'PUT') {
        const body = await parseBody(req);
        const profile = { ...body, updatedAt: new Date().toISOString() };
        return writeJSON('profile.json', profile)
          ? send(res, 200, profile)
          : send(res, 500, { error: 'Erro ao salvar perfil' });
      }
    }

    if (pathname === '/api/exercises') {
      if (method === 'GET') {
        const data = readJSON('exercises.json');
        return data !== null ? send(res, 200, data) : send(res, 500, { error: 'Erro ao ler exercícios' });
      }
      if (method === 'POST') {
        const body = await parseBody(req);
        if (!body.name || !body.name.trim()) return send(res, 400, { error: 'Nome do exercício é obrigatório' });
        const exercises = readJSON('exercises.json') || [];
        const newEx = {
          id: 'ex-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
          name: body.name.trim(),
          muscleGroup: body.muscleGroup || 'outros',
          createdAt: new Date().toISOString()
        };
        exercises.push(newEx);
        return writeJSON('exercises.json', exercises)
          ? send(res, 201, newEx)
          : send(res, 500, { error: 'Erro ao salvar exercício' });
      }
    }

    const exMatch = pathname.match(/^\/api\/exercises\/([^/]+)$/);
    if (exMatch) {
      const id = decodeURIComponent(exMatch[1]);
      if (method === 'PUT') {
        const body = await parseBody(req);
        const exercises = readJSON('exercises.json') || [];
        const idx = exercises.findIndex(e => e.id === id);
        if (idx === -1) return send(res, 404, { error: 'Exercício não encontrado' });
        exercises[idx] = {
          ...exercises[idx],
          name: (body.name && body.name.trim()) || exercises[idx].name,
          muscleGroup: body.muscleGroup || exercises[idx].muscleGroup
        };
        return writeJSON('exercises.json', exercises)
          ? send(res, 200, exercises[idx])
          : send(res, 500, { error: 'Erro ao atualizar exercício' });
      }
      if (method === 'DELETE') {
        let exercises = readJSON('exercises.json') || [];
        const before = exercises.length;
        exercises = exercises.filter(e => e.id !== id);
        if (exercises.length === before) return send(res, 404, { error: 'Exercício não encontrado' });
        return writeJSON('exercises.json', exercises)
          ? send(res, 200, { success: true })
          : send(res, 500, { error: 'Erro ao excluir exercício' });
      }
    }

    if (pathname === '/api/workouts') {
      if (method === 'GET') {
        const data = readJSON('workouts.json');
        return data !== null ? send(res, 200, data) : send(res, 500, { error: 'Erro ao ler treinos' });
      }
      if (method === 'POST') {
        const body = await parseBody(req);
        if (!body.exercises || !body.exercises.length) return send(res, 400, { error: 'Adicione pelo menos um exercício' });
        const workouts = readJSON('workouts.json') || [];
        const newWo = {
          id: 'wo-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
          date: body.date || new Date().toISOString().slice(0, 10),
          bodyWeight: body.bodyWeight != null ? body.bodyWeight : null,
          exercises: body.exercises,
          notes: body.notes || '',
          createdAt: new Date().toISOString()
        };
        workouts.push(newWo);
        workouts.sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.createdAt) - new Date(a.createdAt));
        if (!writeJSON('workouts.json', workouts)) return send(res, 500, { error: 'Erro ao salvar treino' });
        if (newWo.bodyWeight != null) {
          const profile = readJSON('profile.json') || {};
          profile.weight = newWo.bodyWeight;
          profile.updatedAt = new Date().toISOString();
          writeJSON('profile.json', profile);
        }
        return send(res, 201, newWo);
      }
    }

    const woMatch = pathname.match(/^\/api\/workouts\/([^/]+)$/);
    if (woMatch) {
      const id = decodeURIComponent(woMatch[1]);
      if (method === 'PUT') {
        const body = await parseBody(req);
        const workouts = readJSON('workouts.json') || [];
        const idx = workouts.findIndex(w => w.id === id);
        if (idx === -1) return send(res, 404, { error: 'Treino não encontrado' });
        workouts[idx] = {
          ...workouts[idx],
          date: body.date || workouts[idx].date,
          bodyWeight: body.bodyWeight != null ? body.bodyWeight : workouts[idx].bodyWeight,
          exercises: body.exercises || workouts[idx].exercises,
          notes: body.notes != null ? body.notes : workouts[idx].notes,
          updatedAt: new Date().toISOString()
        };
        workouts.sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.createdAt) - new Date(a.createdAt));
        return writeJSON('workouts.json', workouts)
          ? send(res, 200, workouts[idx])
          : send(res, 500, { error: 'Erro ao atualizar treino' });
      }
      if (method === 'DELETE') {
        let workouts = readJSON('workouts.json') || [];
        const before = workouts.length;
        workouts = workouts.filter(w => w.id !== id);
        if (workouts.length === before) return send(res, 404, { error: 'Treino não encontrado' });
        return writeJSON('workouts.json', workouts)
          ? send(res, 200, { success: true })
          : send(res, 500, { error: 'Erro ao excluir treino' });
      }
    }

    send(res, 404, { error: 'Rota não encontrada' });
  } catch (err) {
    console.error(err);
    send(res, 500, { error: err.message || 'Erro interno' });
  }
}

ensureDataFiles();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const pathname = url.pathname;

  if (pathname.startsWith('/api/')) {
    await handleAPI(req, res, pathname);
  } else {
    serveStatic(req, res, pathname);
  }
});

server.listen(PORT, () => {
  console.log('Gym Tracker rodando em http://localhost:' + PORT);
  console.log('Sem dependencias externas — apenas Node.js nativo.');
});
