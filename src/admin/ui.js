/** Tiny DOM helpers + form-field builders for the admin (no innerHTML with user data). */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}

let toastTimer;
export function toast(msg, bad = false) {
  let t = document.getElementById('toast');
  if (!t) { t = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = ''), bad ? 6000 : 2800);
}

const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);

/**
 * Build a form from field definitions. Returns { el, read } where read() validates and returns the payload.
 */
export function buildForm(fields, row, ctx) {
  const inputs = {};
  const wrap = h('div', { class: 'form' });
  for (const f of fields) {
    const v = row?.[f.k];
    const id = 'f_' + f.k;
    let control, read;
    const field = h('div', { class: 'fld fld--' + f.type });
    const label = h('label', { for: id }, f.label, f.req ? h('b', { class: 'req' }, ' *') : null);
    switch (f.type) {
      case 'text': case 'url': case 'slug': case 'number': {
        const i = h('input', { id, type: f.type === 'number' ? 'number' : 'text', value: v ?? '', autocomplete: 'off', maxlength: 500 });
        control = i;
        read = () => {
          let s = i.value.trim();
          if (f.type === 'url' && s && !/^https?:\/\//i.test(s)) throw new Error(`${f.label}: must start with http:// or https://`);
          if (f.type === 'slug' && s && !/^[a-z0-9-]+$/.test(s)) throw new Error(`${f.label}: use only a-z, 0-9 and -`);
          if (f.pattern && s && !f.pattern.test(s)) throw new Error(`${f.label}: wrong format`);
          if (f.req && !s) throw new Error(`${f.label} is required`);
          return f.type === 'number' ? Number(s) : s || (f.type === 'url' ? null : s);
        };
        break;
      }
      case 'textarea': {
        const i = h('textarea', { id, rows: 4, maxlength: 4000 }); i.value = v ?? ''; control = i;
        read = () => { if (f.req && !i.value.trim()) throw new Error(`${f.label} is required`); return i.value.trim(); };
        break;
      }
      case 'bool': {
        const i = h('input', { id, type: 'checkbox', checked: !!v }); control = h('span', { class: 'sw' }, i, h('i'));
        read = () => i.checked; field.classList.add('fld--inline');
        break;
      }
      case 'select': case 'category': {
        const opts = f.type === 'category' ? ctx.categories.map((c) => [c.id, c.name?.en || c.key]) : f.options;
        const i = h('select', { id }, ...opts.map(([val, txt]) => h('option', { value: val }, txt)));
        i.value = v ?? opts[0]?.[0] ?? ''; control = i;
        read = () => { if (f.req && !i.value) throw new Error(`${f.label} is required`); return i.value === '' ? null : i.value; };
        break;
      }
      case 'tags': {
        const i = h('input', { id, type: 'text', value: (v || []).join(', ') }); control = i;
        read = () => i.value.split(',').map((x) => x.trim()).filter(Boolean);
        break;
      }
      case 'bitext': case 'bitextarea': {
        const mk = (lang) => {
          const el = f.type === 'bitext' ? h('input', { type: 'text', maxlength: 500 }) : h('textarea', { rows: f.rows || 4, maxlength: 20000 });
          el.value = v?.[lang] ?? ''; el.setAttribute('aria-label', `${f.label} (${lang === 'en' ? 'English' : 'বাংলা'})`); if (lang === 'bn') el.setAttribute('lang', 'bn'); return el;
        };
        const en = mk('en'), bn = mk('bn');
        control = h('div', { class: 'bi' }, h('div', {}, h('span', { class: 'tag' }, 'EN'), en), h('div', {}, h('span', { class: 'tag' }, 'বাং'), bn));
        read = () => { if (f.req && !en.value.trim()) throw new Error(`${f.label} (English) is required`); return { en: en.value.trim(), bn: bn.value.trim() }; };
        break;
      }
      case 'bilist': {
        const mk = (lang) => { const el = h('textarea', { rows: 5 }); el.value = (v?.[lang] || []).join('\n'); el.setAttribute('aria-label', `${f.label} (${lang})`); if (lang === 'bn') el.setAttribute('lang', 'bn'); return el; };
        const en = mk('en'), bn = mk('bn');
        control = h('div', { class: 'bi' }, h('div', {}, h('span', { class: 'tag' }, 'EN'), en), h('div', {}, h('span', { class: 'tag' }, 'বাং'), bn));
        read = () => ({ en: lines(en.value), bn: lines(bn.value) });
        break;
      }
      case 'facts': {
        const list = h('div', { class: 'facts' });
        const add = (it = {}) => {
          const q = (val, ph) => h('input', { type: 'text', placeholder: ph, value: val ?? '' });
          const a = q(it.label?.en, 'Label EN'), b = q(it.label?.bn, 'লেবেল'), c = q(it.value?.en, 'Value EN'), d = q(it.value?.bn, 'মান');
          const row = h('div', { class: 'fact' }, a, b, c, d, h('button', { type: 'button', class: 'btn btn--ghost sm', on: { click: () => row.remove() }, 'aria-label': 'Remove' }, '✕'));
          row._r = () => ({ label: { en: a.value.trim(), bn: b.value.trim() }, value: { en: c.value.trim(), bn: d.value.trim() } });
          list.append(row);
        };
        (v || []).forEach(add);
        control = h('div', {}, list, h('button', { type: 'button', class: 'btn btn--ghost sm', on: { click: () => add() } }, '+ Add fact'));
        read = () => [...list.children].map((r) => r._r()).filter((x) => x.label.en || x.value.en);
        break;
      }
      case 'image': {
        let path = v || '';
        const prev = h('div', { class: 'imgprev' });
        const txt = h('input', { id, type: 'text', value: path, placeholder: 'path (filled automatically after upload)' });
        const paint = () => { prev.replaceChildren(); if (path && !/\.pdf$/i.test(path)) prev.append(h('img', { src: ctx.mediaUrl(path), alt: '' })); else if (path) prev.append(h('span', { class: 'tag' }, 'PDF: ' + path.split('/').pop())); };
        const file = h('input', { type: 'file', accept: f.pdf ? 'image/jpeg,image/png,image/webp,image/gif,application/pdf' : 'image/jpeg,image/png,image/webp,image/gif', 'aria-label': 'Upload ' + f.label });
        const status = h('span', { class: 'hint' });
        file.addEventListener('change', async () => {
          const fl = file.files[0]; if (!fl) return;
          status.textContent = 'Uploading…';
          try { path = await ctx.upload(fl, f.folder || 'misc', f.pdf); txt.value = path; paint(); status.textContent = 'Uploaded ✓'; toast('Image uploaded'); }
          catch (e) { status.textContent = ''; toast(e.message, true); } finally { file.value = ''; }
        });
        txt.addEventListener('input', () => { path = txt.value.trim(); paint(); });
        paint();
        control = h('div', { class: 'imgfld' }, prev, h('div', { class: 'imgctl' }, file, status, h('button', { type: 'button', class: 'btn btn--ghost sm', on: { click: () => { path = ''; txt.value = ''; paint(); } } }, 'Remove')), txt);
        read = () => (path || null);
        break;
      }
      default: throw new Error('unknown field type ' + f.type);
    }
    inputs[f.k] = read;
    field.append(label, control); wrap.append(field);
  }
  return {
    el: wrap,
    read() { const out = {}; for (const [k, r] of Object.entries(inputs)) out[k] = r(); return out; },
  };
}
