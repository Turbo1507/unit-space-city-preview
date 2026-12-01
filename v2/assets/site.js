/* UNIT SPACE CITY v2 — общий JS (index + units/*). Логика шапки/меню/языка — как на БСО. */
// в Telegram и Safari resize летит при каждом сворачивании панели, пересчитываем только при смене ширины
var lastW = innerWidth, finePtr = window.matchMedia('(pointer: fine)').matches;
addEventListener('resize', function () { requestAnimationFrame(function () { lastW = innerWidth; }); });
function onWidth(fn) { addEventListener('resize', function () { if (innerWidth !== lastW) fn(); }); }
// высота экрана в px: панель Telegram при скролле не дёргает хиро и меню (на десктопе следим и за высотой окна)
function setVh() { var r = document.documentElement; r.style.setProperty('--vh', innerHeight / 100 + 'px'); r.classList.toggle('vh-700', innerHeight <= 700); }
setVh();
addEventListener('resize', function () { if (finePtr || innerWidth !== lastW) setVh(); });
(function () {
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ASSETS = document.documentElement.getAttribute('data-assets') || 'assets/';
  document.documentElement.className += ' js';

  /* прогрузка фото — shine-скелет, пока фото не в кеше, снимаем по load/error */
  document.querySelectorAll('picture img').forEach(function (img) {
    if (img.complete) return;
    img.classList.add('is-loading');
    var done = function () { img.classList.remove('is-loading'); };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });

  /* header: is-solid после 40px (на внутренних страницах — всегда) */
  var header = document.getElementById('header');
  var alwaysSolid = document.body.classList.contains('page');
  function syncHeader() { if (header) header.classList.toggle('is-solid', alwaysSolid || window.scrollY > 40); }
  addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();

  /* burger → полноэкранный оверлей (inert/aria-hidden, как БСО) */
  var burger = document.getElementById('burger'), overlay = document.getElementById('menuOverlay'), menuClose = document.getElementById('menuClose');
  function setMenuOpen(open) {
    document.body.classList.toggle('menu-open', open);
    if (burger) burger.setAttribute('aria-expanded', String(open));
    if (overlay) { overlay.toggleAttribute('inert', !open); overlay.setAttribute('aria-hidden', String(!open)); }
    if (open && menuClose) menuClose.focus(); else if (!open && burger && document.activeElement && overlay && overlay.contains(document.activeElement)) burger.focus();
  }
  if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.addEventListener('click', function () { setMenuOpen(!document.body.classList.contains('menu-open')); }); }
  if (overlay) { overlay.setAttribute('aria-hidden', 'true'); overlay.setAttribute('inert', ''); overlay.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenuOpen(false); }); }); }
  if (menuClose) menuClose.addEventListener('click', function () { setMenuOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenuOpen(false); });

  /* язык (паттерн БСО): у каждого языка свой URL (EN — корень /, RU — /ru/, основной язык EN),
     кнопка ведёт на hreflang-альтернативу; словарь применяется к JS-частям по <html lang> */
  var pageLang = window.uscLang();
  /* альтернатива берётся из hreflang, но переводится на текущий origin/путь — с превью или своего домена не уводит на GitHub Pages */
  function altHref(lang) {
    var l = document.querySelector('link[rel="alternate"][hreflang="' + lang + '"]'); if (!l) return null;
    var me = document.querySelector('link[rel="canonical"]'), href = l.getAttribute('href');
    if (!me) return href;
    /* домен отдаёт адреса без .html (/units/x, /index), Pages и локальная копия с .html: хвост снимается в обоих видах */
    var tail = /(?:(?:ru|id|fr|es|uk|it|tr|nl)\/)?(?:units\/[^/]+?|privacy|index)?(?:\.html)?$/;
    var base = me.getAttribute('href').replace(tail, '');
    if (href.indexOf(base) !== 0) return href;
    return location.pathname.replace(tail, '') + href.slice(base.length);
  }
  function saveLang(l) { try { document.cookie = 'usc_lang=' + l + '; path=/; max-age=31536000; SameSite=Lax'; } catch (e) {} }
  var wanted = /[?&]lang=(en|ru|id|fr|es|uk|it|tr|nl)\b/.exec(location.search);
  if (wanted) saveLang(wanted[1]);
  if (wanted && wanted[1] !== pageLang && altHref(wanted[1])) { location.replace(altHref(wanted[1]) + location.hash); }
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      var l = b.dataset.lang; saveLang(l); if (l === pageLang) return;
      var href = altHref(l); if (href) location.href = href + location.hash; else if (window.setLang) window.setLang(l);
    });
  });
  if (window.setLang) window.setLang(pageLang);

  /* дропдауны языка/валюты в шапке (4 инлайн-кнопки в ряд — глупо, свели к 2 выпадающим) */
  document.querySelectorAll('.hd-sel').forEach(function (sel) {
    var btn = sel.querySelector('.hd-sel__btn'), pop = sel.querySelector('.hd-sel__pop');
    function setOpen(open) { sel.classList.toggle('is-open', open); pop.hidden = !open; btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = pop.hidden;
      if (willOpen) document.querySelectorAll('.hd-sel.is-open').forEach(function (s) { if (s !== sel) s._close(); });
      setOpen(willOpen);
    });
    pop.querySelectorAll('li').forEach(function (li) { li.addEventListener('click', function () { setOpen(false); }); });
    sel._close = function () { setOpen(false); };
    sel._setVal = function (text) { var v = sel.querySelector('.hd-sel__val'); if (v) v.textContent = text; };
  });
  document.addEventListener('click', function (e) {
    document.querySelectorAll('.hd-sel.is-open').forEach(function (sel) { if (!sel.contains(e.target)) sel._close(); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('.hd-sel.is-open').forEach(function (sel) { sel._close(); });
  });
  function syncSel(attr, value) {
    document.querySelectorAll('.hd-sel[data-sel="' + attr + '"]').forEach(function (sel) {
      sel.querySelectorAll('li').forEach(function (li) { li.setAttribute('aria-selected', String(li.getAttribute('data-' + attr) === value)); });
      sel._setVal(value.toUpperCase());
    });
  }
  syncSel('lang', pageLang);

  /* валюта USD/IDR: закон Индонезии (PBI 17/3/PBI/2015) требует показывать цену в рупиях, не только в $.
     Живой курс через open.er-api.com (без ключа, CORS открыт), кэш 12ч в localStorage, фолбэк — константа */
  var CCY_KEY = 'usc_ccy', FX_KEY = 'usc_fx', FX_FALLBACK = 16300;
  function getCcy() { try { return localStorage.getItem(CCY_KEY) === 'usd' ? 'usd' : 'idr'; } catch (e) { return 'idr'; } }
  function saveCcy(c) { try { localStorage.setItem(CCY_KEY, c); } catch (e) { } }
  window.__uscCcy = getCcy();
  window.__uscFx = FX_FALLBACK;
  (function loadFx() {
    try {
      var cached = JSON.parse(localStorage.getItem(FX_KEY) || 'null');
      if (cached && Date.now() - cached.t < 12 * 3600 * 1000) { window.__uscFx = cached.v; return; }
    } catch (e) { }
    fetch('https://open.er-api.com/v6/latest/USD').then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.rates && j.rates.IDR) {
        window.__uscFx = j.rates.IDR;
        try { localStorage.setItem(FX_KEY, JSON.stringify({ v: j.rates.IDR, t: Date.now() })); } catch (e) { }
        if (window.__uscCcy === 'idr') refreshMoney();
      }
    }).catch(function () { });
  })();
  var PRICE_ELS = [
    { sel: '[data-i18n="calc.pick_studio"]', fmt: 'studio' }, { sel: '[data-i18n="calc.pick_1bd"]', fmt: '1bd' },
    { sel: '[data-i18n="calc.pick_2bd"]', fmt: '2bd' }, { sel: '[data-i18n="calc.pick_villa"]', fmt: 'villa' },
    { sel: '[data-i18n="price.studio"]', fmt: 'studio' }, { sel: '[data-i18n="price.1bd"]', fmt: '1bd' },
    { sel: '[data-i18n="price.2bd"]', fmt: '2bd' }, { sel: '[data-i18n="price.villa"]', fmt: 'villa' },
    { sel: '[data-i18n="buy.1p"]', usd: 1500 }
  ];
  function fmtUsd(n, lang) { return window.uscUsd(n, lang); }
  /* компактная запись IDR («Rp2.185.454.000» тяжело читать) — млрд/млн с суффиксами B/M */
  window.__uscFmtIdrNum = function (n) {
    if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    return Math.round(n).toLocaleString('id-ID');
  };
  function fmtIdr(n) { return 'Rp' + window.__uscFmtIdrNum(n * window.__uscFx); }
  window.__uscMoney = function (usd, lang, exact) {
    var m = window.__uscCcy === 'idr' ? fmtIdr(usd) : fmtUsd(usd, lang); return exact ? m : window.uscFrom(lang, m);
  };
  var CALC_LABELS = [{ sel: '[data-i18n="form.budget"]' }];
  function refreshMoney() {
    var lang = window.uscLang();
    if (window.__uscCcy === 'idr') {
      PRICE_ELS.forEach(function (p) {
        document.querySelectorAll(p.sel).forEach(function (el) {
          var usd = p.usd != null ? p.usd : (window.USC_PRICE_USD && window.USC_PRICE_USD[p.fmt]); if (usd == null) return;
          el.textContent = el.textContent.replace(/\$\d(?:[\d.,  ]*\d)?|Rp\d(?:[\d.,]*\d)?[BM]?/, fmtIdr(usd));
        });
      });
      CALC_LABELS.forEach(function (p) {
        document.querySelectorAll(p.sel).forEach(function (el) { el.textContent = el.textContent.replace(/\$\s*$/, 'Rp'); });
      });
    }
    document.querySelectorAll('.plb .product-card__price').forEach(function (el) { /* «от» мелко: слова до и после суммы, порядок зависит от языка */ var t = el.textContent, mm = /(?:\$|Rp)\s?\d[\d.,\s\u00a0\u202f]*[BM]?/.exec(t); if (!mm) return; var pa = t.slice(0, mm.index).trim(), pb = t.slice(mm.index + mm[0].length).trim(); el.innerHTML = (pa ? '<small>' + pa + '</small> ' : '') + mm[0].trim() + (pb ? ' <small>' + pb + '</small>' : ''); });
    if (window.__uscRerender) window.__uscRerender(lang);
    if (window.__uscCalcRefresh) window.__uscCalcRefresh();
  }
  syncSel('ccy', window.__uscCcy);
  document.querySelectorAll('.hd-sel[data-sel="ccy"] li').forEach(function (li) {
    li.addEventListener('click', function () {
      var c = li.getAttribute('data-ccy'); if (!c || c === window.__uscCcy) return;
      window.__uscCcy = c; saveCcy(c); syncSel('ccy', c);
      window.setLang(window.uscLang());
    });
  });
  var prevSetLang = window.setLang;
  window.setLang = function (lang) { if (prevSetLang) prevSetLang(lang); refreshMoney(); };
  refreshMoney();

  /* scrollspy: активный пункт меню */
  var navLinks = [].slice.call(document.querySelectorAll('.site-nav a[href^="#"]'));
  if (navLinks.length && 'IntersectionObserver' in window) {
    var secs = navLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var spy = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (en.isIntersecting) {
          navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id); });
          return;
        }
        /* прокрутили назад выше активной секции (к хиро) — снять подсветку, иначе залипает */
        if (en.boundingClientRect.top > 0) {
          var link = navLinks.filter(function (a) { return a.getAttribute('href') === '#' + en.target.id; })[0];
          if (link && link.classList.contains('is-active')) navLinks.forEach(function (a) { a.classList.remove('is-active'); });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { spy.observe(s); });
    // вернулись к хиро рывком (логотип, Home) — наблюдатель может не успеть снять подсветку
    addEventListener('scroll', function () { if (scrollY < innerHeight / 2) navLinks.forEach(function (a) { a.classList.remove('is-active'); }); }, { passive: true });
    // по клику пункт синий сразу, не дожидаясь, пока доедет прокрутка
    navLinks.forEach(function (a) { a.addEventListener('click', function () { navLinks.forEach(function (x) { x.classList.toggle('is-active', x === a); }); }); });
  }

  /* reveal */
  if ('IntersectionObserver' in window && !rm) {
    /* страховка: если observer не сработал (скрытая вкладка) — видимое показываем через 4 с; ниже экрана — только по скроллу */
    setTimeout(function () { document.querySelectorAll('.rv:not(.in)').forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }); }, 4000);
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
    requestAnimationFrame(function () { document.querySelectorAll('.rv').forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }); });
  } else { document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('in'); }); }

  /* cookie-баннер → после него карточка карты в хиро */
  (function () {
    var KEY = 'usc_cookie_ok', bar = document.getElementById('consentBar'), card = document.getElementById('heroCard');
    var accepted = false; try { accepted = !!localStorage.getItem(KEY); } catch (e) {}
    function showCard(d) { setTimeout(function () { if (card) card.classList.add('in'); }, d); }
    if (accepted || !bar) { showCard(400); }
    else {
      // на телефоне первый экран поднимаем на высоту плашки, иначе она закрывает кнопки
      function reserve() { document.documentElement.style.setProperty('--consent-h', bar.offsetHeight + 'px'); }
      document.body.classList.add('consent-open'); reserve(); addEventListener('resize', reserve);
      // у формы плашка уходит, чтобы не закрывать кнопку отправки
      var lead = document.getElementById('lead');
      if (lead && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { bar.classList.toggle('is-away', es[0].isIntersecting); }).observe(lead);
      setTimeout(function () { bar.classList.add('in'); }, 700);
      var ok = document.getElementById('consentOk');
      /* карточка карты в углу перекрывалась баннером cookie (тоже в углу) — стрелка вела на клик по «OK» вместо перехода к карте;
         теперь карточка появляется только после закрытия баннера, плюс страховка на 6с если баннер проигнорировали */
      if (ok) ok.addEventListener('click', function () { try { localStorage.setItem(KEY, '1'); } catch (e) {} bar.classList.remove('in'); document.body.classList.remove('consent-open'); removeEventListener('resize', reserve); showCard(200); });
      showCard(6000);
    }
  })();

  /* count-up */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')); if (isNaN(target)) return;
    if (rm) { el.textContent = target; return; }
    var dur = 1100, t0 = performance.now(), dec = (String(target).split('.')[1] || '').length;
    (function tick(now) { var p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3); el.textContent = (target * e).toFixed(dec); if (p < 1) requestAnimationFrame(tick); else el.textContent = target; })(performance.now());
  }
  if ('IntersectionObserver' in window) {
    var nio = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); nio.unobserve(en.target); } }); }, { threshold: .6 });
    document.querySelectorAll('[data-count]').forEach(function (el) { nio.observe(el); });
  }

  /* карточка формата (каталога на главной больше нет, его заменил блок «Наличие» на страницах форматов) */
  var L = function () { return window.__uscLang || pageLang; };
  var D = function () { return (window.I18N && window.I18N[L()]) || {}; };
  /* карточка формата (как в блоке «Форматы вилл» на главной) — для «Других форматов» на странице юнита
     (раньше там был старый product-card). Строки — из словаря по ключам fmt.<fmt>_r/_w (+ f_out/villa_o у виллы) */
  /* прогресс-точки (вместо «1/3», как на БСО): рисует n точек, возвращает set(i) */
  function dots(box, n) {
    if (!box) return function () {};
    box.innerHTML = new Array(n + 1).join('<span></span>');
    var d = box.children;
    return function (i) { for (var k = 0; k < d.length; k++) d[k].classList.toggle('on', k === i); };
  }
  /* число вилл и этажи по лотам таблицы (assets/lots.js): «Доступно: N вилл», «Этаж 1, 2» */
  window.__uscVillas = function (n, lang) {
    var d = (window.I18N && window.I18N[lang]) || {}, k = n % 10, h = n % 100;
    var c = 'other'; try { c = new Intl.PluralRules(window.USC_LOC[lang] || 'en-US').select(n); } catch (e) {}
    var w = c === 'one' ? d['avail.v1'] : c === 'few' ? d['avail.v2'] : c === 'many' ? (d['avail.v5'] || d['avail.v2']) : (lang === 'ru' || lang === 'uk' ? d['avail.v5'] : d['avail.v2']);
    return n + '&nbsp;' + (w || '');
  };
  window.__uscFloors = function (ls) {
    var f = []; ls.forEach(function (l) { if (l.lvl && f.indexOf(l.lvl) < 0) f.push(l.lvl); });
    return f.sort().join(', ');
  };
  window.__uscFmtCard = function (u, hrefBase) {
    var CX = window.USC_COMPLEX, lang = L(), d = D(), ph = u.photos[0], m2 = window.uscM2(lang);
    var row = function (k, v) { return '<div><span>' + (d[k] || '') + '</span><b>' + (d[v] || '') + '</b></div>'; };
    var rows = row('fmt.f_rooms', 'fmt.' + u.fmt + '_r') + row('fmt.f_where', 'fmt.' + u.fmt + '_w') +
      (u.fmt === 'villa' ? row('fmt.f_out', 'fmt.villa_o') : row('fmt.f_fit', 'fmt.f_full')) + row('fmt.f_yield', 'fmt.f_uk');
    var href = hrefBase + u.slug;
    return '<div class="card fmt-card">' +
      '<a class="fmt-card__media" href="' + href + '" tabindex="-1" aria-hidden="true"><picture><source srcset="' + ASSETS + ph + '.webp" type="image/webp">' +
      '<img src="' + ASSETS + ph + '.jpg" alt="' + CX[u.q].code + ': ' + u.name[lang] + '" width="720" height="450" loading="lazy"></picture>' +
      '<span class="product-card__area">' + window.USC_AREA_TXT(u, lang) + '&nbsp;' + m2 + '</span></a>' +
      '<div class="fmt-card__body"><div class="fmt-card__head"><div><div class="fmt-card__name">' + u.name[lang] + '</div>' +
      '<div class="product-card__meta dim">' + CX[u.q].code + ', ' + u.floor[lang] + '</div></div></div>' +
      '<div class="leaders fmt-card__rows">' + rows + '</div>' +
      '<div class="fmt-card__foot">' +
      '<span class="product-card__price">' + (window.__uscMoney(window.USC_PRICE_USD[u.fmt], lang) || '') + '</span></div>' +
      '<div class="fmt-card__actions">' +
      /* одна синяя кнопка, без второй «Получить презентацию»: две кнопки рядом лишние */
      '<a class="btn btn-primary fmt-card__more" href="' + href + '">' + (d['fmt.more'] || '') + '</a>' +
      '</div></div></div>';
  };
  /* страница юнита: поля по языку + «другие форматы» */
  var unitSlug = document.body.getAttribute('data-unit');
  if (unitSlug && window.USC_UNITS) {
    var unit = window.USC_UNITS.filter(function (u) { return u.slug === unitSlug; })[0];
    var more = document.getElementById('moreUnits');
    function renderUnit(lang) {
      if (!unit) return;
      var cx = window.USC_COMPLEX[unit.q];
      var f = { name: unit.name[lang], floor: unit.floor[lang], price: window.__uscMoney(window.USC_PRICE_USD[unit.fmt], lang), where: cx.where[lang], status: cx.status[lang], desc: window.USC_FMT[unit.fmt].desc[lang], m2: window.uscM2(lang) };
      document.querySelectorAll('[data-unit-field]').forEach(function (el) { var k = el.getAttribute('data-unit-field'); if (f[k] != null) el.innerHTML = f[k]; });
      document.title = unit.name.en + ' ' + window.USC_AREA_TXT(unit, 'en') + ' m², ' + cx.code + ' ' + cx.name + ' | UNIT. SPACE CITY';
      if (more) {
        var others = window.USC_UNITS.filter(function (u) { return u.slug !== unit.slug && u.q === unit.q; });
        if (others.length < 3) others = others.concat(window.USC_UNITS.filter(function (u) { return u.slug !== unit.slug && u.q !== unit.q; })).slice(0, 3);
        more.innerHTML = others.slice(0, 3).map(function (u) { return window.__uscFmtCard(u, ''); }).join('');
      }
    }
    /* «Наличие»: лоты этого формата из таблицы наличия (assets/lots.js), вкладки — комплексы, где формат есть;
       одна карточка на комплекс + метраж, цена «от» минимальной, чип «свободно N» */
    var avTabs = document.querySelector('.avail__tabs'), avGrid = document.querySelector('.avail__grid'), avQ = null, avPick = null;
    function renderAvail(lang) {
      if (!unit || !avTabs || !avGrid) return;
      var d = (window.I18N && window.I18N[lang]) || {}, CX = window.USC_COMPLEX, m2 = window.uscM2(lang);
      /* 1+1 и 1+1 с бассейном — разные продукты: вариант с бассейном показывает только свои лоты */
      var pool = function (s) { return /-pool$/.test(s); }, mine = pool(unit.slug);
      var lots = (window.USC_LOTS || []).filter(function (l) { return l.fmt === unit.fmt && pool(l.slug) === mine; });
      var qs = ['u1', 'u2', 'u3'].filter(function (q) { return lots.some(function (l) { return l.q === q; }) || window.USC_UNITS.some(function (u) { return u.q === q && u.fmt === unit.fmt && pool(u.slug) === mine; }); });
      if (!avQ) avQ = lots.some(function (l) { return l.q === unit.q; }) ? unit.q : (qs.filter(function (q) { return lots.some(function (l) { return l.q === q; }); })[0] || unit.q);
      avTabs.innerHTML = qs.map(function (q) {
        return '<button type="button" class="chip" data-q="' + q + '" aria-pressed="' + (q === avQ) + '"><b>' + CX[q].code + '</b><span>&nbsp;' + CX[q].name + '</span></button>';
      }).join('');
      var groups = {};
      lots.filter(function (l) { return l.q === avQ; }).forEach(function (l) {
        var g = groups[l.area] || (groups[l.area] = { area: l.area, n: 0, min: Infinity, max: 0, lots: [] }); g.n++; g.min = Math.min(g.min, l.price); g.max = Math.max(g.max, l.price); g.lots.push(l);
      });
      var list = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) { return a.area - b.area; });
      var num = function (a) { return window.uscDec(lang, a); };
      /* фото комплекса в этом формате; кнопка сразу к заявке с комплексом, форматом и метражом
         (выпадающий список вилл не нужен); виллы с купелью — строкой лидеров */
      var ph = (window.USC_UNITS.filter(function (x) { return x.q === avQ && x.fmt === unit.fmt && pool(x.slug) === mine; })[0] || window.USC_UNITS.filter(function (x) { return x.q === avQ; })[0] || unit).photos[0];
      avGrid.innerHTML = list.length ? list.map(function (g) {
        var pick = CX[avQ].code + ' ' + CX[avQ].name + ', ' + unit.name[lang].charAt(0).toLowerCase() + unit.name[lang].slice(1) + ' ' + num(g.area) + ' ' + m2;
        var bath = g.lots.filter(function (l) { return l.bath; }).length, fl = window.__uscFloors(g.lots);
        var row = function (k, v) { return '<div><span>' + (d[k] || '') + '</span><b>' + v + '</b></div>'; };
        return '<div class="card avail-card">' +
          '<div class="fmt-card__media"><picture><source srcset="' + ASSETS + ph + '.webp" type="image/webp"><img src="' + ASSETS + ph + '.jpg" alt="" width="720" height="450" loading="lazy"></picture>' +
          '<span class="product-card__area">' + num(g.area) + '&nbsp;' + m2 + '</span>' +
          '<span class="product-card__area product-card__area--n">' + (d['avail.chip'] || '').replace('{n}', window.__uscVillas(g.n, lang)) + '</span></div>' +
          '<div class="fmt-card__name">' + CX[avQ].code + '&nbsp;' + CX[avQ].name + '</div>' +
          '<div class="leaders fmt-card__rows">' + row('avail.f_st', CX[avQ].status[lang]) + row('avail.f_n', '<span class="tnum">' + window.__uscVillas(g.n, lang) + '</span>') + (fl ? row('avail.f_fl', '<span class="tnum">' + fl + '</span>') : '') + (bath ? row('avail.f_bath', '<span class="tnum">' + bath + '</span>') : '') + '</div>' +
          '<div class="avail-card__price tnum">' + window.__uscMoney(g.min, lang, g.min === g.max) + '</div>' +
          '<a class="btn btn-primary avail-card__more" href="#lead" data-pick="' + pick + '">' + (d['avail.cta'] || '') + '</a></div>';
      }).join('') : '<p class="avail__none t-lead">' + (d['avail.none'] || '').replace('{q}', CX[avQ].code) + '</p>';
      if (window.__uscNbsp) window.__uscNbsp(avGrid);
      if (window.__uscFit) window.__uscFit();
    }
    if (avTabs) avTabs.addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (b) { avQ = b.getAttribute('data-q'); renderAvail(window.__uscLang || pageLang); } });
    if (avGrid) avGrid.addEventListener('click', function (e) {
      var a = e.target.closest('[data-pick]'); if (!a) return;
      avPick = a.getAttribute('data-pick'); window.__uscPick = avPick;
      var p = document.getElementById('leadPick'); if (p) { p.querySelector('b').textContent = avPick; p.hidden = false; }
    });
    renderUnit(window.__uscLang || pageLang); renderAvail(window.__uscLang || pageLang);
    var prev2 = window.__uscRerender;
    window.__uscRerender = function (lang) { if (prev2) prev2(lang); renderUnit(lang); renderAvail(lang); };
  }



  /* галерея-барабан на странице юнита: окно из 7 превью вокруг активного, шаг = сдвиг ленты */
  var ugal = document.getElementById('ugal');
  if (ugal) (function () {
    var photos = ugal.getAttribute('data-photos').split(','), n = photos.length, alt = ugal.getAttribute('data-alt') || '';
    var base = ASSETS, drum = ugal.querySelector('.ugal__drum'), track = ugal.querySelector('.ugal__track'), stage = ugal.querySelector('.ugal__stage');
    var setDot = dots(ugal.querySelector('.dots'), n), cur = 0, busy = false, HALF = 3;
    function horizontal() { return matchMedia('(max-width:760px)').matches; }
    function slot(k) { return ((k % n) + n) % n; }
    /* окно превью: до 7 вокруг активного, но не больше n — без дублей при коротких наборах (U3: 4 рендера);
       при асимметричном окне (-1..2) лента сдвигается на base, чтобы активное осталось по центру */
    var LO = -Math.min(HALF, Math.floor((n - 1) / 2)), HI = Math.min(HALF, n - 1 + LO);
    function step() { var th = track.querySelector('.ugal__thumb'); return (horizontal() ? th.offsetWidth : th.offsetHeight) + 8; }
    function shift(px) { return horizontal() ? 'translateX(calc(-50% - ' + px + 'px))' : 'translateY(calc(-50% - ' + px + 'px))'; }
    function centerFix() { return (HI + LO) / 2 * step(); }
    function renderTrack() {
      var html = '';
      for (var o = LO; o <= HI; o++) {
        var i = slot(cur + o);
        /* превью — из photos/t/ (320×240, ~8 KB), а не полноразмерный webp 1800px, иначе фото грузятся долго */
        html += '<button type="button" class="ugal__thumb' + (o === 0 ? ' is-active' : '') + '" data-o="' + o + '" aria-label="' + (i + 1) + '/' + n + '"><img src="' + base + 't/' + photos[i] + '.webp" alt="" width="160" height="120" decoding="async"></button>';
      }
      track.classList.remove('is-anim'); track.innerHTML = html; track.style.transform = shift(centerFix());
    }
    /* большой кадр — webp через <picture> (jpg только как фолбэк), соседние кадры подгружаем заранее */
    var pre = {};
    function preload(i) { i = slot(i); if (pre[i]) return; pre[i] = true; var im = new Image(); im.src = base + photos[i] + '.webp'; }
    function swapStage(i) {
      var old = stage.querySelector('picture.is-in, img.is-in'), pic = document.createElement('picture');
      pic.innerHTML = '<source srcset="' + base + photos[i] + '.webp" type="image/webp"><img src="' + base + photos[i] + '.jpg" alt="" width="1200" height="900" decoding="async">';
      pic.querySelector('img').alt = alt;
      stage.insertBefore(pic, stage.querySelector('.ugal__arrow'));
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        pic.classList.add('is-in');
        if (old) { old.classList.remove('is-in'); setTimeout(function () { old.remove(); }, 600); }
      }); });
      setDot(i);
      preload(i + 1); preload(i - 1);
    }
    addEventListener('load', function () { preload(1); preload(n - 1); }, { once: true });
    function go(delta) {
      if (busy || !delta) return; busy = true;
      track.classList.add('is-anim');
      track.style.transform = shift(centerFix() + delta * step());
      cur = slot(cur + delta); swapStage(cur);
      var done = false; function fin() { if (done) return; done = true; renderTrack(); busy = false; }
      track.addEventListener('transitionend', function onEnd(e) { if (e.target !== track || e.propertyName !== 'transform') return; track.removeEventListener('transitionend', onEnd); fin(); }); setTimeout(fin, 520);
    }
    renderTrack(); setDot(0);
    track.addEventListener('click', function (e) { var t = e.target.closest('.ugal__thumb'); if (t) go(+t.getAttribute('data-o')); });
    var arrowPrev = stage.querySelector('.ugal__arrow--prev'), arrowNext = stage.querySelector('.ugal__arrow--next');
    if (arrowPrev) arrowPrev.addEventListener('click', function (e) { e.stopPropagation(); go(-1); });
    if (arrowNext) arrowNext.addEventListener('click', function (e) { e.stopPropagation(); go(1); });
    var swiped = false;
    stage.addEventListener('click', function (e) {
      if (swiped) { swiped = false; return; }
      if (e.target.closest('.ugal__arrow')) return;
      if (window.USC_LB) window.USC_LB.open(photos.map(function (p) { return { jpg: base + p + '.jpg', alt: alt }; }), cur);
    });
    var sp0 = null;
    stage.addEventListener('pointerdown', function (e) { sp0 = { x: e.clientX, y: e.clientY }; });
    stage.addEventListener('pointerup', function (e) {
      if (!sp0) return;
      var dx = e.clientX - sp0.x, dy = e.clientY - sp0.y; sp0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; go(dx < 0 ? 1 : -1); }
    });
    var wheelT = 0;
    drum.addEventListener('wheel', function (e) { e.preventDefault(); var now = Date.now(); if (now - wheelT < 350) return; wheelT = now; var d = horizontal() ? (e.deltaX || e.deltaY) : e.deltaY; go(d > 0 ? 1 : -1); }, { passive: false });
    var p0 = null;
    drum.addEventListener('pointerdown', function (e) { p0 = { x: e.clientX, y: e.clientY }; });
    addEventListener('pointerup', function (e) { if (!p0) return; var d = horizontal() ? e.clientX - p0.x : e.clientY - p0.y; p0 = null; if (Math.abs(d) > 24) go(d < 0 ? 1 : -1); });
    drum.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { go(1); e.preventDefault(); } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { go(-1); e.preventDefault(); } });
    onWidth(renderTrack);
  })();

  /* лайтбокс «галерея проекта»: клик по любому фото в коллаже или ленте комплекса
     открывает оверлей на полный набор фото этого комплекса */
  var lightbox = document.getElementById('lightbox');
  if (lightbox) (function () {
    var img = document.getElementById('lightboxImg'), curEl = document.getElementById('lightboxCur'), totalEl = document.getElementById('lightboxTotal');
    var list = [], idx = 0, lastFocus = null;
    function show(i) {
      idx = ((i % list.length) + list.length) % list.length;
      var p = list[idx];
      img.src = p.jpg; img.alt = p.alt || '';
      curEl.textContent = idx + 1; totalEl.textContent = list.length;
    }
    function open(items, startIdx) {
      list = items; if (!list.length) return;
      lastFocus = document.activeElement;
      lightbox.hidden = false;
      document.body.classList.add('lightbox-open');
      requestAnimationFrame(function () { lightbox.classList.add('in'); });
      show(startIdx);
      lightbox.querySelector('.lightbox__close').focus();
    }
    function close() {
      lightbox.classList.remove('in');
      document.body.classList.remove('lightbox-open');
      setTimeout(function () { lightbox.hidden = true; }, 250);
      if (lastFocus) lastFocus.focus();
    }
    function collect(article) {
      var imgs = article.querySelectorAll('.complex__gallery img, .strip__track img'), out = [], seen = {};
      imgs.forEach(function (im) {
        if (seen[im.src]) return; seen[im.src] = true;
        out.push({ jpg: im.src, alt: im.alt });
      });
      return out;
    }
    window.USC_LB = { open: open, show: show };
    document.querySelectorAll('.complex').forEach(function (article) {
      article.querySelectorAll('.complex__gallery figure, .strip__track figure').forEach(function (fig) {
        fig.style.cursor = 'zoom-in';
        fig.addEventListener('click', function () {
          var items = collect(article), im = fig.querySelector('img');
          var start = items.findIndex(function (p) { return p.jpg === im.src; });
          open(items, start < 0 ? 0 : start);
        });
      });
    });
    lightbox.querySelector('.lightbox__close').addEventListener('click', close);
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) close(); });
    var lbPrev = document.getElementById('lightboxPrev'), lbNext = document.getElementById('lightboxNext');
    if (lbPrev) lbPrev.addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
    if (lbNext) lbNext.addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
    /* свайп + клик по левой/правой половине кадра листает вперёд/назад, стрелки — доп. способ */
    var stage = lightbox.querySelector('.lightbox__stage'), lp0 = null, lSwiped = false;
    stage.addEventListener('click', function (e) {
      if (lSwiped) { lSwiped = false; return; }
      var r = stage.getBoundingClientRect();
      show(idx + (e.clientX - r.left < r.width / 2 ? -1 : 1));
    });
    stage.addEventListener('pointerdown', function (e) { lp0 = { x: e.clientX, y: e.clientY }; });
    stage.addEventListener('pointerup', function (e) {
      if (!lp0) return;
      var dx = e.clientX - lp0.x, dy = e.clientY - lp0.y; lp0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { lSwiped = true; show(idx + (dx < 0 ? 1 : -1)); }
    });
    addEventListener('keydown', function (e) {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
  })();

  /* кастомные выпадающие списки в форме: нативный <select> остаётся источником значения.
     Код страны (#f-cc): полный справочник USC_COUNTRIES, поиск, тонкий индикатор прокрутки, автоформат
     номера по маске — функционально как на БСО */
  var CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function fillCountrySelect(select) {
    var rows = window.USC_COUNTRIES; if (!select || !rows) return;
    var lg = L(), prevIso = select.selectedOptions[0] && select.selectedOptions[0].getAttribute('data-iso');
    /* названия стран: RU и EN из справочника, остальные языки через Intl */
    var dn = null; try { if (lg !== 'ru' && lg !== 'en') dn = new Intl.DisplayNames([lg], { type: 'region' }); } catch (e) {}
    var cname = function (r) { if (lg === 'ru') return r[1]; if (dn) { try { return dn.of(r[0]) || r[2]; } catch (e) {} } return r[2]; };
    var sorted = rows.slice().sort(function (a, b) { return cname(a).localeCompare(cname(b), lg); });
    select.innerHTML = '';
    sorted.forEach(function (r) {
      var o = document.createElement('option');
      o.value = r[3]; o.textContent = r[0] + ' +' + r[3];
      o.setAttribute('data-iso', r[0]); o.setAttribute('data-format', r[4] || '');
      o.setAttribute('data-label', cname(r) + '  +' + r[3]);
      o.setAttribute('data-search', (r[1] + ' ' + r[2] + ' ' + cname(r) + ' ' + r[0] + ' ' + r[3]).toLowerCase());
      select.appendChild(o);
    });
    var pick = select.querySelector('option[data-iso="' + (prevIso || 'ID') + '"]') || select.options[0];
    if (pick) pick.selected = true;
  }
  var csels = [];
  document.querySelectorAll('.lead-form select').forEach(function (select) {
    var searchable = select.id === 'f-cc';
    if (searchable) fillCountrySelect(select);
    var wrap = document.createElement('div'); wrap.className = 'csel';
    select.parentNode.insertBefore(wrap, select); wrap.appendChild(select);
    select.classList.add('csel-native'); select.tabIndex = -1;
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'csel-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    var lab = select.id && document.querySelector('label[for="' + select.id + '"]');
    if (lab) { lab.id = lab.id || select.id + '-label'; btn.setAttribute('aria-labelledby', lab.id); }
    if (select.getAttribute('aria-label')) btn.setAttribute('aria-label', select.getAttribute('aria-label'));
    btn.innerHTML = '<span class="csel-val"></span>' + CHEV;
    var pop = document.createElement('div'); pop.className = 'csel-pop'; pop.hidden = true;
    var search = null;
    if (searchable) {
      search = document.createElement('input'); search.type = 'text'; search.className = 'csel-search';
      search.autocomplete = 'off'; search.spellcheck = false; pop.appendChild(search);
    }
    var list = document.createElement('ul'); list.className = 'csel-list'; list.setAttribute('role', 'listbox');
    pop.appendChild(list);
    var sb = document.createElement('div'); sb.className = 'csel-sb'; sb.innerHTML = '<div class="csel-sb-thumb"></div>'; pop.appendChild(sb);
    wrap.appendChild(btn); wrap.appendChild(pop);
    var active = -1;
    function vis() { return Array.prototype.filter.call(list.children, function (li) { return !li.hidden; }); }
    function syncSb() {
      requestAnimationFrame(function () {
        var over = list.scrollHeight - list.clientHeight;
        if (over <= 2) { sb.classList.remove('on'); return; }
        sb.classList.add('on');
        var th = Math.max(24, sb.clientHeight * (list.clientHeight / list.scrollHeight));
        sb.firstChild.style.height = th + 'px';
        sb.firstChild.style.transform = 'translateY(' + ((sb.clientHeight - th) * (list.scrollTop / over)) + 'px)';
      });
    }
    list.addEventListener('scroll', syncSb, { passive: true });
    function render() {
      list.innerHTML = '';
      Array.prototype.forEach.call(select.options, function (o, i) {
        var li = document.createElement('li'); li.className = 'csel-opt' + (i === select.selectedIndex ? ' is-sel' : '');
        li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === select.selectedIndex)); li.dataset.i = i;
        if (o.getAttribute('data-search')) li.dataset.search = o.getAttribute('data-search');
        li.textContent = o.getAttribute('data-label') || o.textContent;
        list.appendChild(li);
      });
      btn.querySelector('.csel-val').textContent = select.selectedIndex >= 0 ? select.options[select.selectedIndex].textContent : '';
      if (search) { search.placeholder = String(D()['form.cc_search'] || 'Search').replace(/&nbsp;/g, '\u00a0'); search.setAttribute('aria-label', search.placeholder); }
    }
    function mark(i) {
      active = i; var v = vis();
      Array.prototype.forEach.call(list.children, function (li) { li.classList.remove('is-active'); });
      if (v[i]) { v[i].classList.add('is-active'); v[i].scrollIntoView({ block: 'nearest' }); }
    }
    function applyFilter() {
      var q = (search ? search.value : '').trim().toLowerCase().replace(/^\+/, '');
      Array.prototype.forEach.call(list.children, function (li) { li.hidden = q ? (li.dataset.search || li.textContent.toLowerCase()).indexOf(q) === -1 : false; });
      list.scrollTop = 0; mark(vis().length ? 0 : -1); syncSb();
    }
    function open() {
      if (wrap.classList.contains('is-open')) return;
      csels.forEach(function (c) { c.close(); });
      render(); pop.hidden = false; wrap.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true');
      if (search) { search.value = ''; applyFilter(); setTimeout(function () { search.focus(); }, 0); }   // список с поиском — всегда сверху
      else { var sel = list.querySelector('.is-sel'); mark(sel ? Array.prototype.indexOf.call(list.children, sel) : 0); }
      syncSb();
    }
    function close() { if (!wrap.classList.contains('is-open')) return; pop.hidden = true; wrap.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); active = -1; }
    function pick(li) {
      if (!li) return;
      select.selectedIndex = +li.dataset.i; select.dispatchEvent(new Event('change', { bubbles: true })); render(); close(); btn.focus();
    }
    btn.addEventListener('click', function () { wrap.classList.contains('is-open') ? close() : open(); });
    btn.addEventListener('keydown', function (e) {
      var isOpen = wrap.classList.contains('is-open');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen) open(); else if (!search) { var n = vis().length; mark((active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n); } }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!isOpen) open(); else if (active >= 0) pick(vis()[active]); }
      else if (e.key === 'Escape' || e.key === 'Tab') { close(); }
    });
    if (search) {
      search.addEventListener('input', applyFilter);
      search.addEventListener('keydown', function (e) {
        var v = vis();
        if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(active + 1, v.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(active - 1, 0)); }
        else if (e.key === 'Enter') { e.preventDefault(); pick(v[active]); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); btn.focus(); }
      });
    }
    list.addEventListener('click', function (e) { var li = e.target.closest('.csel-opt'); if (li) pick(li); });
    list.addEventListener('mousemove', function (e) { var li = e.target.closest('.csel-opt'); if (li && !li.hidden) mark(vis().indexOf(li)); });
    render();
    csels.push({ wrap: wrap, render: render, close: close, refill: searchable ? function () { fillCountrySelect(select); render(); } : null });
  });
  /* автоформат номера по маске выбранной страны (как на БСО main.js formatPhoneDigits) */
  document.querySelectorAll('.lead-form__phone').forEach(function (row) {
    var cc = row.querySelector('select'), tel = row.querySelector('input[type="tel"]'); if (!cc || !tel) return;
    function fmt(digits, pattern) {
      if (!pattern) return digits;
      var out = [], i = 0;
      pattern.split('-').map(Number).forEach(function (g) { if (i < digits.length) { out.push(digits.slice(i, i + g)); i += g; } });
      if (i < digits.length) out.push(digits.slice(i));
      return out.filter(Boolean).join(' ');
    }
    function reformat() { var o = cc.selectedOptions[0]; tel.value = fmt(tel.value.replace(/\D+/g, ''), o && o.getAttribute('data-format')); }
    tel.addEventListener('input', reformat); cc.addEventListener('change', reformat);
  });

  /* форма заявки: проверка полей, затем отправка в @leadunit_bot через unitdeveloper.com/wp-json/unit/v1/space-lead
     (токен бота лежит на сервере). Имя обязательно, из телефона и email хватит одного; ошибка под полем, фокус на первое неверное */
  var leadForm = document.getElementById('leadForm');
  if (leadForm) {
    var fName = document.getElementById('f-name'), fPhone = document.getElementById('f-phone'), fEmail = document.getElementById('f-email');
    var tried = false;
    function setErr(input, key) {
      var field = input.closest('.field'), id = input.id + '-err', p = document.getElementById(id);
      if (!key) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); if (p) p.remove(); return; }
      if (!p) { p = document.createElement('p'); p.id = id; p.className = 'field__err'; p.setAttribute('aria-live', 'polite'); field.appendChild(p); }
      p.setAttribute('data-i18n', key); p.innerHTML = D()[key] || '';
      input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id);
    }
    function check() {
      var name = fName.value.trim(), digits = fPhone.value.replace(/\D+/g, ''), mail = fEmail.value.trim(), bad = [];
      var eName = name.length < 2 ? 'form.err_name' : '';
      var ePhone = digits && digits.length < 6 ? 'form.err_phone' : '';
      var eMail = mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) ? 'form.err_email' : '';
      if (!digits && !mail) ePhone = 'form.err_contact';
      setErr(fName, eName); setErr(fPhone, ePhone); setErr(fEmail, eMail);
      if (eName) bad.push(fName); if (ePhone) bad.push(fPhone); if (eMail) bad.push(fEmail);
      return bad;
    }
    var LEAD_URL = 'https://unitdeveloper.com/wp-json/unit/v1/space-lead', sending = false;
    var lfBtn = leadForm.querySelector('[type="submit"]');
    function lfFail() {
      sending = false; lfBtn.disabled = false; lfBtn.removeAttribute('aria-busy'); lfBtn.textContent = D()['form.submit'] || lfBtn.textContent;
      var p = document.getElementById('lf-fail');
      if (!p) { p = document.createElement('p'); p.id = 'lf-fail'; p.className = 'field__err'; p.setAttribute('aria-live', 'polite'); lfBtn.insertAdjacentElement('afterend', p); }
      p.setAttribute('data-i18n', 'form.fail'); p.innerHTML = D()['form.fail'] || '';
    }
    leadForm.addEventListener('submit', function (e) {
      e.preventDefault(); tried = true;
      var bad = check(); if (bad.length) { bad[0].focus(); return; }
      if (sending) return; sending = true;
      var cc = document.getElementById('f-cc'), goal = document.getElementById('f-goal'), budget = document.getElementById('f-budget'), hp = leadForm.querySelector('[name="website"]');
      var fd = new FormData(), ph = fPhone.value.trim();
      fd.append('name', fName.value.trim());
      fd.append('phone', ph.replace(/\D+/g, '') ? '+' + (cc ? cc.value : '') + ' ' + ph : '');
      fd.append('email', fEmail.value.trim());
      fd.append('goal', goal ? goal.options[goal.selectedIndex].text : '');
      fd.append('budget', budget ? budget.value.trim() : '');
      fd.append('page', (location.pathname + (window.__uscPick ? ' · ' + window.__uscPick : '')).slice(0, 200));
      fd.append('lang', document.documentElement.lang || 'ru');
      fd.append('website', hp ? hp.value : '');
      lfBtn.disabled = true; lfBtn.setAttribute('aria-busy', 'true'); lfBtn.textContent = D()['form.sending'] || '…';
      var old = document.getElementById('lf-fail'); if (old) old.remove();
      fetch(LEAD_URL, { method: 'POST', body: fd })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j || !j.ok) throw new Error('lead ' + r.status); }); })
        .then(function () {
          leadForm.classList.add('lead-form--done');
          leadForm.innerHTML = '<h3 class="t-h3" data-i18n="form.done_t"></h3><p data-i18n="form.done_p"></p>';
          leadForm.querySelector('h3').innerHTML = D()['form.done_t']; leadForm.querySelector('p').innerHTML = D()['form.done_p'];
        })
        .catch(lfFail);
    });
    /* до первой попытки не ругаемся; после — ошибка снимается сразу, как только поле исправлено */
    [fName, fPhone, fEmail].forEach(function (el) { el.addEventListener('input', function () { if (tried) check(); }); });
  }
  if (csels.length) {
    document.addEventListener('click', function (e) { csels.forEach(function (c) { if (!c.wrap.contains(e.target)) c.close(); }); });
    var prevCsel = window.__uscRerender;
    window.__uscRerender = function (lang) { if (prevCsel) prevCsel(lang); csels.forEach(function (c) { if (c.refill) c.refill(); else c.render(); }); };
  }

  /* живая строка футера: время на Бали (WITA) + температура (Open-Meteo, без ключа; если фетч не прошёл — прячем только температуру) */
  var baliTime = document.getElementById('baliTime');
  if (baliTime) {
    var tf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit' });
    var syncBali = function () { baliTime.textContent = tf.format(new Date()); };
    syncBali(); setInterval(syncBali, 30000);
  }
  var baliTemp = document.getElementById('baliTemp'), baliWrap = document.getElementById('baliWeatherWrap');
  if (baliTemp && baliWrap) {
    baliWrap.hidden = true;
    fetch('https://api.open-meteo.com/v1/forecast?latitude=-8.57&longitude=115.08&current=temperature_2m&timezone=Asia%2FMakassar')
      .then(function (r) { if (!r.ok) throw new Error('weather ' + r.status); return r.json(); })
      .then(function (d) { var t = d && d.current && d.current.temperature_2m; if (typeof t !== 'number') throw new Error('no temp'); var n = Math.round(t); baliTemp.textContent = (n >= 0 ? '+' : '') + n + '°C'; baliWrap.hidden = false; })
      .catch(function () { baliWrap.hidden = true; });
  }

  /* хиро: фоновое видео; при «меньше движения» стоит на постере */
  var heroVideo = document.querySelector('.hero__video');
  if (heroVideo && matchMedia('(prefers-reduced-motion: reduce)').matches) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
  /* iPhone в режиме энергосбережения и встроенные браузеры не дают автозапуск: запускаем с первым касанием */
  else if (heroVideo) {
    var heroKick = function () { if (!heroVideo.paused) return; var pr = heroVideo.play(); if (pr && pr.catch) pr.catch(function () { }); };
    heroVideo.addEventListener('canplay', heroKick, { once: true });
    ['touchend', 'click', 'keydown'].forEach(function (ev) { window.addEventListener(ev, heroKick, { passive: true, once: true }); });
  }

  /* фото-полосы: кроссфейд с подписью на кадр, авто 5 с, стрелки, пауза при наведении */
  document.querySelectorAll('.photo-band[data-band]').forEach(function (band) {
    var bs = band.querySelectorAll('.photo-band__slide'), bi = 0, timer;
    if (bs.length < 2) return;
    var setDot = dots(band.querySelector('.dots'), bs.length); setDot(0);
    /* все кадры грузим заранее, когда полоса рядом, и не показываем незагруженный */
    function ready(s) { var im = s.querySelector('img'); return !im || (im.complete && im.naturalWidth > 0); }
    function wake() { band.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; }); }
    if ('IntersectionObserver' in window) { var bio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { wake(); bio.disconnect(); } }, { rootMargin: '800px 0px' }); bio.observe(band); } else wake();
    function show(i) { bs[bi].classList.remove('is-in'); bi = (i + bs.length) % bs.length; bs[bi].classList.add('is-in'); setDot(bi); }
    band.querySelectorAll('.ugal__arrow').forEach(function (a) {
      a.addEventListener('click', function (e) { e.stopPropagation(); show(bi + (a.classList.contains('ugal__arrow--prev') ? -1 : 1)); arm(); });
    });
    function arm() { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(function () { if (ready(bs[(bi + 1) % bs.length])) show(bi + 1); }, 2500); }
    band.addEventListener('mouseenter', function () { clearInterval(timer); }); band.addEventListener('mouseleave', arm);
    var bp0 = null, bSwiped = false;
    band.addEventListener('pointerdown', function (e) { bp0 = e.target.closest('.ugal__arrow') ? null : { x: e.clientX, y: e.clientY }; });
    band.addEventListener('pointerup', function (e) {
      if (!bp0) return;
      var dx = e.clientX - bp0.x, dy = e.clientY - bp0.y; bp0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { bSwiped = true; show(bi + (dx < 0 ? 1 : -1)); arm(); }
    });
    band.addEventListener('click', function (e) {
      if (bSwiped) { bSwiped = false; return; }
      if (e.target.closest('.ugal__arrow')) return;
      var r = band.getBoundingClientRect();
      show(bi + (e.clientX - r.left < r.width / 2 ? -1 : 1)); arm();
    });
    arm();
  });

  /* мини-галерея в карточках «Форматы вилл»: 5 кадров формата, стрелки-эталон, точки, свайп;
     клик по кадру ведёт на страницу формата. Кадры создаются при первом показе карточки, соседний грузится заранее */
  document.querySelectorAll('.fmt-card__gal[data-mg], .fmt-card__gal[data-mg-list]').forEach(function (gal) {
    var u = (window.USC_UNITS || []).filter(function (x) { return x.slug === gal.getAttribute('data-mg'); })[0];
    var link = gal.querySelector('.fmt-card__media'), cover = link && link.querySelector('picture');
    var own = gal.getAttribute('data-mg-list');
    if ((!u && !own) || !cover) return;
    var src0 = (cover.querySelector('img').getAttribute('src').match(/([\w-]+)\.jpg$/) || [])[1];
    var list = [src0].concat((own ? own.split(',') : u.photos).filter(function (p) { return p !== src0; })).slice(0, 5), n = list.length, i = 0, pics = [cover];
    var alt = cover.querySelector('img').getAttribute('alt') || '', setDot = dots(gal.querySelector('.dots'), n); setDot(0);
    function pic(k) {
      if (pics[k]) return pics[k];
      var p = document.createElement('picture');
      p.innerHTML = '<source srcset="' + ASSETS + list[k] + '.webp" type="image/webp"><img src="' + ASSETS + list[k] + '.jpg" alt="" width="720" height="450" decoding="async">';
      p.querySelector('img').alt = alt;
      link.insertBefore(p, link.querySelector('.product-card__area'));
      return (pics[k] = p);
    }
    function show(k) {
      i = (k + n) % n;
      var p = pic(i); pic((i + 1) % n);
      requestAnimationFrame(function () { pics.forEach(function (q, m) { if (q && m) q.classList.toggle('is-in', m === i); }); });
      setDot(i);
    }
    gal.querySelectorAll('.ugal__arrow').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); show(i + (a.classList.contains('ugal__arrow--prev') ? -1 : 1)); });
    });
    var p0 = null, swiped = false;
    link.addEventListener('pointerdown', function (e) { p0 = { x: e.clientX, y: e.clientY }; });
    link.addEventListener('pointerup', function (e) {
      if (!p0) return; var dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; show(i + (dx < 0 ? 1 : -1)); }
    });
    link.addEventListener('click', function (e) { if (swiped) { swiped = false; e.preventDefault(); } });
    /* второй кадр — заранее, когда карточка подъезжает к экрану */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { pic(1); io.disconnect(); } }, { rootMargin: '200px' });
      io.observe(gal);
    } else pic(1);
  });

  /* «Показать ещё» под коллажем комплекса: докладывает скрытые тайлы в ту же сетку */
  /* Бенто-ритм 4×2 (крупный + широкий + мелкие), блоками по 2 ряда, раскрытые тайлы продолжают его — не сетка
     одинаковых квадратов. Схема каждого блока и место каждого фото подбираются по пропорциям фото
     (data-ar) и реальным размерам плиток на текущей ширине: вертикальные — в высокие плитки, панорамы — в широкие,
     чтобы кадр не резался до непонятного. Только десктоп: на ≤800 коллаж — лента-слайдер. */
  var UNITS = {                                  // [сдвиг колонки, ширина, ряд, высота, тип]
    T:   { w: 1, s: [[0,1,0,2,'T']] },
    SS:  { w: 1, s: [[0,1,0,1,'S'],[0,1,1,1,'S']] },
    B:   { w: 2, s: [[0,2,0,2,'B']] },
    WW:  { w: 2, s: [[0,2,0,1,'W'],[0,2,1,1,'W']] },
    WSS: { w: 2, s: [[0,2,0,1,'W'],[0,1,1,1,'S'],[1,1,1,1,'S']] },
    SSW: { w: 2, s: [[0,1,0,1,'S'],[1,1,0,1,'S'],[0,2,1,1,'W']] }
  };
  var COMBOS = (function () {                    // все раскладки блока 4 колонки × 2 ряда
    var out = [];
    (function rec(seq, cols) {
      if (cols === 4) { out.push(seq); return; }
      Object.keys(UNITS).forEach(function (u) { if (cols + UNITS[u].w <= 4) rec(seq.concat(u), cols + UNITS[u].w); });
    })([], 0);
    return out.map(function (seq) {
      var slots = [], col = 1;
      seq.forEach(function (u) { UNITS[u].s.forEach(function (s) { slots.push([col + s[0], s[1], s[2], s[3], s[4]]); }); col += UNITS[u].w; });
      return { key: seq.join('+'), slots: slots, kinds: slots.reduce(function (a, s) { if (a.indexOf(s[4]) < 0) a.push(s[4]); return a; }, []).length };
    });
  })();
  // высота ряда = доля ширины колонки, чтобы форма плиток не зависела от ширины экрана
  // (раньше clamp по vw: на 820 плитки вытягивались, на 1680+ сплющивались)
  var ROW_K = 1;
  function tileAr(g) {
    var gap = parseFloat(getComputedStyle(g).columnGap) || 0;
    // коллаж в скрытом табе имеет ширину 0 — берём ширину видимого соседа (контейнер у всех один)
    var w = g.clientWidth || Math.max.apply(null, galleries.map(function (x) { return x.clientWidth; }));
    var c = (w - 3 * gap) / 4, r = Math.round(c * ROW_K);
    g.style.gridAutoRows = r + 'px';
    return { T: c / (2 * r + gap), S: c / r, W: (2 * c + gap) / r, B: (2 * c + gap) / (2 * r + gap) };
  }
  function figAr(f) {
    var a = parseFloat(f.getAttribute('data-ar')), img = f.querySelector('img');
    if (!a && img && img.naturalWidth) a = img.naturalWidth / img.naturalHeight;
    return a || 1.5;
  }
  // сортированное сопоставление пропорций (оптимально для 1D): доля кадра, которая остаётся видна
  function fitBlock(combo, ars, AR) {
    var sl = combo.slots.map(function (s, i) { return { i: i, a: AR[s[4]] }; }).sort(function (x, y) { return x.a - y.a; });
    var ph = ars.map(function (a, i) { return { i: i, a: a }; }).sort(function (x, y) { return x.a - y.a; });
    var map = [], vis = [];
    sl.forEach(function (s, k) { map[s.i] = ph[k].i; vis.push(Math.min(s.a, ph[k].a) / Math.max(s.a, ph[k].a)); });
    var min = Math.min.apply(null, vis), mean = vis.reduce(function (a, v) { return a + v; }, 0) / vis.length;
    return { map: map, score: min * 0.6 + mean * 0.4 };
  }
  // коллаж в узкой колонке: ряды из 6 долей, сразу видно два ряда, остальное по кнопке
  function layoutCx(g) {
    var figs = [].slice.call(g.children).filter(function (f) { return f.tagName === 'FIGURE'; });
    figs.forEach(function (f) { f.style.gridColumn = ''; f.style.order = ''; f.classList.remove('tile-more'); });
    var btn = g.parentNode.querySelector('.gal-more');
    if (window.innerWidth <= 800) { if (btn) btn.hidden = false; g.style.gridAutoRows = ''; return; }
    var q = figs.map(function (f) { return { f: f, a: figAr(f) }; }), rows = [], flip = false;
    // мало фото: кнопка не нужна, широкие кадры на всю колонку
    // на широком экране обычные ряды режут кадр меньше, там это правило не нужно
    var few = figs.length <= 4 && window.innerWidth < 1600;
    if (few) {
      var pp = q.filter(function (x) { return x.a < 1; });
      q.filter(function (x) { return x.a >= 1; }).forEach(function (x) { rows.push([[x, 6]]); });
      if (pp.length) rows.push(pp.map(function (x) { return [x, 6 / pp.length]; }));
      q = [];
    }
    function take(test) { for (var k = 0; k < q.length; k++) if (test(q[k])) return q.splice(k, 1)[0]; return null; }
    var isP = function (x) { return x.a < 1; }, isL = function (x) { return x.a >= 1 && x.a < 2; };
    while (q.length) {
      var h = q.shift(), row;
      if (h.a >= 2) row = [[h, 6]];
      else if (isL(h)) {
        var p = take(isP);
        if (p) { row = flip ? [[p, 2], [h, 4]] : [[h, 4], [p, 2]]; flip = !flip; }
        else { var l = take(isL); row = l ? [[h, 3], [l, 3]] : [[h, 6]]; }
      } else {
        var w = take(isL);
        if (w) { row = flip ? [[h, 2], [w, 4]] : [[w, 4], [h, 2]]; flip = !flip; }
        else { var a = take(isP), b = a ? take(isP) : null; row = b ? [[h, 2], [a, 2], [b, 2]] : (a ? [[h, 3], [a, 3]] : [[h, 3]]); }
      }
      rows.push(row);
    }
    var ord = 0;
    rows.forEach(function (row, r) {
      row.forEach(function (c) {
        c[0].f.style.gridColumn = 'span ' + c[1];
        c[0].f.style.order = ord++;
        if (r > 1 && !few) c[0].f.classList.add('tile-more');
      });
    });
    if (btn) btn.hidden = few || rows.length <= 2;
    g.setAttribute('data-rows', few ? rows.length : Math.min(rows.length, 2));
    cxFit(g.parentNode.parentNode);
  }
  // видимая часть коллажа по высоте равна левой колонке: верх и низ колонок на одних линиях
  function cxFit(p) {
    var s = p.querySelector('.cx-side'), g = p.querySelector('.complex__gallery'), btn = p.querySelector('.gal-more');
    if (!s || !g) return;
    if (window.innerWidth <= 1100) { g.style.gridAutoRows = ''; return; }
    var hh = s.offsetHeight;
    if (!hh) return;
    var gap = parseFloat(getComputedStyle(g).rowGap) || 0, n = +g.getAttribute('data-rows') || 2;
    if (btn && !btn.hidden) hh -= btn.offsetHeight + (parseFloat(getComputedStyle(btn).marginTop) || 0);
    g.style.gridAutoRows = Math.max(120, (hh - gap * (n - 1)) / n) + 'px';
  }
  function layoutGallery(g) {
    if (g.parentNode.classList.contains('cx-gal')) { layoutCx(g); return; }
    var figs = [].slice.call(g.children).filter(function (f) { return f.tagName === 'FIGURE' && !f.classList.contains('cxb-dup'); });
    if (window.innerWidth <= 800) { figs.forEach(function (f) { f.style.gridColumn = f.style.gridRow = ''; }); g.style.gridAutoRows = ''; return; }
    var AR = tileAr(g), first = figs.filter(function (f) { return !f.classList.contains('tile-more'); }).length;
    var i = 0, row = 1, prev = '';
    function bestFor(part) {
      var ars = part.map(figAr), k = part.length, best = null;
      COMBOS.forEach(function (c) {
        if (c.slots.length !== k || c.kinds < (k > 4 ? 3 : 2)) return;
        var fit = fitBlock(c, ars, AR), sc = fit.score - (c.key === prev ? 0.05 : 0);
        if (!best || sc > best.sc) best = { c: c, fit: fit, sc: sc };
      });
      return best;
    }
    while (i < figs.length) {
      // первый блок — видимые без «Показать все фото»; дальше блок берёт 3–6 фото, как лучше ложатся
      // (хвост в 1–2 фото не оставляем)
      var left = figs.length - i, pick = null;
      (i === 0 ? [first] : [6, 5, 4, 3]).forEach(function (k) {
        if (k > left || (i > 0 && left - k > 0 && left - k < 3)) return;
        var b = bestFor(figs.slice(i, i + k));
        if (b && (!pick || b.sc + 0.015 * k > pick.b.sc + 0.015 * pick.k)) pick = { k: k, b: b };
      });
      if (!pick && left <= 2) pick = { k: left, b: bestFor(figs.slice(i)) };
      if (!pick || !pick.b) break;
      var part = figs.slice(i, i + pick.k);
      pick.b.c.slots.forEach(function (s, si) {
        var f = part[pick.b.fit.map[si]];
        f.style.gridColumn = s[0] + ' / span ' + s[1];
        f.style.gridRow = (row + s[2]) + ' / span ' + s[3];
      });
      prev = pick.b.c.key; i += pick.k; row += 2;
    }
  }
  var galleries = [].slice.call(document.querySelectorAll('.complex__gallery'));
  galleries.forEach(layoutGallery);
  var galT;
  onWidth(function () { clearTimeout(galT); galT = setTimeout(function () { galleries.forEach(layoutGallery); }, 150); });
  // полоса под мобильной лентой: сколько пролистано
  galleries.forEach(function (g) {
    var bar = document.createElement('div'), th = document.createElement('i'), raf = 0;
    bar.className = 'gal-bar'; bar.setAttribute('aria-hidden', 'true'); bar.appendChild(th); g.parentNode.insertBefore(bar, g.nextSibling);
    function upd() {
      raf = 0;
      var sw = g.scrollWidth, cw = g.clientWidth, bw = bar.clientWidth;
      if (!bw) return;
      bar.style.visibility = sw > cw + 1 ? '' : 'hidden';
      var w = Math.max(48, bw * cw / sw), p = sw > cw ? g.scrollLeft / (sw - cw) : 0;
      th.style.width = w + 'px'; th.style.transform = 'translateX(' + (bw - w) * Math.min(1, Math.max(0, p)) + 'px)';
    }
    g.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    onWidth(upd); upd();
  });
  document.querySelectorAll('.gal-more').forEach(function (btn) {
    var gallery = btn.closest('.cx-gal, .container').querySelector('.complex__gallery');
    if (!gallery) return;
    /* «Показать все фото» ↔ «Свернуть фото». data-i18n меняем вместе с текстом, чтобы смена языка не сбрасывала подпись */
    btn.addEventListener('click', function () {
      var open = gallery.classList.toggle('is-expanded'), k = open ? 'cx.less' : 'cx.more';
      var dict = (window.I18N && window.I18N[window.__uscLang || document.documentElement.lang]) || {};
      btn.setAttribute('data-i18n', k); if (dict[k]) btn.textContent = dict[k];
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      /* после сворачивания начало коллажа могло уехать выше экрана — возвращаем его под шапку и табы */
      if (!open) { var hdr = document.getElementById('header'), nav = document.querySelector('.complex-nav');
        var off = (hdr ? hdr.offsetHeight : 0) + (nav ? nav.offsetHeight : 0) + 16, top = gallery.getBoundingClientRect().top;
        if (top < off) window.scrollBy(0, top - off); }
    });
  });

  /* комплексы: табы, в панели коллаж и текст */
  var cxbSec = document.getElementById('complexes');
  if (cxbSec) {
    var cxbNav = cxbSec.querySelector('.complex-nav'), cxbTabs = [].slice.call(cxbNav.querySelectorAll('button[data-cxb]'));
    var cxbPanels = cxbTabs.map(function (t) { return document.getElementById(t.getAttribute('data-cxb')); }), cxbCur = 0, cxbNear = false;
    cxbTabs.forEach(function (t, k) { if (t.getAttribute('aria-selected') === 'true') cxbCur = k; });
    // в ленте на телефоне кадры должны быть готовы до свайпа, но грузим их только у открытого таба и рядом с блоком
    function cxbEager() {
      if (!cxbNear || window.innerWidth > 800) return;
      cxbPanels[cxbCur].querySelectorAll('.complex__gallery img').forEach(function (im) { im.loading = 'eager'; });
    }
    if ('IntersectionObserver' in window) {
      var cxbIo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { cxbNear = true; cxbEager(); cxbIo.disconnect(); } }, { rootMargin: '600px 0px' });
      cxbIo.observe(cxbSec);
    } else { cxbNear = true; cxbEager(); }
    function cxbGo(i, byUser, focus) {
      i = (i + cxbTabs.length) % cxbTabs.length; cxbCur = i;
      cxbPanels.forEach(function (p, k) { p.hidden = k !== i; });
      cxbTabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      if (byUser) cxbNav.classList.add('is-touched');
      if (focus) cxbTabs[i].focus();
      cxbEager();
      cxSticky();
      // полоса мобильной ленты считается по видимой панели
      var g = cxbPanels[i].querySelector('.complex__gallery'); if (g) g.dispatchEvent(new Event('scroll'));
      // панели разной высоты: если начало панели ушло под табы, возвращаем его
      // без анимации: контент уже сменился, плавная прокрутка выглядит как прыжок страницы
      var navB = (parseFloat(getComputedStyle(cxbNav).top) || 0) + cxbNav.offsetHeight, top = cxbPanels[i].getBoundingClientRect().top;
      if (byUser && top < navB) window.scrollTo({ top: window.scrollY + top - navB - 16, behavior: 'instant' });
    }
    cxbTabs.forEach(function (t, i) { t.addEventListener('click', function () { cxbGo(i, true); }); });
    cxbNav.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { cxbGo(cxbCur + 1, true, true); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { cxbGo(cxbCur - 1, true, true); e.preventDefault(); }
    });
    var cxbStuck = 0;
    function cxbCheck() {
      cxbStuck = 0;
      var top = parseFloat(getComputedStyle(cxbNav).top) || 0, r = cxbNav.getBoundingClientRect();
      cxbNav.classList.toggle('is-stuck', r.top <= top + 1 && cxbSec.getBoundingClientRect().bottom > r.bottom + 1);
    }
    window.addEventListener('scroll', function () { if (!cxbStuck) cxbStuck = requestAnimationFrame(cxbCheck); }, { passive: true });
    cxbPanels.forEach(function (panel) {
      var seen = {}, items = [];
      panel.querySelectorAll('figure img').forEach(function (im) { if (!seen[im.src]) { seen[im.src] = 1; items.push({ jpg: im.src, alt: im.alt }); } });
      panel.querySelectorAll('figure').forEach(function (fig) {
        fig.style.cursor = 'zoom-in';
        fig.tabIndex = 0;
        fig.setAttribute('role', 'button');
        function openFig() {
          if (!window.USC_LB) return;
          var src = fig.querySelector('img').src, start = items.findIndex(function (p) { return p.jpg === src; });
          window.USC_LB.open(items, start < 0 ? 0 : start);
        }
        fig.addEventListener('click', openFig);
        fig.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFig(); } });
      });
      var btn = panel.querySelector('.cxb__toggle'), rest = panel.querySelector('.cxb__rest');
      if (btn) btn.addEventListener('click', function () {
        var open = rest.classList.toggle('is-open'), k = open ? 'cx.less' : 'cx.more';
        var dict = (window.I18N && window.I18N[window.__uscLang || document.documentElement.lang]) || {};
        btn.setAttribute('data-i18n', k); if (dict[k]) btn.textContent = dict[k];
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    // левая колонка прилипает под табами; если выше экрана, прилипает нижним краем, чтобы кнопка была видна
    function cxSticky() {
      if (window.innerWidth <= 1100) return;
      var top = (parseFloat(getComputedStyle(cxbNav).top) || 0) + cxbNav.offsetHeight + 16;
      cxbPanels.forEach(function (p) {
        var s = p.querySelector('.cx-side');
        if (s && !p.hidden) { s.style.top = Math.min(top, window.innerHeight - s.offsetHeight - 16) + 'px'; cxFit(p); }
      });
    }
    if (window.ResizeObserver) { var cxRO = new ResizeObserver(cxSticky); cxbPanels.forEach(function (p) { var s = p.querySelector('.cx-side'); if (s) cxRO.observe(s); }); }
    window.addEventListener('resize', cxSticky);
    window.addEventListener('load', cxSticky);
    cxSticky();
    // ссылка #cx-u2 открывает свой таб и ставит панель под шапку и табы
    function cxbFromHash() {
      var m = /^#cx-u([1-3])$/.exec(location.hash);
      if (!m) return;
      var i = +m[1] - 1;
      cxbGo(i);
      var top = parseFloat(getComputedStyle(cxbNav).top) || 0;
      window.scrollTo(0, window.scrollY + cxbPanels[i].getBoundingClientRect().top - top - cxbNav.offsetHeight - 16);
    }
    window.addEventListener('hashchange', cxbFromHash);
    // повторный клик по той же ссылке хеш не меняет, а панель могла быть уже закрыта
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#cx-u"]'); if (!a || a.getAttribute('href') !== location.hash) return;
      e.preventDefault(); cxbFromHash();
    });
    // блоки выше ещё меняют высоту после загрузки, поэтому при заходе по ссылке уточняем позицию
    window.addEventListener('load', function () { cxbFromHash(); setTimeout(cxbFromHash, 600); });
    cxbFromHash();
  }

  /* FAQ-аккордеон (как на БСО): один открыт, остальные закрываются */
  var faqList = document.getElementById('faqList');
  if (faqList) faqList.addEventListener('click', function (e) {
    var btn = e.target.closest('.faq-q'); if (!btn) return;
    var item = btn.parentElement, open = item.classList.contains('is-open');
    faqList.querySelectorAll('.faq-item.is-open').forEach(function (it) { it.classList.remove('is-open'); it.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); });
    if (!open) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
  });

  /* email в кругляшах: mailto может ничего не открыть — копируем адрес и показываем подсказку */
  document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var mail = a.getAttribute('href').replace('mailto:', '');
      function tipShow(ok) {
        var tip = document.createElement('span'); tip.className = 'copied';
        tip.textContent = ok ? mail + ': ' + ((window.I18N[window.uscLang()] || {})['ui.copied'] || 'copied') : mail;
        document.body.appendChild(tip); setTimeout(function () { tip.classList.add('in'); }, 10); setTimeout(function () { tip.remove(); }, 2600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(function () { tipShow(true); }, function () { tipShow(false); });
      else tipShow(false);
    });
  });

  /* калькулятор: цена из таблицы, ставка, загрузка и комиссия заданы форматом; посетитель выбирает только формат */
  function initCalc(S) {
    function money(n) {
      if (window.__uscCcy === 'idr') return 'Rp' + window.__uscFmtIdrNum(n * window.__uscFx);
      return window.uscUsd(n, window.uscLang());
    }
    var el = function (id) { return document.getElementById(id + S); };
    var priceEl = el('c-price'), rateEl = el('c-rate'), occEl = el('c-occ'), mgmtEl = el('c-mgmt');
    function calc() {
      var price = +priceEl.dataset.usd || 0, rate = +rateEl.dataset.usd || 0, occ = +occEl.dataset.v || 0, mgmt = +mgmtEl.dataset.v || 0;
      var gross = rate * 365 * occ / 100, net = gross * (1 - mgmt / 100);
      priceEl.textContent = money(price);
      rateEl.textContent = money(rate);
      occEl.textContent = occ + '%';
      mgmtEl.textContent = mgmt + '%';
      el('o-gross').textContent = money(gross);
      el('o-net').textContent = money(net);
      var roi = (net / price * 100).toFixed(1);
      el('o-roi').textContent = price ? window.uscDec(window.uscLang(), roi) + '%' : '—';
    }
    var prev = window.__uscCalcRefresh;
    window.__uscCalcRefresh = function () { if (prev) prev(); calc(); };
    calc();
    var pickerBtn = el('calcPickerBtn'), pickerPanel = el('calcPickerPanel');
    if (pickerBtn && pickerPanel) {
      pickerBtn.addEventListener('click', function () {
        var open = pickerPanel.hidden;
        pickerPanel.hidden = !open;
        pickerBtn.setAttribute('aria-expanded', String(open));
      });
      pickerPanel.querySelectorAll('.calc__pick-card').forEach(function (btn) {
        btn.addEventListener('click', function () {
          priceEl.dataset.usd = btn.getAttribute('data-price');
          rateEl.dataset.usd = btn.getAttribute('data-rate');
          occEl.dataset.v = btn.getAttribute('data-occ');
          mgmtEl.dataset.v = btn.getAttribute('data-mgmt');
          calc();
          pickerPanel.querySelectorAll('.calc__pick-card').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
          /* кнопка показывает выбранный формат; data-i18n меняем, чтобы смена языка не вернула старое имя */
          var cur = pickerBtn.querySelector('b'), src = btn.querySelector('b');
          if (cur && src) { cur.setAttribute('data-i18n', src.getAttribute('data-i18n')); cur.innerHTML = src.innerHTML; }
          pickerPanel.hidden = true;
          pickerBtn.setAttribute('aria-expanded', 'false');
        });
      });
      document.addEventListener('click', function (e) {
        if (!pickerPanel.hidden && !pickerBtn.parentNode.contains(e.target)) { pickerPanel.hidden = true; pickerBtn.setAttribute('aria-expanded', 'false'); }
      });
    }
  }
  if (document.getElementById('c-price')) initCalc('');
  /* липкая кнопка заявки ≤1000px 
     видна, когда хиро ушёл вверх, а форма и футер ещё не на экране; не спорит с баннером cookie */
  (function () {
    var btn = document.getElementById('mCta'), hero = document.querySelector('.hero'),
        lead = document.getElementById('lead'), foot = document.querySelector('.site-footer'),
        bar = document.getElementById('consentBar');
    if (!btn || !hero || !('IntersectionObserver' in window)) return;
    var seen = { hero: true, lead: false, foot: false };
    function sync() {
      var on = !seen.hero && !seen.lead && !seen.foot && !(bar && bar.classList.contains('in'));
      btn.classList.toggle('in', on);
      btn.setAttribute('aria-hidden', on ? 'false' : 'true');
      btn.tabIndex = on ? 0 : -1;
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[e.target === hero ? 'hero' : e.target === lead ? 'lead' : 'foot'] = e.isIntersecting; });
      sync();
    });
    [hero, lead, foot].forEach(function (el) { if (el) io.observe(el); });
    if (bar && 'MutationObserver' in window) new MutationObserver(sync).observe(bar, { attributes: true, attributeFilter: ['class'] });
  })();

  /* карта локации: OpenFreeMap + MapLibre, грузится у экрана (чистая карта, одна точка) */
  (function () {
    var box = document.getElementById('locMap');
    if (!box || !('IntersectionObserver' in window)) return;
    var LIB = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.';
    var HIDE = /label_village|label_town|label_city|label_state|poi|building|housenumber|aeroway|airport|railway|boundary|shield|label_other|highway_path|highway-name-(path|minor)|waterway_line_label|park|landcover|landuse/;
    // старая картинка-заглушка только если живая карта не поднялась
    function fail() { box.classList.add('is-fallback'); }
    function start() {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = LIB + 'css'; document.head.appendChild(css);
      var js = document.createElement('script'); js.src = LIB + 'js'; js.onload = build; js.onerror = fail; document.head.appendChild(js);
      setTimeout(function () { if (!box.classList.contains('is-live')) fail(); }, 8000);
    }
    /* точки из чипов расстояний + Nuanu; координаты из OSM: пляж Nyanyi — на кромке океана из тайлов карты,
       Tanah Lot — по привязке locmap.svg, Nuanu — центр контура way 1349928560, Canggu — точка района в Nominatim. side — куда смотрит подпись */
    var POI = [
      { k: 'loc.m_nuanu', ll: [115.097499, -8.628463], side: 'l' },
      { k: 'loc.m_beach', ll: [115.097159, -8.632821], side: 'l' },
      { k: 'loc.m_tanah', ll: [115.086886, -8.621204], side: 'l' },
      { k: 'loc.m_canggu', ll: [115.143605, -8.639903], side: 'r', far: true, up: true }
    ];
    var ROUTE = [[115.1062272,-8.6196073],[115.10619,-8.61981],[115.10605,-8.620102],[115.106007,-8.62024],[115.105938,-8.620553],[115.105745,-8.622202],[115.10568,-8.622356],[115.105557,-8.622733],[115.105439,-8.6233],[115.105396,-8.623433],[115.105358,-8.623533],[115.105289,-8.623661],[115.104881,-8.624334],[115.104581,-8.624695],[115.104462,-8.62487],[115.104114,-8.625517],[115.10399,-8.625729],[115.103883,-8.625946],[115.103819,-8.626175],[115.103808,-8.62644],[115.103808,-8.626583],[115.103781,-8.626906],[115.10376,-8.627007],[115.103733,-8.627092],[115.103556,-8.627469],[115.103432,-8.627596],[115.103186,-8.627734],[115.103014,-8.627808],[115.102901,-8.627877],[115.102665,-8.628079],[115.102392,-8.628296],[115.102193,-8.628445],[115.101813,-8.628811],[115.101684,-8.628964],[115.101544,-8.629166],[115.101276,-8.629585],[115.100809,-8.630635],[115.100675,-8.630879],[115.09994,-8.630614],[115.099742,-8.630513],[115.099398,-8.630365],[115.099189,-8.630179],[115.099002,-8.630052],[115.09847,-8.629357],[115.098428,-8.629309],[115.098315,-8.629171],[115.09847,-8.628991],[115.098546,-8.628758],[115.098556,-8.628609],[115.098508,-8.628142],[115.098208,-8.627877],[115.0981,-8.627835],[115.097988,-8.627824],[115.097832,-8.627829],[115.09766,-8.627898],[115.097553,-8.627994],[115.097499,-8.628463]];
    /* фото для попапа чипа (4–5 фото места, источники в photos/CREDITS-places.md): Nuanu — с nuanu.com (партнёры),
       остальные только без АП. Пусто — чип без попапа */
    var PLACES = {
      pin: ['u1-11', 'u3-01', 'u2-2bd-14', 'u1-15', 'u2-villa-13'],
      'loc.m_nuanu': ['place-nuanu-1', 'place-nuanu-2', 'place-nuanu-3', 'place-nuanu-4', 'place-nuanu-5'],
      'loc.m_beach': ['place-band2-sunset', 'place-band2-nuanu'],
      'loc.m_tanah': ['place-tanah-1', 'place-tanah-2', 'place-tanah-3', 'place-tanah-4', 'place-tanah-5'],
      'loc.m_canggu': ['place-canggu-1', 'place-canggu-2', 'place-canggu-3', 'place-canggu-4', 'place-canggu-5']
    };
    // на узкой карте подпись комплекса над точкой: сбоку ей не хватает места
    var tight = function () { return box.clientWidth < 400; };
    // дальний Canggu в кадр не берём, иначе ближние подписи слипаются: он чипом на краю, на телефоне его нет
    var showFar = function () { return window.innerWidth > 760; };
    function bounds() {
      var pts = POI.filter(function (p) { return !p.far; }), rt = ROUTE.map(function (c) { return c[1]; });
      var xs = pts.map(function (p) { return p.ll[0]; }).concat(+box.dataset.lng), ys = pts.map(function (p) { return p.ll[1]; }).concat(+box.dataset.lat, rt);
      return [[Math.min.apply(null, xs), Math.min.apply(null, ys)], [Math.max.apply(null, xs), Math.max.apply(null, ys)]];
    }
    function build() {
      if (!window.maplibregl) return;
      var ll = [parseFloat(box.dataset.lng), parseFloat(box.dataset.lat)];
      var live = document.createElement('div'); live.className = 'location-map__live'; live.setAttribute('aria-hidden', 'true');
      box.appendChild(live);
      var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
      var pad = tight() ? { top: 56, bottom: 24, left: 88, right: 70 } : { top: 24, bottom: 24, left: 120, right: 150 };
      var map = new maplibregl.Map({
        container: live, style: 'https://tiles.openfreemap.org/styles/positron',
        bounds: bounds(), fitBoundsOptions: { padding: pad },
        interactive: fine, scrollZoom: false, boxZoom: false, doubleClickZoom: false, keyboard: false,
        dragRotate: false, touchZoomRotate: false, touchPitch: false, pitchWithRotate: false,
        attributionControl: false, fadeDuration: 0
      });
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
      /* попап чипа: карточка поверх чипа, заголовок на месте текста чипа; edge 'l' — растёт вправо от левого края чипа,
         'r' — влево от правого. Наведение (мышь) или тап (палец); не вылезает за края карты */
      var openPop = null, pops = [], ARW = function (dir) { return '<button type="button" class="ugal__arrow ugal__arrow--' + dir + '" aria-label=""><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="' + (dir === 'prev' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6') + '" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'; };
      function popup(mk, lbl, ph, edge, up) {
        if (!ph || !ph.length) return;
        mk.classList.add('has-pop');
        var card = document.createElement('div'); card.className = 'map-pop map-pop--' + edge; card.setAttribute('aria-hidden', 'true');
        card.innerHTML = '<div class="map-pop__t"></div><div class="map-pop__gal"></div>';
        mk.appendChild(card);
        var gal = card.querySelector('.map-pop__gal'), k = 0, set = null, t = 0, self;
        function fill() {
          if (gal.children.length) return;
          gal.innerHTML = ph.map(function (n, x) { return '<picture' + (x ? '' : ' class="is-in"') + '><source srcset="' + ASSETS + n + '.webp" type="image/webp"><img src="' + ASSETS + n + '.jpg" alt="" width="800" height="600"></picture>'; }).join('') +
            (ph.length > 1 ? ARW('prev') + ARW('next') + '<span class="dots" aria-hidden="true"></span>' : '');
          set = dots(gal.querySelector('.dots'), ph.length); set(0);
          gal.addEventListener('click', function (e) {
            var b = e.target.closest('.ugal__arrow'); if (!b) return; e.stopPropagation();
            var pics = gal.querySelectorAll('picture'); pics[k].classList.remove('is-in');
            k = (k + (b.classList.contains('ugal__arrow--prev') ? -1 : 1) + pics.length) % pics.length; pics[k].classList.add('is-in'); set(k);
          });
        }
        /* карточка раскрывается из самого чипа: если в свою сторону не влезает в карту — растёт в другую (не сдвигаем,
           иначе стартовый кадр не совпадает с чипом и выходит рывок); сдвиг — только если не влезает никуда */
        function place() {
          var t2 = card.querySelector('.map-pop__t'), cs = getComputedStyle(lbl);
          t2.innerHTML = lbl.innerHTML; t2.style.padding = cs.padding;
          card.style.left = card.style.top = '0px';
          /* низкая карта: фото в карточке ниже, чтобы карточка осталась внутри карты с полем 8 */
          gal.style.aspectRatio = gal.style.height = '';
          var tall = card.offsetHeight - (live.clientHeight - 16);
          if (tall > 0) { var galH = gal.offsetHeight - tall; gal.style.aspectRatio = 'auto'; gal.style.height = galH + 'px'; }
          var W = card.offsetWidth, H = card.offsetHeight, lw = lbl.offsetWidth, lh = lbl.offsetHeight;
          var bx = live.getBoundingClientRect(), mr = mk.getBoundingClientRect(), gap = 8;
          var X = function (e) { return lbl.offsetLeft + (e === 'r' ? lw - W : 0); };
          var fits = function (e) { var ax = mr.left + X(e); return ax >= bx.left + gap && ax + W <= bx.right - gap; };
          var e = edge; if (!fits(e) && fits(e === 'l' ? 'r' : 'l')) e = e === 'l' ? 'r' : 'l';
          card.classList.toggle('map-pop--r', e === 'r'); card.classList.toggle('map-pop--l', e === 'l');
          // up (про Чангу): заголовок остаётся на месте чипа, галерея растёт вверх; не влезает — в другую сторону
          var Y = function (u) { return u ? lbl.offsetTop + lh - H : lbl.offsetTop; };
          var fitsY = function (u) { var ay = mr.top + Y(u); return ay >= bx.top + gap && ay + H <= bx.bottom - gap; };
          var u = !!up; if (!fitsY(u) && fitsY(!u)) u = !u;
          card.classList.toggle('map-pop--up', u);
          var x = X(e), y = Y(u);
          if (mr.left + x + W > bx.right - gap) x -= mr.left + x + W - (bx.right - gap);
          if (mr.left + x < bx.left + gap) x += bx.left + gap - (mr.left + x);
          if (mr.top + y + H > bx.bottom - gap) y -= mr.top + y + H - (bx.bottom - gap);
          if (mr.top + y < bx.top + gap) y += bx.top + gap - (mr.top + y);
          card.style.left = x + 'px'; card.style.top = y + 'px';
          // закрытое состояние = прямоугольник чипа внутри карточки
          var cx = lbl.offsetLeft - x, cy = lbl.offsetTop - y;
          card.style.setProperty('--cl', cx + 'px'); card.style.setProperty('--ct', cy + 'px');
          card.style.setProperty('--cr', (W - cx - lw) + 'px'); card.style.setProperty('--cb', (H - cy - lh) + 'px');
        }
        function open() {
          clearTimeout(t); if (openPop && openPop !== self) openPop.close(); if (mk.classList.contains('is-open')) return;
          fill(); place(); openPop = self;
          // стартовый кадр (размер чипа) отрисовывается до раскрытия — иначе браузер склеивает оба состояния и прыгает
          requestAnimationFrame(function () { requestAnimationFrame(function () { if (openPop === self) mk.classList.add('is-open'); }); });
        }
        function close() { clearTimeout(t); mk.classList.remove('is-open'); if (openPop === self) openPop = null; }
        self = { close: close }; pops.push(fill);
        ['mousedown', 'touchstart', 'pointerdown', 'wheel', 'dblclick'].forEach(function (ev) { card.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
        if (fine) {
          mk.addEventListener('mouseover', open);
          mk.addEventListener('mouseout', function (e) { if (!mk.contains(e.relatedTarget)) { clearTimeout(t); t = setTimeout(close, 180); } });
        } else {
          lbl.addEventListener('click', function (e) { e.stopPropagation(); if (mk.classList.contains('is-open')) close(); else open(); });
          card.addEventListener('click', function (e) { e.stopPropagation(); if (!e.target.closest('.ugal__arrow')) close(); });
        }
      }
      if (!fine) document.addEventListener('click', function () { if (openPop) openPop.close(); });
      map.on('load', function () {
        map.getStyle().layers.forEach(function (l) { if (HIDE.test(l.id)) map.setLayoutProperty(l.id, 'visibility', 'none'); });
        map.setPaintProperty('background', 'background-color', '#ECECEA');
        map.setPaintProperty('water', 'fill-color', '#D6E0EA');
        // дорога от комплекса до Nuanu, кратчайшая по карте, 2 минуты на машине
        map.addSource('route', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: ROUTE } } });
        map.addLayer({ id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 9 } });
        map.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#0433FF', 'line-width': 4 } });
        var pin = document.createElement('div'); pin.className = 'map-pin';
        pin.innerHTML = '<span class="map-pin__dot"></span><span class="map-pin__lbl"><i class="u5">UNIT.</i><i class="ul">&nbsp;SPACE CITY</i></span>';
        if (tight()) pin.classList.add('map-pin--top');
        new maplibregl.Marker({ element: pin, anchor: tight() ? 'bottom' : 'left', offset: tight() ? [0, 10] : [-10, 0] }).setLngLat(ll).addTo(map);
        popup(pin, pin.querySelector('.map-pin__lbl'), PLACES.pin, 'l');
        var poiEls = POI.filter(function (p) { return !p.far || showFar(); }).map(function (p) {
          var el = document.createElement('div'); el.className = 'map-poi map-poi--' + p.side;
          el.innerHTML = '<span class="map-poi__dot"></span><span class="map-poi__lbl"></span>';
          if (p.far) { el.classList.add('map-poi--edge'); live.appendChild(el); }
          else new maplibregl.Marker({ element: el, anchor: p.side === 'l' ? 'right' : 'left', offset: [p.side === 'l' ? 6 : -6, 0] }).setLngLat(p.ll).addTo(map);
          popup(el, el.querySelector('.map-poi__lbl'), PLACES[p.k], p.side === 'l' ? 'r' : 'l', p.up);
          return { el: el.querySelector('.map-poi__lbl'), k: p.k, far: p.far };
        });
        var poiText = function () { var d = D(); poiEls.forEach(function (x) { x.el.textContent = d[x.k] || ''; }); };
        poiText();
        var prevHook = window.__uscRerender;
        window.__uscRerender = function (lang) { if (prevHook) prevHook(lang); poiText(); if (openPop) openPop.close(); };
        /* подписи не должны уходить за края: поля считаем от реальной ширины подписей, карта уменьшает масштаб, воздух по краям 16 */
        var lr = live.getBoundingClientRect(), AIR = 16;
        var chips = [{ ll: ll, e: pin.querySelector('.map-pin__lbl') }].concat(poiEls.filter(function (x) { return !x.far; }).map(function (x) {
          return { ll: POI.filter(function (p) { return p.k === x.k; })[0].ll, e: x.el };
        })).map(function (c) {
          var r = c.e.getBoundingClientRect(), o = map.project(c.ll);
          return { ll: c.ll, l: r.left - lr.left - o.x, r: r.right - lr.left - o.x, w: r.width };
        }).filter(function (c) { return c.w; });
        for (var fit = 0; fit < 5; fit++) {
          var L = Infinity, R = -Infinity;
          chips.forEach(function (c) { var x = map.project(c.ll).x; L = Math.min(L, x + c.l); R = Math.max(R, x + c.r); });
          var ovL = Math.max(0, AIR - L), ovR = Math.max(0, R - (lr.width - AIR));
          if (ovL < 1 && ovR < 1) break;
          pad = { top: pad.top, bottom: pad.bottom, left: pad.left + ovL, right: pad.right + ovR };
          map.fitBounds(bounds(), { padding: pad, animate: false });
        }
        map.setMaxBounds(map.getBounds());
        var at = live.querySelector('.maplibregl-ctrl-attrib'); if (at) at.classList.remove('maplibregl-compact-show');
        var shown = function () { box.classList.add('is-live'); };
        map.once('idle', shown); setTimeout(shown, 2500);
        map.once('idle', function () { setTimeout(function () { pops.forEach(function (f) { f(); }); }, 800); });
      });
    }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '1500px 0px' });
    io.observe(box);
  })();
})();

/* email-ссылки: адрес ещё и копируется в буфер с подсказкой — на ПК без почтовой программы mailto ничего не делает */
(function () {
  var box = null, tm = 0;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]'); if (!a || !navigator.clipboard) return;
    var mail = a.getAttribute('href').slice(7).split('?')[0];
    navigator.clipboard.writeText(mail).then(function () {
      var lang = window.__uscLang || document.documentElement.lang || 'en', d = (window.I18N && window.I18N[lang]) || {};
      if (!box) { box = document.createElement('div'); box.className = 'toast'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
      box.textContent = (d['toast.copied'] || '{e}').replace('{e}', mail);
      box.offsetWidth; box.classList.add('in'); clearTimeout(tm); tm = setTimeout(function () { box.classList.remove('in'); }, 2600);
    }, function () {});
  });
})();

/* точки-лидеры тянутся до текста: перенесённое значение (text-align:right) ужимаем до ширины самой длинной
   строки — иначе между точками и короткой строкой оставалась пустота */
(function () {
  function fit() {
    [].forEach.call(document.querySelectorAll('.leaders > div > b'), function (b) {
      b.style.width = ''; b.style.textAlign = '';
      var r = document.createRange(); r.selectNodeContents(b);
      var rs = r.getClientRects(), l = Infinity, rt = -Infinity, tops = {};
      for (var i = 0; i < rs.length; i++) if (rs[i].width) { l = Math.min(l, rs[i].left); rt = Math.max(rt, rs[i].right); tops[Math.round(rs[i].top)] = 1; }
      // блок = ширина самой длинной строки, строки по правому краю: по левому смотрится плохо
      if (Object.keys(tops).length > 1) { b.style.width = Math.ceil(rt - l + 1) + 'px'; b.style.textAlign = 'right'; }
    });
  }
  var t; function later() { cancelAnimationFrame(t); t = requestAnimationFrame(fit); }
  window.__uscFit = later;
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  onWidth(later);
  var prev = window.__uscRerender; window.__uscRerender = function (lang) { if (prev) prev(lang); later(); };
})();

/* висячие короткие слова (RU и EN): слово до 3 букв и число приклеиваем неразрывным пробелом к следующему.
   Словарь при смене языка пишет innerHTML заново, поэтому проход повторяется последним хуком после перерисовки */
(function () {
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|CODE|PRE|NOSCRIPT|svg)$/;
  var RX = /(^|[\s\u00A0(«"„“])([A-Za-zА-Яа-яЁё]{1,3}|\d+) (?=\S)/g;
  function run(root) {
    /* на других языках неразрывные пробелы уже в переводе: правило «до 3 букв» там склеивает целые фразы */
    if (!/^(ru|en)$/.test(document.documentElement.lang)) return;
    var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      for (var p = n.parentNode; p && p !== document.body; p = p.parentNode) if (SKIP.test(p.nodeName) || p.isContentEditable) return NodeFilter.FILTER_REJECT;
      return / /.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } }), n;
    while ((n = w.nextNode())) {
      var v = n.nodeValue, s = v;
      for (var k = 0; k < 3; k++) { var s2 = s.replace(RX, '$1$2\u00A0'); if (s2 === s) break; s = s2; }
      if (s !== v) n.nodeValue = s;
    }
  }
  window.__uscNbsp = run;
  run(); if (window.__uscFit) window.__uscFit();
  var prev = window.__uscRerender; window.__uscRerender = function (lang) { if (prev) prev(lang); run(); if (window.__uscFit) window.__uscFit(); };
})();

/* карточки форматов: «Доступно: N вилл» чипом на фото + строки «Доступно» и «Этаж».
   Считается по свободным лотам таблицы того же формата (1+1 и 1+1 с бассейном — разные продукты); лотов нет — ничего не добавляем */
(function () {
  function run() {
    var lots = window.USC_LOTS, units = window.USC_UNITS; if (!lots || !units) return;
    var lang = window.__uscLang || (document.documentElement.lang || 'en').slice(0, 2), d = (window.I18N && window.I18N[lang]) || {};
    var pool = function (s) { return /-pool$/.test(s); };
    document.querySelectorAll('.fmt-card, .plb').forEach(function (c) {
      c.querySelectorAll('.js-av').forEach(function (e) { e.remove(); });
      var a = c.querySelector('a.fmt-card__media'), m = a && (a.getAttribute('href') || '').match(/([\w-]+)(?:\.html)?$/);
      var u = m && units.filter(function (x) { return x.slug === m[1]; })[0]; if (!u) return;
      var ls = lots.filter(function (l) { return l.fmt === u.fmt && pool(l.slug) === pool(u.slug); }); if (!ls.length) return;
      var n = window.__uscVillas(ls.length, lang), fl = window.__uscFloors(ls);
      a.insertAdjacentHTML('beforeend', '<span class="product-card__area product-card__area--n js-av">' + (d['avail.chip'] || '').replace('{n}', n) + '</span>');
      var rows = c.querySelector('.fmt-card__rows'); if (!rows) return;
      var row = function (k, v) { return '<div class="js-av"><span>' + (d[k] || '') + '</span><b class="tnum">' + v + '</b></div>'; };
      var html = row('avail.f_n', n) + (fl ? row('avail.f_fl', fl) : '');
      var where = rows.children[1]; if (where) where.insertAdjacentHTML('afterend', html); else rows.insertAdjacentHTML('beforeend', html);
    });
    if (window.__uscNbsp) window.__uscNbsp(document.querySelector('#plans') || document.body);
    if (window.__uscFit) window.__uscFit();
  }
  run();
  var prev = window.__uscRerender; window.__uscRerender = function (lang) { if (prev) prev(lang); run(); };
})();

/* быстрый выбор формата над лентой */
(function () {
  var nav = document.querySelector('.plb-nav'), g = document.querySelector('.plb-grid');
  if (!nav || !g) return;
  var btns = [].slice.call(nav.querySelectorAll('button')), raf = 0, lock = 0;
  // ссылки на формат из текста (Studio, 1BD…) ведут к блоку и листают ленту к своей карточке
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-fmt]'); if (!a) return;
    var b = btns[+a.getAttribute('data-fmt')]; if (b) setTimeout(function () { b.click(); }, 60);
  });
  function cards() { return [].slice.call(g.children); }
  function mark(i) { btns.forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); show(i); }
  // ряд вкладок шире экрана: активную держим в поле зрения, пока листается лента карточек
  function show(i) {
    var b = btns[i]; if (!b || nav.scrollWidth <= nav.clientWidth + 1) return;
    var p = parseFloat(getComputedStyle(nav).paddingLeft) || 0, l = b.offsetLeft - p, r = b.offsetLeft + b.offsetWidth + p - nav.clientWidth;
    if (nav.scrollLeft > l) nav.scrollTo({ left: l, behavior: 'smooth' }); else if (nav.scrollLeft < r) nav.scrollTo({ left: r, behavior: 'smooth' });
  }
  function pad() { return parseFloat(getComputedStyle(g).paddingLeft) || 0; }
  btns.forEach(function (b, i) {
    b.addEventListener('click', function () {
      var c = cards()[i]; if (!c) return;
      var x = c.getBoundingClientRect().left - g.getBoundingClientRect().left + g.scrollLeft - pad();
      mark(i); lock = Date.now() + 700;
      g.scrollTo({ left: x, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  });
  g.addEventListener('scroll', function () {
    if (raf || Date.now() < lock) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var left = g.getBoundingClientRect().left + pad(), best = 0, min = Infinity;
      cards().forEach(function (c, i) { var d = Math.abs(c.getBoundingClientRect().left - left); if (d < min) { min = d; best = i; } });
      mark(best);
    });
  }, { passive: true });
})();

/* полоса под мобильной лентой карточек: сколько пролистано. Наличие перерисовывается табами, поэтому следим и за содержимым */
(function () {
  [].slice.call(document.querySelectorAll('.m-strip')).forEach(function (g) {
    var bar = document.createElement('div'), th = document.createElement('i'), raf = 0;
    bar.className = 'm-bar'; bar.setAttribute('aria-hidden', 'true'); bar.appendChild(th); g.parentNode.insertBefore(bar, g.nextSibling);
    function upd() {
      raf = 0;
      var sw = g.scrollWidth, cw = g.clientWidth, bw = bar.clientWidth;
      if (!bw) return;
      bar.style.visibility = sw > cw + 1 ? '' : 'hidden';
      var w = Math.max(48, bw * cw / sw), p = sw > cw ? g.scrollLeft / (sw - cw) : 0;
      th.style.width = w + 'px'; th.style.transform = 'translateX(' + (bw - w) * Math.min(1, Math.max(0, p)) + 'px)';
    }
    var go = function () { if (!raf) raf = requestAnimationFrame(upd); };
    g.addEventListener('scroll', go, { passive: true });
    if ('MutationObserver' in window) new MutationObserver(function () { g.scrollLeft = 0; go(); }).observe(g, { childList: true });
    onWidth(upd); addEventListener('load', upd); upd();
  });
})();

/* слова через дефис не переносим по дефису: внутри слова ставим неразрывный дефис, в том числе после смены языка и перерисовки */
(function () {
  var RX = /([\p{L}\d])-(?=[\p{L}\d])/gu, SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE)$/;
  function fix(root) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) {
      if (n.nodeValue.indexOf('-') < 0 || !n.parentElement || SKIP.test(n.parentElement.tagName)) continue;
      var v = n.nodeValue.replace(RX, '$1\u2011'); if (v !== n.nodeValue) n.nodeValue = v;
    }
  }
  var queued = false;
  function run() { queued = false; fix(document.body); }
  run();
  new MutationObserver(function () { if (!queued) { queued = true; requestAnimationFrame(run); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
})();

/* остановки скролла на десктопе: скролл замер рядом с началом блока, доводим до него.
   У комплексов якорь такой, что табы прилипли сверху, а панель целиком под ними */
(function () {
  var RANGE = 72, WAIT = 180, TIME = 480, timer = 0, held = false, raf = 0;
  var head = function () { var h = document.querySelector('.site-header, header'); return h ? h.offsetHeight : 64; };
  function anchors() {
    var y = window.scrollY, hdr = head(), out = [];
    var add = function (el, gap) { if (!el) return; var r = el.getBoundingClientRect(); if (r.height) out.push(Math.round(r.top + y - gap)); };
    document.querySelectorAll('main .sect-head, main .ab-head, #complexes .cx-head').forEach(function (el) { add(el, hdr + 24); });
    document.querySelectorAll('main .photo-band').forEach(function (el) { add(el, hdr); });
    add(document.querySelector('#location .lx-half'), hdr + 16);
    var nav = document.querySelector('#complexes .complex-nav');
    if (nav) document.querySelectorAll('#complexes .cxb').forEach(function (el) { add(el, hdr + nav.offsetHeight + 16); });
    return out;
  }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  /* своя анимация: системный smooth на расстоянии до 72 px выглядит рывком */
  function glide(from, to) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo({ top: to, behavior: 'instant' }); return; }
    var t0 = performance.now();
    (function step(now) {
      var k = Math.min((now - t0) / TIME, 1), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
      raf = k < 1 ? requestAnimationFrame(step) : 0;
    })(t0);
  }
  function settle() {
    if (raf || held || window.innerWidth <= 1000 || document.body.classList.contains('menu-open')) return;
    var y = window.scrollY, best = null;
    anchors().forEach(function (a) { var d = Math.abs(a - y); if (d >= 2 && d <= RANGE && (best === null || d < Math.abs(best - y))) best = a; });
    if (best === null) return;
    glide(y, best);
  }
  window.addEventListener('scroll', function () { if (raf) return; clearTimeout(timer); timer = setTimeout(settle, WAIT); }, { passive: true });
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stop, { passive: true }); });
  window.addEventListener('pointerdown', function () { held = true; stop(); });
  window.addEventListener('pointerup', function () { held = false; clearTimeout(timer); timer = setTimeout(settle, WAIT); });
})();
