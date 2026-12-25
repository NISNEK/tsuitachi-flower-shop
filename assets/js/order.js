// 注文フォーム（デモ）。入力内容はこの画面の中だけで扱い、保存も送信もしない
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('[data-order]'), E = form.elements, P = JSON.parse($('#products').textContent);
  const FEE = { pickup: 0, local: 880, ship: 1430 }, METHOD = { pickup: '店頭で受け取る', local: '近隣へお届け', ship: '宅配便で送る' };
  const TIMES = { pickup: ['10:00–12:00', '12:00–14:00', '14:00–16:00', '16:00–18:00', '18:00–19:00'], local: ['11:00–13:00', '13:00–16:00', '16:00–18:00', '18:00–20:00'], ship: ['午前中', '14:00–16:00', '18:00–20:00'] };
  const LOOK = { pink: 'rose-eucalyptus', red: 'tulip-red', yellow: 'anemone', white: 'dry-white', blue: 'dry-blue', any: 'pale-pink' }, LOOKV = { pink: 'peach-vase', red: 'red-vase', yellow: 'yellow-vase', white: 'white-vase', blue: 'lilac-vase', any: 'peach-vase' };
  const yen = (n) => n.toLocaleString('ja-JP') + '円', W = '日月火水木金土';
  const val = (n) => (E[n]?.value ?? '').trim();
  const label = (n) => { const i = $(`input[name="${n}"]:checked`, form); return i ? (i.nextElementSibling.querySelector('b') || i.nextElementSibling).textContent.trim() : ''; };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let step = 1, date = '', month = 0, done = false;

  const item = () => (val('mode') === 'item' ? P.find((p) => p.id === val('goods')) : null);
  const base = () => { if (val('mode') === 'item') return item()?.sizes.find((s) => s.label === val('size'))?.price || 0; const b = val('budget'); return b === 'other' ? num(val('budgetOther')) : +b || 0; };
  const num = (s) => parseInt(s.normalize('NFKC').replace(/[^\d]/g, ''), 10) || 0;
  const canShip = () => (val('mode') === 'item' ? (item() ? item().ship : true) : val('style') !== 'vase');

  // --- 日付（日本時間の「今日」を基準にする）
  const today = () => { const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number); return new Date(y, m - 1, d); };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const lead = () => Math.max(val('mode') === 'custom' ? 3 : 1, val('method') === 'ship' ? 2 : 1);
  const closed = (d) => { const m = d.getMonth() + 1, n = d.getDate(); if ((m === 12 && n === 31) || (m === 1 && n <= 4)) return true; return d.getDay() === 2 && !(m === 1 && n === 5); };
  const ok = (d) => d >= add(today(), lead()) && d <= add(today(), 90) && !closed(d);
  const jp = (s) => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return `${m}月${d}日（${W[new Date(y, m - 1, d).getDay()]}）`; };

  const calendar = (focus) => {
    const box = $('[data-cal]'), m = val('method');
    if (!m) { box.innerHTML = ''; return; }
    if (date) { const [y, mo, d] = date.split('-').map(Number); if (!ok(new Date(y, mo - 1, d))) { date = ''; times(); } }
    $('[data-date-hint]').textContent = `${jp(iso(first()))}から選べます。火曜と年末年始はお休みです。`;
    const t = today(), s = new Date(t.getFullYear(), t.getMonth() + month, 1), last = new Date(s.getFullYear(), s.getMonth() + 1, 0).getDate(), end = add(t, 90);
    const cells = []; for (let i = 0; i < s.getDay(); i++) cells.push('<i></i>');
    for (let i = 1; i <= last; i++) { const d = new Date(s.getFullYear(), s.getMonth(), i), k = iso(d), o = ok(d); cells.push(`<button type="button" data-d="${k}" aria-label="${jp(k)}${o ? '' : ' 選べません'}" aria-pressed="${k === date}"${o ? '' : ' disabled'}>${i}</button>`); }
    box.innerHTML = `<div class="cal__top"><button type="button" data-mv="-1"${month ? '' : ' disabled'}>前の月</button><b aria-live="polite">${s.getFullYear()}年${s.getMonth() + 1}月</b><button type="button" data-mv="1"${new Date(s.getFullYear(), s.getMonth() + 1, 1) <= end ? '' : ' disabled'}>次の月</button></div><div class="cal__grid">${[...W].map((w) => `<span aria-hidden="true">${w}</span>`).join('')}${cells.join('')}</div>`;
    if (focus) (box.querySelector(focus + ':not(:disabled)') || box.querySelector('.cal__top button:not(:disabled)'))?.focus();
  };
  const first = () => { let d = add(today(), lead()); while (!ok(d) && d < add(today(), 90)) d = add(d, 1); return d; };
  const times = () => { const m = val('method'), s = E.time, v = s.value; s.innerHTML = m && date ? '<option value="">選んでください</option>' + TIMES[m].map((t) => `<option>${t}</option>`).join('') : `<option value="">${m ? '日付を選んでください' : '受け取り方法を選んでください'}</option>`; if ([...s.options].some((o) => o.value === v)) s.value = v; };

  // --- 表示の更新
  const sizes = (want) => {
    const p = item(), box = $('[data-sizes]'), pk = $('[data-picked]'); box.hidden = pk.hidden = !p; if (!p) { $('[data-size-list]').innerHTML = ''; return; }
    const cur = want || val('size');
    $('[data-size-list]').innerHTML = p.sizes.map((s, i) => `<label class="opt"><input type="radio" name="size" value="${s.label}"${s.label === cur || (!p.sizes.some((x) => x.label === cur) && !i) ? ' checked' : ''}><span><b>${s.label}　${yen(s.price)}</b><small>${s.note}</small></span></label>`).join('');
    pk.innerHTML = `<img src="assets/img/p-${p.id}-480.webp" width="480" height="600" alt="${p.name}"><a href="products/${p.id}.html" target="_blank" rel="noopener">商品の詳細を見る（新しいタブ）</a>`;
  };
  const rows = () => {
    const c = val('mode') === 'custom', p = item();
    return [[1, '花', c ? 'オーダーメイド' : p ? `${p.name}${val('size') ? '（' + val('size') + '）' : ''}` : ''], ...(c ? [[1, '用途', label('for')], [1, '形と色', [label('style'), label('color')].filter(Boolean).join('・')]] : []),
      [1, '花の代金', base() ? yen(base()) : ''], [2, '受け取り', METHOD[val('method')] || ''], [2, '希望日', [jp(date), val('time')].filter(Boolean).join(' ')], [2, '送料', val('method') ? (FEE[val('method')] ? yen(FEE[val('method')]) : '無料') : '']];
  };
  const refresh = () => {
    $$('[data-if]', form).forEach((e) => { const [k, v] = e.dataset.if.split('='); e.hidden = !v.split('|').includes(val(k)); });
    const ship = $('input[name=method][value=ship]', form), cs = canShip(); ship.disabled = !cs; $('[data-ship-note]').hidden = cs; if (!cs && ship.checked) { ship.checked = false; date = ''; }
    const pickup = val('method') === 'pickup', st = $('input[name=pay][value=store]', form); st.disabled = !pickup; if (!pickup && st.checked && val('method')) $('input[name=pay][value=link]', form).checked = true;
    const plate = val('card') === 'plate'; $('[data-card-label]').textContent = plate ? '立て札の文字' : 'カードに書く言葉'; E.cardText.placeholder = plate ? '例：祝 御開店　株式会社○○' : '例：お誕生日おめでとう。'; $('[data-card-count]').textContent = `${E.cardText.value.length} / 60字`;
    const b = base(); $('[data-total]').textContent = b ? yen(b + (FEE[val('method')] || 0)) : '—';
    $('[data-slip]').innerHTML = rows().map(([, k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    const im = item()?.id || (val('mode') === 'custom' && val('color') && (val('style') === 'vase' ? LOOKV : LOOK)[val('color')]), box = $('[data-slip-img]'); box.hidden = !im;
    if (im && box.dataset.k !== im) { box.dataset.k = im; box.innerHTML = `<img src="assets/img/p-${im}-b-480.webp" width="480" height="600" alt=""><small class="hint">${item() ? '選んだ商品' : '似た色で作った例'}</small>`; }
  };

  // --- 入力の確認
  const RULE = {
    1: () => val('mode') === 'item' ? [['goods', !item() && '商品を選んでください']] : [['for', !val('for') && '用途を選んでください'], ['budget', !val('budget') && '予算を選んでください'], ['budgetOther', val('budget') === 'other' && (base() < 2200 ? '2,200円以上の金額を入れてください' : base() > 100000 && '10万円を超えるご注文は、お電話でご相談ください')], ['style', val('style') === 'vase' && base() && base() < 5500 && !(val('budget') === 'other' && base() < 2200) && '花瓶つきは5,500円から作れます。予算か形を変えてください'], ['color', !val('color') && '主な色を選んでください']],
    2: () => [['method', !val('method') && '受け取り方法を選んでください'], ['date', !date && '希望日を選んでください'], ['time', !val('time') && '時間帯を選んでください'], ...(val('method') === 'local' || val('method') === 'ship' ? [['toName', !val('toName') && 'お届け先のお名前を入れてください'], ['zip', !/^\d{7}$/.test(val('zip').normalize('NFKC').replace(/[^\d]/g, '')) && '郵便番号を7桁で入れてください'], ['addr', !val('addr') ? '住所を入れてください' : val('method') === 'local' && !/世田谷区|目黒区/.test(val('addr')) && '近隣へのお届けは世田谷区と目黒区だけです。ほかの地域は宅配便か店頭受け取りをお選びください']] : []), ['cardText', val('card') !== 'none' && !val('cardText') && '添える文字を入れてください']],
    3: () => [['name', !val('name') && 'お名前を入れてください'], ['tel', !/^0\d{9,10}$/.test(val('tel').normalize('NFKC').replace(/[^\d]/g, '')) && '電話番号を市外局番から入れてください'], ['email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email')) && 'メールアドレスを確認してください'], ['pay', !val('pay') && 'お支払い方法を選んでください']],
  };
  const target = (id) => document.getElementById(id) || $(`input[name="${id}"]`, form);
  const show = (id, msg) => { const e = $('#e-' + id); if (!e) return; e.hidden = !msg; e.textContent = msg || ''; const t = target(id); if (t?.matches('input:not([type=radio]),select,textarea')) t.setAttribute('aria-invalid', !!msg); };
  const check = (n) => {
    const bad = RULE[n]().map(([k, m]) => { show(k, m); return m && [k, m]; }).filter(Boolean), s = $('[data-sum]'); s.hidden = !bad.length;
    if (bad.length) { s.innerHTML = `<b>${bad.length}か所、確認してください</b>` + bad.map(([k, m]) => `<a href="#${k}" data-go="${k}">${m}</a>`).join(''); s.focus(); s.scrollIntoView({ block: 'center' }); }
    return !bad.length;
  };
  const focusOn = (id) => { const t = target(id), f = t?.matches('input,select,textarea') ? t : t?.querySelector('input:checked:not(:disabled),input:not(:disabled),button:not(:disabled)') || t; f?.focus({ preventScroll: true }); t?.scrollIntoView({ block: 'center' }); };

  const review = () => {
    const g = (n, t, r) => `<div class="rev"><h3>${t}<button type="button" class="link" data-edit="${n}" aria-label="${t}を変更する">変更する</button></h3><dl>${r.filter((x) => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>`, r = rows(), s = (n) => r.filter((x) => x[0] === n).map((x) => x.slice(1)), f = FEE[val('method')], to = val('method') !== 'pickup';
    return g(1, '花の内容', [...s(1), ['花についてのご要望', val('wish')]]) + g(2, '受け取り方法', [...s(2), ...(to ? [['お届け先', `${val('toName')} 様\n〒${val('zip').normalize('NFKC').replace(/[^\d]/g, '').replace(/^(.{3})/, '$1-')}\n${val('addr')}`]] : []), [val('card') === 'plate' ? '立て札' : 'カード', val('card') === 'none' ? 'なし' : val('cardText')]]) + g(3, 'ご注文される方', [['お名前', val('name')], ['電話番号', val('tel')], ['メールアドレス', val('email')], ['お支払い', label('pay')]]) + `<div class="rev"><dl><div class="is-total"><dt>合計（税込）</dt><dd>${yen(base() + f)}</dd></div></dl></div>`;
  };
  const go = (n, push = true) => {
    step = n; $$('[data-step]', form).forEach((e) => { e.hidden = +e.dataset.step !== n; }); $('[data-sum]').hidden = true;
    $$('.steps li').forEach((e) => { const k = +e.dataset.s; e.classList.toggle('is-done', k < n); if (k === n) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); });
    $('.steps').hidden = $('[data-slip-box]').hidden = n === 5;
    if (n === 2) { calendar(); times(); } if (n === 4) $('[data-review]').innerHTML = review();
    refresh(); if (push) history.pushState({ step: n }, ''); const h = $(`#s${n}`); h.focus({ preventScroll: true }); scrollTo({ top: $('.ord').getBoundingClientRect().top + scrollY - 90, behavior: 'instant' });
  };

  form.addEventListener('change', (e) => {
    const n = e.target.name; if (n === 'goods') sizes();
    if (n === 'method') { month = 0; const f = first(), t = today(); month = (f.getFullYear() - t.getFullYear()) * 12 + f.getMonth() - t.getMonth(); calendar(); times(); }
    refresh(); if (n && $('#e-' + n) && !$('#e-' + n).hidden) show(n, (RULE[step]?.() || []).find(([k]) => k === n)?.[1]);
  });
  form.addEventListener('input', (e) => { if (e.target.matches('textarea,[name=budgetOther]')) refresh(); });
  form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input') && step < 4) { e.preventDefault(); $(`[data-step="${step}"] [data-next]`).click(); } });
  form.addEventListener('click', (e) => {
    const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
    if ('next' in d) { if (check(step)) go(step + 1); } else if ('back' in d) go(step - 1);
    else if (d.edit) go(+d.edit);
    else if (d.go) { e.preventDefault(); focusOn(d.go); }
    else if (d.mv) { month += +d.mv; calendar(`[data-mv="${d.mv}"]`); }
    else if (d.d) { date = d.d; calendar(`[data-d="${d.d}"]`); times(); show('date'); refresh(); }
    else if ('sample' in d) { E.name.value = '見本 花子'; E.tel.value = '03-0000-0000'; E.email.value = 'sample@example.com'; ['name', 'tel', 'email'].forEach((k) => show(k)); }
    else if ('restart' in d) { done = false; form.reset(); date = ''; month = 0; sizes(); go(1); }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); if (step !== 4) return; for (const n of [1, 2, 3]) if (RULE[n]().some((x) => x[1])) { go(n); check(n); return; }
    $('[data-done]').innerHTML = `<div class="rev"><dl>${rows().filter((r) => r[2]).map(([, k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}<div class="is-total"><dt>合計（税込）</dt><dd>${yen(base() + FEE[val('method')])}</dd></div></dl></div>`; done = true; go(5);
  });
  addEventListener('popstate', (e) => { const n = e.state?.step || 1; go(done ? 5 : Math.min(n, 4), false); });

  // --- 商品ページやトップから渡された内容を入れる
  const q = new URLSearchParams(location.search);
  if (P.some((p) => p.id === q.get('item'))) { $('input[name=mode][value=item]', form).checked = true; E.goods.value = q.get('item'); sizes(q.get('size')); }
  else for (const k of ['for', 'budget', 'color', 'style']) { const i = $$(`input[name=${k}]`, form).find((x) => x.value === q.get(k)); if (i) i.checked = true; }
  if (innerWidth < 900) $('.slip details').open = false;
  history.replaceState({ step: 1 }, ''); $$('.steps li')[0].setAttribute('aria-current', 'step'); refresh();
})();
