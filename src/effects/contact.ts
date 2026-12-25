// "Copy email" and the contact form.
const copy = document.querySelector<HTMLButtonElement>('[data-copy]');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  const label = copy.querySelector('[data-copy-label]')!;
  let timer = 0;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy!);
      copy.classList.add('is-done');
      label.textContent = 'Copied';
    } catch {
      label.textContent = 'Copy did not work';
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => { copy.classList.remove('is-done'); label.textContent = 'Copy email'; }, 2200);
  });
}

const form = document.querySelector<HTMLFormElement>('[data-contact]');
if (form) {
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const shake = () => { form.classList.remove('has-error'); void form.offsetWidth; form.classList.add('has-error'); };
  const say = (...what: (string | Node)[]) => {
    status.replaceChildren(...what);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) status.animate([{ opacity: 0, translate: '-8px 0' }, { opacity: 1, translate: '0 0' }], { duration: 350, easing: 'ease-out' });
  };
  const mail = (values: FormData) => {
    const body = `${values.get('message')}\n\n${values.get('name')}\n${values.get('email')}`;
    return `mailto:${form.dataset.email}?subject=${encodeURIComponent(`Message from ${values.get('name')}`)}&body=${encodeURIComponent(body)}`;
  };
  form.addEventListener('invalid', () => { shake(); say('Fill in the marked box, then try again.'); }, true);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = new FormData(form);
    if (values.get('botcheck')) return;
    const { endpoint, key, email } = form.dataset;

    if (!endpoint) {
      location.href = mail(values);
      say(`If no email app opened, write to ${email}.`);
      return;
    }

    values.delete('botcheck');
    if (key) values.set('access_key', key);
    if (endpoint.includes('formsubmit.co')) {
      values.set('_subject', `Message from ${values.get('name')} on ${location.host}`);
      values.set('_template', 'table');
      values.set('_captcha', 'false');
    }
    button.disabled = true;
    form.classList.add('is-sending');
    say('Sending your message');
    try {
      const res = await fetch(endpoint, { method: 'POST', body: values, headers: { Accept: 'application/json' } });
      // Some services answer "200 OK" and say in the text that nothing was sent.
      const answer = await res.json().catch(() => ({}));
      if (!res.ok || String(answer.success) === 'false') throw new Error(answer.message ?? String(res.status));
      form.reset();
      say('Message sent. I will reply by email.');
    } catch {
      shake();
      // What was written stays in the form, and one press puts it into an email.
      const link = document.createElement('a');
      link.href = mail(new FormData(form));
      link.textContent = 'Send it from your email app';
      say('The message was not sent. ', link);
    } finally {
      button.disabled = false;
      form.classList.remove('is-sending');
    }
  });
}
export {};
