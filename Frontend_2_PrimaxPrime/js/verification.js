import {apiClient} from './services/apiClient.js';

const endpoint = '/auth/account-verification';
let loading;
function loadCaptcha() {
  if (globalThis.grecaptcha?.render) return Promise.resolve(globalThis.grecaptcha);
  if (!loading) loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    globalThis.primaxVerificationCaptchaReady = () => resolve(globalThis.grecaptcha);
    script.src = 'https://www.google.com/recaptcha/api.js?onload=primaxVerificationCaptchaReady&render=explicit&hl=es';
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(Error('No se pudo cargar reCAPTCHA. Vuelve a abrir la verificación.'));
    };
    document.head.append(script);
  });
  return loading;
}

export async function openVerification(modal, dialog) {
  const status = await apiClient(endpoint);
  if (status.verified) {
    modal('<h2>Cuenta verificada</h2><p>' + (status.provider === 'local-demo' ? 'Completaste la verificación de demostración.' : 'Completaste la verificación por SMS.') + '</p>');
    return;
  }
  const sms = status.provider === 'google-sms';
  if (sms && !status.siteKey) throw Error('Falta configurar reCAPTCHA para la verificación por SMS.');
  modal('<h2>Verificar mi cuenta</h2><form data-verification-form>' +
    (sms ? '<label>Teléfono con código de país<input name="phone" type="tel" required></label><div data-captcha></div>' :
      '<p>En esta demostración el código aparece aquí. No se enviará un SMS.</p>') +
    '<p class="form-error" role="alert"></p><button class="primary" type="submit">Solicitar código</button></form>');
  if (sms) {
    const form = dialog.querySelector('form');
    const submit = form.querySelector('button');
    submit.disabled = true;
    const captcha = await loadCaptcha();
    if (!form.isConnected || !dialog.open) return;
    const id = captcha.render(form.querySelector('[data-captcha]'), {sitekey: status.siteKey,
      callback: () => { submit.disabled = false; }, 'expired-callback': () => { submit.disabled = true; }});
    form.dataset.captchaId = String(id);
  }
}

export async function submitVerification(form) {
  const submit = form.querySelector('button');
  if (submit.disabled) return;
  submit.disabled = true;
  try {
    const data = new FormData(form);
    if (form.dataset.challenge) {
      await apiClient(endpoint + '/confirm', {method: 'POST', body: {challenge: form.dataset.challenge, code: data.get('code')}});
      form.textContent = 'Verificación completada.';
      return;
    }
    const body = data.has('phone') ? {phone: data.get('phone'), captcha: globalThis.grecaptcha.getResponse(Number(form.dataset.captchaId))} : {};
    const result = await apiClient(endpoint + '/request', {method: 'POST', body});
    form.dataset.challenge = result.challenge;
    form.innerHTML = '<p role="status"></p><label>Código de seis dígitos<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><p class="form-error" role="alert"></p><button class="primary" type="submit">Confirmar</button>';
    form.querySelector('[role=status]').textContent = result.provider === 'local-demo' ? 'Código de demostración: ' + result.demoCode : 'Ingresa el código recibido por SMS.';
    form.querySelector('input').focus();
  } catch (error) {
    form.querySelector('.form-error').textContent = error.message;
    if (!form.dataset.challenge && form.dataset.captchaId !== undefined) {
      globalThis.grecaptcha.reset(Number(form.dataset.captchaId));
      return;
    }
  } finally {
    if (!form.isConnected || form.dataset.captchaId === undefined || form.dataset.challenge) submit.disabled = false;
  }
}
