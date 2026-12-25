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
  form.addEventListener('invalid', () => { shake(); status.textContent = 'Fill in the marked box, then try again.'; }, true);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = new FormData(form);
    if (values.get('botcheck')) return;
    const { endpoint, key, email } = form.dataset;

    if (!endpoint) {
      const subject = `Message from ${values.get('name')}`;
      const body = `${values.get('message')}\n\n${values.get('name')}\n${values.get('email')}`;
      location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.textContent = `If no email app opened, write to ${email}.`;
      return;
    }

    values.delete('botcheck');
    if (key) values.set('access_key', key);
    button.disabled = true;
    status.textContent = 'Sending your message';
    try {
      const res = await fetch(endpoint, { method: 'POST', body: values, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      status.textContent = 'Message sent. I will reply by email.';
    } catch {
      shake();
      status.textContent = `The message was not sent. Email it to ${email} instead.`;
    } finally {
      button.disabled = false;
    }
  });
}
export {};
