// 花屋 ついたち：共通の動き。1つの処理が失敗しても、ほかは動くように分けてある
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 日本時間の現在（年末年始・火曜の判定に使う）
  const jst = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', weekday: 'short', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value])); return { m: +p.month, d: +p.day, h: +p.hour, w: p.weekday }; };

  const head = () => { // 下へ動かすと隠れ、上へ戻すと出る
    const el = $('.head'); let y = scrollY;
    const f = () => { const n = scrollY; el.classList.toggle('is-solid', n > 24); if (Math.abs(n - y) > 6) { el.classList.toggle('is-away', n > y && n > 140); y = n; } };
    addEventListener('scroll', f, { passive: true }); f();
  };

  const menu = () => {
    const d = $('#menu'); $('.head__menu').addEventListener('click', () => d.showModal());
    d.addEventListener('click', (e) => { if (e.target.closest('[data-close],a')) d.close(); });
    matchMedia('(min-width:900px)').addEventListener('change', (e) => e.matches && d.close());
  };

  const reveal = () => { // 通り過ぎた要素も必ず表示する
    let t = $$('[data-reveal]'); if (!t.length) return;
    const f = () => { t = t.filter((e) => { const on = e.getBoundingClientRect().top < innerHeight * .9; if (on) e.classList.add('is-in'); return !on; }); if (!t.length) removeEventListener('scroll', f); };
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  };

  const status = () => {
    const n = jst(), hol = (n.m === 12 && n.d === 31) || (n.m === 1 && n.d <= 4), off = hol || n.w === 'Tue', open = !off && n.h >= 10 && n.h < 19;
    $$('[data-status]').forEach((e) => { e.classList.toggle('is-open', open); e.textContent = open ? 'ただいま営業中。19:00まで' : hol ? '年末年始のお休み中です。1月5日から営業します' : n.w === 'Tue' ? '本日は火曜定休です。明日は10:00から営業します' : n.h < 10 ? '本日は10:00から営業します' : '本日の営業は終わりました。10:00–19:00　火曜定休'; });
  };

  const flow = () => { // ゆっくり流れる写真。触る・合わせる・止める で止まる
    const v = $('[data-flow]'); if (!v) return;
    const row = $('.flow__row', v), btn = $('[data-flow-stop]');
    const n = row.children.length;
    if (calm) { btn.hidden = true; return; }
    [...row.children].forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $('a', c).tabIndex = -1; row.append(c); });
    const half = () => row.children[n].offsetLeft - row.children[0].offsetLeft;
    let stop = false, hover = false, focus = false, seen = false, rest = 0, x = 0, last = 0, drag = null;
    btn.addEventListener('click', () => { stop = !stop; btn.setAttribute('aria-pressed', stop); btn.textContent = stop ? '流れを再開する' : '流れを止める'; });
    v.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; }); v.addEventListener('pointerleave', () => { hover = false; });
    v.addEventListener('focusin', (e) => { focus = e.target.matches(':focus-visible'); }); v.addEventListener('focusout', () => { focus = false; });
    const pause = () => { rest = performance.now() + 2500; };
    v.addEventListener('touchstart', pause, { passive: true }); v.addEventListener('touchmove', pause, { passive: true }); v.addEventListener('wheel', pause, { passive: true }); v.addEventListener('keydown', pause);
    v.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, l: v.scrollLeft }; });
    addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) v.classList.add('is-drag'); let l = drag.l - dx; const h = half(); if (l < 0) { l += h; drag.l += h; } else if (l >= h) { l -= h; drag.l -= h; } v.scrollLeft = l; });
    addEventListener('pointerup', () => { drag = null; setTimeout(() => v.classList.remove('is-drag'), 0); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) requestAnimationFrame(tick); }).observe(v);
    const tick = (t) => {
      if (!seen) { last = 0; return; }
      const dt = last ? Math.min(t - last, 50) : 0; last = t;
      if (stop || hover || focus || drag || t < rest) x = v.scrollLeft;
      else { if (Math.abs(x - v.scrollLeft) > 2) x = v.scrollLeft; x += dt * .034; const h = half(); if (x >= h) x -= h; v.scrollLeft = x; }
      requestAnimationFrame(tick);
    };
  };

  const year = () => {
    const r = $('[data-year]'); if (!r) return;
    const b = $$('[data-m]', r), im = $$('.year__photo img', r);
    const set = (i) => { b.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); im.forEach((x, k) => { if (k === i) x.loading = 'eager'; x.classList.toggle('is-on', k === i); }); const d = b[i].dataset; $('[data-year-n]').textContent = d.m + '月'; $('[data-year-f]').textContent = d.f; $('[data-year-t]').textContent = d.t; };
    b.forEach((x, i) => { x.addEventListener('click', () => set(i)); x.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') set(i); }); });
    set(jst().m - 1);
  };

  const filter = () => {
    const f = $('[data-filter]'); if (!f) return;
    const g = $('[data-grid]'), cells = $$('.grid__cell', g), count = $('[data-count]'), empty = $('[data-empty]');
    const q = new URLSearchParams(location.search);
    for (const k of ['cat', 'for', 'price', 'sort']) { const v = q.get(k); if (v && [...f.querySelectorAll(`[name=${k}] option, [name=${k}]`)].some((o) => o.value === v)) f.elements[k].value = v; }
    const apply = () => {
      const c = f.elements.cat.value, u = f.elements.for.value, p = f.elements.price.value, s = f.elements.sort.value, [lo, hi] = p ? p.split('-').map(Number) : [0, 1e9]; let n = 0;
      cells.forEach((e) => { const d = e.dataset, ok = (!c || d.cat === c) && (!u || d.for.split(' ').includes(u)) && (!p || d.prices.split(' ').some((x) => +x >= lo && +x <= hi)); e.hidden = !ok; n += ok; });
      const key = s === 'low' ? (e) => +e.dataset.min : s === 'high' ? (e) => -e.dataset.min : (e) => +e.dataset.i;
      g.append(...cells.sort((a, b) => key(a) - key(b) || a.dataset.i - b.dataset.i));
      g.classList.toggle('is-filtered', !!(c || u || p || s)); count.textContent = n + '点'; empty.hidden = n > 0; g.hidden = !n;
      const o = new URLSearchParams(Object.entries({ cat: c, for: u, price: p, sort: s }).filter(([, v]) => v)); history.replaceState(null, '', location.pathname + (o.size || [...o].length ? '?' + o : ''));
    };
    const run = () => { if (!document.startViewTransition || calm) return apply(); const t = document.startViewTransition(apply); for (const k of ['ready', 'finished', 'updateCallbackDone']) t[k].catch(() => {}); };
    f.addEventListener('change', run); f.addEventListener('submit', (e) => e.preventDefault());
    $('[data-reset]').addEventListener('click', () => { f.reset(); f.elements.cat.value = ''; $$('select', f).forEach((s) => { s.value = ''; }); run(); f.elements.cat[0].focus(); });
    apply();
  };

  const product = () => {
    const f = $('[data-buy]'); if (f) f.addEventListener('change', (e) => { if (e.target.dataset.price) $('[data-price-out]').textContent = e.target.dataset.price; });
    // 一覧の写真が、商品ページの写真へつながって動く
    document.addEventListener('click', (e) => { const a = e.target.closest('.card a'); if (!a || e.metaKey || e.ctrlKey) return; $$('.prod__main').forEach((x) => { x.style.viewTransitionName = 'none'; }); $('.card__img img', a).style.viewTransitionName = 'product'; });
    addEventListener('pageshow', (e) => { if (e.persisted) { $$('.card__img img').forEach((x) => { x.style.viewTransitionName = ''; }); $$('.prod__main').forEach((x) => { x.style.viewTransitionName = ''; }); } });
  };

  for (const f of [head, menu, reveal, status, flow, year, filter, product]) try { f(); } catch (e) { console.error(f.name, e); }
})();
