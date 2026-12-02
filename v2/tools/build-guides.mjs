// Раздел «Статьи» на всех языках: <xx>/guides/index.html (список) и <xx>/guides/<slug>.html; EN в корне (/guides/).
// RU берётся из текста дока tools/guides/source-2026-12.txt, переводы из tools/guides/<xx>.json (та же структура, что ru.json).
// Шапка и подвал из tools/guide-template.html через словарь языка. Запуск: node tools/build-guides.mjs (DUMP_RU=1 — выгрузить ru.json для переводчиков)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { BASE, LANGS, OG, pre, stamp, applyDict, translateAttrs, loadCtx, addLangScript, langSel } from './i18n-static.mjs';

// true: адреса попадают в tools/guides/published.json, build-sitemap.mjs кладёт их в sitemap.xml и llms.txt
const PUBLISH = true;
const PUBLISHED_AT = '2026-12-03';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const SRC = path.join(here, 'guides', 'source-2026-12.txt');
const tpl = fs.readFileSync(path.join(here, 'guide-template.html'), 'utf8');

// заметки редактору, на сайт не идут
const EDITOR_ONLY = [/^Что UNIT может добавить$/, /^Что UNIT нужно подтвердить перед публикацией цены$/, /^Перед публикацией цифр$/];
const SOURCES_HEAD = /^Источники для редактора$/;
const EDITOR_LINE = /^Перед публикацией:/;
const DOC_FOOTER = /Редакционные материалы/;
// в подписи источника часть после «;» с поручением редактору убирается
const EDITOR_CLAUSE = /провер|необходимо получать/i;

const IMG = {
  'buy-villa-in-bali-as-foreigner': 'u1-13',
  'bali-villa-rental-yield': 'u1-14',
  'bali-villa-total-cost': 'u2-2bd-01',
  'buy-or-rent-villa-bali': 'u2-2bd-10',
  'buy-off-plan-villa-bali': 'u3-01',
  'where-to-buy-villa-in-bali': 'u2-aerial',
  'indonesia-visas-property-owners': 'u1-12',
  'bali-villa-owner-taxes-costs': 'u2-villa-05',
};
const LIST_IMG = 'u1-10';
const RU_UI = {
  section: 'Статьи', listTitle: 'Статьи о покупке и владении недвижимостью на Бали', home: 'Главная', read: 'Читать статью',
  toc: 'Содержание', sources: 'Источники', more: 'Другие статьи', crumbsAria: 'Навигация по разделу',
  cta: 'Три жилых комплекса в одной локации рядом с Nuanu Creative City, Бали',
};

const NB = '\u00a0';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (s) => esc(s.replaceAll(NB, ' ').replaceAll('\u202f', ' '));
const plain = (s) => s.replace(/\s+/g, ' ').trim();

// типографика: короткие служебные слова клеятся к следующему, число к слову после него
const SHORT = {
  ru: 'в|во|на|и|а|с|со|к|ко|о|об|у|не|ни|по|за|из|до|от|но|для|без|над|под|при|про',
  uk: 'в|у|на|і|й|та|а|з|із|зі|к|о|об|не|ні|по|за|до|від|для|без|над|під|при|про',
  en: 'a|an|the|to|of|in|on|at|by|or|and|no',
  fr: 'à|au|aux|de|du|des|le|la|les|un|une|en|et|ou|ne|si',
  es: 'a|al|de|del|el|la|los|las|un|una|en|y|o|e|u|no|se',
  it: 'a|al|di|da|del|il|lo|la|i|gli|le|un|una|in|e|o|non',
  nl: 'de|het|een|in|op|te|of|en|na|om|tot|van|aan',
  tr: 'bir|ve|ile|ya|bu',
  id: 'di|ke|dan|atau|yang|dari|tidak',
};
function typo(s, lang) {
  s = plain(s).replace(/ — /g, `${NB}— `).replace(/(№|n\.º|n\.|nr\.|No\.|PP|UU) (?=\d)/g, `$1${NB}`).replace(/(\d) (?=[\p{L}%])/gu, `$1${NB}`);
  const glue = new RegExp(`(^|[\\s${NB}(«„"“])(${SHORT[lang] || SHORT.en})[ ]+(?=\\S)`, 'giu');
  s = s.replace(glue, `$1$2${NB}`).replace(glue, `$1$2${NB}`);
  if (lang === 'fr') s = s.replace(/ ?([;:!?»])/g, '\u202f$1').replace(/« ?/g, '«\u202f');
  return s;
}
// в разметке: неразрывные пробелы сущностью, короткие слова через дефис не разрываются
const html = (s, lang) => esc(typo(s, lang))
  .replace(/(^|[\s\u00a0(«])([\p{L}0-9]+-[\p{L}0-9]+)(?=$|[\s\u00a0.,;:!?)»])/gu, (m, a, w) => (w.length <= 16 ? `${a}<i class="nw">${w}</i>` : m))
  .replaceAll(NB, '&nbsp;').replaceAll('\u202f', '&#8239;');

function parse(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !DOC_FOOTER.test(l));
  const first = lines.findIndex((l) => /^ГАЙД\s+\d+\s*\|/.test(l));
  const pre0 = lines.slice(0, first);
  const intro = ((pre0.find((l) => /Материалы отвечают/.test(l)) || '').match(/Материалы отвечают[^.]*\./) || [''])[0];
  const note = ((pre0.find((l) => /^Правовые и налоговые правила/.test(l)) || '').match(/^Правовые и налоговые правила.*?заключением\./) || [''])[0];
  const guides = [];
  let g = null, sec = null;
  const isHead = (l) => l.length <= 90 && !/[.!?;:,]$/.test(l) && !/https?:\/\//.test(l);
  for (const l of lines.slice(first)) {
    if (/^ГАЙД\s+\d+\s*\|/.test(l)) { g = { h1: '', seoTitle: '', desc: '', slug: '', lead: '', sections: [], sources: [] }; guides.push(g); sec = null; continue; }
    if (!g.h1) { g.h1 = l; continue; }
    let m;
    if (!g.slug && (m = l.match(/^SEO title\s+(.*)$/))) { g.seoTitle = m[1]; continue; }
    if (!g.slug && (m = l.match(/^Meta description\s*(.*)$/))) { g.desc = m[1]; continue; }
    if (!g.slug && (m = l.match(/^URL\s+\/guides\/([a-z0-9-]+)\/?$/))) { g.slug = m[1]; continue; }
    if (!g.slug) throw new Error('до URL неожиданная строка: ' + l.slice(0, 60));
    if (isHead(l)) {
      if (SOURCES_HEAD.test(l)) sec = { kind: 'src' };
      else if (EDITOR_ONLY.some((rx) => rx.test(l))) sec = { kind: 'drop' };
      else { sec = { kind: 'text', h: l, p: [] }; g.sections.push(sec); }
      continue;
    }
    if (!sec) { if (g.lead) throw new Error(g.slug + ': второй абзац до первого подзаголовка'); g.lead = l; continue; }
    if (sec.kind === 'drop') continue;
    if (sec.kind === 'text') { sec.p.push(l); continue; }
    if (EDITOR_LINE.test(l)) continue;
    m = l.match(/^(.*?)\s+—\s+(https?:\/\/\S+)$/);
    if (!m) throw new Error(g.slug + ': источник без ссылки: ' + l.slice(0, 60));
    let label = m[1].split(';').map((x) => x.trim()).filter((x) => !EDITOR_CLAUSE.test(x)).join('; ') || m[1];
    label = label.charAt(0).toUpperCase() + label.slice(1);
    g.sources.push({ label, url: m[2] });
  }
  for (const x of guides) {
    if (!x.slug || !x.h1 || !x.lead || !x.sections.length) throw new Error('гид разобран не полностью: ' + (x.slug || x.h1));
    if (!x.seoTitle) x.seoTitle = x.h1;
    if (!x.desc) x.desc = plain(x.lead).slice(0, 150).replace(/\s+\S*$/, '');
  }
  return {
    lang: 'ru', ui: RU_UI, intro: plain(intro), note: plain(note),
    guides: guides.map((x) => ({ slug: x.slug, h1: plain(x.h1), seoTitle: plain(x.seoTitle), desc: plain(x.desc), lead: plain(x.lead), sections: x.sections.map((s) => ({ h: plain(s.h), p: s.p.map(plain) })), sources: x.sources.map((s) => ({ label: plain(s.label), url: s.url })) })),
  };
}

const RU = parse(fs.readFileSync(SRC, 'utf8'));
if (process.env.DUMP_RU) { fs.writeFileSync(path.join(here, 'guides', 'ru.json'), JSON.stringify(RU, null, 2) + '\n'); console.log('ru.json', RU.guides.length); process.exit(0); }

// переводы: та же структура, что у RU; расхождение — ошибка сборки, а не тихий пропуск
function check(c, lang) {
  const bad = (why) => { throw new Error(`guides/${lang}.json: ${why}`); };
  for (const k of Object.keys(RU_UI)) if (!c.ui || !c.ui[k]) bad('нет ui.' + k);
  if (c.guides.length !== RU.guides.length) bad('число статей');
  c.guides.forEach((g, i) => {
    const r = RU.guides[i];
    if (g.slug !== r.slug) bad('slug ' + g.slug);
    if (g.sections.length !== r.sections.length || g.sections.some((s, n) => s.p.length !== r.sections[n].p.length || !s.h)) bad(g.slug + ': разделы');
    if (g.sources.length !== r.sources.length || g.sources.some((s, n) => s.url !== r.sources[n].url)) bad(g.slug + ': источники');
    const all = [g.h1, g.seoTitle, g.desc, g.lead, ...g.sections.flatMap((s) => [s.h, ...s.p]), ...g.sources.map((s) => s.label)];
    if (all.some((s) => !s || !String(s).trim())) bad(g.slug + ': пустая строка');
    const leak = all.find((s) => /<[a-z]|&nbsp;|для редактора|UNIT может добавить|[А-Яа-яЁё]{3,}/.test(s) && !(lang === 'uk' || lang === 'ru'));
    if (leak) bad(g.slug + ': ' + leak.slice(0, 60));
  });
  return c;
}
const C = { ru: RU };
for (const l of LANGS) if (l !== 'ru' && fs.existsSync(path.join(here, 'guides', l + '.json'))) C[l] = check(JSON.parse(fs.readFileSync(path.join(here, 'guides', l + '.json'), 'utf8')), l);
const GL = LANGS.filter((l) => C[l]);

const W = loadCtx(root);
const cssV = createHash('md5').update(fs.readFileSync(path.join(root, 'assets', 'guides.css'))).digest('hex').slice(0, 8);
const ORG = { '@type': 'Organization', name: 'UNIT. SPACE CITY', url: BASE };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const crumbsLd = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
const relOf = (lang, page) => pre(lang) + 'guides/' + page;
const urlOf = (lang, page) => BASE + relOf(lang, page);
const photo = (name) => { for (const e of ['jpg', 'webp']) if (!fs.existsSync(path.join(root, 'photos', 'g', `${name}.${e}`))) throw new Error(`нет photos/g/${name}.${e}`); return name; };
const alts = (page) => [...GL.map((l) => `<link rel="alternate" hreflang="${l}" href="${urlOf(l, page)}">`), ...(C.en ? [`<link rel="alternate" hreflang="x-default" href="${urlOf('en', page)}">`] : [])].join('\n');

function page(lang, o) {
  const up = lang === 'en' ? '../' : '../../';
  const dict = W.I18N[lang] || {};
  let h = tpl
    .replaceAll('{{TITLE}}', attr(o.title)).replaceAll('{{DESC}}', attr(o.desc)).replaceAll('{{URL}}', urlOf(lang, o.page))
    .replace('{{HREFLANG}}', () => alts(o.page))
    .replaceAll('{{OGTYPE}}', o.ogType).replaceAll('{{OGIMG}}', `${BASE}photos/${o.ogImg}.jpg`).replaceAll('{{OGLOCALE}}', OG[lang])
    .replaceAll('{{GPAGE}}', o.page).replaceAll('{{GLANGS}}', GL.join(','))
    .replace('{{JSONLD}}', () => o.jsonld.map(ld).join('\n'))
    .replace('{{MAIN}}', () => o.main);
  if (lang !== 'ru') h = translateAttrs(applyDict(h, dict), lang, (W.USC_ATTR || {})[lang]);
  h = h.replace('<html lang="ru"', `<html lang="${lang}"`);
  if (lang === 'en') h = h.replaceAll('"../../', '"../');
  h = langSel(addLangScript(h, lang, up), lang);
  return stamp(h).replace('assets/guides.css"', `assets/guides.css?v=${cssV}"`);
}

const card = (lang, c, g, tag, up, lazy = true) => `      <a class="guide-card" href="${g.slug}">
        <span class="guide-card__media"><picture><source srcset="${up}photos/g/${photo(IMG[g.slug])}.webp" type="image/webp"><img src="${up}photos/g/${IMG[g.slug]}.jpg" alt="" width="960" height="640"${lazy ? ' loading="lazy"' : ''} decoding="async"></picture></span>
        <span class="guide-card__body">
          <${tag} class="guide-card__title">${html(g.h1, lang)}</${tag}>
          <span class="guide-card__desc">${html(g.desc, lang)}</span>
          <span class="btn btn-outline btn-sm guide-card__go">${html(c.ui.read, lang)}</span>
        </span>
      </a>`;
const crumbs = (lang, c, last) => `    <nav class="crumbs" aria-label="${attr(c.ui.crumbsAria)}"><ol>
      <li><a href="../">${html(c.ui.home, lang)}</a></li>
      ${last ? `<li><a href="index">${html(c.ui.section, lang)}</a></li>` : `<li aria-current="page">${html(c.ui.section, lang)}</li>`}
    </ol></nav>`;
const cta = (lang, c) => `    <section class="guide-cta">
      <div>
        <h2 class="t-h3"><span class="u5">UNIT<i>.</i></span> SPACE CITY</h2>
        <p>${html(c.ui.cta, lang)}</p>
      </div>
      <a href="../#lead" class="btn btn-primary">${(W.I18N[lang] || {})['nav.cta'] || 'Подобрать виллу'}</a>
    </section>`;

const published = [];
for (const lang of GL) {
  const c = C[lang];
  const up = lang === 'en' ? '../' : '../../';
  const outDir = path.join(root, pre(lang), 'guides');
  fs.mkdirSync(outDir, { recursive: true });
  const homeUrl = BASE + pre(lang);
  c.guides.forEach((g, i) => {
    const more = [1, 2, 3].map((k) => c.guides[(i + k) % c.guides.length]);
    const main = `  <article class="container guide">
${crumbs(lang, c, true)}
    <h1 class="t-h2 guide__h1">${html(g.h1, lang)}</h1>
    <div class="guide__layout">
      <div class="guide__body">
        <p class="t-lead">${html(g.lead, lang)}</p>
${g.sections.map((s, n) => `        <h2 class="t-h3" id="s${n + 1}">${html(s.h, lang)}</h2>\n${s.p.map((p) => `        <p>${html(p, lang)}</p>`).join('\n')}`).join('\n')}
${g.sources.length ? `        <section class="guide-src">
          <h2>${html(c.ui.sources, lang)}</h2>
          <ul>
${g.sources.map((s) => `            <li><span>${html(s.label, lang)}</span><a href="${esc(s.url)}" target="_blank" rel="nofollow noopener noreferrer">${esc(new URL(s.url).hostname)}</a></li>`).join('\n')}
          </ul>
        </section>` : ''}
${c.note ? `        <p class="t-small dim guide__note">${html(c.note, lang)}</p>` : ''}
      </div>
      <aside class="guide-toc" aria-label="${attr(c.ui.toc)}">
        <b>${html(c.ui.toc, lang)}</b>
        <ol>
${g.sections.map((s, n) => `          <li><a href="#s${n + 1}">${html(s.h, lang)}</a></li>`).join('\n')}
        </ol>
      </aside>
    </div>
${cta(lang, c)}
    <section class="guide-more">
      <h2 class="t-h3">${html(c.ui.more, lang)}</h2>
      <div class="guide-grid guide-grid--3">
${more.map((x) => card(lang, c, x, 'h3', up, false)).join('\n')}
      </div>
    </section>
  </article>`;
    const article = {
      '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.desc, inLanguage: lang,
      image: `${BASE}photos/${IMG[g.slug]}.jpg`, datePublished: PUBLISHED_AT, dateModified: PUBLISHED_AT,
      author: ORG, publisher: ORG, mainEntityOfPage: { '@type': 'WebPage', '@id': urlOf(lang, g.slug) },
    };
    fs.writeFileSync(path.join(outDir, g.slug + '.html'), page(lang, {
      title: g.seoTitle, desc: g.desc, page: g.slug, ogType: 'article', ogImg: IMG[g.slug],
      jsonld: [article, crumbsLd([[c.ui.home, homeUrl], [c.ui.section, urlOf(lang, 'index')], [g.h1, urlOf(lang, g.slug)]])], main,
    }));
  });
  const listMain = `  <section class="container guide guide--list">
${crumbs(lang, c, false)}
    <h1 class="t-h2 guide__h1">${html(c.ui.section, lang)}</h1>
${c.intro ? `    <p class="t-lead guide__lead">${html(c.intro, lang)}</p>` : ''}
    <div class="guide-grid guide-list">
${c.guides.map((g) => card(lang, c, g, 'h2', up)).join('\n')}
${cta(lang, c)}
    </div>
${c.note ? `    <p class="t-small dim guide__note guide__note--list">${html(c.note, lang)}</p>` : ''}
  </section>`;
  const listDesc = c.intro || c.guides.map((g) => g.h1).join('. ');
  fs.writeFileSync(path.join(outDir, 'index.html'), page(lang, {
    title: c.ui.listTitle, desc: listDesc, page: 'index', ogType: 'website', ogImg: LIST_IMG,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.ui.listTitle, description: listDesc, inLanguage: lang, url: urlOf(lang, 'index'), publisher: ORG,
        mainEntity: { '@type': 'ItemList', itemListElement: c.guides.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.h1, url: urlOf(lang, g.slug) })) } },
      crumbsLd([[c.ui.home, homeUrl], [c.ui.section, urlOf(lang, 'index')]]),
    ],
    main: listMain,
  }));
  console.log('ok guides', lang, c.guides.length + 1, 'стр.');
}

// sitemap.xml и llms.txt: группы адресов одной страницы на всех языках (hreflang)
if (PUBLISH) for (const p of ['index', ...RU.guides.map((g) => g.slug)]) {
  published.push({ page: p, rels: Object.fromEntries(GL.map((l) => [l, relOf(l, p)])), title: Object.fromEntries(GL.map((l) => [l, p === 'index' ? C[l].ui.listTitle : C[l].guides.find((g) => g.slug === p).h1])), desc: Object.fromEntries(GL.map((l) => [l, p === 'index' ? C[l].intro : C[l].guides.find((g) => g.slug === p).desc])) });
}
fs.writeFileSync(path.join(here, 'guides', 'published.json'), JSON.stringify(published, null, 2) + '\n');
console.log('языки:', GL.join(', '), '| PUBLISH =', PUBLISH);
