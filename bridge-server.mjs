// ModelKöprü Local Agent Bridge — loopback-only, project-scoped, approval-gated.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const PORT = Number(process.env.PORT || 8787);
const requestedRoot = path.resolve(process.argv[2] || process.cwd());
fs.mkdirSync(requestedRoot, { recursive: true });
const ROOT = fs.realpathSync(requestedRoot);
const HOST = '127.0.0.1';
const TOKEN_FILE = path.join(os.homedir(), '.modelkopru-bridge-token');
const TOKEN = (() => {
  try { return fs.readFileSync(TOKEN_FILE, 'utf8').trim(); }
  catch {
    const token = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(TOKEN_FILE, token, { mode: 0o600, flag: 'wx' });
    return token;
  }
})();
try { fs.chmodSync(TOKEN_FILE, 0o600); } catch {}
const HISTORY = path.join(ROOT, '.modelkopru-history');
const pending = new Map();
const MAX_BODY = 3_000_000;
const BLOCKED = new Set(['.git', 'node_modules', '.modelkopru-history', '.env', '.ssh']);
const COMMANDS = new Set(['check', 'test', 'build', 'lint']);
const logs = [];

function log(action, details = {}) {
  logs.push({ at: new Date().toISOString(), action, ...details });
  if (logs.length > 500) logs.shift();
}
function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Private-Network': 'true' });
  res.end(JSON.stringify(data));
}
function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > MAX_BODY) { reject(new Error('İstek gövdesi çok büyük')); req.destroy(); } });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('Geçersiz JSON')); } });
    req.on('error', reject);
  });
}
function safe(rel = '.') {
  if (typeof rel !== 'string' || rel.includes('\0') || path.isAbsolute(rel)) throw new Error('Geçersiz dosya yolu');
  const parts = rel.split(/[\\/]+/).filter(Boolean);
  if (parts.some(p => p === '..' || BLOCKED.has(p) || p.startsWith('.env'))) throw new Error('Bu yol güvenlik nedeniyle engellendi');
  const target = path.resolve(ROOT, rel || '.');
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) throw new Error('Proje klasörü dışına erişim engellendi');
  let cursor = ROOT;
  for (const part of parts) {
    cursor = path.join(cursor, part);
    try { if (fs.lstatSync(cursor).isSymbolicLink()) throw new Error('Sembolik bağlantılara erişim engellendi'); }
    catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  return target;
}
function diffText(oldText, newText) {
  const a = (oldText || '').split('\n'), b = (newText || '').split('\n');
  // Bounded, readable line diff (LCS); reject pathological files.
  if (a.length * b.length > 250000) return `--- eski (${a.length} satır)\n+++ yeni (${b.length} satır)\n[Dosya büyük: satır farkı yerine tam içerik gösteriliyor]`;
  const dp = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    dp[i][j] = a[i] === b[j] ? dp[i+1][j+1] + 1 : Math.max(dp[i+1][j], dp[i][j+1]);
  const out = ['--- mevcut', '+++ önerilen']; let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push(' ' + a[i]); i++; j++; }
    else if (j < b.length && (i === a.length || dp[i][j+1] >= dp[i+1][j])) out.push('+' + b[j++]);
    else out.push('-' + a[i++]);
  }
  return out.join('\n');
}
function walk(dir = ROOT, prefix = '') {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (BLOCKED.has(ent.name) || ent.name.startsWith('.env')) continue;
    const rel = path.posix.join(prefix, ent.name);
    const full = path.join(dir, ent.name);
    if (ent.isSymbolicLink()) continue;
    if (ent.isDirectory()) { out.push({ path: rel, type: 'dir' }); out.push(...walk(full, rel)); }
    else if (ent.isFile()) out.push({ path: rel, type: 'file', size: fs.statSync(full).size });
    if (out.length >= 3000) return out.slice(0, 3000);
  }
  return out;
}
function auth(req, res) {
  if (req.socket.remoteAddress !== '127.0.0.1' && req.socket.remoteAddress !== '::ffff:127.0.0.1' && req.socket.remoteAddress !== '::1') {
    json(res, 403, { error: 'Yalnızca yerel bağlantı kabul edilir' }); return false;
  }
  const origin = req.headers.origin;
  if (origin) {
    let parsed;
    try { parsed = new URL(origin); } catch { json(res, 403, { error: 'Origin engellendi' }); return false; }
    const allowed = ['localhost', '127.0.0.1'].includes(parsed.hostname) &&
      ['http:', 'https:', 'capacitor:', 'ionic:'].includes(parsed.protocol);
    if (!allowed) { json(res, 403, { error: 'Origin engellendi' }); return false; }
  }
  if (req.url?.startsWith('/api/health')) return true;
  const supplied = req.headers.authorization?.replace(/^Bearer\s+/i, '') || '';
  const a = Buffer.from(supplied), b = Buffer.from(TOKEN);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) { json(res, 401, { error: 'Köprü anahtarı geçersiz' }); return false; }
  return true;
}
function runCommand(name) {
  const args = name === 'git-status' ? ['status', '--short'] : name === 'git-diff' ? ['diff', '--stat'] : ['run', name, '--if-present'];
  const bin = name === 'git-status' ? 'git' : process.platform === 'win32' ? 'npm.cmd' : 'npm';
  return new Promise(resolve => {
    const child = spawn(bin, args, { cwd: ROOT, shell: false, windowsHide: true, env: { ...process.env, CI: '1' } });
    let stdout = '', stderr = '', timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); setTimeout(() => child.kill('SIGKILL'), 2000).unref(); }, 60000);
    child.stdout.on('data', d => { stdout += d.toString(); if (stdout.length > 200000) child.kill(); });
    child.stderr.on('data', d => { stderr += d.toString(); if (stderr.length > 200000) child.kill(); });
    child.on('close', code => { clearTimeout(timer); resolve({ code, stdout, stderr, timedOut }); });
    child.on('error', e => { clearTimeout(timer); resolve({ code: -1, stdout, stderr: e.message, timedOut }); });
  });
}
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': req.headers.origin || 'null', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Private-Network': 'true' }); return res.end(); }
  if (!auth(req, res)) return;
  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  try {
    if (url.pathname === '/api/health') return json(res, 200, { ok: true, root: ROOT, authRequired: true });
    if (url.pathname === '/api/project' && req.method === 'GET') return json(res, 200, { root: ROOT, name: path.basename(ROOT), platform: process.platform });
    if (url.pathname === '/api/tree' && req.method === 'GET') return json(res, 200, { files: walk() });
    if (url.pathname === '/api/mkdir' && req.method === 'POST') {
      const data = await body(req);
      if (data.confirm !== true || !data.path) throw new Error('Klasör oluşturmak için yol ve açık onay gerekli');
      const target = safe(data.path);
      if (fs.existsSync(target)) throw new Error('Bu yol zaten mevcut');
      fs.mkdirSync(target, { recursive: false });
      fs.mkdirSync(HISTORY, { recursive: true });
      const backup = `${Date.now()}-${crypto.randomUUID()}.json`;
      fs.writeFileSync(path.join(HISTORY, backup), JSON.stringify({ operation:'mkdir', path:data.path, appliedAt:Date.now() }));
      log('mkdir', { path: data.path, backup });
      return json(res, 200, { ok: true, path: data.path, backup });
    }
    if (url.pathname === '/api/read' && req.method === 'GET') {
      const rel = url.searchParams.get('path') || '';
      const file = safe(rel); const st = fs.statSync(file);
      if (!st.isFile() || st.size > 2_000_000) throw new Error('Dosya okunamıyor veya 2 MB sınırını aşıyor');
      log('read', { path: rel }); return json(res, 200, { path: rel, content: fs.readFileSync(file, 'utf8') });
    }
    if (url.pathname === '/api/search' && req.method === 'GET') {
      const q = (url.searchParams.get('q') || '').slice(0, 160);
      if (!q) throw new Error('Arama metni gerekli');
      const matches = [];
      for (const f of walk().filter(x => x.type === 'file').slice(0, 2000)) {
        if (f.size > 500000) continue;
        const lines = fs.readFileSync(safe(f.path), 'utf8').split('\n');
        lines.forEach((line, i) => { if (line.toLowerCase().includes(q.toLowerCase()) && matches.length < 100) matches.push({ path: f.path, line: i+1, text: line.slice(0, 300) }); });
        if (matches.length >= 100) break;
      }
      log('search', { query: q, count: matches.length }); return json(res, 200, { matches });
    }
    if (url.pathname === '/api/stage' && req.method === 'POST') {
      const data = await body(req);
      if (!['write', 'delete'].includes(data.operation) || !data.path || (data.operation === 'write' && typeof data.content !== 'string')) throw new Error('Geçersiz değişiklik');
      const target = safe(data.path);
      if (data.content?.length > 2_000_000) throw new Error('Dosya 2 MB sınırını aşıyor');
      const exists = fs.existsSync(target);
      if (data.operation === 'delete' && !exists) throw new Error('Silinecek dosya bulunamadı');
      if (exists && !fs.statSync(target).isFile()) throw new Error('Yalnızca dosyalar değiştirilebilir');
      const oldText = exists ? fs.readFileSync(target, 'utf8') : '';
      const id = crypto.randomUUID();
      const item = { id, operation: data.operation, path: data.path, oldText, content: data.content, existed: exists, createdAt: Date.now() };
      pending.set(id, item); log('stage', { id, operation: item.operation, path: item.path });
      return json(res, 200, { id, diff: diffText(oldText, data.operation === 'delete' ? '' : data.content), operation: item.operation, path: item.path });
    }
    if (url.pathname.startsWith('/api/stage/') && req.method === 'POST') {
      const id = url.pathname.split('/').pop(), item = pending.get(id);
      if (!item) throw new Error('Bekleyen değişiklik bulunamadı');
      const data = await body(req);
      if (data.decision === 'reject') { pending.delete(id); log('reject', { id, path: item.path }); return json(res, 200, { ok: true, decision: 'rejected' }); }
      if (data.decision !== 'accept' || data.confirm !== true) throw new Error('Uygulamak için açık kullanıcı onayı gerekli');
      const target = safe(item.path);
      const nowExists = fs.existsSync(target);
      const nowText = nowExists ? fs.readFileSync(target, 'utf8') : '';
      if (nowExists !== item.existed || nowText !== item.oldText) throw new Error('Dosya öneri hazırlanırken değişmiş. Yeniden okuyup öneriyi oluşturun.');
      fs.mkdirSync(HISTORY, { recursive: true });
      const backup = path.join(HISTORY, `${Date.now()}-${id}.json`);
      fs.writeFileSync(backup, JSON.stringify({ ...item, appliedAt: Date.now() }));
      if (item.operation === 'delete') fs.unlinkSync(target);
      else { fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, item.content, 'utf8'); }
      pending.delete(id); log('apply', { id, path: item.path, operation: item.operation });
      return json(res, 200, { ok: true, path: item.path, backup: path.basename(backup) });
    }
    if (url.pathname === '/api/undo' && req.method === 'POST') {
      const data = await body(req); const backup = path.basename(data.backup || '');
      if (!backup.endsWith('.json')) throw new Error('Geçersiz geri alma kaydı');
      const file = path.join(HISTORY, backup);
      const record = JSON.parse(fs.readFileSync(file, 'utf8'));
      const target = safe(record.path);
      const currentExists = fs.existsSync(target);
      if (record.operation === 'mkdir') {
        if (!currentExists || !fs.statSync(target).isDirectory()) throw new Error('Klasör artık mevcut değil; geri alma yapılamadı');
        if (fs.readdirSync(target).length) throw new Error('Klasör boş değil; içeriği silinmeden geri alma yapılamadı');
        fs.rmdirSync(target); log('undo', { path:record.path, backup, operation:'mkdir' });
        return json(res, 200, { ok:true });
      }
      const current = currentExists ? fs.readFileSync(target, 'utf8') : '';
      if (record.operation === 'delete') {
        if (currentExists) throw new Error('Dosya yeniden oluşturulmuş; üzerine yazılmadı');
        fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, record.oldText, 'utf8');
      } else {
        if (!currentExists || current !== record.content) throw new Error('Dosya değişmiş; güvenli geri alma yapılamadı');
        if (record.existed) fs.writeFileSync(target, record.oldText, 'utf8'); else fs.unlinkSync(target);
      }
      log('undo', { path: record.path, backup }); return json(res, 200, { ok: true });
    }
    if (url.pathname === '/api/commands' && req.method === 'GET') {
      const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
      return json(res, 200, { allowed: [...COMMANDS].filter(x => pkg.scripts?.[x]), readOnly: ['git-status','git-diff'] });
    }
    if (url.pathname === '/api/run' && req.method === 'POST') {
      const data = await body(req);
      if (data.confirm !== true) throw new Error('Komut çalıştırmak için açık kullanıcı onayı gerekli');
      if (!COMMANDS.has(data.command) && !['git-status','git-diff'].includes(data.command)) throw new Error('Komut izin listesinde değil');
      if (!['git-status','git-diff'].includes(data.command)) {
        const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
        if (!pkg.scripts?.[data.command]) throw new Error('Bu npm script projede tanımlı değil');
      }
      log('command-start', { command: data.command });
      const result = await runCommand(data.command);
      log('command-end', { command: data.command, code: result.code, timedOut: result.timedOut });
      return json(res, 200, result);
    }
    if (url.pathname === '/api/history' && req.method === 'GET') return json(res, 200, { logs, pending: [...pending.values()].map(x => ({ id:x.id, path:x.path, operation:x.operation, createdAt:x.createdAt })) });
    return json(res, 404, { error: 'Endpoint bulunamadı' });
  } catch (e) { log('error', { message: e.message }); return json(res, 400, { error: e.message }); }
});
server.listen(PORT, HOST, () => {
  console.log(`ModelKöprü köprüsü: http://${HOST}:${PORT}`);
  console.log(`Proje kökü: ${ROOT}`);
  console.log(`Gizli anahtar dosyası: ${TOKEN_FILE}`);
  console.log('Anahtarı ModelKöprü > Kodlama sekmesine yapıştırın. Bu terminali açık tutun.');
});
