/* Ce que ton navigateur révèle de toi : tout est calculé ici, localement. */
{
const C = window.FP_CONFIG || {}, I = window.FP_I18N;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const withTimeout = (p, ms, fb) => Promise.race([p, sleep(ms).then(() => fb)]);

let lang = location.hash === '#en' ? 'en' : location.hash === '#fr' ? 'fr' : (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
const t = (k, vars) => { let s = (I[lang] && I[lang][k]) ?? I.fr[k] ?? k; if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]); return s; };

/* ---------- hachage ---------- */
async function hash(str) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).repeat(4);
  }
}

/* ---------- user-agent ---------- */
async function getUA() {
  const ua = navigator.userAgent;
  let b = 'Navigateur inconnu', o = 'système inconnu', m;
  if ((m = ua.match(/Edg\/([\d]+)/))) b = 'Edge ' + m[1];
  else if ((m = ua.match(/OPR\/([\d]+)/))) b = 'Opera ' + m[1];
  else if ((m = ua.match(/SamsungBrowser\/([\d]+)/))) b = 'Samsung Internet ' + m[1];
  else if ((m = ua.match(/Firefox\/([\d]+)/))) b = 'Firefox ' + m[1];
  else if ((m = ua.match(/CriOS\/([\d]+)/))) b = 'Chrome ' + m[1] + ' (iOS)';
  else if ((m = ua.match(/Chrome\/([\d]+)/))) b = 'Chrome ' + m[1];
  else if ((m = ua.match(/Version\/([\d.]+).*Safari/))) b = 'Safari ' + m[1];
  if (navigator.brave) b = b.replace('Chrome', 'Brave');
  if ((m = ua.match(/Windows NT ([\d.]+)/))) o = m[1] === '10.0' ? 'Windows 10/11' : 'Windows NT ' + m[1];
  else if ((m = ua.match(/iPhone OS ([\d_]+)/))) o = 'iOS ' + m[1].replace(/_/g, '.') + ' (iPhone)';
  else if ((m = ua.match(/iPad.*OS ([\d_]+)/))) o = 'iPadOS ' + m[1].replace(/_/g, '.');
  else if ((m = ua.match(/Android ([\d.]+)/))) o = 'Android ' + m[1];
  else if ((m = ua.match(/Mac OS X ([\d_]+)/))) o = 'macOS ' + m[1].replace(/_/g, '.');
  else if (/CrOS/.test(ua)) o = 'ChromeOS';
  else if (/Linux/.test(ua)) o = 'Linux';
  let extra = {};
  try {
    if (navigator.userAgentData) {
      extra = await withTimeout(navigator.userAgentData.getHighEntropyValues(['platformVersion', 'model', 'architecture', 'bitness']), 800, {});
      if (extra.platform === 'Windows' || /Windows/.test(o)) { const v = parseInt(extra.platformVersion); if (v) o = v >= 13 ? 'Windows 11' : 'Windows 10'; }
      if (extra.model) o += ' · ' + extra.model;
      if (extra.architecture && !/Android|iOS/.test(o)) o += ' (' + extra.architecture + (extra.bitness ? ' ' + extra.bitness + ' bits' : '') + ')';
    }
  } catch {}
  let bits = /^(Chrome|Edge)/.test(b) ? 6.5 : /^Safari/.test(b) || /iOS/.test(o) ? 5.5 : /^Firefox/.test(b) ? 7 : 9;
  if (extra.model) bits += 2;
  return { id: 'ua', value: b + ' · ' + o, bits, stable: ua, browser: b, os: o };
}

/* ---------- langue, fuseau, écran, matériel ---------- */
function getLang() {
  const l = navigator.languages && navigator.languages.length ? [...navigator.languages] : [navigator.language];
  const prim = new Set(l.map(x => String(x).split('-')[0].toLowerCase()));
  const bits = Math.min(7, 2 + (prim.size - 1) * 1.5 + (l.length > prim.size ? 0.5 : 0) + (/^(fr|en)/i.test(l[0]) ? 0 : 1));
  return { id: 'lang', value: l.join(', '), bits, stable: l.join(','), list: l };
}
function getTZ() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const off = -new Date().getTimezoneOffset() / 60;
  const common = ['Europe/Paris', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Shanghai', 'Asia/Tokyo'];
  return { id: 'tz', value: tz + ' (UTC' + (off >= 0 ? '+' : '') + off + ')', bits: tz === 'UTC' ? 1 : common.includes(tz) ? 3 : 5, stable: tz, tz };
}
function getScreen() {
  const s = screen, d = +(devicePixelRatio || 1).toFixed(2);
  const res = s.width + '×' + s.height;
  const common = ['1920×1080', '1366×768', '1536×864', '1440×900', '1280×720', '2560×1440', '1280×800', '390×844', '393×873', '414×896', '375×667', '412×915', '360×800', '1680×1050', '1600×900'];
  let bits = common.includes(res) ? 3 : 5.5;
  if (![1, 1.25, 1.5, 2, 3].includes(d)) bits += 1;
  if (s.availHeight !== s.height) bits += 1;
  return { id: 'screen', value: `${res} · ${s.availWidth}×${s.availHeight} ${lang === 'fr' ? 'utiles' : 'usable'} · ${s.colorDepth} bits · ${d}x`, bits, stable: [res, s.availWidth, s.availHeight, s.colorDepth, d].join(','), w: s.width, h: s.height, dpr: d };
}
function getHW() {
  const c = navigator.hardwareConcurrency, m = navigator.deviceMemory;
  const bits = (c ? ([4, 8].includes(c) ? 1.5 : 3) : 0.5) + (m ? (m === 8 ? 1 : 2) : 0.5);
  return { id: 'hw', value: (c ? c + ' ' + t('cores') : t('na')) + (m ? ' · ' + m + ' ' + t('gb') : ''), bits, stable: c + ',' + m, cores: c, mem: m };
}

/* ---------- WebGL ---------- */
function getGPU() {
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl') || cv.getContext('experimental-webgl');
    if (!gl) return { id: 'gpu', value: t('na'), bits: 1, stable: 'none' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    let v = gl.getParameter(gl.VENDOR), r = gl.getParameter(gl.RENDERER);
    if (ext) { v = gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || v; r = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || r; }
    const params = [gl.MAX_TEXTURE_SIZE, gl.MAX_RENDERBUFFER_SIZE, gl.MAX_VERTEX_ATTRIBS, gl.MAX_VARYING_VECTORS].map(p => gl.getParameter(p)).join(',');
    const generic = /^(WebKit WebGL|Mozilla|Generic|Apple GPU)$/i.test(String(r).trim());
    const clean = String(r).replace(/^ANGLE \((.*)\)$/, '$1').replace(/, (D3D11|Direct3D11).*$/, '').replace(/ \(0x[0-9A-F]+\)/i, '');
    return { id: 'gpu', value: clean, bits: generic ? 2 : 6.5, stable: v + '|' + r + '|' + params, gpu: generic ? '' : clean };
  } catch { return { id: 'gpu', value: t('blocked'), bits: 1, stable: 'blocked' }; }
}

/* ---------- canvas ---------- */
function drawCanvas() {
  const cv = document.createElement('canvas'); cv.width = 280; cv.height = 60;
  const x = cv.getContext('2d');
  x.textBaseline = 'top'; x.font = "16px 'Arial'"; x.fillStyle = '#f60'; x.fillRect(100, 1, 62, 20);
  x.fillStyle = '#069'; x.fillText('0xSheets, Cwm fjordbank glyphs vext quiz 😃', 2, 15);
  x.fillStyle = 'rgba(102,204,0,0.7)'; x.font = "18px 'Times New Roman'"; x.fillText('navigateur ≠ anonyme', 4, 35);
  x.globalCompositeOperation = 'multiply';
  ['#f2f', '#2ff', '#ff2'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(200 + i * 18, 30, 24, 0, Math.PI * 2); x.fill(); });
  return cv.toDataURL();
}
async function getCanvas() {
  try {
    const a = drawCanvas(), b = drawCanvas();
    let noisy = a !== b || !!navigator.brave;
    try {
      const c = document.createElement('canvas'); c.width = c.height = 16;
      const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = 'rgb(10,20,30)'; x.fillRect(0, 0, 16, 16);
      const d = x.getImageData(0, 0, 16, 16).data;
      if (d.every(v => v === 0) || d.every(v => v === 255)) return { id: 'canvas', value: t('blocked'), bits: 1, stable: 'blocked', prot: 'blocked' };
      for (let i = 0; i < d.length; i += 4) if (d[i] !== 10 || d[i + 1] !== 20 || d[i + 2] !== 30) { noisy = true; break; }
    } catch {}
    if (a.length < 1500) return { id: 'canvas', value: t('blocked'), bits: 1, stable: 'blocked', prot: 'blocked' };
    const h = (await hash(a)).slice(0, 12);
    if (noisy) return { id: 'canvas', value: h + (lang === 'fr' ? ' (bruité : protection active)' : ' (noisy: protection on)'), bits: 1, stable: 'noisy', prot: 'noise' };
    return { id: 'canvas', value: h, bits: 8, stable: h };
  } catch { return { id: 'canvas', value: t('blocked'), bits: 1, stable: 'blocked', prot: 'blocked' }; }
}

/* ---------- audio ---------- */
async function getAudio() {
  try {
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AC) return { id: 'audio', value: t('na'), bits: 0.5, stable: 'none' };
    const ctx = new AC(1, 5000, 44100), osc = ctx.createOscillator(), comp = ctx.createDynamicsCompressor();
    osc.type = 'triangle'; osc.frequency.value = 10000;
    [['threshold', -50], ['knee', 40], ['ratio', 12], ['attack', 0], ['release', 0.25]].forEach(([k, v]) => comp[k] && (comp[k].value = v));
    osc.connect(comp); comp.connect(ctx.destination); osc.start(0);
    const buf = await withTimeout(ctx.startRendering(), 1500, null);
    if (!buf) return { id: 'audio', value: t('blocked'), bits: 0.5, stable: 'blocked' };
    const d = buf.getChannelData(0); let s = 0;
    for (let i = 4500; i < 5000; i++) s += Math.abs(d[i]);
    const v = s.toFixed(9);
    return { id: 'audio', value: v, bits: s === 0 ? 1 : 4.5, stable: v };
  } catch { return { id: 'audio', value: t('blocked'), bits: 0.5, stable: 'blocked' }; }
}

/* ---------- polices ---------- */
const FONTS = ['Segoe UI', 'Calibri', 'Cambria', 'Candara', 'Consolas', 'Constantia', 'Corbel', 'Franklin Gothic Medium', 'Gabriola', 'Segoe Print', 'Segoe Script', 'Bahnschrift', 'Ebrima', 'Ink Free', 'Leelawadee UI', 'Malgun Gothic', 'Microsoft YaHei', 'MS Gothic', 'Nirmala UI', 'Javanese Text', 'Segoe Fluent Icons', 'Aptos', 'Century Gothic', 'Garamond', 'Book Antiqua', 'Bookman Old Style', 'Lucida Bright', 'Rockwell', 'Tw Cen MT', 'Agency FB', 'Bodoni MT', 'Haettenschweiler', 'Monotype Corsiva', 'Gill Sans MT', 'Perpetua', 'Edwardian Script ITC', 'Helvetica Neue', 'Avenir', 'Avenir Next', 'Menlo', 'Monaco', 'Gill Sans', 'Optima', 'Futura', 'Didot', 'Baskerville', 'Hoefler Text', 'American Typewriter', 'Chalkboard', 'Marker Felt', 'SF Pro', 'SF Mono', 'Apple Chancery', 'Papyrus', 'Skia', 'Noteworthy', 'DejaVu Sans', 'Liberation Sans', 'Ubuntu', 'Cantarell', 'Noto Sans', 'Droid Sans', 'FreeSans', 'Nimbus Sans', 'Fira Sans', 'Source Code Pro', 'Roboto', 'Myriad Pro', 'Minion Pro', 'Adobe Garamond Pro', 'Source Sans Pro', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Hack', 'Inter', 'Comic Sans MS', 'Impact', 'Wingdings'];
function getFonts() {
  try {
    const x = document.createElement('canvas').getContext('2d'), txt = 'mmmmmmmmmmlli1WwQ@#ÆŒ', base = {};
    const bases = ['monospace', 'serif', 'sans-serif'];
    bases.forEach(b => { x.font = '72px ' + b; base[b] = x.measureText(txt).width; });
    const found = FONTS.filter(f => bases.some(b => { x.font = `72px "${f}", ${b}`; return x.measureText(txt).width !== base[b]; }));
    return { id: 'fonts', value: found.length + ' : ' + (found.slice(0, 8).join(', ') || t('none')) + (found.length > 8 ? '…' : ''), bits: Math.min(10, 1 + found.length * 0.28), stable: found.join(','), list: found };
  } catch { return { id: 'fonts', value: t('blocked'), bits: 1, stable: 'blocked', list: [] }; }
}

/* ---------- divers ---------- */
function getPlugins() {
  const p = [...(navigator.plugins || [])].map(x => x.name);
  const pdf = p.length > 0 && p.every(n => /PDF/i.test(n));
  return { id: 'plugins', value: p.length ? p.length + ' : ' + [...new Set(p)].slice(0, 3).join(', ') : t('none'), bits: pdf ? 0.5 : p.length ? 6 : 1, stable: p.join(',') };
}
function getDNT() {
  const d = navigator.doNotTrack || window.doNotTrack, g = navigator.globalPrivacyControl;
  const on = d === '1' || d === 'yes';
  return { id: 'dnt', value: 'DNT ' + (on ? t('yes') : t('no')) + ' · GPC ' + (g ? t('yes') : t('no')), bits: 0.6 + (on ? 0.9 : 0) + (g ? 0.8 : 0), stable: d + ',' + g };
}
function getTouch() {
  const n = navigator.maxTouchPoints || 0, mobile = /Android|iPhone|iPad/.test(navigator.userAgent);
  return { id: 'touch', value: n ? n + (lang === 'fr' ? ' points de contact' : ' touch points') : t('no'), bits: n && !mobile ? 2.5 : 0.8, stable: String(n) };
}
async function getBattery() {
  try {
    if (!navigator.getBattery) return { id: 'battery', value: t('na'), bits: 0, stable: '' };
    const b = await withTimeout(navigator.getBattery(), 800, null);
    if (!b) return { id: 'battery', value: t('na'), bits: 0, stable: '' };
    const p = Math.round(b.level * 100);
    return { id: 'battery', value: p + ' %' + (b.charging ? (lang === 'fr' ? ' · en charge' : ' · charging') : ''), bits: p === 100 && b.charging ? 0.5 : 1.5, stable: '', pct: p, charging: b.charging };
  } catch { return { id: 'battery', value: t('na'), bits: 0, stable: '' }; }
}
function getNet() {
  const c = navigator.connection;
  if (!c) return { id: 'net', value: t('na'), bits: 0, stable: '' };
  const v = [c.effectiveType && c.effectiveType.toUpperCase(), c.downlink && c.downlink + ' Mb/s', c.rtt != null && c.rtt + ' ms', c.saveData && 'save-data'].filter(Boolean).join(' · ');
  return { id: 'net', value: v || t('na'), bits: 1, stable: '', type: c.effectiveType };
}
async function getStorage() {
  const ok = k => { try { const s = window[k]; s.setItem('_fp', '1'); s.removeItem('_fp'); return true; } catch { return false; } };
  const parts = ['cookies ' + (navigator.cookieEnabled ? t('yes') : t('no')), 'localStorage ' + (ok('localStorage') ? t('yes') : t('no')), 'IndexedDB ' + (window.indexedDB ? t('yes') : t('no'))];
  try {
    const e = navigator.storage && await withTimeout(navigator.storage.estimate(), 800, null);
    if (e && e.quota) parts.push('quota ' + (e.quota / 1e9).toFixed(1) + (lang === 'fr' ? ' Go' : ' GB'));
  } catch {}
  return { id: 'storage', value: parts.join(' · '), bits: 1, stable: navigator.cookieEnabled + '' };
}
async function getAdblock() {
  const bait = document.createElement('div');
  bait.className = 'adsbox ad-banner pub_300x250 textads';
  bait.style.cssText = 'position:absolute;left:-999px;top:0;width:10px;height:10px';
  bait.innerHTML = '&nbsp;'; document.body.appendChild(bait);
  await sleep(120);
  const blocked = !bait.offsetHeight || getComputedStyle(bait).display === 'none';
  bait.remove();
  return { id: 'adblock', value: blocked ? (lang === 'fr' ? 'détecté' : 'detected') : (lang === 'fr' ? 'non détecté' : 'not detected'), bits: 1, stable: String(blocked) };
}
function getPrefs() {
  const q = s => matchMedia(s).matches, p = [];
  p.push(q('(prefers-color-scheme: dark)') ? (lang === 'fr' ? 'thème sombre' : 'dark mode') : (lang === 'fr' ? 'thème clair' : 'light mode'));
  if (q('(prefers-reduced-motion: reduce)')) p.push(lang === 'fr' ? 'animations réduites' : 'reduced motion');
  if (q('(prefers-contrast: more)')) p.push(lang === 'fr' ? 'contraste élevé' : 'high contrast');
  if (q('(forced-colors: active)')) p.push('forced colors');
  p.push(q('(pointer: coarse)') ? (lang === 'fr' ? 'pointeur tactile' : 'touch pointer') : (lang === 'fr' ? 'souris' : 'mouse'));
  return { id: 'prefs', value: p.join(' · '), bits: 1 + (p.length - 2) * 1.2, stable: p.join(','), dark: q('(prefers-color-scheme: dark)') };
}

/* ---------- WebRTC ---------- */
async function getRTC() {
  const out = { id: 'rtc', local: [], pub: [], mdns: false, state: 'block' };
  try {
    const PC = window.RTCPeerConnection || window.webkitRTCPeerConnection;
    if (!PC) throw 0;
    const pc = new PC({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pc.createDataChannel('fp');
    const seen = new Set();
    const done = new Promise(res => {
      pc.onicecandidate = e => {
        if (!e.candidate) return res();
        const p = (e.candidate.candidate || '').split(' '), ip = p[4], typ = p[7];
        if (!ip || seen.has(ip)) return; seen.add(ip);
        if (ip.endsWith('.local')) out.mdns = true;
        else if (typ === 'srflx' || typ === 'prflx') out.pub.push(ip);
        else if (typ === 'host') out.local.push(ip);
      };
    });
    await pc.setLocalDescription(await pc.createOffer());
    await withTimeout(done, 3500, null);
    pc.close();
    out.state = out.local.length ? 'leak' : out.pub.length ? 'pub' : out.mdns ? 'mdns' : 'block';
  } catch { out.state = 'block'; }
  const L = lang === 'fr';
  out.value = { leak: L ? 'IP locale exposée' : 'local IP exposed', pub: L ? 'IP publique visible' : 'public IP visible', mdns: L ? 'IP locale masquée (mDNS)' : 'local IP hidden (mDNS)', block: t('blocked') }[out.state];
  out.bits = { leak: 6, pub: 1.5, mdns: 0.5, block: 1 }[out.state];
  out.stable = out.local.join(',');
  return out;
}

/* ---------- déroulé du scan ---------- */
const STEPS = [
  ['ua', 'navigator.userAgent + client hints', getUA],
  ['lang', 'navigator.languages', getLang],
  ['tz', 'Intl.DateTimeFormat().resolvedOptions()', getTZ],
  ['screen', 'window.screen + devicePixelRatio', getScreen],
  ['hw', 'hardwareConcurrency + deviceMemory', getHW],
  ['gpu', 'WEBGL_debug_renderer_info', getGPU],
  ['canvas', 'canvas.toDataURL() → sha256', getCanvas],
  ['audio', 'OfflineAudioContext + DynamicsCompressor', getAudio],
  ['fonts', FONTS.length + ' polices / fonts', getFonts],
  ['plugins', 'navigator.plugins', getPlugins],
  ['dnt', 'doNotTrack + globalPrivacyControl', getDNT],
  ['touch', 'maxTouchPoints', getTouch],
  ['rtc', 'RTCPeerConnection → stun:stun.l.google.com', getRTC],
  ['battery', 'navigator.getBattery()', getBattery],
  ['net', 'navigator.connection', getNet],
  ['storage', 'cookies + storage.estimate()', getStorage],
  ['adblock', 'bait div .adsbox', getAdblock],
  ['prefs', 'matchMedia(prefers-*)', getPrefs]
];
let R = null, running = false;
const log = $('#log'), bar = $('#bar');

async function type(el, text) {
  if (calm) { el.textContent = text; return; }
  for (let i = 0; i < text.length; i += 3) { el.textContent = text.slice(0, i + 3); await sleep(6); }
}
async function line(cls, text) {
  const d = document.createElement('div'); d.className = 'ln ' + cls; log.appendChild(d);
  await type(d, text); log.scrollTop = log.scrollHeight; return d;
}
const lvl = b => b >= 6 ? 'hi' : b >= 2.5 ? 'mid' : 'lo';

function protections(r) {
  const L = lang === 'fr', list = [];
  const noise = r.canvas.prot === 'noise', blocked = r.canvas.prot === 'blocked';
  const ff = /^Firefox/.test(r.ua.browser || '');
  const uniform = ff && r.tz.tz === 'UTC' && (noise || blocked);
  if (navigator.brave) list.push(L ? 'Brave (empreinte brouillée)' : 'Brave (fingerprint randomised)');
  if (uniform) list.push(L ? 'mode anti-empreinte (type Tor)' : 'anti-fingerprinting mode (Tor style)');
  if (noise && !navigator.brave) list.push(L ? 'canvas bruité' : 'noisy canvas');
  if (blocked) list.push(L ? 'canvas bloqué' : 'canvas blocked');
  if (!r.gpu.gpu) list.push(L ? 'carte graphique masquée' : 'GPU hidden');
  if (r.rtc.state === 'mdns' || r.rtc.state === 'block') list.push(L ? 'IP locale protégée' : 'local IP protected');
  if (r.fonts.list && r.fonts.list.length <= 4) list.push(L ? 'polices limitées' : 'fonts limited');
  if (r.adblock.stable === 'true') list.push(L ? 'bloqueur de pub' : 'ad blocker');
  if (navigator.globalPrivacyControl) list.push('GPC');
  return { list, noise: noise || !!navigator.brave, uniform };
}

async function scan() {
  if (running) return; running = true;
  log.textContent = ''; bar.style.width = '0'; $('#status').textContent = t('scanning');
  $('#results').classList.add('wait'); document.body.classList.add('scanning');
  await line('dim', '$ ./fingerprint --local --no-upload');
  await line('ok', '[*] ' + t('log_start'));
  const res = {};
  for (let i = 0; i < STEPS.length; i++) {
    const [id, api, fn] = STEPS[i];
    const d = await line('cmd', `[${String(i + 1).padStart(2, '0')}] ${t('s_' + id)} … ${api}`);
    let r; try { r = await fn(); } catch { r = { id, value: t('na'), bits: 0, stable: '' }; }
    res[id] = r;
    const v = document.createElement('div'); v.className = 'ln val ' + lvl(r.bits); log.appendChild(v);
    await type(v, '    → ' + (id === 'rtc' ? r.value : String(r.value).slice(0, 90)));
    log.scrollTop = log.scrollHeight;
    bar.style.width = ((i + 1) / STEPS.length * 100) + '%';
    if (!calm) await sleep(70);
  }
  const ids = ['ua', 'lang', 'tz', 'screen', 'hw', 'gpu', 'canvas', 'audio', 'fonts', 'plugins', 'touch', 'rtc'].map(k => res[k].stable).join('§');
  const id = (await hash(ids)).slice(0, 16);
  if (navigator.brave) { ['audio', 'plugins', 'hw'].forEach(k => { if (res[k].bits > 1) res[k].bits = 1; }); }
  const prots = protections(res);
  const raw = Object.values(res).reduce((a, r) => a + (r.bits || 0), 0);
  let bits = raw * 0.62;
  if (prots.uniform) bits *= 0.35; else if (prots.noise) bits *= 0.55;
  const score = Math.max(3, Math.min(97, Math.round(100 * (1 - Math.exp(-bits / 22)))));
  const exposed = Object.values(res).filter(r => r.bits >= 2.5).length;
  R = { res, id, bits, score, prots, exposed };
  await line('ok', '[✓] ' + t('log_end', { n: STEPS.length }) + ' · ID ' + id);
  $('#status').textContent = t('done');
  running = false; document.body.classList.remove('scanning');
  render(true);
}

/* ---------- rendu ---------- */
const fmtN = n => {
  const L = lang === 'fr', u = L ? [[1e9, ' milliards', ' milliard'], [1e6, ' millions', ' million'], [1e3, ' 000', '']] : [[1e9, ' billion', ' billion'], [1e6, ' million', ' million']];
  if (n >= 8e9) return L ? '8 milliards' : '8 billion';
  for (const [d, pl, sg] of u) if (n >= d) { if (d === 1e3) return Math.round(n).toLocaleString(L ? 'fr-FR' : 'en-US'); const v = n / d; return (v < 10 ? v.toFixed(1).replace('.', L ? ',' : '.') : Math.round(v)) + (v < 2 ? sg : pl); }
  return String(Math.round(n));
};
const nb = n => { const f = fmtN(n); return lang === 'fr' && /illi/.test(f) ? f + ' de' : f; };
const verdict = s => s >= 75 ? 3 : s >= 55 ? 2 : s >= 30 ? 1 : 0;
const VCOL = ['#5cf2a0', '#ffc857', '#ff8a4c', '#ff4d5e'];

function dossier() {
  const r = R.res, P = [];
  P.push(t('d_browser', { b: esc(r.ua.browser), o: esc(r.ua.os) }));
  P.push(t('d_screen', { w: r.screen.w, h: r.screen.h, d: r.screen.dpr }));
  if (r.hw.cores) P.push(t('d_hw', { c: r.hw.cores, m: r.hw.mem ? t('d_mem', { g: r.hw.mem }) : '' }));
  if (r.gpu.gpu) P.push(t('d_gpu', { g: esc(r.gpu.gpu) }));
  let ln = r.lang.list[0];
  try { ln = new Intl.DisplayNames([lang], { type: 'language' }).of(ln) || ln; } catch {}
  const h = new Date().toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  P.push(t('d_lang', { l: esc(ln), t: esc(r.tz.tz), h }));
  if (r.battery.pct != null) P.push(t('d_bat', { p: r.battery.pct, c: r.battery.charging ? t('d_bat_c') : '' }));
  if (r.net.type) P.push(t('d_net', { n: esc(r.net.type.toUpperCase()) }));
  if (r.fonts.list && r.fonts.list.length > 2) P.push(t('d_fonts', { n: r.fonts.list.length, f: r.fonts.list.slice(0, 3).map(f => '<i>' + esc(f) + '</i>').join(', ') }));
  if (r.rtc.local.length) P.push(t('d_ip', { i: esc(r.rtc.local[0]) }));
  if (r.prefs.dark) P.push(t('d_dark'));
  return P.join(' ');
}

let showIP = false;
const mask = ip => ip.includes(':') ? ip.split(':').slice(0, 2).join(':') + ':••••:••••' : ip.split('.').slice(0, 2).join('.') + '.•••.•••';
function renderRTC() {
  const r = R.res.rtc, box = $('#rtc');
  const ips = [...r.local.map(i => [t('rtc_local'), i]), ...r.pub.map(i => [t('rtc_public'), i])];
  box.className = 'rtc ' + r.state;
  box.innerHTML = `<div class="rtc-h"><h3>${t('rtc_h')}</h3><span class="chip ${lvl(r.bits)}">${esc(r.value)}</span></div>
    <p>${t('rtc_' + (r.state === 'pub' ? 'pub' : r.state === 'leak' ? 'leak' : r.state === 'mdns' ? 'mdns' : 'block'))}</p>
    ${ips.length ? `<ul class="ips">${ips.map(([k, i]) => `<li><span>${k}</span><code>${esc(showIP ? i : mask(i))}</code></li>`).join('')}</ul>
    <button class="ghost" id="ipbtn" type="button">${showIP ? t('hide') : t('show')}</button>` : ''}`;
  const b = $('#ipbtn'); if (b) b.onclick = () => { showIP = !showIP; renderRTC(); };
}

function render(fresh) {
  if (!R) return;
  const { res, id, bits, score } = R, v = verdict(score), col = VCOL[v];
  const sec = $('#results'); sec.classList.remove('wait');
  document.documentElement.style.setProperty('--v', col);
  $('#score').textContent = score;
  $('#verdict').textContent = t('v' + v);
  $('#vdesc').textContent = t('vd' + v, { x: R.exposed });
  $('#exposed').textContent = R.exposed + ' / ' + Object.keys(res).length;
  $('#prots').textContent = R.prots.list.length ? R.prots.list.join(' · ') : t('prot_none');
  $('#fpid').textContent = id.match(/.{4}/g).join(' ');
  const ring = $('#ring'), L = 2 * Math.PI * 88;
  ring.style.strokeDasharray = L; ring.style.strokeDashoffset = fresh && !calm ? L : L * (1 - score / 100);
  if (fresh && !calm) requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.strokeDashoffset = L * (1 - score / 100); }));
  $('#dossier').innerHTML = dossier();
  renderRTC();
  const sorted = Object.values(res).filter(r => r.bits > 0).sort((a, b) => b.bits - a.bits);
  $('#signals').innerHTML = sorted.map(r => `<details class="sig ${lvl(r.bits)}">
    <summary><span class="sn">${t('s_' + r.id)}</span><code class="sv">${esc(r.id === 'rtc' ? r.value : r.value)}</code>
    <span class="sb" aria-label="${r.bits.toFixed(1)} bits"><i style="width:${Math.min(100, r.bits * 10)}%"></i></span><span class="bn">${r.bits.toFixed(1)}&nbsp;b</span></summary>
    <div class="sd"><div><h4>${t('why')}</h4><p>${t('s_' + r.id + '_w')}</p></div><div><h4>${t('fix')}</h4><p>${t('s_' + r.id + '_f')}</p></div></div></details>`).join('');
  $('#prio').innerHTML = sorted.filter(r => !['plugins', 'adblock', 'prefs', 'touch'].includes(r.id)).slice(0, 3)
    .map(r => `<li><b>${t('s_' + r.id)}</b><span>${t('s_' + r.id + '_f')}</span></li>`).join('');
  drawCard();
  if (fresh) try { if (innerWidth < 900 && !calm) setTimeout(() => sec.scrollIntoView({ behavior: 'smooth' }), 400); } catch {}
}

/* ---------- carte partageable ---------- */
let cardURL = '';
function wrap(x, text, maxW) {
  const words = text.split(' '), out = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (x.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; }
  if (cur) out.push(cur); return out;
}
function drawCard() {
  const W = 1080, H = 1350, cv = $('#card'), x = cv.getContext('2d');
  cv.width = W; cv.height = H;
  const { score, bits, id, res } = R, v = verdict(score), col = VCOL[v];
  const MONO = "ui-monospace, 'JetBrains Mono', 'Cascadia Code', 'SF Mono', Menlo, Consolas, monospace";
  x.fillStyle = '#080b0a'; x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(540, 560, 40, 540, 560, 700); g.addColorStop(0, col + '33'); g.addColorStop(1, '#080b0a00');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(92,242,160,0.06)'; x.lineWidth = 1;
  for (let i = 0; i <= W; i += 54) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += 54) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  x.fillStyle = 'rgba(0,0,0,0.18)'; for (let j = 0; j < H; j += 4) x.fillRect(0, j, W, 1);
  x.fillStyle = '#5cf2a0'; x.font = `600 28px ${MONO}`; x.textBaseline = 'alphabetic';
  x.fillText('> ' + (C.shop && C.shop.brand || '0xSheets') + ' · fingerprint scan', 72, 104);
  x.fillStyle = '#eef5f0'; x.font = `700 58px ${MONO}`;
  const title = lang === 'fr' ? ['Ce que mon navigateur', 'révèle de moi'] : ['What my browser', 'reveals about me'];
  title.forEach((s, i) => x.fillText(s, 72, 190 + i * 70));
  const cx = 540, cy = 600, r = 180;
  x.lineCap = 'round'; x.lineWidth = 30; x.strokeStyle = '#1a2420';
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 30;
  x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * score / 100); x.stroke(); x.shadowBlur = 0;
  x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = `800 170px ${MONO}`; x.fillText(score, cx, cy + 50);
  x.fillStyle = '#8fa39a'; x.font = `500 32px ${MONO}`; x.fillText('/100', cx, cy + 105);
  x.font = `500 26px ${MONO}`; x.fillText(t('score_label').toLowerCase(), cx, cy - r - 44);
  x.fillStyle = col; x.font = `700 52px ${MONO}`; x.fillText(t('v' + v), cx, cy + 285);
  x.fillStyle = '#d9e4de'; x.font = `500 30px ${MONO}`;
  x.fillText(t('card_line', { x: R.exposed, n: Object.keys(res).length }), cx, cy + 352);
  x.textAlign = 'left';
  const top = Object.values(res).filter(s => s.bits > 0).sort((a, b) => b.bits - a.bits).slice(0, 4);
  let y = 1030; x.font = `500 26px ${MONO}`;
  top.forEach(s => {
    x.fillStyle = '#b9c8c0'; x.fillText(t('s_' + s.id), 72, y);
    x.fillStyle = '#1a2420'; x.fillRect(560, y - 20, 448, 18);
    x.fillStyle = VCOL[s.bits >= 6 ? 3 : s.bits >= 2.5 ? 1 : 0]; x.fillRect(560, y - 20, 448 * Math.min(1, s.bits / 10), 18);
    y += 48;
  });
  x.fillStyle = '#5c6e66'; x.font = `500 24px ${MONO}`; x.fillText('ID ' + id.match(/.{4}/g).join(' '), 72, 1256);
  x.fillStyle = '#5cf2a0'; x.font = `700 28px ${MONO}`;
  const url = (C.siteUrl || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const cta = (lang === 'fr' ? 'Teste le tien → ' : 'Test yours → ') + url;
  wrap(x, cta, W - 144).slice(0, 2).forEach((s, i) => x.fillText(s, 72, 1296 + i * 34 - (cta.length > 60 ? 34 : 0)));
  try {
    cv.toBlob(b => { if (!b) return; if (cardURL) URL.revokeObjectURL(cardURL); cardURL = URL.createObjectURL(b); $('#cardImg').src = cardURL; $('#dl').href = cardURL; }, 'image/png');
  } catch {}
}
const shareText = () => t('share_text', { s: R.score, x: R.exposed, n: Object.keys(R.res).length }) + ' ' + (C.siteUrl || location.href);

/* ---------- liens, langue, boutons ---------- */
function setLinks() {
  const S = C.shop || {};
  if (S.packUrl) $('#shopA').href = S.packUrl;
  if (S.freeUrl) $('#freeA').href = S.freeUrl;
  $('#price').textContent = S.price || '';
  document.querySelectorAll('[data-brand]').forEach(e => e.textContent = S.brand || '0xSheets');
  if (C.sourceUrl) $('#srcA').href = C.sourceUrl; if (C.authorUrl) $('#authA').href = C.authorUrl;
}
function setLang(l) {
  lang = l; document.documentElement.lang = l;
  document.querySelectorAll('[data-i]').forEach(e => e.textContent = t(e.dataset.i));
  document.title = t('title');
  $('#langBtn').textContent = l === 'fr' ? 'EN' : 'FR';
  $('#langBtn').setAttribute('aria-label', l === 'fr' ? 'Switch to English' : 'Passer en français');
  setLinks();
  if (R && !running) { rescanTexts(); render(false); }
}
async function rescanTexts() {
  // Les valeurs textuelles dépendent de la langue : on relit les signaux synchrones.
  const r = R.res; Object.assign(r, { screen: getScreen(), hw: getHW(), dnt: getDNT(), touch: getTouch(), prefs: getPrefs(), plugins: getPlugins() });
}
$('#langBtn').onclick = () => { const n = lang === 'fr' ? 'en' : 'fr'; try { history.replaceState(null, '', '#' + n); } catch { location.hash = n; } setLang(n); };
$('#rescan').onclick = () => { scan(); };
$('#copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(shareText()); b.textContent = t('copied'); setTimeout(() => b.textContent = t('copy'), 1800); } catch { $('#shareTxt').hidden = false; $('#shareTxt').value = shareText(); $('#shareTxt').select(); } };
$('#share').onclick = async () => {
  try {
    const blob = await new Promise(r => $('#card').toBlob(r, 'image/png'));
    const file = new File([blob], 'mon-empreinte.png', { type: 'image/png' });
    const data = { text: shareText(), files: [file] };
    if (navigator.canShare && navigator.canShare(data)) await navigator.share(data);
    else if (navigator.share) await navigator.share({ text: shareText(), url: C.siteUrl || location.href });
    else $('#copy').click();
  } catch {}
};
if (!navigator.share) $('#share').hidden = true;
setLang(lang);
scan();
}
