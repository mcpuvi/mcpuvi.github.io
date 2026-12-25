// Puts the words, pictures, links and sections saved by the site editor (content.js) onto the page.
(() => {
  const c = window.CONTENT;
  if (!c) return;
  const $ = s => document.querySelector(s);
  const all = s => document.querySelectorAll(s);
  const safe = url => /^https:\/\//.test(url || '');
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const videoLink = (url, label) => {
    const a = el('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = '<svg aria-hidden="true"><use href="#play"/></svg><span></span><svg aria-hidden="true"><use href="#arrow"/></svg>';
    a.querySelector('span').textContent = label;
    return a;
  };

  all('[data-edit]').forEach(node => {
    const value = (c.texts || {})[node.dataset.edit];
    if (value === undefined) return;
    const dot = node.tagName === 'H2' && node.querySelector('span');
    node.textContent = value;
    if (dot) node.append(dot);
  });
  const count = parseInt((c.texts || {}).events_count, 10);
  const figure = $('[data-count]');
  if (count > 0) { figure.dataset.count = count; figure.textContent = count + '+'; }
  all('[data-image]').forEach(img => {
    const src = (c.images || {})[img.dataset.image];
    if (src && src !== img.getAttribute('src')) { img.removeAttribute('width'); img.removeAttribute('height'); img.src = src; }
  });

  if (c.marquee) $('.strip').replaceChildren(...c.marquee.map(word => el('span', word)));
  if (c.brands) $('.logos').replaceChildren(...c.brands.map(b => {
    const img = el('img');
    img.loading = 'lazy'; img.src = b.src; img.alt = b.name;
    return img;
  }));
  if (c.videos) $('.recordings-list .links').replaceChildren(...c.videos.filter(v => safe(v.link)).map(v => videoLink(v.link, v.title || 'Video')));
  const reviews = (c.reviews || []).filter(r => r.quote || safe(r.link));
  const written = reviews.filter(r => r.quote);
  $('#reviews .quotes').replaceChildren(...written.map(r => {
    const card = el('figure', '', 'quote-card');
    const who = el('figcaption');
    who.append(el('b', r.name || 'Client'), el('small', r.event || ''));
    card.append(el('blockquote', r.quote), who);
    if (safe(r.link)) card.append(videoLink(r.link, 'Watch the video'));
    return card;
  }));
  $('#reviews .links').replaceChildren(...reviews.filter(r => !r.quote && safe(r.link)).map(r => videoLink(r.link, [r.name, r.event].filter(Boolean).join(', ') || 'Client review')));
  $('#reviews').hidden = !reviews.length;
  const links = c.links || {};
  if (safe(links.drive)) $('.drive').href = links.drive;
  $('.drive').classList.toggle('is-off', !links.drive);
  if (safe(links.instagram)) { $('.profile').href = links.instagram; $('#club .socials a:first-child').href = links.instagram; }
  if (safe(links.youtube)) $('#club .socials a:last-child').href = links.youtube;
  if (c.steps) $('.steps').replaceChildren(...c.steps.map(s => {
    const li = el('li');
    li.append(el('h3', s.title), el('p', s.text));
    return li;
  }));
  if (c.eventTypes) {
    const select = $('#enquiry select');
    select.replaceChildren(select.options[0], ...c.eventTypes.map(t => el('option', t)));
  }

  // Sections added in the editor
  for (const s of c.custom || []) {
    const section = el('section', '', 'custom wrap');
    section.id = s.id;
    if (s.kicker) section.append(el('p', s.kicker, 'kicker'));
    const h2 = el('h2', s.title);
    h2.append(el('span', '.'));
    section.append(h2);
    if (s.text) section.append(el('p', s.text));
    if ((s.photos || []).length) {
      const grid = el('div', '', 'extra-photos');
      const set = { id: s.id, kicker: s.kicker || '', title: s.title, story: '', photos: s.photos, captions: s.captions || {} };
      s.photos.forEach((name, i) => {
        const button = el('button', '', 'photo');
        button.type = 'button';
        const img = el('img');
        img.loading = 'lazy'; img.alt = ''; img.src = 'photos/' + s.id + '/' + name;
        button.append(img, el('span', set.captions[name] || ''));
        button.addEventListener('click', () => openStory(set, i));   // the viewer in script.js
        grid.append(button);
      });
      section.append(grid);
    }
    const found = (s.links || []).filter(l => safe(l.link));
    if (found.length) {
      const box = el('div', '', 'links');
      box.append(...found.map(l => videoLink(l.link, l.title || 'Open')));
      section.append(box);
    }
    $('#main').append(section);
    if (s.menu) {
      const a = el('a', s.title);
      a.href = '#' + s.id;
      $('#nav').insertBefore(a, $('#nav a[href="#contact"]'));
    }
  }

  // Order and visibility
  for (const id of c.order || []) {
    const section = document.getElementById(id);
    if (section) $('#main').append(section);
  }
  for (const id in c.hidden || {}) {
    if (!c.hidden[id]) continue;
    const section = document.getElementById(id);
    if (section) section.classList.add('is-off');
    all('a[href="#' + id + '"]').forEach(a => a.classList.add('is-off'));
  }
})();
