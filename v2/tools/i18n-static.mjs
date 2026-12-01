// Общее для build-en.mjs и build-units.mjs: применить словарь к статической разметке
// (паттерн build-ru.mjs с БСО) и собрать <head>-блок языка: canonical + hreflang + lang в localStorage.
export const BASE = 'https://unitspace.city/';

export function applyDict(html, dict) {
  html = html.replace(/(<([a-zA-Z0-9]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g,
    (m, open, tag, key, _inner, close) => (key in dict) ? open + dict[key] + close : m);
  html = html.replace(/<[^>]*\bdata-i18n-alt="([^"]+)"[^>]*>/g, (m, key) => {
    if (!(key in dict)) return m; const v = dict[key].replace(/"/g, '&quot;');
    return m.replace(/(^|\s)alt="[^"]*"/, `$1alt="${v}"`);
  });
  html = html.replace(/<[^>]*\bdata-i18n-aria="([^"]+)"[^>]*>/g, (m, key) => {
    if (!(key in dict)) return m; const v = dict[key].replace(/"/g, '&quot;');
    return m.replace(/\baria-label="[^"]*"/, `aria-label="${v}"`);
  });
  html = html.replace(/<[^>]*\bdata-i18n-ph="([^"]+)"[^>]*>/g, (m, key) => {
    if (!(key in dict)) return m; const v = dict[key].replace(/"/g, '&quot;');
    return m.replace(/\bplaceholder="[^"]*"/, `placeholder="${v}"`);
  });
  return html;
}

// языки: EN в корне, остальные в /xx/; rel — путь страницы от корня версии ('' для главной, 'units/x.html')
export const ALL_LANGS = ['en', 'ru', 'id', 'fr', 'es', 'uk', 'it', 'tr', 'nl'];
// на сайте только языки, у которых есть перевод в tools/l10n/<xx>.json
export const LANGS = ALL_LANGS.filter((l) => l === 'en' || l === 'ru' || fs.existsSync(new URL('./l10n/' + l + '.json', import.meta.url)));
export const OG = { en: 'en_US', ru: 'ru_RU', id: 'id_ID', fr: 'fr_FR', es: 'es_ES', uk: 'uk_UA', it: 'it_IT', tr: 'tr_TR', nl: 'nl_NL' };
export const pre = (l) => (l === 'en' ? '' : l + '/');
// публичный адрес без .html: домен отдаёт /units/x и переводит /units/x.html на него 301 (Pages тоже открывает /units/x)
export const clean = (rel) => rel.replace(/\.html$/, '');
export function langHead(lang, rel) {
  rel = clean(rel);
  const url = (l) => BASE + pre(l) + rel, self = pre(lang) + rel;
  const go = `<script>/* saved language choice (usc_lang cookie); without a choice the opened URL stays as is, bots are left alone */(function(){try{if(/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent)||/[?&]lang=/.test(location.search))return;var m=/(?:^|; )usc_lang=(${LANGS.join('|')})(?:;|$)/.exec(document.cookie);if(!m||m[1]==='${lang}')return;var s='${self}',p=location.pathname.replace(/\\.html$/,'')${rel === '' ? ".replace(/index$/,'')" : ''};if(p.slice(p.length-s.length)!==s)return;var t=p.slice(0,p.length-s.length)+(m[1]==='en'?'':m[1]+'/')+'${rel}';if(t!==p)location.replace(t+location.search+location.hash)}catch(e){}})()</script>`;
  return [go, `<link rel="canonical" href="${url(lang)}">`, ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`), `<link rel="alternate" hreflang="x-default" href="${url('en')}">`].join('\n');
}
// title и description на любом языке английские: так их видят поиск и превью ссылок в мессенджерах
export function enMeta(html, title, desc) {
  const a = v => v.replace(/&(?!amp;|quot;|nbsp;)/g, '&amp;').replace(/"/g, '&quot;');
  const set = (rx, v) => { html = html.replace(rx, (m, open, close) => open + a(v) + close); };
  html = html.replace(/<title\b[^>]*>[^<]*<\/title>/, () => `<title>${title}</title>`);
  set(/(<meta property="og:title" content=")[^"]*(")/, title);
  set(/(<meta name="twitter:title" content=")[^"]*(")/, title);
  if (desc) {
    set(/(<meta name="description" content=")[^"]*(")/, desc);
    set(/(<meta property="og:description" content=")[^"]*(")/, desc);
    set(/(<meta name="twitter:description" content=")[^"]*(")/, desc);
  }
  return html;
}
// старые адреса /en/... → корень: GitHub Pages без серверных редиректов, поэтому meta refresh + canonical на новый URL
export function redirectStub(to) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>UNIT. SPACE CITY</title><meta name="robots" content="noindex"><link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0; url=${to}"><script>location.replace(${JSON.stringify(to)} + location.hash)</script></head><body><a href="${to}">${to}</a></body></html>\n`;
}

// alt/aria без i18n-ключей (фото галерей, служебные подписи) + вычистить кириллицу из комментариев
export const ATTR = {
'Башня и корпуса Nuanu над пляжем на закате': 'Nuanu tower and buildings above the beach at sunset',
  'Виллы U1 Space Village': 'U1 Space Village villas',
  'Гостиная 2BD в U2': '2BD living room in U2',
  'Корпус U2 Nuanu Village': 'U2 Nuanu Village building',
  'Побережье Nuanu Creative City с высоты': 'Nuanu Creative City coastline from above',
  'Рисовые поля с балкона виллы U2': 'Rice fields from a U2 villa balcony',
  'Терраса с приватным бассейном 3BD Villa': '3BD Villa terrace with a private pool',
  'Гостиная и столовая 3BD Villa с окном в сад': '3BD Villa living and dining room with a window onto the garden',
  'Комплекс с высоты среди рисовых полей': 'The complex from above among rice fields',
  'Спальня с видом на рисовые поля': 'Bedroom with a view of rice fields',
  'Храм Танах Лот на закате': 'Tanah Lot temple at sunset',
  'Степан Федосеев': 'Stepan Fedoseev',
  'Анна Орлова': 'Anna Orlova',
  'Сергей Солонин': 'Sergey Solonin',
  'Михаил Дашкиев': 'Mikhail Dashkiev',
  'Стройплощадка UNIT.BUILD': 'UNIT.BUILD construction site',
  'Производство стальных каркасов UNIT.FRAMES': 'UNIT.FRAMES steel frame production',
  'Цех UNIT.FURNITURE': 'UNIT.FURNITURE workshop',
  'Терраса виллы U2': 'U2 villa terrace',
  'Виллы U1 в рисовых полях': 'U1 villas in the rice fields',
  'Общий двор U2': 'U2 shared courtyard',
  'Закат на террасе U1': 'Sunset on a U1 terrace',
  'Приватная купель': 'Private plunge pool',
  'Гостиная виллы U2': 'U2 villa living room',
  'Предыдущее фото': 'Previous photo',
  'Следующее фото': 'Next photo',
  'U1: вилла в рисовом поле': 'U1: villa in a rice field',
  'U1: терраса виллы с видом на рисовые поля': 'U1: villa terrace overlooking the rice fields',
  'U1: кухня': 'U1: kitchen',
  'U1: ванная с круглым зеркалом': 'U1: bathroom with a round mirror',
  'U2: гостиная виллы с выходом к бассейну': 'U2: villa living room opening onto the pool',
  'U2: общий двор с зонтами и лаунжем': 'U2: shared courtyard with umbrellas and a lounge',
  'U2: двор с бассейном на закате': 'U2: courtyard with a pool at sunset',
  'U3: терраса с бассейном, рендер': 'U3: terrace with a pool, render',
  '1BD: кухня-гостиная': '1BD: kitchen and living room',
  '3BD Villa: приватный бассейн': '3BD Villa: private pool',
  'Кафе, коворкинг и кинотеатр внутри квартала U1': 'Café, coworking and cinema inside the U1 complex',
  'Приватный бассейн и сауна внутри квартала U1': 'Private pool and sauna inside the U1 complex',
  'Виллы под управлением UNIT SPACE MANAGEMENT': 'Villas managed by UNIT SPACE MANAGEMENT',
  'Аналитика ULA.ZONE: карточка объявления и метрики загрузки/цены': 'ULA.ZONE analytics: listing card and occupancy/price metrics',
  'Карта: Nuanu, Бали': 'Map: Nuanu, Bali',
  'Виллы U1 Space Village среди рисовых полей': 'U1 Space Village villas among the rice fields',
  'Фасады вилл U1 с деревянными террасами': 'U1 villa façades with timber terraces',
  'Терраса виллы UNIT.SPACE на закате': 'UNIT.SPACE villa terrace at sunset',
  'Лежаки у приватного бассейна виллы U2': 'Sun loungers by a private U2 villa pool',
  'Виллы UNIT.SPACE в рисовых полях у Nuanu': 'UNIT.SPACE villas in the rice fields next to Nuanu',
  'Общий двор U2 с бассейном и лаунжем': 'U2 shared courtyard with pool and lounge',
  'Фасады U2 Nuanu Village': 'U2 Nuanu Village façades',
  'Терраса виллы U2 с видом на рисовые поля': 'U2 villa terrace overlooking the rice fields',
  'Терраса виллы U1 на закате': 'U1 villa terrace at sunset',
  'U1: стеклянный фасад и сад виллы': 'U1: glass façade and villa garden',
  'U1: спальня с видом на пальмы': 'U1: bedroom with a view of the palms',
  'U1: приватный бассейн и сауна': 'U1: private pool and sauna',
  'U2: бассейн виллы во внутреннем дворе': 'U2: villa pool in the inner courtyard',
  'U2: студия, спальная зона': 'U2: studio, sleeping area',
  'U2: кухня-гостиная 1BD': 'U2: 1BD kitchen and living room',
  'U3: виллы с двором, рендер': 'U3: villas with a courtyard, render',
  'U3: внутренняя улица комплекса, рендер': 'U3: inner street of the complex, render',
  'U3: вилла с террасой, рендер': 'U3: villa with a terrace, render',
  'Гостиная виллы U2 с видом на рисовые поля': 'U2 villa living room overlooking the rice fields',
  'Студия U2: кухня и рабочее место': 'U2 studio: kitchen and workspace',
  'Студия: спальная зона': 'Studio: sleeping area',
  '1BD: спальня': '1BD: bedroom',
  '2BD: кухня-гостиная': '2BD: kitchen and living room',
  '3BD Villa: фасад': '3BD Villa: façade',
  'U1: приватный бассейн и сауна вечером': 'U1: private pool and sauna in the evening',
  'U1: спальня в минималистичном стиле': 'U1: bedroom in a minimalist style',
  'U1: спальня с видом на сад': 'U1: bedroom with a garden view',
  'U2: кухня с видом на рисовые поля': 'U2: kitchen with a view of the rice fields',
  'U2: терраса с зоной отдыха': 'U2: terrace with a lounge area',
  'U2: фасад виллы, палисадник': 'U2: villa façade, front garden',
  'U3: вилла с деревянным фасадом, рендер': 'U3: villa with a timber façade, render',
  'U3: внутренний двор с пальмами, рендер': 'U3: courtyard with palms, render',
  'U3: зона у приватного бассейна, рендер': 'U3: private pool area, render',
  'Комплекс UNIT.SPACE с высоты: виллы и зелёные дворы': 'UNIT.SPACE complex from above: villas and green courtyards',
  'Коридор виллы с панорамным видом на рисовые поля': 'Villa corridor with a panoramic view of the rice fields',
  'Кухня виллы с видом на поля': 'Villa kitchen with a view of the fields',
  'Терраса виллы UNIT.SPACE': 'UNIT.SPACE villa terrace',
  'Зона отдыха у бассейна U3': 'Lounge area by the U3 pool',
  'Закрыть меню': 'Close menu', 'Комплексы': 'Complexes', 'Меню': 'Menu', 'Разделы': 'Sections', 'Язык': 'Language',
  'Уведомление об использовании cookie': 'Cookie notice'
};
export function translateAttrs(html, lang = 'en', attrs = {}) {
  for (const [ruV, enV] of Object.entries(ATTR)) html = html.replaceAll(`="${ruV}"`, `="${enV}"`);
  html = html.replace(/: фото (\d+)"/g, ': photo $1"');
  if (lang !== 'en') {
    for (const [enV, v] of Object.entries(attrs)) if (enV !== 'photo' && v) html = html.replaceAll(`="${enV}"`, `="${v.replace(/"/g, '&quot;')}"`);
    if (attrs.photo) html = html.replace(/: photo (\d+)"/g, `: ${attrs.photo} $1"`);
  }
  return html.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[А-Яа-яЁёЇїІіЄєҐґ]+/g, '').replace(/\s{2,}/g, ' '));
}

// данные и словари всех языков в одном контексте, как в браузере: units, lots, i18n, i18n-xx
import vm from 'node:vm';
export function loadCtx(root) {
  const ctx = { window: {} };
  const run = (rel) => vm.runInNewContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx);
  run('assets/units.js'); run('assets/lots.js');
  vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/i18n.js'), 'utf8').split('window.setLang')[0], ctx);
  for (const l of LANGS) if (!['en', 'ru'].includes(l) && fs.existsSync(path.join(root, `assets/i18n-${l}.js`))) run(`assets/i18n-${l}.js`);
  return ctx.window;
}
// подключить словарь языка после i18n.js
export function addLangScript(html, lang, up) {
  if (lang === 'en' || lang === 'ru') return html;
  return html.replace(/(<script src="[./]*assets\/i18n\.js[^"]*"><\/script>)/, `$1\n<script src="${up}assets/i18n-${lang}.js"></script>`);
}
// значение переключателя языка до запуска JS
export function langSel(html, lang) {
  html = html.replace(/[ \t]*<li role="option" data-lang="(\w+)"[^>]*>\w+<\/li>\n?/g, (m, l) => (LANGS.includes(l) ? m : ''));
  html = html.replace(/(<div class="hd-sel" data-sel="lang">\s*<button[^>]*><span class="hd-sel__val">)[A-Z]{2}(<\/span>)/g, `$1${lang.toUpperCase()}$2`);
  return html.replace(/<li role="option" data-lang="(\w+)" aria-selected="(?:true|false)">/g, (m, l) => `<li role="option" data-lang="${l}" aria-selected="${l === lang}">`);
}

// кеш-бастинг: ?v=<hash содержимого> у site.css / site.js / i18n.js / units.js (Pages кеширует 10 мин)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const _root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function assetVersion() {
  const h = createHash('md5');
  const blocks = fs.existsSync(path.join(_root, 'assets', 'blocks')) ? fs.readdirSync(path.join(_root, 'assets', 'blocks')).filter((f) => f.endsWith('.css')).sort().map((f) => 'blocks/' + f) : [];
  for (const f of ['site.css', 'site.js', 'i18n.js', 'units.js', 'lots.js', 'countries.js', ...LANGS.map((l) => `i18n-${l}.js`), ...blocks]) if (fs.existsSync(path.join(_root, 'assets', f))) h.update(fs.readFileSync(path.join(_root, 'assets', f)));
  return h.digest('hex').slice(0, 8);
}
export function stamp(html) {
  const v = assetVersion();
  return html.replace(/(assets\/(?:site\.css|site\.js|i18n(?:-[a-z]{2})?\.js|units\.js|lots\.js|countries\.js|blocks\/[a-z0-9-]+\.css))(\?v=[0-9a-f]+)?/g, `$1?v=${v}`);
}
