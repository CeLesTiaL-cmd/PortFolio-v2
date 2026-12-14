import { $, $$ } from '../lib/util.js';
import { t } from '../lib/i18n.js';

/** Contact form -> Formspree (endpoint is editable in the admin Settings). Validated, with success + error feedback. */
export function initContact(c) {
  const form = $('#contact-form'); if (!form) return;
  const status = $('#form-status');
  const endpoint = c.settings.form_endpoint;
  const err = (k, m) => { const e = $(`[data-err="${k}"]`, form); if (e) e.textContent = m || ''; const i = form.elements[k]; if (i) i.setAttribute('aria-invalid', m ? 'true' : 'false'); };
  const validate = () => {
    let ok = true;
    const name = form.elements.name.value.trim(), email = form.elements.email.value.trim(), msg = form.elements.message.value.trim();
    err('name', name ? '' : t('f_required')); if (!name) ok = false;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    err('email', !email ? t('f_required') : emailOk ? '' : t('f_email_invalid')); if (!emailOk) ok = false;
    err('message', !msg ? t('f_required') : msg.length < 10 ? t('f_short') : ''); if (!msg || msg.length < 10) ok = false;
    return ok;
  };
  $$('input,textarea', form).forEach((el) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') validate(); }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.className = 'form__status'; status.textContent = '';
    if (form.elements._gotcha.value) return; // honeypot
    if (!validate()) { form.querySelector('[aria-invalid="true"]')?.focus(); return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true; status.textContent = t('f_sending');
    try {
      if (!/^https:\/\/formspree\.io\//.test(endpoint || '')) throw new Error('no endpoint');
      const r = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      status.textContent = t('f_ok'); status.classList.add('ok'); form.reset();
    } catch (x) { status.textContent = t('f_err'); status.classList.add('bad'); }
    finally { btn.disabled = false; }
  });
}
