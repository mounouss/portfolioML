(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== Menu mobile ===== */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('nav');

  const setMenu = open => {
    if (!toggle || !nav) return;
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  };

  toggle?.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ===== Transition fluide entre les pages ===== */
  document.addEventListener('click', e => {
    if (reduceMotion || e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const link = e.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;

    const url = new URL(link.href, location.href);
    const samePage = url.pathname === location.pathname && url.search === location.search;
    if (url.origin !== location.origin || samePage) return;

    e.preventDefault();
    setMenu(false);
    document.body.classList.add('is-leaving');
    setTimeout(() => { location.href = url.href; }, 240);
  });

  // Retour arrière : la page peut revenir du cache dans son état « sortie »
  window.addEventListener('pageshow', e => {
    if (e.persisted) document.body.classList.remove('is-leaving');
  });

  /* ===== Année du pied de page ===== */
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ===== Formulaire de contact : envoi par e-mail (service FormSubmit) ===== */
  const form = document.getElementById('form');
  if (form) {
    const notice = document.getElementById('notice');
    const button = form.querySelector('button[type="submit"]');
    const label = button.textContent;
    const messages = {
      nom: 'Indiquez votre nom.',
      email: 'Indiquez une adresse e-mail valide.',
      message: 'Écrivez un message.'
    };

    const setError = (name, text) => {
      const slot = form.querySelector(`.field-error[data-for="${name}"]`);
      if (slot) slot.textContent = text;
    };
    const showNotice = (type, text) => {
      notice.className = `notice ${type}`;
      notice.textContent = text;
      notice.hidden = false;
    };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      notice.hidden = true;

      const values = {
        nom: form.nom.value.trim(),
        email: form.email.value.trim(),
        message: form.message.value.trim()
      };
      const valid = {
        nom: values.nom !== '',
        email: /^\S+@\S+\.\S+$/.test(values.email),
        message: values.message !== ''
      };

      let firstInvalid = null;
      Object.keys(valid).forEach(name => {
        setError(name, valid[name] ? '' : messages[name]);
        if (!valid[name] && !firstInvalid) firstInvalid = form[name];
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      // Champ piège : un robot le remplit, une personne ne le voit pas
      if (form.elements['_honey'].value) return;

      button.disabled = true;
      button.textContent = 'Envoi en cours…';

      try {
        // L'adresse est assemblée ici pour ne pas s'afficher dans la page
        const to = ['mounoussamy89', 'gmail.com'].join('@');
        const response = await fetch(`https://formsubmit.co/ajax/${to}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            name: values.nom,
            email: values.email,
            message: values.message,
            _subject: `Contact depuis le portfolio – ${values.nom}`,
            _template: 'table',
            _captcha: 'false'
          })
        });
        const data = await response.json();
        if (!response.ok || String(data.success) !== 'true') throw new Error('envoi refusé');

        form.reset();
        showNotice('ok', 'Merci, votre message a bien été envoyé.');
      } catch (err) {
        showNotice('error', 'Le message n’a pas pu être envoyé. Réessayez dans un instant.');
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });

    form.querySelectorAll('input, textarea').forEach(field => {
      field.addEventListener('input', () => setError(field.name, ''));
    });
  }
})();
