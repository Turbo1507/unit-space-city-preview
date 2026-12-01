// Раздел гидов (только RU): ru/guides/index.html и ru/guides/<slug>.html
// Из tools/guide-template.html и текста tools/guides/source-2026-12.txt. Запуск: node tools/build-guides.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { BASE, stamp } from './i18n-static.mjs';

// false: страницы собраны, но в sitemap.xml и llms.txt их нет и с главной на них не ссылаются.
// true: адреса попадают в tools/guides/published.json, build-sitemap.mjs добавляет их в sitemap.xml и llms.txt
const PUBLISH = false;

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const SRC = path.join(here, 'guides', 'source-2026-12.txt');
const outDir = path.join(root, 'ru', 'guides');
const tpl = fs.readFileSync(path.join(here, 'guide-template.html'), 'utf8');

// заметки редактору, на сайт не идут
const EDITOR_ONLY = [/^Что UNIT может добавить$/, /^Что UNIT нужно подтвердить перед публикацией цены$/, /^Перед публикацией цифр$/];
const SOURCES_HEAD = /^Источники для редактора$/;
const EDITOR_LINE = /^Перед публикацией:/;
// колонтитул документа
const DOC_FOOTER = /Редакционные материалы/;
// в подписи источника часть после «;» с поручением редактору убирается
const EDITOR_CLAUSE = /провер|необходимо получать/i;

const OG_IMG = {
  'buy-villa-in-bali-as-foreigner': 'u1-13',
  'bali-villa-rental-yield': 'u1-14',
  'bali-villa-total-cost': 'u2-2bd-01',
  'buy-or-rent-villa-bali': 'u2-2bd-10',
  'buy-off-plan-villa-bali': 'u3-01',
  'where-to-buy-villa-in-bali': 'u2-aerial',
  'indonesia-visas-property-owners': 'u1-12',
  'bali-villa-owner-taxes-costs': 'u2-villa-05',
};
const LIST = {
  h1: 'Гиды',
  title: 'Гиды о покупке и владении недвижимостью на Бали',
  ogImg: 'u1-10',
};

const NB = '\u00a0';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (s) => esc(s.replaceAll(NB, ' '));
const plain = (s) => s.replace(/\s+/g, ' ').trim();
// типографика: двойные пробелы, неразрывный пробел перед тире, после коротких предлогов, союзов и «№»
const SHORT = 'в|во|на|и|а|с|со|к|ко|о|об|у|не|ни|по|за|из|до|от|но|для|без|над|под|при|про';
const glue = new RegExp(`(^|[\\s${NB}(«„"])(${SHORT})[ ]+(?=\\S)`, 'gi');
function typo(s) {
  s = plain(s).replace(/ — /g, `${NB}— `).replace(/№ (?=\d)/g, `№${NB}`);
  return s.replace(glue, `$1$2${NB}`).replace(glue, `$1$2${NB}`);
}
// в разметке: неразрывные пробелы сущностью, короткие слова через дефис не разрываются
const html = (s) => esc(typo(s))
  .replace(/(^|[\s\u00a0(«])([A-Za-zА-Яа-яЁё0-9]+-[A-Za-zА-Яа-яЁё0-9]+)(?=$|[\s\u00a0.,;:!?)»])/g, (m, a, w) => (w.length <= 16 ? `${a}<i class="nw">${w}</i>` : m))
  .replaceAll(NB, '&nbsp;');

function parse(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !DOC_FOOTER.test(l));
  const first = lines.findIndex((l) => /^ГАЙД\s+\d+\s*\|/.test(l));
  const pre = lines.slice(0, first);
  const intro = ((pre.find((l) => /Материалы отвечают/.test(l)) || '').match(/Материалы отвечают[^.]*\./) || [''])[0];
  const note = ((pre.find((l) => /^Правовые и налоговые правила/.test(l)) || '').match(/^Правовые и налоговые правила.*?заключением\./) || [''])[0];
  const guides = [];
  let g = null, sec = null;
  const isHead = (l) => l.length <= 90 && !/[.!?;:,]$/.test(l) && !/https?:\/\//.test(l);
  for (const l of lines.slice(first)) {
    if (/^ГАЙД\s+\d+\s*\|/.test(l)) { g = { h1: '', seoTitle: '', desc: '', slug: '', lead: '', sections: [], sources: [], dropped: [] }; guides.push(g); sec = null; continue; }
    if (!g.h1) { g.h1 = l; continue; }
    let m;
    if (!g.slug && (m = l.match(/^SEO title\s+(.*)$/))) { g.seoTitle = m[1]; continue; }
    if (!g.slug && (m = l.match(/^Meta description\s*(.*)$/))) { g.desc = m[1]; continue; }
    if (!g.slug && (m = l.match(/^URL\s+\/guides\/([a-z0-9-]+)\/?$/))) { g.slug = m[1]; continue; }
    if (!g.slug) throw new Error('до URL неожиданная строка: ' + l.slice(0, 60));
    if (isHead(l)) {
      if (SOURCES_HEAD.test(l)) sec = { kind: 'src' };
      else if (EDITOR_ONLY.some((rx) => rx.test(l))) { sec = { kind: 'drop' }; g.dropped.push(l); }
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
    if (!OG_IMG[x.slug]) throw new Error('нет фото для ' + x.slug);
    const leak = [x.h1, x.seoTitle, x.desc, x.lead, ...x.sections.flatMap((s) => [s.h, ...s.p]), ...x.sources.map((s) => s.label)].find((s) => /для редактора|SEO-ЧЕРНОВИК|^Перед публикацией:|UNIT может добавить/i.test(s));
    if (leak) throw new Error(x.slug + ': в текст попала редакторская строка: ' + leak.slice(0, 80));
  }
  return { intro, note, guides };
}

const { intro, note, guides } = parse(fs.readFileSync(SRC, 'utf8'));
const cssV = createHash('md5').update(fs.readFileSync(path.join(root, 'assets', 'guides.css'))).digest('hex').slice(0, 8);
const ORG = { '@type': 'Organization', name: 'UNIT. SPACE CITY', url: BASE };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const crumbsLd = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
const listUrl = BASE + 'ru/guides/';
const urlOf = (g) => listUrl + g.slug;
const img = (name) => { if (!fs.existsSync(path.join(root, 'photos', name + '.jpg'))) throw new Error('нет файла photos/' + name + '.jpg'); return `${BASE}photos/${name}.jpg`; };

const page = (o) => stamp(tpl
  .replaceAll('{{TITLE}}', attr(o.title)).replaceAll('{{DESC}}', attr(o.desc)).replaceAll('{{URL}}', o.url)
  .replaceAll('{{OGTYPE}}', o.ogType).replaceAll('{{OGIMG}}', o.ogImg)
  .replace('{{JSONLD}}', () => o.jsonld.map(ld).join('\n'))
  .replace('{{MAIN}}', () => o.main))
  .replace('assets/guides.css"', `assets/guides.css?v=${cssV}"`);

const card = (g, tag) => `      <a class="guide-card" href="${g.slug}">
        <${tag}>${html(g.h1)}</${tag}>
        <p>${html(g.desc)}</p>
        <span class="guide-card__go">Читать гид</span>
      </a>`;
const crumbs = (last) => `    <nav class="crumbs" aria-label="Навигация по разделу"><ol>
      <li><a href="../">Главная</a></li>
      ${last ? `<li><a href="./">Гиды</a></li>` : `<li aria-current="page">Гиды</li>`}
    </ol></nav>`;
const cta = `    <section class="guide-cta">
      <div>
        <h2 class="t-h3">UNIT<i>.</i> SPACE CITY</h2>
        <p>Три жилых комплекса в&nbsp;одной локации рядом с&nbsp;Nuanu Creative City, Бали</p>
      </div>
      <a href="../#lead" class="btn btn-primary">Подобрать виллу</a>
    </section>`;

fs.mkdirSync(outDir, { recursive: true });

guides.forEach((g, i) => {
  const more = [1, 2, 3].map((k) => guides[(i + k) % guides.length]);
  const main = `  <article class="container guide">
${crumbs(true)}
    <h1 class="t-h2 guide__h1">${html(g.h1)}</h1>
    <div class="guide__layout">
      <div class="guide__body">
        <p class="t-lead">${html(g.lead)}</p>
${g.sections.map((s, n) => `        <h2 class="t-h3" id="s${n + 1}">${html(s.h)}</h2>\n${s.p.map((p) => `        <p>${html(p)}</p>`).join('\n')}`).join('\n')}
${g.sources.length ? `        <section class="guide-src">
          <h2>Источники</h2>
          <ul>
${g.sources.map((s) => `            <li><span>${html(s.label)}</span><a href="${esc(s.url)}" target="_blank" rel="nofollow noopener">${esc(new URL(s.url).hostname)}</a></li>`).join('\n')}
          </ul>
        </section>` : ''}
${note ? `        <p class="t-small dim guide__note">${html(note)}</p>` : ''}
      </div>
      <aside class="guide-toc" aria-label="Содержание">
        <b>Содержание</b>
        <ol>
${g.sections.map((s, n) => `          <li><a href="#s${n + 1}">${html(s.h)}</a></li>`).join('\n')}
        </ol>
      </aside>
    </div>
${cta}
    <section class="guide-more">
      <h2 class="t-h3">Другие гиды</h2>
      <div class="guide-grid guide-grid--3">
${more.map((x) => card(x, 'h3')).join('\n')}
      </div>
    </section>
  </article>`;
  const article = {
    '@context': 'https://schema.org', '@type': 'Article', headline: plain(g.h1), description: plain(g.desc), inLanguage: 'ru',
    image: img(OG_IMG[g.slug]), mainEntityOfPage: { '@type': 'WebPage', '@id': urlOf(g) }, publisher: ORG,
  };
  fs.writeFileSync(path.join(outDir, g.slug + '.html'), page({
    title: g.seoTitle, desc: g.desc, url: urlOf(g), ogType: 'article', ogImg: img(OG_IMG[g.slug]),
    jsonld: [article, crumbsLd([['Главная', BASE + 'ru/'], ['Гиды', listUrl], [plain(g.h1), urlOf(g)]])], main,
  }));
});

const listDesc = intro || guides.map((g) => g.h1).join('. ');
const listMain = `  <section class="container guide">
${crumbs(false)}
    <h1 class="t-h2 guide__h1">${LIST.h1}</h1>
${intro ? `    <p class="t-lead guide__lead">${html(intro)}</p>` : ''}
    <div class="guide-grid guide-list">
${guides.map((g) => card(g, 'h2')).join('\n')}
    </div>
${cta}
  </section>`;
fs.writeFileSync(path.join(outDir, 'index.html'), page({
  title: LIST.title, desc: listDesc, url: listUrl, ogType: 'website', ogImg: img(LIST.ogImg),
  jsonld: [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: LIST.title, description: plain(listDesc), inLanguage: 'ru', url: listUrl, publisher: ORG,
      mainEntity: { '@type': 'ItemList', itemListElement: guides.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: plain(g.h1), url: urlOf(g) })) } },
    crumbsLd([['Главная', BASE + 'ru/'], ['Гиды', listUrl]]),
  ],
  main: listMain,
}));

// что отдать в sitemap.xml и llms.txt: пусто, пока раздел не опубликован
const published = PUBLISH ? [{ rel: 'ru/guides/', title: LIST.title, desc: plain(listDesc) }, ...guides.map((g) => ({ rel: 'ru/guides/' + g.slug, title: plain(g.h1), desc: plain(g.desc) }))] : [];
fs.writeFileSync(path.join(here, 'guides', 'published.json'), JSON.stringify(published, null, 2) + '\n');
if (PUBLISH) await import('./build-sitemap.mjs');

for (const g of guides) console.log(g.slug, '| разделов', g.sections.length, '| источников', g.sources.length, '| убрано:', g.dropped.join('; ') || 'нет');
console.log('ok guides', guides.length, 'страниц + список, PUBLISH =', PUBLISH);
