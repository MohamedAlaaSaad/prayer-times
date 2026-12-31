/* مواعيد الصلاة — PWA */
'use strict';

const API = 'https://api.aladhan.com/v1/timings/';
const STORE_KEY = 'prayerapp.state.v1';
const CACHE_KEY = 'prayerapp.timings.v1';

const PRAYERS = [
  { key: 'Fajr', name: 'الفجر', prayer: true },
  { key: 'Sunrise', name: 'الشروق', prayer: false },
  { key: 'Dhuhr', name: 'الظهر', prayer: true },
  { key: 'Asr', name: 'العصر', prayer: true },
  { key: 'Maghrib', name: 'المغرب', prayer: true },
  { key: 'Isha', name: 'العشاء', prayer: true }
];

const METHODS = [
  { id: 5, name: 'الهيئة المصرية العامة للمساحة' },
  { id: 4, name: 'أم القرى (السعودية)' },
  { id: 3, name: 'رابطة العالم الإسلامي' },
  { id: 2, name: 'ISNA (أمريكا الشمالية)' },
  { id: 1, name: 'جامعة العلوم الإسلامية — كراتشي' },
  { id: 8, name: 'منطقة الخليج' },
  { id: 13, name: 'ديانت (تركيا)' },
  { id: 16, name: 'دبي' },
  { id: 0, name: 'الشيعة الاثنا عشرية' }
];

const CITIES = [
  ['القاهرة', 30.0444, 31.2357], ['الجيزة', 30.0131, 31.2089], ['الإسكندرية', 31.2001, 29.9187],
  ['شبرا الخيمة', 30.1286, 31.2422], ['المنصورة', 31.0409, 31.3785], ['طنطا', 30.7885, 31.0019],
  ['أسيوط', 27.1809, 31.1837], ['الفيوم', 29.3084, 30.8428], ['الزقازيق', 30.5877, 31.5020],
  ['الإسماعيلية', 30.5965, 32.2715], ['أسوان', 24.0889, 32.8998], ['دمياط', 31.4165, 31.8133],
  ['المنيا', 28.1099, 30.7503], ['سوهاج', 26.5569, 31.6948], ['بورسعيد', 31.2653, 32.3019],
  ['السويس', 29.9668, 32.5498], ['الأقصر', 25.6872, 32.6396], ['حلوان', 29.8414, 31.3008],
  ['بنها', 30.4660, 31.1848], ['شبين الكوم', 30.5543, 31.0090], ['كفر الشيخ', 31.1117, 30.9398],
  ['دمنهور', 31.0341, 30.4682], ['المحلة الكبرى', 30.9706, 31.1667], ['قنا', 26.1551, 32.7160],
  ['الغردقة', 27.2579, 33.8116], ['شرم الشيخ', 27.9158, 34.3300], ['مرسى مطروح', 31.3543, 27.2373],
  ['العريش', 31.1316, 33.7984], ['بني سويف', 29.0661, 31.0994], ['ميت غمر', 30.7167, 31.2500],
  ['الخارجة', 25.4514, 30.5464], ['إدفو', 24.9780, 32.8746], ['كوم أمبو', 24.4770, 32.9440],
  ['العلمين', 30.8333, 28.9500], ['6 أكتوبر', 29.9285, 30.9188], ['الشيخ زايد', 30.0125, 31.0000],
  ['مدينة نصر', 30.0600, 31.3400], ['المعادي', 29.9603, 31.2569], ['الهرم', 29.9900, 31.1800],
  ['مكة المكرمة', 21.3891, 39.8579], ['المدينة المنورة', 24.5247, 39.5692], ['الرياض', 24.7136, 46.6753],
  ['جدة', 21.4858, 39.1925], ['دبي', 25.2048, 55.2708], ['أبوظبي', 24.4539, 54.3773],
  ['الدوحة', 25.2854, 51.5310], ['الكويت', 29.3759, 47.9774], ['المنامة', 26.2285, 50.5860],
  ['مسقط', 23.5880, 58.3829], ['عمّان', 31.9539, 35.9106], ['بيروت', 33.8938, 35.5018],
  ['بغداد', 33.3152, 44.3661], ['الخرطوم', 15.5007, 32.5599], ['تونس', 36.8065, 10.1815],
  ['الجزائر', 36.7538, 3.0588], ['الدار البيضاء', 33.5731, -7.5898], ['إستانبول', 41.0082, 28.9784],
  ['لندن', 51.5074, -0.1278], ['برلين', 52.52, 13.405], ['باريس', 48.8566, 2.3522],
  ['نيويورك', 40.7128, -74.0060], ['تورونتو', 43.6532, -79.3832], ['سيدني', -33.8688, 151.2093]
].map(([name, lat, lng]) => ({ name, lat, lng }));

const DEFAULT_STATE = {
  city: { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
  method: 5,
  adjust: { Fajr: 0, Sunrise: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 },
  notify: false
};

let state = loadState();
let loadError = false;
let lastAnnounced = '';
let notifTimer = null;
let lastFocus = null;
let cache = loadCache();
let tickTimer = null;
let toastTimer = null;

/* ---------- storage ---------- */
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      city: { ...DEFAULT_STATE.city, ...(parsed.city || {}) },
      method: typeof parsed.method === 'number' ? parsed.method : 5,
      adjust: { ...DEFAULT_STATE.adjust, ...(parsed.adjust || {}) },
      notify: !!parsed.notify
    };
  } catch { return structuredClone(DEFAULT_STATE); }
}
function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
}
function loadCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch { return null; }
}
function saveCache(next) {
  cache = next;
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)); } catch {}
}

/* ---------- date helpers ---------- */
const pad = n => String(n).padStart(2, '0');
function ymd(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function apiDate(d) { return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function parseHM(hm) {
  const [h, m] = String(hm).split(':').map(Number);
  return { h: h || 0, m: m || 0 };
}
function hmToDate(hm, base) {
  const { h, m } = parseHM(hm);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}
function shiftMinutes(date, minutes) { return new Date(date.getTime() + minutes * 60000); }
function fmtHM(date) { return `${pad(date.getHours())}:${pad(date.getMinutes())}`; }
function fmtCountdown(ms) {
  if (ms < 0) ms = 0;
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/* ---------- data ---------- */
async function fetchDay(date, city, method) {
  const url = `${API}${apiDate(date)}?latitude=${city.lat}&longitude=${city.lng}&method=${method}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const json = await res.json();
  if (!json || !json.data || !json.data.timings) throw new Error('bad payload');
  return json.data;
}

function cacheMatches(c) {
  return c && c.city && Math.abs(c.city.lat - state.city.lat) < 0.002 &&
    Math.abs(c.city.lng - state.city.lng) < 0.002 && c.method === state.method;
}

async function fetchTimings() {
  const today = new Date();
  const key = ymd(today);
  const [d0, d1] = await Promise.all([
    fetchDay(today, state.city, state.method),
    fetchDay(addDays(today, 1), state.city, state.method).catch(() => null)
  ]);
  // بعد نص الليل قوس الليل بيبدأ من مغرب إمبارح، فبنجيب اليوم اللي فات كمان
  let prev = null;
  if (new Date() < hmToDate(d0.timings.Fajr, today)) {
    const dPrev = await fetchDay(addDays(today, -1), state.city, state.method).catch(() => null);
    if (dPrev) prev = { timings: dPrev.timings, hijri: dPrev.date && dPrev.date.hijri };
  }
  saveCache({
    date: key, city: { ...state.city }, method: state.method,
    timings: d0.timings, hijri: d0.date && d0.date.hijri,
    tomorrow: d1 ? { timings: d1.timings, hijri: d1.date && d1.date.hijri } : null,
    prev,
    fetchedAt: Date.now()
  });
}

function cacheNeedsPrev() {
  if (!cache || !cache.timings) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return now < hmToDate(cache.timings.Fajr, today) && !cache.prev;
}

async function refresh(force) {
  const today = new Date();
  const key = ymd(today);
  const fresh = cacheMatches(cache) && cache.date === key && !force && !cacheNeedsPrev();
  if (fresh) { render(); scheduleNotifications(); return; }
  try {
    await fetchTimings();
    loadError = false;
    render(); scheduleNotifications();
  } catch (err) {
    if (cacheMatches(cache) && cache.timings) {
      render();
      showToast('مفيش نت دلوقتي — بنعرض آخر مواعيد محفوظة');
    } else {
      loadError = true;
      render();
      showToast('مش قادر أجيب المواعيد. اتأكد من النت وجرب تاني.');
    }
  }
}

/* ---------- تحديث يدوي ---------- */
let refreshing = false;
let busyTimer = null;
let busyShownAt = 0;

function setRefreshBusy(on) {
  const btn = $('refreshBtn');
  if (!btn) return;
  clearTimeout(busyTimer);
  if (on) {
    btn.setAttribute('aria-busy', 'true');
    btn.setAttribute('aria-disabled', 'true');
    busyTimer = setTimeout(() => {
      btn.classList.add('is-busy');
      busyShownAt = Date.now();
      $('syncNote').textContent = 'بنحدّث المواعيد…';
    }, 120);
  } else {
    btn.removeAttribute('aria-busy');
    btn.removeAttribute('aria-disabled');
    btn.classList.remove('is-busy');
    busyShownAt = 0;
  }
}

// خلّي السبينر يبان مدة كافية لو ظهر، عشان مايومضش
function keepBusyVisible() {
  if (!busyShownAt) return Promise.resolve();
  const left = 420 - (Date.now() - busyShownAt);
  return left > 0 ? new Promise(r => setTimeout(r, left)) : Promise.resolve();
}

async function manualRefresh() {
  if (refreshing) return;
  refreshing = true;
  const hadTimes = cacheMatches(cache) && !!cache.timings;
  setRefreshBusy(true);
  let ok = true;
  try { await fetchTimings(); } catch { ok = false; }
  await keepBusyVisible();
  setRefreshBusy(false);
  if (ok) {
    loadError = false;
    render(); scheduleNotifications();
    showToast('اتحدثت المواعيد');
  } else if (hadTimes) {
    render();
    showToast('مفيش تحديث دلوقتي — المواعيد زي ما هي');
  } else {
    loadError = true;
    render();
    showToast('مش قادر أجيب المواعيد. اتأكد من النت وجرب تاني.');
  }
  refreshing = false;
}

/* ---------- schedule ---------- */
function makeTimes(timings, base) {
  return PRAYERS.map(p => {
    const raw = timings[p.key];
    const t = shiftMinutes(hmToDate(raw, base), state.adjust[p.key] || 0);
    return { ...p, time: t, raw };
  });
}

function buildSchedule() {
  // never show another city's / method's times as if they were current
  if (!cache || !cache.timings || !cacheMatches(cache)) return { today: [], tomorrow: [] };
  const today = new Date();
  const tomorrow = addDays(today, 1);
  return {
    today: makeTimes(cache.timings, today),
    tomorrow: cache.tomorrow ? makeTimes(cache.tomorrow.timings, tomorrow) : []
  };
}

function currentNext() {
  const { today, tomorrow } = buildSchedule();
  if (!today.length) return null;
  const now = new Date();
  const all = today.filter(p => p.prayer);
  const upcoming = all.find(p => p.time > now);
  if (upcoming) {
    const prev = [...all].reverse().find(p => p.time <= now) || all[0];
    return { next: upcoming, prev, list: today, tomorrow, dayOffset: 0 };
  }
  const nextTomorrow = tomorrow.find(p => p.prayer);
  if (nextTomorrow) {
    const prev = all[all.length - 1];
    return { next: nextTomorrow, prev, list: today, tomorrow, dayOffset: 1 };
  }
  return { next: null, prev: all[all.length - 1], list: today, tomorrow, dayOffset: 1 };
}

/* ---------- rendering ---------- */
const $ = id => document.getElementById(id);

function hijriText() {
  if (cache && cache.hijri && cache.hijri.day) {
    const h = cache.hijri;
    return `${h.day} ${h.month.ar} ${h.year} هـ`;
  }
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' })
      .format(new Date()).replace('هـ', 'هـ');
  } catch { return ''; }
}

function render() {
  $('cityName').textContent = state.city.name;
  $('cityBtn').setAttribute('aria-label', 'تغيير المدينة: ' + state.city.name);
  $('hijriDate').textContent = hijriText();
  const now = new Date();
  $('gregDate').textContent = `${AR_DAYS[now.getDay()]} ${now.getDate()} ${AR_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  $('methodNote').textContent = 'طريقة الحساب: ' + (METHODS.find(m => m.id === state.method)?.name || '—');
  $('syncNote').textContent = cache && cache.fetchedAt
    ? 'آخر تحديث ' + fmtHM(new Date(cache.fetchedAt))
    : 'بيانات محفوظة محليًا';

  renderHero();
  renderList();
  renderNotifyButton();
}

function renderHero() {
  const ctx = currentNext();
  const hero = document.querySelector('.hero');
  if (!ctx || !ctx.next) {
    hero.classList.add('is-empty');
    $('nextName').textContent = '—';
    $('nextTime').textContent = '--:--';
    updateSky();
    return;
  }
  hero.classList.remove('is-empty');
  const { next } = ctx;
  $('nextName').innerHTML = next.name + (ctx.dayOffset ? ' <span class="soon">بكرة</span>' : '');
  $('nextTime').textContent = fmtHM(next.time);
  const status = 'الصلاة القادمة ' + next.name + ' الساعة ' + fmtHM(next.time) + (ctx.dayOffset ? ' بكرة' : '');
  if (status !== lastAnnounced) { lastAnnounced = status; $('liveStatus').textContent = status; }
  updateSky();
}

/* ---------- قوس النهار (الفجر → المغرب) وقوس الليل (المغرب → الفجر) ---------- */
// الشريط فيه مساحة فوق القوس (band) للافتات، عشان أسامي الصلوات تقعد فوقه.
// كل الإحداثيات اللي تحت (skyXY, arcTopAt) في نفس نظام الـ viewBox، والتحويل
// لنسبة مئوية بيمشي على ارتفاع الصندوق الكامل boxH.
const SKY = { w: 250, h: 92, band: 36, cx: 125, cy: 86, rx: 115, ry: 58 };
SKY.boxH = SKY.h + SKY.band;
const DAY_ARC = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib'];
const SKY_ROW = 32;
const pctX = x => (x / SKY.w * 100).toFixed(2);
const pctY = y => ((y + SKY.band) / SKY.boxH * 100).toFixed(2);
const NIGHT_THIRDS = ['الثلث الأول', 'الثلث الثاني', 'الثلث الأخير'];
let skyReady = false;
let skyKey = '';

function skyXY(t) {
  const a = Math.PI * Math.min(1, Math.max(0, t));
  return { x: SKY.cx + SKY.rx * Math.cos(a), y: SKY.cy - SKY.ry * Math.sin(a) };
}

// شرطة صغيرة على القوس عند كل ميعاد
function skyTick(t) {
  const a = Math.PI * Math.min(1, Math.max(0, t));
  const tx = -SKY.rx * Math.sin(a), ty = -SKY.ry * Math.cos(a);
  const len = Math.hypot(tx, ty) || 1;
  const nx = -ty / len, ny = tx / len;
  const p = skyXY(t);
  return `M${(p.x + nx * 2.6).toFixed(2)} ${(p.y + ny * 2.6).toFixed(2)}L${(p.x - nx * 2.6).toFixed(2)} ${(p.y - ny * 2.6).toFixed(2)}`;
}

function skyContext() {
  if (!cache || !cache.timings || !cacheMatches(cache)) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayTimes = makeTimes(cache.timings, today);
  const tomorrowTimes = cache.tomorrow ? makeTimes(cache.tomorrow.timings, addDays(today, 1)) : [];
  const prevTimes = cache.prev ? makeTimes(cache.prev.timings, addDays(today, -1)) : [];
  const fajr = todayTimes.find(p => p.key === 'Fajr');
  const maghrib = todayTimes.find(p => p.key === 'Maghrib');
  const nextFajr = tomorrowTimes.find(p => p.key === 'Fajr');
  const prevMaghrib = prevTimes.find(p => p.key === 'Maghrib');
  if (!fajr || !maghrib) return null;

  if (now >= fajr.time && now < maghrib.time) {
    return {
      mode: 'day', start: fajr.time, end: maghrib.time,
      marks: todayTimes.filter(p => DAY_ARC.includes(p.key)),
      startTime: fajr.time, endTime: maghrib.time
    };
  }

  // ليل: من المغرب لفجر بكرة، أو من مغرب إمبارح لفجر النهاردة بعد نص الليل
  const afterMaghrib = now >= maghrib.time;
  const startTime = afterMaghrib ? maghrib.time : (prevMaghrib ? prevMaghrib.time : null);
  const endTime = afterMaghrib ? (nextFajr ? nextFajr.time : null) : fajr.time;
  // عشاء نفس الليلة: عشاء النهاردة بعد المغرب، وعشاء إمبارح بعد نص الليل
  const ishaTime = (afterMaghrib ? todayTimes : prevTimes).find(p => p.key === 'Isha')?.time || null;
  const start = startTime || shiftMinutes(maghrib.time, -24 * 60);
  const end = endTime || shiftMinutes(fajr.time, 24 * 60);
  return { mode: 'night', start, end, startTime, endTime, ishaTime };
}

// لافتات فوق القوس (أسامي التلت + العشاء). بترتكن على أعلى نقطة في القوس تحتها،
// ولو لافتة اتزاحمت مع اللي على يمينها تطلع فوقها سطر، عشان مفيش تراكب.
// بنعيد الرصف بعد ما الخطوط تتحمل وبعد تغيير مقاس الشاشة، عشان العرض بيتغير معاهم
const ABOVE_GAP = 9;   // المسافة بين اللافتة وخط القوس
const ABOVE_CLEAR = 5; // أقل فراغ بين لافتتين
// لافتة العشاء بتقعد على يمين شرطتها من برّه القوس. عشان تلاقي مكان لازم يبقى
// فيه فراغ على يمين القوس، فالقوس بيتوسّط في صندوق الشريط والصندوق بيسيب على
// يمينه مساحة بعرض اللافتة. القوس بيفضل بنفس الشكل والنِّسَب، وعرضه بيتحسب
// في layoutThirds من عرض الصندوق وعرض اللافتة.
const SIDE_GAP = 9;    // المسافة بين الشرطة واللافتة اللي على يمينها
const SIDE_CLEAR = 4;  // أقل مسافة بين اللافتة والقوس
const SIDE_PAD = 6;    // أقل مسافة بين اللافتة وآخر صندوق الشريط
let thirdsTimer = null;

// أعلى/أوطى نقطة في القوس عند x (الشرطة نفسها)
function arcYAt(x) {
  const c = (x - SKY.cx) / SKY.rx;
  if (c <= -1 || c >= 1) return SKY.cy;
  return SKY.cy - SKY.ry * Math.sin(Math.acos(c));
}

function arcTopAt(x0, x1) {
  let top = Infinity;
  for (let k = 0; k <= 24; k++) {
    const c = (x0 + (x1 - x0) * k / 24 - SKY.cx) / SKY.rx;
    if (c < -1 || c > 1) continue;
    const y = SKY.cy - SKY.ry * Math.sin(Math.acos(c));
    if (y < top) top = y;
  }
  return top;
}

// أوطى نقطة في القوس تحت اللافتة — عشان اللافتة اللي تحت القوس متلمسوش خالص
function arcBottomAt(x0, x1) {
  let bottom = -Infinity;
  for (let k = 0; k <= 24; k++) {
    const c = (x0 + (x1 - x0) * k / 24 - SKY.cx) / SKY.rx;
    if (c < -1 || c > 1) continue;
    const y = SKY.cy - SKY.ry * Math.sin(Math.acos(c));
    if (y > bottom) bottom = y;
  }
  return bottom;
}

function layoutThirds() {
  const sky = $('sky'), thirds = $('skyThirds');
  if (!sky || !thirds) return;
  const all = [...thirds.querySelectorAll('.third')];
  const side = all.find(el => el.classList.contains('below')) || null;

  // عرض القوس: بناخد أوسع قوس ممكن مع ترك مساحة على يمينه تساع لافتة العشاء
  // (عرض اللافتة بالبكسل ثابت لأن أحجام الخطوط بالبكسل، مش بيتأثر بعرض الشريط).
  const boxW = sky.clientWidth;
  const labelPx = side ? side.offsetWidth : 0;
  const cap = parseFloat(getComputedStyle(sky).getPropertyValue('--sky-arc-max')) || SKY.w;
  let arcW = cap;
  if (labelPx) {
    const tickX = Number(side.dataset.x) * SKY.w;
    const span = (tickX + SIDE_GAP) - SKY.cx; // من نص الصندوق لبداية اللافتة
    const s = Math.min(1, (boxW / 2 - labelPx - SIDE_PAD) / span);
    arcW = Math.max(SKY.w * 0.45, Math.min(cap, SKY.w * s));
  }
  const cur = parseFloat(sky.style.getPropertyValue('--sky-arc')) || 0;
  if (Math.abs(cur - arcW) > 0.5) sky.style.setProperty('--sky-arc', arcW.toFixed(2) + 'px');

  const boxNow = thirds.clientWidth;
  if (!boxNow) return;
  const unit = boxNow / SKY.w;          // بكسل لكل وحدة viewBox
  const gap = ABOVE_CLEAR / unit;
  // المساحة المتاحة على جنب القوس لحد حرف الشاشة (اللافتة اللي على الطرف بتخرج
  // برّه القوس شوية عشان تقعد على شرطتها بالظبط من غير ما تقطع القوس)
  const arcLeftPx = thirds.getBoundingClientRect().left;
  const minLeft = -Math.max(0, arcLeftPx - 4) / unit;
  const maxRight = Math.max(SKY.w, (window.innerWidth - 4 - arcLeftPx) / unit);
  const minTop = -SKY.band + 2 / unit;  // أعلى نقطة مسموح بيها فوق القوس
  const placed = [];

  // لافتة العشاء: على يمين شرطتها، ملزوقة في القوس من برّه، ومش لامساه
  if (side) {
    const w = side.offsetWidth / unit, h = side.offsetHeight / unit;
    const tickX = Number(side.dataset.x) * SKY.w;
    const limit = (SKY.w + (boxW - boxNow) / 2 / unit) - SIDE_PAD;
    let left = tickX + SIDE_GAP;
    if (left + w > limit) left = Math.max(tickX + SIDE_CLEAR, limit - w);
    const tickY = arcYAt(tickX);
    let top = tickY - h / 2;
    if (left < SKY.cx + SKY.rx) top = Math.min(top, arcYAt(left) - SIDE_CLEAR - h);
    top = Math.max(SIDE_CLEAR, Math.min(top, SKY.h - h - SIDE_CLEAR));
    placed.push({ left, top, w, h });
    side.style.left = (left / SKY.w * 100).toFixed(2) + '%';
    side.style.top = pctY(top) + '%';
  }

  const items = all.filter(el => !el.classList.contains('below'))
    .sort((a, b) => Number(b.dataset.x) - Number(a.dataset.x));
  items.forEach(el => {
    const w = el.offsetWidth / unit, h = el.offsetHeight / unit;
    const natural = Number(el.dataset.x) * SKY.w;
    // لافتة على طرف القوس: بنزحزحها لبرّه لحد ما شرطتها تبقى على حرفها الداخلي،
    // عشان تقدر تقعد قريبة من القوس من غير ما تخرج عنه وتقطعه
    let left = natural - w / 2;
    if (left < 0) left = natural - w;
    else if (left + w > SKY.w) left = natural;
    left = Math.max(minLeft, Math.min(maxRight - w, left));
    const topFor = l => {
      const t = arcTopAt(Math.max(0, l), Math.min(SKY.w, l + w)) - ABOVE_GAP - h;
      return isFinite(t) ? t : arcYAt(natural) - ABOVE_GAP - h;
    };
    let top = topFor(left);
    // لو فيه تراكب مع لافتة على اليمين، نطلع فوقها سطر
    for (let guard = 0; guard < 8; guard++) {
      const hit = placed.find(p => left < p.left + p.w + gap && left + w + gap > p.left &&
        top < p.top + p.h + gap && top + h + gap > p.top);
      if (!hit) break;
      const lifted = Math.min(top, hit.top - gap - h);
      if (lifted >= minTop) { top = lifted; continue; }
      // مفيش مكان فوق: نتزحزح شمال بدل كده ونحسب الارتفاع من جديد
      const nl = hit.left - gap - w;
      if (nl < minLeft) break;
      left = nl;
      top = topFor(left);
    }
    placed.push({ left, top, w, h });
    el.style.left = ((left + w / 2) / SKY.w * 100).toFixed(2) + '%';
    el.style.top = pctY(top + h + ABOVE_GAP) + '%';
  });
}

function updateSky() {
  const ctx = skyContext();
  const sun = $('sun'), moon = $('moon');
  const marks = $('arcMarks'), tags = $('skyTags'), done = $('arcDone'), thirds = $('skyThirds');
  $('sky').hidden = !ctx;
  if (!ctx) {
    sun.hidden = true; moon.hidden = true;
    done.setAttribute('stroke-dasharray', '0 100');
    marks.setAttribute('d', '');
    tags.innerHTML = '';
    thirds.innerHTML = '';
    $('sky').classList.remove('is-night');
    skyKey = '';
    return;
  }
  $('sky').classList.toggle('is-night', ctx.mode === 'night');

  const now = new Date();
  const span = ctx.end - ctx.start;
  const t = span > 0 ? Math.min(1, Math.max(0, (now - ctx.start) / span)) : 0;

  // اللافتات
  let ticks, labels = [], thirdLabels = [];
  if (ctx.mode === 'day') {
    // كل اسم صلاة فوق القوس، عند شرطته بالظبط، والاسم والوقت تحت بعض
    thirdLabels = ctx.marks.map(p => ({
      name: p.name, time: fmtHM(p.time),
      t: (p.time - ctx.start) / span, prayer: true
    }));
    ticks = thirdLabels.map(l => skyTick(l.t)).join('');
  } else {
    // أسامي التلت فوق خط القوس عند منتصف كل تلت، والعشاء معاهم فوق شرطتها
    thirdLabels = NIGHT_THIRDS.map((name, i) => ({ name, t: (i * 2 + 1) / 6 }));
    const tickTs = [1 / 3, 2 / 3];
    labels = [];
    labels.push({ name: 'المغرب', time: ctx.startTime ? fmtHM(ctx.startTime) : '', t: 0, row: 0, anchor: 'r' });
    labels.push({ name: 'الفجر', time: ctx.endTime ? fmtHM(ctx.endTime) : '', t: 1, row: 0, anchor: 'l' });
    // العشاء فوق القوس عند شرطتها زي أسامي التلت، بالاسم والوقت
    if (ctx.ishaTime) {
      const ti = (ctx.ishaTime - ctx.start) / span;
      if (ti > 0.02 && ti < 0.98) {
        thirdLabels.push({ name: 'العشاء', time: fmtHM(ctx.ishaTime), t: ti, prayer: true, below: true });
        tickTs.push(ti);
      }
    }
    ticks = tickTs.map(skyTick).join('');
  }

  // الشمس أو القمر
  const p = skyXY(t);
  const orb = ctx.mode === 'day' ? sun : moon;
  const idle = ctx.mode === 'day' ? moon : sun;
  idle.hidden = true;
  orb.hidden = false;
  if (!skyReady) { sun.style.transition = 'none'; moon.style.transition = 'none'; }
  orb.style.left = pctX(p.x) + '%';
  orb.style.top = pctY(p.y) + '%';
  done.setAttribute('stroke-dasharray', (t * 100).toFixed(2) + ' 100');

  // نعيد رسم اللافتات بس لما الحالة أو المواعيد تتغير
  const key = [ctx.mode, ctx.start, ctx.end, ctx.startTime, ctx.endTime, state.adjust.Fajr, state.adjust.Sunrise, state.adjust.Dhuhr, state.adjust.Asr, state.adjust.Maghrib, state.adjust.Isha].join('|');
  if (key !== skyKey) {
    skyKey = key;
    marks.setAttribute('d', ticks);
    // ليل بس: المغرب والفجر عند طرفي القوس تحت القوس زي ما هما
    tags.innerHTML = labels.map(l => {
      const pct = skyXY(l.t).x / SKY.w * 100;
      let cls = 'c', pos = `left:${pct.toFixed(2)}%`;
      if (l.anchor === 'r' || pct > 88) { cls = 'r'; pos = 'right:0'; }
      else if (l.anchor === 'l' || pct < 12) { cls = 'l'; pos = 'left:0'; }
      const time = l.time ? `<span class="tt">${l.time}</span>` : '';
      return `<span class="sky-tag ${cls}" style="${pos};top:${l.row * SKY_ROW}px"><span class="tn">${l.name}</span>${time}</span>`;
    }).join('');
    thirds.innerHTML = thirdLabels.map(l => {
      const q = skyXY(l.t);
      const at = `data-x="${(q.x / SKY.w).toFixed(4)}" style="left:${pctX(q.x)}%;top:${pctY(q.y)}%"`;
      if (l.prayer) {
        return `<span class="third is-prayer${l.below ? ' below' : ''}" ${at}><span class="tn">${l.name}</span><span class="tt">${l.time}</span></span>`;
      }
      return `<span class="third" ${at}>${l.name}</span>`;
    }).join('');
    // كل اسم يقعد فوق أعلى نقطة في القوس تحته، وجوه عرض الشريط
    layoutThirds();
  }

  if (!skyReady) {
    skyReady = true;
    requestAnimationFrame(() => { sun.style.transition = ''; moon.style.transition = ''; });
  }
}

function renderList() {
  const { today } = buildSchedule();
  const ctx = currentNext();
  const wrap = $('prayerList');
  if (!today.length) {
    wrap.innerHTML = loadError
      ? '<div class="row empty-row"><span>مش قادر أجيب المواعيد</span><button class="retry" id="retryBtn" type="button">جرب تاني</button></div>'
      : '<div class="row empty-row"><span class="skeleton">بنجيب المواعيد…</span></div>';
    const retry = $('retryBtn');
    if (retry) retry.addEventListener('click', () => { loadError = false; renderList(); refresh(true); });
    return;
  }
  const now = new Date();
  wrap.innerHTML = today.map(p => {
    // بعد العشاء الصلاة الجاية بتبقى فجر بكرة، فبننوّر صف الفجر النهاردة ونلمّح إنها بكرة
    const isNext = ctx && ctx.next && ctx.next.key === p.key &&
      (ctx.dayOffset === 0 || (ctx.dayOffset === 1 && ctx.next.key === 'Fajr'));
    const isTomorrow = isNext && ctx.dayOffset === 1;
    const past = p.time < now && !isNext;
    const adj = state.adjust[p.key] || 0;
    const adjTxt = adj ? `<span class="adj">(${adj > 0 ? '+' : ''}${adj})</span>` : '';
    return `<div class="row ${isNext ? 'next' : ''} ${past ? 'past' : ''}">
      <span class="rn">${isNext ? '<span class="gdot" aria-hidden="true"></span>' : ''}${p.name}${isTomorrow ? '<span class="soon">بكرة</span>' : ''}</span>
      <span class="leader" aria-hidden="true"></span>
      <span class="rt">${fmtHM(p.time)}${adjTxt}</span>
    </div>`;
  }).join('');
}

function tick() {
  const ctx = currentNext();
  if (!ctx || !ctx.next) { updateSky(); return; }
  const now = new Date();
  const ms = ctx.next.time - now;
  $('countdown').textContent = fmtCountdown(ms);
  updateSky();

  // يوم جديد؟
  if (cache && cache.date !== ymd(now)) { refresh(false); return; }
  if (ms <= 0 && ctx.dayOffset === 0) { renderList(); }
  maybeNotify(ctx, now);
}

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3600);
}

/* ---------- notifications ---------- */
// التنبيهات دي بتشتغل من الصفحة نفسها + الـservice worker. المتصفح بيوقف أي شغل
// لما التطبيق يتقفل خالص، فمفيش طريقة نضمن بيها تنبيه والتطبيق مقفول من غير
// سيرفر يبعت push. اللي بنعمله هنا:
//  1) إذن المستخدم من زرار (المتصفح بيرفض أي طلب مش من لمسة).
//  2) جدول بالمواعيد بيتكتب في cache، فالـservice worker يقدر يقراه لوحده.
//  3) timer في الصفحة + إعادة حساب عند الرجوع للتطبيق.
//  4) periodic background sync (أندرويد، تطبيق مثبّت) كأفضل محاولة والتطبيق مقفول.
const FIRED_KEY = 'prayerapp.fired.v1';
const NOTIFY_WINDOW = 5 * 60 * 1000;   // نلحق الصلاة اللي فاتت في آخر ٥ دقايق بس
const SCHED_CACHE = 'adhan-schedule-v1';
const SCHED_URL = new URL('./__adhan-schedule.json', document.baseURI).href;
const TEST_TAG = 'adhan-test';

let fired = loadFired();

function loadFired() {
  const out = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(FIRED_KEY) || '[]');
    if (Array.isArray(raw)) raw.forEach(k => { if (typeof k === 'string') out.add(k); });
  } catch {}
  return out;
}
function markFired(key) {
  fired.add(key);
  while (fired.size > 40) fired.delete(fired.values().next().value);
  try { localStorage.setItem(FIRED_KEY, JSON.stringify([...fired])); } catch {}
}

function isIOS() {
  return /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    navigator.standalone === true;
}
function notifySupported() { return 'Notification' in window; }
function permState() { return notifySupported() ? Notification.permission : 'unsupported'; }
function notificationsOn() { return !!state.notify && permState() === 'granted'; }

function renderNotifyButton() {
  const btn = $('notifyBtn'), txt = $('notifyBtnText');
  if (!btn) return;
  const perm = permState();
  const on = notificationsOn();
  btn.classList.toggle('on', on);
  if (perm === 'unsupported') {
    btn.disabled = true;
    txt.textContent = (isIOS() && !isStandalone()) ? 'ثبّت التطبيق عشان التنبيهات' : 'التنبيهات مش مدعومة هنا';
  } else {
    btn.disabled = false;
    txt.textContent = on ? 'تنبيهات الأذان شغالة'
      : perm === 'denied' ? 'التنبيهات متقفلة من المتصفح'
      : 'تفعيل تنبيهات الأذان';
  }
  const toggle = $('notifyToggle');
  if (toggle) toggle.checked = on;
  renderNotifyHint();
}

function renderNotifyHint() {
  const el = $('notifyHint'), limit = $('notifyLimit');
  if (!el) return;
  const perm = permState();
  const on = notificationsOn();
  if (limit) limit.hidden = (perm !== 'granted' && perm !== 'default');
  if (perm === 'unsupported') {
    el.textContent = (isIOS() && !isStandalone())
      ? 'التنبيهات على الآيفون بتشتغل بس بعد ما تضيف التطبيق على الشاشة الرئيسية: اضغط «تثبيت التطبيق على الشاشة» تحت، افتحه من الأيقونة، وبعدها فعّل التنبيهات من هنا.'
      : 'المتصفح ده مش بيدعم تنبيهات الويب. افتح الصفحة من Chrome أو Safari.';
    return;
  }
  if (perm === 'denied') {
    el.textContent = 'الإشعارات متقفلة للتطبيق ده من المتصفح، ومش هينفع نطلبها تاني من هنا. افتح إعدادات الموقع (علامة القفل جنب العنوان) → الإشعارات → اسمح، وبعدها ارجع فعّلها.';
    return;
  }
  if (perm === 'default') {
    el.textContent = 'لسه محتاج تسمح بالتنبيهات: دوس «تفعيل تنبيهات الأذان» تحت، ووافق على الطلب اللي هيظهر من المتصفح.';
    return;
  }
  el.textContent = on
    ? 'التنبيهات شغالة. هتوصلك وقت كل أذان طول ما التطبيق مفتوح أو في الخلفية.'
    : 'الإذن متاح. دوس «تفعيل تنبيهات الأذان» تحت عشان تشغّلها.';
}

async function enableNotifications() {
  if (!notifySupported()) {
    showToast((isIOS() && !isStandalone())
      ? 'على الآيفون: ضيف التطبيق على الشاشة الأول وبعدين فعّل التنبيهات'
      : 'المتصفح ده مش بيدعم التنبيهات');
    return false;
  }
  let perm = Notification.permission;
  if (perm === 'default') {
    try { perm = await Notification.requestPermission(); } catch { perm = 'denied'; }
  }
  if (perm !== 'granted') {
    showToast(perm === 'denied'
      ? 'التنبيهات متقفلة. افتحها من إعدادات الموقع في المتصفح'
      : 'محتاج توافق على التنبيهات عشان تشتغل');
    state.notify = false; saveState(); renderNotifyButton();
    return false;
  }
  const wasOff = !state.notify;
  state.notify = true; saveState();
  renderNotifyButton();
  scheduleNotifications();
  if (wasOff) {
    showToast('تمام — هينبهك وقت كل أذان');
    maybeChime(true);
    // تجربة فورًا، عشان يبقى واضح إن التنبيهات فعلًا بتوصل على الموبايل ده
    fireNotification({ test: true });
  }
  registerPeriodicSync();
  return true;
}

async function fireNotification(p) {
  if (permState() !== 'granted') return false;
  const test = !!p.test;
  const title = test ? 'تنبيهات الأذان شغالة ✓'
    : (p.key === 'Sunrise' ? 'طلعت الشمس' : `حان الآن وقت أذان ${p.name}`);
  const body = test ? 'كده بالظبط هتوصلك تنبيهات الأذان على الموبايل ده'
    : `${state.city.name} · ${fmtHM(p.time)}`;
  const opts = {
    body, icon: './icon-192.png', badge: './icon-192.png', dir: 'rtl', lang: 'ar',
    tag: test ? TEST_TAG : `adhan-${p.key}-${ymd(p.time)}`,
    renotify: true, vibrate: [180, 90, 180], data: { url: './' }
  };
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, opts);
    } else {
      new Notification(title, opts);
    }
    return true;
  } catch {
    try { new Notification(title, opts); return true; } catch { return false; }
  }
}

function maybeNotify(ctx, now) {
  if (!notificationsOn() || !ctx || !ctx.list) return;
  for (const p of ctx.list) {
    if (!p.prayer) continue;
    const diff = now - p.time;
    if (diff >= 0 && diff < NOTIFY_WINDOW) {
      const key = p.key + ymd(p.time);
      if (!fired.has(key)) { markFired(key); fireNotification(p); }
    }
  }
}

let audioCtx = null;
function maybeChime(preview) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const notes = preview ? [523.25] : [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const t0 = audioCtx.currentTime + i * 0.32;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.16, t0 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.75);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t0); osc.stop(t0 + 0.8);
    });
  } catch {}
}

// جدول المواعيد للي جاي، بيتكتب في cache عشان الـservice worker يقراه لوحده
function publishSchedule() {
  if (!('caches' in window) || !cache || !cache.timings) return;
  let today = [], tomorrow = [];
  try { ({ today, tomorrow } = buildSchedule()); } catch { return; }
  const now = Date.now();
  const entries = [...today, ...tomorrow]
    .filter(p => p.prayer)
    .map(p => ({ key: p.key, name: p.name, at: p.time.getTime() }))
    .filter(e => e.at > now - NOTIFY_WINDOW && e.at < now + 36 * 3600 * 1000);
  const body = JSON.stringify({ city: state.city.name, on: notificationsOn(), entries, savedAt: now });
  caches.open(SCHED_CACHE)
    .then(c => c.put(SCHED_URL, new Response(body, { headers: { 'Content-Type': 'application/json' } })))
    .catch(() => {});
}

// أندرويد (تطبيق مثبّت): المتصفح بيصحّي الـservice worker كل فترة. مش مضمون،
// بس لو صحّى في وقت قريب من الأذان التنبيه بيوصل والتطبيق مقفول.
async function registerPeriodicSync() {
  if (!notificationsOn() || !('serviceWorker' in navigator)) return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    if (!reg.periodicSync) return false;
    if (navigator.permissions && navigator.permissions.query) {
      const st = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (st.state !== 'granted') return false;
    }
    await reg.periodicSync.register('adhan-check', { minInterval: 6 * 3600 * 1000 });
    return true;
  } catch { return false; }
}

function scheduleNotifications() {
  clearTimeout(notifTimer);
  publishSchedule();
  const ctx = currentNext();
  if (ctx) maybeNotify(ctx, new Date());
  if (!ctx || !ctx.next) return;
  const ms = ctx.next.time - Date.now();
  if (ms > 0) notifTimer = setTimeout(scheduleNotifications, Math.min(ms + 500, 15 * 60 * 1000));
}

/* ---------- settings: city ---------- */
let nomTimer = null;

function normalize(s) { return (s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim(); }

function localMatches(q) {
  const nq = normalize(q);
  if (!nq) return CITIES.slice(0, 5);
  return CITIES.filter(c => normalize(c.name).includes(nq) || c.name.includes(q)).slice(0, 6);
}

function renderCityResults(list, note) {
  const box = $('cityResults');
  const rows = list.map((c, i) => {
    const on = normalize(c.name) === normalize(state.city.name) && Math.abs(c.lat - state.city.lat) < 0.01;
    return `<button class="result${on ? ' on' : ''}" type="button" data-idx="${i}"${on ? ' aria-current="true"' : ''}>
      <span>${c.name}${c.sub ? `<small>${c.sub}</small>` : ''}</span>
      ${on ? '<svg class="check" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5 11-11"/></svg>' : ''}
    </button>`;
  });
  if (note) rows.push(`<div class="result note">${note}</div>`);
  box.innerHTML = rows.join('');
  box.querySelectorAll('button.result').forEach(btn => {
    btn.addEventListener('click', () => {
      const c = list[Number(btn.dataset.idx)];
      if (c) pickCity(c);
    });
  });
}

function pickCity(city) {
  state.city = { name: city.name, lat: Number(city.lat), lng: Number(city.lng) };
  saveState();
  $('citySearch').value = '';
  renderCityResults(localMatches(''));
  render();
  refresh(true);
  showToast('اتغيرت المدينة: ' + state.city.name);
}

async function searchRemote(q) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=ar&limit=6&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) return [];
    const arr = await res.json();
    return arr.map(r => ({
      name: (r.name && r.name.trim()) || String(r.display_name).split(',')[0].trim(),
      sub: String(r.display_name).split(',').slice(1, 3).join(',').trim(),
      lat: Number(r.lat), lng: Number(r.lon)
    })).filter(r => r.name && isFinite(r.lat) && isFinite(r.lng));
  } catch { return []; }
}

function onCityInput() {
  const q = $('citySearch').value.trim();
  const locals = localMatches(q);
  renderCityResults(locals, q.length >= 3 ? 'بندور على مدن تانية…' : '');
  clearTimeout(nomTimer);
  if (q.length < 3) return;
  nomTimer = setTimeout(async () => {
    const remote = await searchRemote(q);
    if ($('citySearch').value.trim() !== q) return;
    const seen = new Set(locals.map(c => c.name));
    const extra = remote.filter(r => !seen.has(r.name)).slice(0, 3);
    renderCityResults([...locals, ...extra], extra.length ? '' : 'مفيش نتايج تانية');
  }, 450);
}

function useGPS() {
  if (!navigator.geolocation) { showToast('المتصفح مش بيدعم تحديد الموقع'); return; }
  showToast('بحدد موقعك…');
  navigator.geolocation.getCurrentPosition(async pos => {
    const lat = pos.coords.latitude, lng = pos.coords.longitude;
    let name = 'موقعي الحالي';
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ar&lat=${lat}&lon=${lng}`);
      if (res.ok) {
        const j = await res.json();
        const a = j.address || {};
        name = a.city || a.town || a.village || a.suburb || a.county || a.state || name;
      }
    } catch {}
    pickCity({ name, lat, lng });
  }, err => {
    showToast(err && err.code === 1 ? 'الموقع مرفوض — اسمح بالوصول للموقع' : 'مش قادر أحدد موقعك دلوقتي');
  }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
}

/* ---------- settings: method & adjustments ---------- */
function buildMethodSelect() {
  const sel = $('methodSelect');
  sel.innerHTML = METHODS.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
  sel.value = String(state.method);
  sel.addEventListener('change', () => {
    state.method = Number(sel.value);
    saveState(); render(); refresh(true);
  });
}

function renderAdjust() {
  const wrap = $('adjustList');
  wrap.innerHTML = PRAYERS.map(p => `
    <div class="adj-row">
      <span class="n">${p.name}${p.prayer ? '' : '<small>مش صلاة — للعلم</small>'}</span>
      <div class="stepper">
        <button type="button" data-key="${p.key}" data-delta="-1" aria-label="ناقص دقيقة">−</button>
        <span>${state.adjust[p.key] > 0 ? '+' : ''}${state.adjust[p.key] || 0}</span>
        <button type="button" data-key="${p.key}" data-delta="1" aria-label="زائد دقيقة">+</button>
      </div>
    </div>`).join('');
  wrap.querySelectorAll('button[data-key]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      const next = (state.adjust[key] || 0) + Number(btn.dataset.delta);
      state.adjust[key] = Math.max(-60, Math.min(60, next));
      saveState(); renderAdjust(); render(); renderList();
    });
  });
  const bulk = Object.values(state.adjust).every(v => v === state.adjust.Fajr) ? state.adjust.Fajr : 0;
  $('bulkValue').textContent = (bulk > 0 ? '+' : '') + bulk;
}

function applyBulk(delta) {
  const current = Number($('bulkValue').textContent.replace('+', '')) || 0;
  const next = Math.max(-60, Math.min(60, current + delta));
  PRAYERS.forEach(p => { state.adjust[p.key] = next; });
  saveState(); renderAdjust(); render(); renderList();
}

/* ---------- sheet ---------- */
function openSheet(opener) {
  lastFocus = opener || document.activeElement;
  $('sheet').hidden = false;
  $('backdrop').hidden = false;
  document.body.style.overflow = 'hidden';
  $('app').inert = true;
  renderCityResults(localMatches(''));
  const target = opener && opener.id === 'cityBtn' ? $('citySearch') : $('closeSheet');
  requestAnimationFrame(() => target.focus());
}
function closeSheet() {
  $('sheet').hidden = true;
  $('backdrop').hidden = true;
  document.body.style.overflow = '';
  $('app').inert = false;
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  lastFocus = null;
}

function onSheetKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
  if (e.key !== 'Tab') return;
  const items = [...$('sheet').querySelectorAll('button:not([disabled]),input,select,a[href],[tabindex]:not([tabindex="-1"])')]
    .filter(el => el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ---------- init ---------- */
function bind() {
  $('refreshBtn').addEventListener('click', manualRefresh);
  $('settingsBtn').addEventListener('click', e => openSheet(e.currentTarget));
  $('cityBtn').addEventListener('click', e => openSheet(e.currentTarget));
  $('sheet').addEventListener('keydown', onSheetKey);
  $('closeSheet').addEventListener('click', closeSheet);
  $('doneBtn').addEventListener('click', closeSheet);
  $('backdrop').addEventListener('click', closeSheet);
  $('citySearch').addEventListener('input', onCityInput);
  $('gpsBtn').addEventListener('click', useGPS);
  document.querySelectorAll('[data-bulk]').forEach(b => b.addEventListener('click', () => applyBulk(Number(b.dataset.bulk))));
  $('notifyBtn').addEventListener('click', () => {
    if (notificationsOn()) {
      state.notify = false; saveState(); renderNotifyButton(); showToast('قفلت التنبيهات');
    } else enableNotifications();
  });
  $('notifyToggle').addEventListener('change', e => {
    if (e.target.checked) enableNotifications();
    else { state.notify = false; saveState(); renderNotifyButton(); showToast('قفلت التنبيهات'); }
  });
  const testBtn = $('testNotifyBtn');
  if (testBtn) testBtn.addEventListener('click', async () => {
    if (!notificationsOn()) { const ok = await enableNotifications(); if (!ok) return; }
    const sent = await fireNotification({ test: true });
    showToast(sent ? 'اتبعت التنبيه — شوفه في شريط الإشعارات' : 'مش قادر أبعت تنبيه على المتصفح ده');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { refresh(false); scheduleNotifications(); }
  });
  // الرجوع للتطبيق بعد ما الموبايل كان نايم: نعيد حساب الجدول والمؤقت
  window.addEventListener('pageshow', () => scheduleNotifications());
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    const btn = $('installBtn');
    btn.hidden = false;
    btn.onclick = async () => { btn.hidden = true; e.prompt(); };
  });
  // الخطوط بتغيّر عرض الأسماء، فبنعيد رصفها لما تتحمل، ومع أي تغيير في المقاس
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutThirds).catch(() => {});
  window.addEventListener('resize', () => {
    clearTimeout(thirdsTimer);
    thirdsTimer = setTimeout(layoutThirds, 150);
  });
  // لو عرض اللافتات اتغير من غير resize (تكبير خط المتصفح مثلًا) نعيد الرصف
  if ('ResizeObserver' in window && $('skyThirds')) {
    new ResizeObserver(() => layoutThirds()).observe($('skyThirds'));
  }
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {});
  }).catch(() => {});
}

function startClock() {
  clearInterval(tickTimer);
  tick();
  tickTimer = setInterval(tick, 1000);
}

function init() {
  bind();
  buildMethodSelect();
  renderAdjust();
  render();
  startClock();
  registerSW();
  publishSchedule();
  if (notificationsOn()) registerPeriodicSync();
  if (location.hash === '#settings') openSheet();
  refresh(false);
}

document.addEventListener('DOMContentLoaded', init);
