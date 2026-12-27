(() => {
  'use strict';

  const STORAGE_KEY = 'modelkopru_v4';
  const IDB_NAME = 'ModelKopruDB';
  const IDB_STORE = 'state';

  // ---- Dual-Layer Persistent Storage (IndexedDB + localStorage) ----
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no-idb'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(key) {
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch { return null; }
  }

  async function idbSet(key, val) {
    try {
      const db = await openDB();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
      return true;
    } catch { return false; }
  }

  let storageWorks = true;
  function checkStorageWritable() {
    try {
      localStorage.setItem('__mk_test', '1');
      localStorage.removeItem('__mk_test');
      return true;
    } catch { return false; }
  }

  function todayKey() { return new Date().toISOString().slice(0, 10); }
  function nowShort() { return new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }

  function defaultProviders() {
    return [
      {
        id: 'openrouter-1', name: 'OpenRouter', type: 'openai', color: '#818cf8',
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        modelsUrl: 'https://openrouter.ai/api/v1/models',
        keyUrl: 'https://openrouter.ai/keys', keyPrefix: 'sk-or-', apiKey: '',
        enabled: true, selectedModels: ['openrouter/free', 'google/gemma-4-31b-it:free'],
        models: [
          { id: 'openrouter/free', label: 'Auto Free Router (200K)', isFree: true },
          { id: 'nvidia/nemotron-3.5-super-vl:free', label: 'Nemotron 3.5 Super VL (1M)', isFree: true },
          { id: 'nvidia/nemotron-3.5-lightning:free', label: 'Nemotron 3.5 Lightning (1M)', isFree: true },
          { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: 'Nemotron 3 Ultra 550B (1M)', isFree: true },
          { id: 'google/gemma-4-31b-it:free', label: 'Gemma 4 31B (262K)', isFree: true },
          { id: 'google/gemma-4-26b-a4b-it:free', label: 'Gemma 4 26B A4B (262K)', isFree: true },
          { id: 'recursive/flint-v1.1:free', label: 'Recursive Flint v1.1 (262K)', isFree: true },
          { id: 'particle-ai/particle-1:free', label: 'Particle-1 (1M)', isFree: true },
          { id: 'liquid/lfm-3-1.7b:free', label: 'Liquid LFM 3 1.7B (262K)', isFree: true },
          { id: 'cognitivecomputations/dolphin-mistral-24b-venice-edition', label: 'Dolphin Mistral 24B Venice (Sansürsüz)', isFree: false }
        ],
        systemPrompt: '', temperature: 0.7, maxTokens: 2048, userNote: '',
        limits: { rpm: 20, rpd: 50 },
        usage: { date: todayKey(), totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] },
        cooldownUntil: 0, lastError: ''
      },
      {
        id: 'gemini-1', name: 'Google Gemini', type: 'gemini', color: '#22d3ee',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
        modelsUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
        keyUrl: 'https://aistudio.google.com/apikey', keyPrefix: 'AIza', apiKey: '',
        enabled: true, selectedModels: ['gemini-3.8-flash'],
        models: [
          { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', isFree: true },
          { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', isFree: true },
          { id: 'gemini-4-neon', label: 'Gemini 4 Neon (API/Pro)', isFree: false },
          { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (API/Pro)', isFree: false },
          { id: 'gemini-4-argon', label: 'Gemini 4 Argon (API/Pro)', isFree: false },
          { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview (API/Pro)', isFree: false },
          { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', isFree: true },
          { id: 'gemma-4-31b-it', label: 'Gemma 4 31B IT', isFree: true }
        ],
        systemPrompt: '', temperature: 0.7, maxTokens: 2048, userNote: '',
        limits: { rpm: 10, rpd: 1500 },
        usage: { date: todayKey(), totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] },
        cooldownUntil: 0, lastError: ''
      },
      {
        id: 'groq-1', name: 'Groq', type: 'openai', color: '#fbbf24',
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        modelsUrl: 'https://api.groq.com/openai/v1/models',
        keyUrl: 'https://console.groq.com/keys', keyPrefix: 'gsk_', apiKey: '',
        enabled: true, selectedModels: ['openai/gpt-oss-120b'],
        models: [
          { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B', isFree: true },
          { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B', isFree: true },
          { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B', isFree: true }
        ],
        systemPrompt: '', temperature: 0.7, maxTokens: 2048, userNote: '',
        limits: { rpm: 30, rpd: 1000 },
        usage: { date: todayKey(), totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] },
        cooldownUntil: 0, lastError: ''
      },
      {
        id: 'venice-1', name: 'Venice AI', type: 'openai', color: '#c084fc',
        endpoint: 'https://api.venice.ai/api/v1/chat/completions',
        modelsUrl: 'https://api.venice.ai/api/v1/models',
        keyUrl: 'https://venice.ai/settings/api', keyPrefix: '', apiKey: '',
        enabled: false, selectedModels: ['venice-uncensored-1-2'],
        models: [
          { id: 'venice-uncensored-1-2', label: 'Venice Uncensored 1.2 (24B)', isFree: false }
        ],
        systemPrompt: '', temperature: 0.7, maxTokens: 2048, userNote: '',
        limits: { rpm: 30, rpd: 500 },
        usage: { date: todayKey(), totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] },
        cooldownUntil: 0, lastError: ''
      },
      {
        id: 'claude-1', name: 'Claude API', type: 'anthropic', color: '#f59e0b',
        endpoint: 'https://api.anthropic.com/v1/messages', modelsUrl: '',
        keyUrl: 'https://console.anthropic.com/settings/keys', keyPrefix: 'sk-ant-', apiKey: '',
        enabled: false, selectedModels: ['claude-sonnet-4-6'],
        models: [
          { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', isFree: false },
          { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', isFree: false },
          { id: 'claude-opus-4-6', label: 'Claude Opus 4.6', isFree: false }
        ],
        systemPrompt: '', temperature: 0.7, maxTokens: 2048, userNote: '',
        limits: { rpm: 50, rpd: 1000 },
        usage: { date: todayKey(), totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] },
        cooldownUntil: 0, lastError: ''
      },
      {
        id: 'openai-1', name: 'OpenAI API', type: 'openai', color: '#4ade80',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        modelsUrl: 'https://api.openai.com/v1/models',
        keyUrl: 'https://platform.openai.com/api-keys', keyPrefix: 'sk-', apiKey: '',
        enabled: false, selectedModels: ['gpt-4.1-mini'],
        models: [
          { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini', isFree: false },
          { id: 'gpt-4.1', label: 'GPT-4.1', isFree: false },
          { id: 'o4-mini', label: 'o4-mini', isFree: false }
        ],
        systemPrompt: '', temperature: 0.7, maxTokens: 2048, userNote: '',
        limits: { rpm: 60, rpd: 1000 },
        usage: { date: todayKey(), totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] },
        cooldownUntil: 0, lastError: ''
      }
    ];
  }

  function initialState() {
    return {
      demoMode: true,
      simpleMode: false,
      routingMode: 'auto',
      hiveMode: 'think',
      hiveSeats: ['openrouter-1::openrouter/free', 'gemini-1::gemini-3.8-flash', 'groq-1::openai/gpt-oss-120b'],
      hiveResults: [],
      failoverCount: 0,
      bossProviderId: 'gemini-1',
      bossAutoHire: true,
      bossDecisions: 0,
      bossRoster: [
        { id: 'r-init', title: 'Genel Asistan', specialty: 'genel', providerId: 'openrouter-1', modelId: 'openrouter/free', hiredAt: nowShort(), tasksCompleted: 0, note: 'Varsayılan' }
      ],
      providers: defaultProviders(),
      messages: [
        {
          id: 'welcome', role: 'assistant',
          content: 'Hazır. Bu sürüm **IndexedDB + localStorage** çift katmanlı kalıcı kayıt kullanır; telefonunuzda veya bilgisayarınızda sayfa yenilense bile **hiçbir ayar, anahtar veya sohbet silinmez**.\n\n**Kanallar** sekmesinde tek bir API anahtarıyla **birden çok model** seçip her birini kişiselleştirebilirsiniz.',
          providerName: 'ModelKöprü', model: 'Kalıcı Uygulama', color: '#818cf8',
          latencyMs: 0, promptTokens: 0, completionTokens: 0, trail: [], bossInfo: null, timestamp: nowShort()
        }
      ],
      logs: []
    };
  }

  function defaultSkills() {
    return [
      {
        id: 'sk-kod-mimari',
        name: 'Kod Mimarı',
        desc: 'Temiz, modüler ve üretime hazır kod üretimi',
        enabled: false,
        prompt: 'Kod yazarken modüler ve okunabilir yapı kur, hata yönetimini ekle, gereksiz bağımlılıklardan kaçın ve değişiklikleri kısa maddelerle özetle.'
      },
      {
        id: 'sk-hata-ayikla',
        name: 'Hata Ayıklayıcı',
        desc: 'Kök neden analizi ve adım adım debug',
        enabled: false,
        prompt: 'Bir hata verildiğinde önce kök nedeni bul, sonra en küçük güvenli düzeltmeyi öner ve doğrulamak için test komutunu paylaş.'
      },
      {
        id: 'sk-arastirma',
        name: 'Araştırma & Özet',
        desc: 'Kısa, karşılaştırmalı ve kaynak odaklı yanıt',
        enabled: false,
        prompt: 'Yanıtlarını gereksiz giriş olmadan doğrudan sonuçla başlat. Seçenekleri kısa bir karşılaştırma listesi veya tabloyla özetle; doğrulanmamış bilgiyi uydurma.'
      },
      {
        id: 'sk-yerel-kopru',
        name: 'Yerel Köprü Analizi',
        desc: 'bridge-server.mjs ile kendi proje klasörünü inceleme',
        enabled: false,
        prompt: 'Yalnızca kullanıcının kendi veya izinli proje klasörünü analiz et. Yerel köprü (127.0.0.1:8787) üzerinden /api/files ve /api/file çıktılarıyla çalış; izinsiz veya kapalı kaynaklı yazılımlara tersine mühendislik adımları üretme.'
      }
    ];
  }

  function activeSkillsPrompt() {
    const active = (state.skills || []).filter((s) => s && s.enabled && s.prompt);
    if (!active.length) return '';
    return active.map((s) => `[Skill: ${s.name}]\n${s.prompt}`).join('\n\n');
  }

  function parseSkillMarkdown(rawText, fallbackName) {
    let text = String(rawText || '').trim();
    let name = fallbackName || 'Yeni Skill';
    let desc = '';
    const fm = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
    if (fm) {
      const meta = fm[1];
      text = fm[2].trim();
      const mName = meta.match(/^name:\s*(.+)$/m);
      const mDesc = meta.match(/^description:\s*(.+)$/m);
      if (mName) name = mName[1].trim().replace(/^['"]|['"]$/g, '');
      if (mDesc) desc = mDesc[1].trim().replace(/^['"]|['"]$/g, '');
    }
    return { name, desc, prompt: text };
  }

  function normalizeState(raw) {
    if (!raw || !Array.isArray(raw.providers) || !raw.providers.length) return initialState();
    const today = todayKey();
    raw.providers.forEach((p) => {
      if (!Array.isArray(p.selectedModels) || !p.selectedModels.length) {
        p.selectedModels = [p.models?.[0]?.id || 'default'];
      }
      if (!p.usage) p.usage = { date: today, totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] };
      if (p.usage.date !== today) { p.usage.date = today; p.usage.todayRequests = 0; p.usage.recentTs = []; }
      if (!Array.isArray(p.usage.recentTs)) p.usage.recentTs = [];
      if (typeof p.systemPrompt !== 'string') p.systemPrompt = '';
      if (typeof p.temperature !== 'number') p.temperature = 0.7;
      if (typeof p.maxTokens !== 'number') p.maxTokens = 2048;
      if (typeof p.userNote !== 'string') p.userNote = '';
    });
    if (!Array.isArray(raw.bossRoster)) raw.bossRoster = [];
    if (!Array.isArray(raw.hiveSeats)) raw.hiveSeats = [];
    if (!Array.isArray(raw.hiveResults)) raw.hiveResults = [];
    if (!Array.isArray(raw.messages)) raw.messages = initialState().messages;
    if (!Array.isArray(raw.logs)) raw.logs = [];
    if (!Array.isArray(raw.skills)) raw.skills = defaultSkills();
    return raw;
  }

  let state = initialState();
  let isSending = false;
  let currentAbort = null;
  let queue = [];
  let pickerPid = null;
  let pickerFilter = 'all';
  let customPid = null;
  let confirmCb = null;
  let editingSkillId = null;

  function saveState() {
    const json = JSON.stringify(state);
    try { localStorage.setItem(STORAGE_KEY, json); } catch { storageWorks = false; }
    idbSet(STORAGE_KEY, json);
  }

  async function hydrateState() {
    storageWorks = checkStorageWritable();
    let loaded = null;
    const fromIdb = await idbGet(STORAGE_KEY);
    if (fromIdb) {
      try { loaded = JSON.parse(fromIdb); } catch {}
    }
    if (!loaded && storageWorks) {
      try {
        const fromLs = localStorage.getItem(STORAGE_KEY);
        if (fromLs) loaded = JSON.parse(fromLs);
      } catch {}
    }
    state = normalizeState(loaded);

    if (!storageWorks) {
      const w = $('storageWarn');
      w.classList.remove('hidden');
      w.textContent = 'Bu tarayıcı ortamı yerel kaydı kısıtlıyor. Ayarlarınızın kalıcı olması için uygulamayı telefon/bilgisayarda doğrudan açın veya Yedekle butonunu kullanın.';
    }
    renderAll();
  }

  // ---- Helpers ----
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const estTok = (t) => (t ? Math.max(1, Math.ceil(t.length / 4)) : 0);
  const isCool = (p) => p.cooldownUntil && p.cooldownUntil > Date.now();
  const coolSec = (p) => (isCool(p) ? Math.ceil((p.cooldownUntil - Date.now()) / 1000) : 0);
  const isEligible = (p) => p.enabled && (state.demoMode || !!p.apiKey.trim());
  const pruneRpm = (p) => {
    const cut = Date.now() - 60000;
    p.usage.recentTs = (p.usage.recentTs || []).filter((t) => t > cut);
    return p.usage.recentTs.length;
  };
  const allSlots = (onlyElig) => {
    const out = [];
    state.providers.forEach((p) => {
      if (onlyElig && !isEligible(p)) return;
      (p.selectedModels || []).forEach((mid) => out.push({ key: `${p.id}::${mid}`, provider: p, modelId: mid }));
    });
    return out;
  };

  function md(text) {
    return esc(text).split(/```([\s\S]*?)```/g).map((part, i) => {
      if (i % 2 === 1) {
        const lines = part.split('\n');
        const lang = lines[0].trim();
        const code = lang && /^[a-zA-Z0-9_+-]+$/.test(lang) ? lines.slice(1).join('\n') : part;
        return `<pre><code>${code.trim()}</code></pre>`;
      }
      return part
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
    }).join('');
  }

  function toast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .2s'; setTimeout(() => el.remove(), 220); }, 2800);
  }

  function confirmBox(title, desc, cb) {
    $('confirmTitle').textContent = title;
    $('confirmDesc').textContent = desc;
    confirmCb = cb;
    $('confirmModal').classList.remove('hidden');
  }

  function logEvent(name, model, status, ms, detail) {
    state.logs.unshift({
      time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      name, model, status, ms: Math.round(ms || 0), detail
    });
    if (state.logs.length > 50) state.logs.length = 50;
  }

  // ---- API Calls ----
  function demoReply(p, prompt, model) {
    const l = prompt.toLowerCase();
    const activeSkNames = (state.skills || []).filter((s) => s.enabled).map((s) => s.name);
    const note = [
      p.systemPrompt ? `Talimat: "${p.systemPrompt.slice(0, 45)}"` : '',
      activeSkNames.length ? `Skiller: ${activeSkNames.join(', ')}` : ''
    ].filter(Boolean).map((x) => `\n\n_${x}_`).join('');
    if (l.includes('python') || l.includes('scraper')) {
      return `**${p.name}** (\`${model}\`):\n\`\`\`python\nimport requests\nfrom bs4 import BeautifulSoup\nr = requests.get("https://example.com", timeout=10)\nsoup = BeautifulSoup(r.text, "html.parser")\nprint([h.get_text(strip=True) for h in soup.find_all("h1")])\n\`\`\`${note}`;
    }
    if (l.includes('rpm') || l.includes('rpd')) {
      return `**RPM**: dakikalık istek · **RPD**: günlük istek · **TPM**: dakikalık token · **TPD**: günlük token. Biri dolarsa \`429\` döner ve sistem sıradaki modele geçer.${note}`;
    }
    if (l.includes('e-posta') || l.includes('rapor')) {
      return `"Merhaba, gecikme için kusura bakmayın. Rapor üzerinde son kontrollerimi tamamlıyorum; yarın gün içinde paylaşacağım. Teşekkürler."${note}`;
    }
    if (l.includes('araştır') || l.includes('uzun')) {
      return `Uzun doküman için **Nemotron 3.5 Super VL** (1M), denge için **Gemini 3.8 Flash**, hız için **Groq (GPT-OSS 120B)** öne çıkar.${note}`;
    }
    return `**${p.name}** (\`${model}\`) Demo yanıtı: "${prompt.slice(0, 100)}"${note}`;
  }

  async function callProvider(p, messages, modelId, signal) {
    const start = performance.now();
    if (state.demoMode) {
      await new Promise((resolve, reject) => {
        const t = setTimeout(resolve, 260 + Math.random() * 260);
        if (signal) signal.addEventListener('abort', () => { clearTimeout(t); reject(Object.assign(new Error('Durduruldu'), { name: 'AbortError' })); }, { once: true });
      });
      if (isCool(p)) throw Object.assign(new Error(`HTTP 429 (${coolSec(p)}sn)`), { status: 429 });
      const last = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
      const text = demoReply(p, last, modelId);
      return { text, modelUsed: modelId, pTok: estTok(last), cTok: estTok(text), ms: performance.now() - start };
    }

    const key = p.apiKey.trim();
    if (!key) throw Object.assign(new Error('API anahtarı eksik'), { status: 401 });
    const sys = [p.systemPrompt, p.userNote ? `Kullanıcı notu: ${p.userNote}` : '', activeSkillsPrompt()].filter(Boolean).join('\n\n');

    if (p.type === 'gemini') {
      const url = `${p.endpoint.replace(/\/$/, '')}/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(sys ? { systemInstruction: { parts: [{ text: sys }] } } : {}),
          generationConfig: { temperature: p.temperature ?? 0.7, maxOutputTokens: p.maxTokens || 2048 },
          contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }))
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(data?.error?.message || `HTTP ${res.status}`), { status: res.status });
      const text = data?.candidates?.[0]?.content?.parts?.map((x) => x.text || '').join('') || '';
      return { text, modelUsed: modelId, pTok: data?.usageMetadata?.promptTokenCount || 0, cTok: data?.usageMetadata?.candidatesTokenCount || estTok(text), ms: performance.now() - start };
    }

    if (p.type === 'anthropic') {
      const res = await fetch(p.endpoint, {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: modelId, max_tokens: p.maxTokens || 2048, temperature: p.temperature ?? 0.7, ...(sys ? { system: sys } : {}), messages })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(data?.error?.message || `HTTP ${res.status}`), { status: res.status });
      const text = (data?.content || []).map((c) => c.text || '').join('');
      return { text, modelUsed: modelId, pTok: data?.usage?.input_tokens || 0, cTok: data?.usage?.output_tokens || estTok(text), ms: performance.now() - start };
    }

    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };
    if (p.endpoint.includes('openrouter.ai')) headers['X-Title'] = 'ModelKopru';
    const res = await fetch(p.endpoint, {
      method: 'POST', signal, headers,
      body: JSON.stringify({
        model: modelId,
        temperature: p.temperature ?? 0.7,
        max_tokens: p.maxTokens || 2048,
        messages: [...(sys ? [{ role: 'system', content: sys }] : []), ...messages]
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data?.error?.message || `HTTP ${res.status}`), { status: res.status });
    const text = data?.choices?.[0]?.message?.content || '';
    return { text, modelUsed: modelId, pTok: data?.usage?.prompt_tokens || 0, cTok: data?.usage?.completion_tokens || estTok(text), ms: performance.now() - start };
  }

  // ---- Coding-agent model adapter (OpenAI-compatible tool calling) ----
  window.ModelKopruCodingModel = {
    async complete(messages, tools, signal) {
      if (state.demoMode) throw new Error('Otonom ajan için Demo Modu kapatılmalı ve gerçek API kanalı seçili olmalı.');
      const slots = allSlots(true).filter(x => x.provider.type === 'openai' && !isCool(x.provider));
      if (!slots.length) throw new Error('Araç çağrısı destekleyen etkin OpenAI-uyumlu kanal bulunamadı. OpenRouter, OpenAI veya uyumlu bir kanal ekleyin.');
      let lastError;
      for (const slot of slots) {
        const p = slot.provider;
        try {
          const requestController = new AbortController();
          const timeout = setTimeout(() => requestController.abort(), 90000);
          const abortParent = () => requestController.abort();
          if (signal) { if (signal.aborted) requestController.abort(); else signal.addEventListener('abort', abortParent, { once:true }); }
          let response;
          try { response = await fetch(p.endpoint, {
            method: 'POST', signal: requestController.signal,
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.apiKey.trim()}`, ...(p.endpoint.includes('openrouter.ai') ? { 'X-Title': 'ModelKopru' } : {}) },
            body: JSON.stringify({ model: slot.modelId, temperature: 0.2, max_tokens: Math.min(p.maxTokens || 4096, 4096), messages: [
              ...(p.systemPrompt ? [{ role: 'system', content: p.systemPrompt }] : []),
              ...messages
            ], ...(tools?.length ? { tools, tool_choice: 'auto' } : {}) })
          }); } finally { clearTimeout(timeout); if (signal) signal.removeEventListener('abort', abortParent); }
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            const err = Object.assign(new Error(data?.error?.message || `HTTP ${response.status}`), { status: response.status });
            if (response.status === 429 || response.status >= 500 || (tools?.length && [400,404,422].includes(response.status))) { if (response.status === 429 || response.status >= 500) p.cooldownUntil = Date.now() + (response.status === 429 ? 30000 : 8000); lastError = err; continue; }
            throw err;
          }
          const message = data?.choices?.[0]?.message;
          if (!message) throw new Error('Model geçerli bir yanıt döndürmedi.');
          p.usage.totalRequests = (p.usage.totalRequests || 0) + 1;
          p.usage.todayRequests = (p.usage.todayRequests || 0) + 1;
          p.usage.promptTokens = (p.usage.promptTokens || 0) + (data?.usage?.prompt_tokens || 0);
          p.usage.completionTokens = (p.usage.completionTokens || 0) + (data?.usage?.completion_tokens || 0);
          p.usage.recentTs = [...(p.usage.recentTs || []), Date.now()].slice(-100);
          saveState(); renderAll();
          return { ...message, model: slot.modelId, provider: p.name };
        } catch (err) { if (err.name === 'AbortError') throw err; lastError = err; if (err.status && ![400,404,422,429,500,502,503,504].includes(err.status)) throw err; }
      }
      throw lastError || new Error('Uygun model yanıt vermedi.');
    }
  };

  // ---- Fetch Live Models ----
  async function fetchModels(pid, btn) {
    const p = state.providers.find((x) => x.id === pid);
    if (!p) return;
    btn.disabled = true;
    const orig = btn.textContent;
    btn.textContent = '...';
    try {
      if (state.demoMode && !p.apiKey.trim()) {
        openPicker(pid);
        toast(`${p.name}: ${p.models.length} model hazır`, 'info');
        return;
      }
      let list = [];
      if (p.type === 'gemini') {
        if (!p.apiKey.trim()) throw new Error('Önce API anahtarı girin');
        const res = await fetch(`${p.endpoint.replace(/\/$/, '')}?key=${encodeURIComponent(p.apiKey.trim())}`);
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d?.error?.message || `HTTP ${res.status}`);
        list = (d.models || [])
          .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
          .map((m) => {
            const mid = m.name.replace(/^models\//, '');
            const isFree = /(flash|gemma|hydrogen)/i.test(mid) && !/(pro|carbon|argon|neon)/i.test(mid);
            return { id: mid, label: m.displayName || mid, isFree };
          });
      } else if (p.type === 'anthropic') {
        list = p.models;
      } else {
        const url = p.modelsUrl || p.endpoint.replace(/\/chat\/completions$/, '/models');
        const headers = p.apiKey.trim() ? { Authorization: `Bearer ${p.apiKey.trim()}` } : {};
        const res = await fetch(url, { headers });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d?.error?.message || `HTTP ${res.status}`);
        list = (d.data || []).map((m) => ({
          id: m.id,
          label: m.name || m.id,
          isFree: String(m.id).includes(':free') || String(m.pricing?.prompt) === '0' || p.id.startsWith('groq')
        }));
      }
      if (list.length) {
        p.models = list;
        saveState();
        toast(`${p.name}: ${list.length} model yüklendi`, 'ok');
        openPicker(pid);
      } else {
        toast('Liste boş döndü', 'warn');
      }
    } catch (err) {
      toast(`Alınamadı: ${err.message}`, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  }

  // ---- Boss Classifier ----
  function classify(text, slots) {
    const l = text.toLowerCase();
    let spec = 'genel', title = 'Genel Asistan', reason = 'Dengeli müsait model seçildi.';
    if (/(python|javascript|kod|code|html|css|sql|bug|api|script|scraper)/.test(l)) { spec = 'kodlama'; title = 'Kodlama Mühendisi'; reason = 'Kodlama görevi tespit edildi.'; }
    else if (/(e-posta|mail|yazı|metin|düzelt|özet|rapor)/.test(l)) { spec = 'yazi'; title = 'Yazım Editörü'; reason = 'Metin/yazım görevi tespit edildi.'; }
    else if (/(araştır|analiz|karşılaştır|doküman|pdf|uzun)/.test(l)) { spec = 'arastirma'; title = 'Araştırma Uzmanı'; reason = 'Analiz/uzun bağlam görevi tespit edildi.'; }
    const avail = slots.filter((sl) => !isCool(sl.provider) && sl.provider.usage.todayRequests < sl.provider.limits.rpd);
    const chosen = (avail.length ? avail : slots)[0];
    return { spec, title, reason, slot: chosen };
  }

  function hireOrGet(dec, bossName) {
    let ex = state.bossRoster.find((r) => r.specialty === dec.spec && r.providerId === dec.slot.provider.id && r.modelId === dec.slot.modelId);
    let isNew = false;
    if (!ex && state.bossAutoHire) {
      ex = { id: 'r-' + Date.now(), title: dec.title, specialty: dec.spec, providerId: dec.slot.provider.id, modelId: dec.slot.modelId, hiredAt: nowShort(), tasksCompleted: 0, note: dec.reason };
      state.bossRoster.unshift(ex);
      isNew = true;
      logEvent(bossName, dec.title, 'HIRE', 0, `${dec.slot.provider.name} · ${dec.slot.modelId}`);
      toast(`İşe alım: ${dec.title}`, 'ok');
    }
    return { specialist: ex, isNew };
  }

  // ---- Chat Send ----
  async function sendChat(text) {
    if (!text.trim()) return;
    if (isSending) {
      queue.push(text.trim());
      renderQueue();
      toast('Kuyruğa eklendi', 'info');
      return;
    }

    isSending = true;
    currentAbort = new AbortController();
    $('stopBtn').classList.remove('hidden');
    $('sendBtn').classList.add('hidden');
    state.messages.push({ id: 'u-' + Date.now(), role: 'user', content: text.trim(), timestamp: nowShort() });
    renderMessages();

    const slots = allSlots(true);
    let candidates = [], bossInfo = null, spec = null;

    if (state.routingMode === 'boss' && slots.length) {
      const dec = classify(text, slots);
      const boss = state.providers.find((p) => p.id === state.bossProviderId) || slots[0].provider;
      state.bossDecisions += 1;
      const h = hireOrGet(dec, boss.name);
      spec = h.specialist;
      bossInfo = { bossName: boss.name, title: dec.title, reason: dec.reason, isNew: h.isNew };
      candidates = [dec.slot, ...slots.filter((s) => s.key !== dec.slot.key)];
    } else if (state.routingMode === 'auto') {
      candidates = slots;
    } else if (state.routingMode.includes('::')) {
      const match = allSlots(false).find((s) => s.key === state.routingMode);
      if (match) candidates = [match];
    }

    const history = state.messages.filter((m) => !m.isError && m.id !== 'welcome').slice(-12).map((m) => ({ role: m.role, content: m.content }));
    const trail = [];
    let ok = false;

    try {
      for (const slot of candidates) {
        const p = slot.provider;
        if (state.routingMode === 'auto' || state.routingMode === 'boss') {
          if (isCool(p)) { trail.push(`${p.name} (${coolSec(p)}sn)`); continue; }
          if (p.usage.todayRequests >= p.limits.rpd) { trail.push(`${p.name} (RPD dolu)`); continue; }
          if (pruneRpm(p) >= p.limits.rpm) { p.cooldownUntil = Date.now() + 30000; trail.push(`${p.name} (RPM dolu)`); continue; }
        }
        try {
          const r = await callProvider(p, history, slot.modelId, currentAbort.signal);
          p.usage.totalRequests += 1; p.usage.todayRequests += 1;
          p.usage.promptTokens += r.pTok; p.usage.completionTokens += r.cTok;
          p.usage.recentTs.push(Date.now()); p.lastError = '';
          if (spec) spec.tasksCompleted += 1;
          if (trail.length) state.failoverCount += 1;
          logEvent(p.name, r.modelUsed, 'OK', r.ms, `${r.pTok + r.cTok} tok`);
          state.messages.push({
            id: 'a-' + Date.now(), role: 'assistant', content: r.text,
            providerName: p.name, model: r.modelUsed, color: p.color,
            latencyMs: Math.round(r.ms), promptTokens: r.pTok, completionTokens: r.cTok,
            trail, bossInfo, timestamp: nowShort()
          });
          ok = true; break;
        } catch (err) {
          if (err.name === 'AbortError') { toast('Durduruldu', 'warn'); ok = true; break; }
          p.lastError = err.message;
          if ([429, 402, 503].includes(err.status)) p.cooldownUntil = Date.now() + 60000;
          trail.push(`${p.name} (${err.status || 'Hata'})`);
          logEvent(p.name, slot.modelId, err.status === 429 ? '429' : 'ERR', 0, err.message.slice(0, 60));
        }
      }
      if (!ok) {
        state.messages.push({
          id: 'e-' + Date.now(), role: 'assistant', isError: true,
          content: 'Aktif modeller yanıt vermedi veya limite takıldı. **Kanallar** sekmesinden anahtarlarınızı ve seçili modellerinizi kontrol edin.',
          providerName: 'Sistem', model: 'Hata', color: '#fb7185',
          latencyMs: 0, promptTokens: 0, completionTokens: 0, trail, bossInfo, timestamp: nowShort()
        });
      }
    } finally {
      isSending = false;
      currentAbort = null;
      $('stopBtn').classList.add('hidden');
      $('sendBtn').classList.remove('hidden');
      saveState();
      renderAll();
      if (queue.length) {
        const next = queue.shift();
        renderQueue();
        setTimeout(() => sendChat(next), 80);
      }
    }
  }

  // ---- Hive ----
  async function runHive(goal) {
    const seated = allSlots(false).filter((s) => state.hiveSeats.includes(s.key));
    if (!seated.length) { toast('Odada en az 1 model seçin', 'warn'); return; }
    $('hiveRunBtn').disabled = true;
    const roles = ['Plan', 'Uygulama', 'Kontrol'];
    state.hiveResults = seated.map((s, i) => ({
      name: s.provider.name, color: s.provider.color, model: s.modelId,
      label: state.hiveMode === 'split' ? roles[i % roles.length] : 'Bağımsız',
      text: 'Çalışıyor...', ms: 0, err: false
    }));
    renderHive();

    await Promise.all(seated.map(async (s, i) => {
      const prompt = state.hiveMode === 'split' ? `${roles[i % roles.length]}: ${goal}` : goal;
      try {
        const r = await callProvider(s.provider, [{ role: 'user', content: prompt }], s.modelId, null);
        s.provider.usage.totalRequests += 1; s.provider.usage.todayRequests += 1;
        s.provider.usage.promptTokens += r.pTok; s.provider.usage.completionTokens += r.cTok;
        s.provider.usage.recentTs.push(Date.now());
        state.hiveResults[i] = { name: s.provider.name, color: s.provider.color, model: r.modelUsed, label: state.hiveMode === 'split' ? roles[i % roles.length] : 'Bağımsız', text: r.text, ms: Math.round(r.ms), err: false };
      } catch (err) {
        state.hiveResults[i].text = `Hata: ${err.message}`;
        state.hiveResults[i].err = true;
      }
      renderHive();
    }));
    $('hiveRunBtn').disabled = false;
    saveState();
    renderUsage();
  }

  // ---- Renders ----
  function renderTop() {
    document.querySelectorAll('.adv-module').forEach((el) => el.classList.toggle('simple-hidden', !!state.simpleMode));
    $('bottomNav').classList.toggle('simple', !!state.simpleMode);
    $('simpleBtn').className = state.simpleMode ? 'pill-btn on' : 'pill-btn';
    $('demoBtn').className = state.demoMode ? 'pill-btn demo-on' : 'pill-btn';
    $('demoDot').className = state.demoMode ? 'dot green' : 'dot';
    $('statusLine').textContent = state.demoMode ? 'Demo Modu · Kalıcı kayıt aktif' : 'Canlı API · Kalıcı kayıt aktif';
    $('navConnCount').textContent = String(state.providers.filter((p) => p.apiKey.trim()).length);
    $('navRosterCount').textContent = String(state.bossRoster.length);

    const sel = $('routingSelect');
    const prev = state.routingMode;
    sel.innerHTML = '<option value="auto">Otomatik Geçiş (Tüm Seçili Modeller)</option><option value="boss">Patron Modu (İşe Alım)</option>' +
      allSlots(false).map((s) => `<option value="${esc(s.key)}">${esc(s.provider.name)} · ${esc(s.modelId.split('/').pop())}</option>`).join('');
    sel.value = [...sel.options].some((o) => o.value === prev) ? prev : 'auto';
    state.routingMode = sel.value;

    const elig = allSlots(true);
    $('chainPreview').textContent = elig.length ? `${elig.length} model zincirde` : 'Aktif model yok';
  }

  function renderQueue() {
    $('queueBar').classList.toggle('hidden', queue.length === 0);
    if (queue.length) $('queueText').textContent = `Kuyruk (${queue.length}): ${queue[0]}`;
  }

  function renderMessages() {
    const box = $('chatMessages');
    box.innerHTML = state.messages.map((m) => {
      if (m.role === 'user') return `<div class="msg user"><div class="bubble">${md(m.content)}</div></div>`;
      const parts = [];
      if (m.bossInfo) parts.push(`♛ ${esc(m.bossInfo.title)}${m.bossInfo.isNew ? ' (Yeni)' : ''}`);
      if (m.trail?.length) parts.push(`⇄ ${m.trail.length} geçiş`);
      const trace = parts.length
        ? `<details class="trace"><summary>${parts.join(' · ')} ▾</summary><div class="trace-body">${m.bossInfo ? `<div>Patron (${esc(m.bossInfo.bossName)}): ${esc(m.bossInfo.reason)}</div>` : ''}${(m.trail || []).map((t) => `<div>Atlandı: ${esc(t)}</div>`).join('')}</div></details>`
        : '';
      const tok = (m.promptTokens || 0) + (m.completionTokens || 0);
      return `<div class="msg assistant ${m.isError ? 'err' : ''}"><div class="bubble">${trace}<div class="msg-head"><span class="dot" style="background:${m.color || '#818cf8'}"></span><strong>${esc(m.providerName)}</strong><span class="sub mono">${esc(m.model)}</span></div><div>${md(m.content)}</div><div class="msg-meta"><span>${esc(m.timestamp || '')}</span>${m.latencyMs ? `<span>${(m.latencyMs / 1000).toFixed(2)}s</span>` : ''}${tok ? `<span>${tok} tok</span>` : ''}</div></div></div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function renderHive() {
    document.querySelectorAll('.hive-mode').forEach((b) => b.classList.toggle('btn-primary', b.dataset.mode === state.hiveMode));
    const slots = allSlots(false);
    $('hiveSeats').innerHTML = slots.map((s) => {
      const on = state.hiveSeats.includes(s.key);
      return `<button type="button" class="btn btn-sm hseat ${on ? 'btn-primary' : ''}" data-k="${esc(s.key)}">${esc(s.provider.name.split(' ')[0])} · ${esc(s.modelId.split('/').pop())}</button>`;
    }).join('');
    $('hiveSeats').querySelectorAll('.hseat').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k;
      state.hiveSeats = state.hiveSeats.includes(k) ? state.hiveSeats.filter((x) => x !== k) : [...state.hiveSeats, k];
      saveState(); renderHive();
    }));

    $('hiveOutput').innerHTML = state.hiveResults.length
      ? state.hiveResults.map((r) => `<div class="card" style="${r.err ? 'border-color:rgba(251,113,133,0.4);' : ''}"><div class="row-between" style="margin-bottom:6px;"><span class="row" style="gap:6px;"><span class="dot" style="background:${r.color}"></span><strong style="font-size:12.5px;">${esc(r.name)}</strong></span><span class="badge">${esc(r.label)}</span></div><div style="font-size:12.5px;line-height:1.5;">${md(r.text)}</div><div class="row-between sub mono" style="margin-top:6px;"><span>${esc(r.model)}</span><span>${r.ms ? (r.ms / 1000).toFixed(2) + 's' : ''}</span></div></div>`).join('')
      : '<div class="card sub" style="grid-column:1/-1;text-align:center;padding:24px;">Odada çalıştırmak için yukarıdan bir hedef yazın.</div>';
  }

  function renderBoss() {
    $('bossSelect').innerHTML = state.providers.map((p) => `<option value="${esc(p.id)}" ${p.id === state.bossProviderId ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
    $('autoHireBtn').textContent = state.bossAutoHire ? 'Otomatik İşe Alım: Açık' : 'Otomatik İşe Alım: Kapalı';
    $('autoHireBtn').className = state.bossAutoHire ? 'btn btn-sm badge ok' : 'btn btn-sm';
    const bp = state.providers.find((p) => p.id === state.bossProviderId);
    $('bossNameKpi').textContent = bp ? bp.name.split(' ')[0] : '-';
    $('bossRosterKpi').textContent = String(state.bossRoster.length);
    $('bossDecKpi').textContent = String(state.bossDecisions);
    $('bossDoneKpi').textContent = String(state.bossRoster.reduce((s, r) => s + (r.tasksCompleted || 0), 0));
    $('rosterList').innerHTML = state.bossRoster.length
      ? state.bossRoster.map((r) => `<div class="card"><div class="row-between"><strong>${esc(r.title)}</strong><button class="btn btn-sm btn-danger rfire" data-id="${esc(r.id)}">Çıkar</button></div><div class="sub mono" style="margin-top:4px;">${esc(r.modelId)}</div><div class="row-between sub" style="margin-top:6px;"><span>${esc(r.hiredAt)}</span><span style="color:var(--emerald);">${r.tasksCompleted} görev</span></div></div>`).join('')
      : '<div class="card sub" style="grid-column:1/-1;text-align:center;">Kadro boş</div>';
    $('rosterList').querySelectorAll('.rfire').forEach((b) => b.addEventListener('click', () => {
      state.bossRoster = state.bossRoster.filter((x) => x.id !== b.dataset.id);
      saveState(); renderAll();
    }));
  }

  function renderChannels() {
    $('channelsList').innerHTML = state.providers.map((p, i) => {
      const st = !p.enabled ? ['Pasif', ''] : isCool(p) ? [`Limit (${coolSec(p)}sn)`, 'err'] : p.apiKey.trim() ? ['Bağlı', 'ok'] : state.demoMode ? ['Demo', 'info'] : ['Anahtar Yok', 'warn'];
      const pct = Math.min(100, Math.round((p.usage.todayRequests / Math.max(1, p.limits.rpd)) * 100));
      const chips = (p.selectedModels || []).map((mid) => `<span class="chip-tag">${esc(mid.split('/').pop())}${(p.selectedModels.length > 1) ? `<button type="button" class="rm-mod" data-id="${esc(p.id)}" data-m="${esc(mid)}">×</button>` : ''}</span>`).join('');
      return `<div class="card" style="display:flex;flex-direction:column;gap:8px;">
        <div class="row-between">
          <div class="row" style="gap:6px;">
            <span class="sub mono">#${i + 1}</span>
            <span class="dot" style="background:${p.color}"></span>
            <strong style="font-size:13.5px;">${esc(p.name)}</strong>
            <span class="badge ${st[1]}">${esc(st[0])}</span>
            ${p.systemPrompt || p.userNote ? '<span class="badge info">Özel</span>' : ''}
          </div>
          <div class="row" style="gap:4px;">
            <button class="btn btn-sm c-up" data-id="${esc(p.id)}" ${i === 0 ? 'disabled' : ''}>↑</button>
            <button class="btn btn-sm c-dn" data-id="${esc(p.id)}" ${i === state.providers.length - 1 ? 'disabled' : ''}>↓</button>
            <button class="btn btn-sm c-en" data-id="${esc(p.id)}">${p.enabled ? 'Aktif' : 'Pasif'}</button>
            ${state.providers.length > 1 ? `<button class="btn btn-sm btn-danger c-del" data-id="${esc(p.id)}">Sil</button>` : ''}
          </div>
        </div>
        <div class="grid-2">
          <div class="row" style="flex-wrap:nowrap;">
            <input class="input mono c-key" type="password" data-id="${esc(p.id)}" value="${esc(p.apiKey)}" placeholder="${esc(p.keyPrefix ? p.keyPrefix + '...' : 'API anahtarı')}" />
            <button class="btn btn-sm c-eye" data-id="${esc(p.id)}">👁</button>
            ${p.keyUrl ? `<a class="btn btn-sm" href="${esc(p.keyUrl)}" target="_blank" rel="noopener">Al</a>` : ''}
          </div>
          <div class="row" style="flex-wrap:nowrap;">
            <button class="btn btn-sm c-pick" style="flex:1;" data-id="${esc(p.id)}">${p.selectedModels.length} model seç</button>
            <button class="btn btn-sm btn-primary c-fetch" data-id="${esc(p.id)}">Modelleri Getir</button>
            <button class="btn btn-sm c-cust" data-id="${esc(p.id)}" title="Kişiselleştir">⚙</button>
          </div>
        </div>
        <div class="row" style="gap:5px;">${chips}</div>
        <div class="row" style="gap:10px;font-size:10.5px;color:var(--dim);">
          <span>Bugün ${p.usage.todayRequests}/${p.limits.rpd}</span>
          <div class="progress"><div class="${pct >= 90 ? 'err' : pct >= 60 ? 'warn' : ''}" style="width:${pct}%"></div></div>
        </div>
      </div>`;
    }).join('');

    const box = $('channelsList');
    box.querySelectorAll('.c-up').forEach((b) => b.addEventListener('click', () => move(b.dataset.id, -1)));
    box.querySelectorAll('.c-dn').forEach((b) => b.addEventListener('click', () => move(b.dataset.id, 1)));
    box.querySelectorAll('.c-en').forEach((b) => b.addEventListener('click', () => {
      const p = state.providers.find((x) => x.id === b.dataset.id); if (p) { p.enabled = !p.enabled; saveState(); renderAll(); }
    }));
    box.querySelectorAll('.c-del').forEach((b) => b.addEventListener('click', () => {
      const p = state.providers.find((x) => x.id === b.dataset.id);
      confirmBox('Kanalı Sil', `${p.name} kaldırılsın mı?`, () => { state.providers = state.providers.filter((x) => x.id !== p.id); saveState(); renderAll(); });
    }));
    box.querySelectorAll('.c-key').forEach((inp) => inp.addEventListener('change', () => {
      const p = state.providers.find((x) => x.id === inp.dataset.id);
      if (p) { p.apiKey = inp.value.trim(); saveState(); renderTop(); toast(`${p.name} anahtarı kaydedildi`, 'ok'); }
    }));
    box.querySelectorAll('.c-eye').forEach((b) => b.addEventListener('click', () => {
      const inp = box.querySelector(`.c-key[data-id="${b.dataset.id}"]`); if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
    }));
    box.querySelectorAll('.c-pick').forEach((b) => b.addEventListener('click', () => openPicker(b.dataset.id)));
    box.querySelectorAll('.c-fetch').forEach((b) => b.addEventListener('click', () => fetchModels(b.dataset.id, b)));
    box.querySelectorAll('.c-cust').forEach((b) => b.addEventListener('click', () => openCustom(b.dataset.id)));
    box.querySelectorAll('.rm-mod').forEach((b) => b.addEventListener('click', () => {
      const p = state.providers.find((x) => x.id === b.dataset.id);
      if (p) { p.selectedModels = p.selectedModels.filter((m) => m !== b.dataset.m); saveState(); renderAll(); }
    }));
  }

  function move(id, d) {
    const i = state.providers.findIndex((p) => p.id === id), t = i + d;
    if (i < 0 || t < 0 || t >= state.providers.length) return;
    [state.providers[i], state.providers[t]] = [state.providers[t], state.providers[i]];
    saveState(); renderAll();
  }

  function renderUsage() {
    const tReq = state.providers.reduce((s, p) => s + (p.usage.totalRequests || 0), 0);
    const dReq = state.providers.reduce((s, p) => s + (p.usage.todayRequests || 0), 0);
    const pTok = state.providers.reduce((s, p) => s + (p.usage.promptTokens || 0), 0);
    const cTok = state.providers.reduce((s, p) => s + (p.usage.completionTokens || 0), 0);
    const elig = state.providers.filter(isEligible);
    const cool = elig.filter((p) => isCool(p) || p.usage.todayRequests >= p.limits.rpd).length;

    $('kpiReq').textContent = tReq.toLocaleString('tr-TR');
    $('kpiDayReq').textContent = `Bugün: ${dReq}`;
    $('kpiTok').textContent = (pTok + cTok).toLocaleString('tr-TR');
    $('kpiTokSplit').textContent = `${pTok}↑ · ${cTok}↓`;
    $('kpiFail').textContent = String(state.failoverCount);
    $('kpiReady').textContent = `${elig.length - cool}/${elig.length}`;
    $('kpiCool').textContent = `${cool} beklemede`;

    $('usageBars').innerHTML = state.providers.map((p) => {
      const rp = Math.min(100, Math.round((p.usage.todayRequests / Math.max(1, p.limits.rpd)) * 100));
      return `<div><div class="row-between sub" style="margin-bottom:4px;"><strong style="color:var(--text);">${esc(p.name)}</strong><span>RPD ${p.usage.todayRequests}/${p.limits.rpd} · RPM ${pruneRpm(p)}/${p.limits.rpm}</span></div><div class="progress"><div class="${rp >= 90 ? 'err' : rp >= 60 ? 'warn' : ''}" style="width:${rp}%"></div></div></div>`;
    }).join('');

    $('logsTable').innerHTML = state.logs.length
      ? state.logs.slice(0, 30).map((l) => `<tr><td>${esc(l.time)}</td><td>${esc(l.name)} <span class="sub">${esc(l.model)}</span></td><td><span class="badge ${l.status === 'OK' || l.status === 'HIRE' ? 'ok' : l.status === '429' ? 'warn' : 'err'}">${esc(l.status)}</span></td><td>${l.ms ? l.ms + 'ms' : '-'}</td><td>${esc(l.detail)}</td></tr>`).join('')
      : '<tr><td colspan="5" style="text-align:center;color:var(--dim);padding:14px;">Kayıt yok</td></tr>';
  }

  function renderSkills() {
    const el = $('skillsList');
    if (!el) return;
    const list = state.skills || [];
    if (!list.length) {
      el.innerHTML = '<div class="sub">Henüz skill yok. "+ Skill Ekle" veya ".md İçe Aktar" ile ekleyin.</div>';
      return;
    }
    el.innerHTML = list.map((s) => `
      <div class="card" style="padding:10px;display:flex;flex-direction:column;gap:6px;${s.enabled ? 'border-color:var(--indigo);' : ''}">
        <div class="row-between">
          <strong style="font-size:12.5px;">${esc(s.name)}</strong>
          <span class="badge ${s.enabled ? 'ok' : ''}">${s.enabled ? 'Aktif' : 'Pasif'}</span>
        </div>
        <div class="sub" style="font-size:11.5px;">${esc(s.desc || s.prompt.slice(0, 80))}</div>
        <div class="row" style="margin-top:auto;padding-top:4px;">
          <button class="btn btn-sm ${s.enabled ? 'btn-primary' : ''}" data-sk-toggle="${esc(s.id)}">${s.enabled ? 'Kapat' : 'Aç'}</button>
          <button class="btn btn-sm" data-sk-edit="${esc(s.id)}">Düzenle</button>
          <button class="btn btn-sm btn-danger" data-sk-del="${esc(s.id)}">Sil</button>
        </div>
      </div>
    `).join('');
    el.querySelectorAll('[data-sk-toggle]').forEach((b) => b.addEventListener('click', () => {
      const sk = state.skills.find((x) => x.id === b.dataset.skToggle);
      if (sk) { sk.enabled = !sk.enabled; saveState(); renderSkills(); toast(`${sk.name}: ${sk.enabled ? 'aktif' : 'pasif'}`, 'ok'); }
    }));
    el.querySelectorAll('[data-sk-edit]').forEach((b) => b.addEventListener('click', () => openSkillModal(b.dataset.skEdit)));
    el.querySelectorAll('[data-sk-del]').forEach((b) => b.addEventListener('click', () => {
      const sk = state.skills.find((x) => x.id === b.dataset.skDel);
      if (!sk) return;
      confirmBox('Skill Sil', `${sk.name} kaldırılsın mı?`, () => {
        state.skills = state.skills.filter((x) => x.id !== sk.id);
        saveState(); renderSkills();
      });
    }));
  }

  function openSkillModal(id) {
    editingSkillId = id || null;
    const sk = id ? (state.skills || []).find((x) => x.id === id) : null;
    $('skillModalTitle').textContent = sk ? 'Skill Düzenle' : 'Yeni Skill Ekle';
    $('skName').value = sk ? sk.name : '';
    $('skDesc').value = sk ? (sk.desc || '') : '';
    $('skPrompt').value = sk ? (sk.prompt || '') : '';
    $('skillModal').classList.remove('hidden');
  }

  function renderAll() {
    renderTop();
    renderMessages();
    renderHive();
    renderBoss();
    renderChannels();
    renderSkills();
    renderUsage();
  }

  // ---- Modals ----
  function openPicker(pid) {
    pickerPid = pid; pickerFilter = 'all';
    const p = state.providers.find((x) => x.id === pid); if (!p) return;
    $('pickerTitle').textContent = `${p.name} — Modeller`;
    $('pickerSearch').value = '';
    renderPicker();
    $('pickerModal').classList.remove('hidden');
  }
  function renderPicker() {
    const p = state.providers.find((x) => x.id === pickerPid); if (!p) return;
    document.querySelectorAll('.pfilter').forEach((b) => b.classList.toggle('btn-primary', b.dataset.f === pickerFilter));
    const q = $('pickerSearch').value.trim().toLowerCase();
    const list = (p.models || []).filter((m) => {
      if (pickerFilter === 'free' && !m.isFree) return false;
      if (pickerFilter === 'paid' && m.isFree) return false;
      if (q && !m.id.toLowerCase().includes(q) && !(m.label || '').toLowerCase().includes(q)) return false;
      return true;
    });
    const set = new Set(p.selectedModels || []);
    $('pickerCount').textContent = `${list.length} / ${p.models.length} model`;
    $('pickerSelInfo').textContent = `${set.size} seçili`;
    $('pickerList').innerHTML = list.slice(0, 300).map((m) => {
      const on = set.has(m.id);
      return `<button type="button" class="picker-item ${on ? 'selected' : ''}" data-m="${esc(m.id)}"><div class="row" style="flex-wrap:nowrap;min-width:0;"><span class="chk">${on ? '✓' : ''}</span><div style="min-width:0;"><div style="font-size:12px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.label || m.id)}</div><div class="sub mono" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.id)}</div></div></div><span class="badge ${m.isFree ? 'ok' : 'warn'}">${m.isFree ? 'Ücretsiz' : 'Pro'}</span></button>`;
    }).join('') || '<div class="sub" style="text-align:center;padding:18px;">Sonuç yok</div>';
    $('pickerList').querySelectorAll('.picker-item').forEach((b) => b.addEventListener('click', () => {
      const m = b.dataset.m;
      if (p.selectedModels.includes(m)) {
        if (p.selectedModels.length === 1) { toast('En az 1 model kalmalı', 'warn'); return; }
        p.selectedModels = p.selectedModels.filter((x) => x !== m);
      } else {
        p.selectedModels.push(m);
      }
      saveState(); renderPicker();
    }));
  }

  function openCustom(pid) {
    const p = state.providers.find((x) => x.id === pid); if (!p) return;
    customPid = pid;
    $('customTitle').textContent = `${p.name} — Kişiselleştir`;
    $('cName').value = p.name;
    $('cPrompt').value = p.systemPrompt || '';
    $('cTemp').value = String(p.temperature ?? 0.7);
    $('cTempVal').textContent = Number(p.temperature ?? 0.7).toFixed(1);
    $('cMaxTok').value = String(p.maxTokens || 2048);
    $('cNote').value = p.userNote || '';
    $('customModal').classList.remove('hidden');
  }

  // ---- Tabs & Events ----
  function switchTab(t) {
    document.querySelectorAll('.panel').forEach((el) => el.classList.add('hidden'));
    $('tab-' + t).classList.remove('hidden');
    document.querySelectorAll('.tab-btn, .bnav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
    if (t === 'usage') renderUsage();
  }
  document.querySelectorAll('.tab-btn, .bnav-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  $('simpleBtn').addEventListener('click', () => { state.simpleMode = !state.simpleMode; if (state.simpleMode) switchTab('chat'); saveState(); renderTop(); });
  $('demoBtn').addEventListener('click', () => { state.demoMode = !state.demoMode; saveState(); renderAll(); });
  $('routingSelect').addEventListener('change', (e) => { state.routingMode = e.target.value; saveState(); renderTop(); });
  $('stopBtn').addEventListener('click', () => currentAbort?.abort());
  $('clearQueueBtn').addEventListener('click', () => { queue = []; renderQueue(); });
  $('simLimitBtn').addEventListener('click', () => {
    const p = state.providers.find((x) => isEligible(x) && !isCool(x));
    if (!p) { toast('Aktif kanal kalmadı', 'warn'); return; }
    p.cooldownUntil = Date.now() + 60000;
    logEvent(p.name, p.selectedModels[0] || '', '429', 0, 'Simüle edilen limit (60sn)');
    saveState(); renderAll();
    toast(`${p.name} limite takıldı`, 'warn');
  });
  $('clearChatBtn').addEventListener('click', () => confirmBox('Sohbeti Temizle', 'Tüm mesajlar silinsin mi?', () => { state.messages = [initialState().messages[0]]; saveState(); renderMessages(); }));

  $('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('chatInput').value.trim(); if (!v) return;
    $('chatInput').value = ''; $('chatInput').style.height = 'auto'; $('estTokens').textContent = '~0 token';
    sendChat(v);
  });
  $('chatInput').addEventListener('input', (e) => {
    e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 130) + 'px';
    $('estTokens').textContent = `~${estTok(e.target.value)} token`;
  });
  $('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('chatForm').dispatchEvent(new Event('submit')); } });
  document.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => sendChat(b.dataset.p)));

  document.querySelectorAll('.hive-mode').forEach((b) => b.addEventListener('click', () => { state.hiveMode = b.dataset.mode; saveState(); renderHive(); }));
  $('hiveForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const g = $('hiveInput').value.trim(); if (!g) return;
    $('hiveInput').value = ''; runHive(g);
  });

  $('bossSelect').addEventListener('change', (e) => { state.bossProviderId = e.target.value; saveState(); renderAll(); });
  $('autoHireBtn').addEventListener('click', () => { state.bossAutoHire = !state.bossAutoHire; saveState(); renderBoss(); });
  $('goBossBtn').addEventListener('click', () => { state.routingMode = 'boss'; saveState(); renderTop(); switchTab('chat'); });
  $('manualHireForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const slots = allSlots(true); if (!slots.length) return;
    const prev = state.bossAutoHire; state.bossAutoHire = true;
    const dec = classify($('manualHireInput').value.trim(), slots);
    hireOrGet(dec, 'Patron'); state.bossDecisions += 1; state.bossAutoHire = prev;
    $('manualHireInput').value = ''; saveState(); renderAll();
  });
  $('clearRosterBtn').addEventListener('click', () => confirmBox('Kadroyu Temizle', 'Tüm roller çıkarılsın mı?', () => { state.bossRoster = []; saveState(); renderAll(); }));

  $('clearCoolBtn').addEventListener('click', () => { state.providers.forEach((p) => { p.cooldownUntil = 0; p.lastError = ''; }); saveState(); renderAll(); toast('Beklemeler temizlendi', 'ok'); });
  $('resetUsageBtn').addEventListener('click', () => confirmBox('Sayaçları Sıfırla', 'Tüm kullanım verileri sıfırlansın mı?', () => {
    state.failoverCount = 0; state.bossDecisions = 0; state.logs = [];
    state.providers.forEach((p) => { p.cooldownUntil = 0; p.usage = { date: todayKey(), totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] }; });
    saveState(); renderAll();
  }));

  // Modals listeners
  $('closePickerBtn').addEventListener('click', () => $('pickerModal').classList.add('hidden'));
  $('pickerDoneBtn').addEventListener('click', () => { $('pickerModal').classList.add('hidden'); renderAll(); toast('Modeller kaydedildi', 'ok'); });
  $('pickerSearch').addEventListener('input', renderPicker);
  document.querySelectorAll('.pfilter').forEach((b) => b.addEventListener('click', () => { pickerFilter = b.dataset.f; renderPicker(); }));

  $('closeCustomBtn').addEventListener('click', () => $('customModal').classList.add('hidden'));
  $('cancelCustomBtn').addEventListener('click', () => $('customModal').classList.add('hidden'));
  $('cTemp').addEventListener('input', (e) => { $('cTempVal').textContent = Number(e.target.value).toFixed(1); });
  document.querySelectorAll('.ctpl').forEach((b) => b.addEventListener('click', () => { $('cPrompt').value = b.dataset.t; }));
  $('cResetBtn').addEventListener('click', () => { $('cPrompt').value = ''; $('cTemp').value = '0.7'; $('cTempVal').textContent = '0.7'; $('cMaxTok').value = '2048'; $('cNote').value = ''; });
  $('customForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const p = state.providers.find((x) => x.id === customPid); if (!p) return;
    p.name = $('cName').value.trim() || p.name;
    p.systemPrompt = $('cPrompt').value.trim();
    p.temperature = Number($('cTemp').value) || 0.7;
    p.maxTokens = Math.max(128, Number($('cMaxTok').value) || 2048);
    p.userNote = $('cNote').value.trim();
    saveState(); $('customModal').classList.add('hidden'); renderAll(); toast('Kişiselleştirme kaydedildi', 'ok');
  });

  const presets = {
    openrouter: { name: 'OpenRouter Yedek', ep: 'https://openrouter.ai/api/v1/chat/completions', m: 'openrouter/free', type: 'openai', c: '#818cf8' },
    gemini: { name: 'Gemini Yedek', ep: 'https://generativelanguage.googleapis.com/v1beta/models', m: 'gemini-3.8-flash', type: 'gemini', c: '#22d3ee' },
    groq: { name: 'Groq Yedek', ep: 'https://api.groq.com/openai/v1/chat/completions', m: 'openai/gpt-oss-120b', type: 'openai', c: '#fbbf24' },
    sambanova: { name: 'SambaNova', ep: 'https://api.sambanova.ai/v1/chat/completions', m: 'gpt-oss-120b', type: 'openai', c: '#34d399' },
    venice: { name: 'Venice AI', ep: 'https://api.venice.ai/api/v1/chat/completions', m: 'venice-uncensored-1-2', type: 'openai', c: '#c084fc' },
    anthropic: { name: 'Claude API', ep: 'https://api.anthropic.com/v1/messages', m: 'claude-sonnet-4-6', type: 'anthropic', c: '#f59e0b' },
    openai: { name: 'OpenAI API', ep: 'https://api.openai.com/v1/chat/completions', m: 'gpt-4.1-mini', type: 'openai', c: '#4ade80' },
    custom: { name: 'Özel Kanal', ep: 'https://api.deepseek.com/v1/chat/completions', m: 'deepseek-chat', type: 'openai', c: '#f472b6' }
  };
  $('addChannelBtn').addEventListener('click', () => {
    const pr = presets.openrouter;
    $('nPreset').value = 'openrouter'; $('nName').value = pr.name; $('nEndpoint').value = pr.ep; $('nModel').value = pr.m; $('nKey').value = '';
    $('addModal').classList.remove('hidden');
  });
  $('closeAddBtn').addEventListener('click', () => $('addModal').classList.add('hidden'));
  $('cancelAddBtn').addEventListener('click', () => $('addModal').classList.add('hidden'));
  $('nPreset').addEventListener('change', (e) => {
    const pr = presets[e.target.value]; if (!pr) return;
    $('nName').value = pr.name; $('nEndpoint').value = pr.ep; $('nModel').value = pr.m;
  });
  $('addForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const pr = presets[$('nPreset').value] || presets.custom;
    const mid = $('nModel').value.trim();
    state.providers.push({
      id: 'c-' + Date.now(), name: $('nName').value.trim(), type: pr.type, color: pr.c,
      endpoint: $('nEndpoint').value.trim(), modelsUrl: '', keyUrl: '', keyPrefix: '',
      apiKey: $('nKey').value.trim(), enabled: true, selectedModels: [mid],
      models: [{ id: mid, label: mid, isFree: true }],
      systemPrompt: '', temperature: 0.7, maxTokens: 2048, userNote: '',
      limits: { rpd: Number($('nRpd').value) || 100, rpm: Number($('nRpm').value) || 20 },
      usage: { date: todayKey(), totalRequests: 0, todayRequests: 0, promptTokens: 0, completionTokens: 0, recentTs: [] },
      cooldownUntil: 0, lastError: ''
    });
    saveState(); $('addModal').classList.add('hidden'); renderAll(); toast('Kanal eklendi', 'ok');
  });

  $('exportBtn').addEventListener('click', () => {
    const includeSecrets = confirm('Yedek dosyasına API anahtarlarını da eklemek istiyor musunuz?\n\nİptal seçerseniz anahtarlar yedekten çıkarılır (daha güvenli).');
    const backup = JSON.parse(JSON.stringify(state));
    if (!includeSecrets) backup.providers.forEach(p => { p.apiKey = ''; });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `modelkopru-yedek-${todayKey()}.json`; a.click(); URL.revokeObjectURL(a.href);
    toast(includeSecrets ? 'Anahtar içeren yedek indirildi; dosyayı gizli tutun' : 'Anahtarsız yedek indirildi', includeSecrets ? 'warn' : 'ok');
  });
  $('importInput').addEventListener('change', (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try { state = normalizeState(JSON.parse(String(r.result))); saveState(); renderAll(); toast('Yedek geri yüklendi', 'ok'); }
      catch { toast('Geçersiz dosya', 'err'); }
    };
    r.readAsText(f); e.target.value = '';
  });

  $('confirmCancel').addEventListener('click', () => $('confirmModal').classList.add('hidden'));
  $('confirmOk').addEventListener('click', () => { $('confirmModal').classList.add('hidden'); if (confirmCb) confirmCb(); confirmCb = null; });

  // Register Service Worker for installable PWA
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  hydrateState();

  if ($('addSkillBtn')) $('addSkillBtn').addEventListener('click', () => openSkillModal(null));
  if ($('closeSkillBtn')) $('closeSkillBtn').addEventListener('click', () => $('skillModal').classList.add('hidden'));
  if ($('cancelSkillBtn')) $('cancelSkillBtn').addEventListener('click', () => $('skillModal').classList.add('hidden'));
  if ($('saveSkillBtn')) $('saveSkillBtn').addEventListener('click', () => {
    const name = $('skName').value.trim();
    const desc = $('skDesc').value.trim();
    const prompt = $('skPrompt').value.trim();
    if (!name || !prompt) { toast('Ad ve talimat gerekli', 'warn'); return; }
    if (!Array.isArray(state.skills)) state.skills = [];
    if (editingSkillId) {
      const sk = state.skills.find((x) => x.id === editingSkillId);
      if (sk) { sk.name = name; sk.desc = desc; sk.prompt = prompt; }
    } else {
      state.skills.push({ id: `sk-${Date.now()}`, name, desc, prompt, enabled: true });
    }
    saveState(); $('skillModal').classList.add('hidden'); renderSkills(); toast('Skill kaydedildi', 'ok');
  });
  if ($('importSkillInput')) $('importSkillInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const parsed = parseSkillMarkdown(String(r.result || ''), file.name.replace(/\.(md|txt)$/i, ''));
      if (!parsed.prompt) { toast('Skill içeriği boş', 'warn'); return; }
      if (!Array.isArray(state.skills)) state.skills = [];
      state.skills.push({ id: `sk-${Date.now()}`, name: parsed.name, desc: parsed.desc, prompt: parsed.prompt, enabled: true });
      saveState(); renderSkills(); toast(`${parsed.name} eklendi ve aktif edildi`, 'ok');
    };
    r.readAsText(file);
    e.target.value = '';
  });

})();
