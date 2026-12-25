// Booking details, set in the site editor.
const CONTACT = (window.CONTENT || {}).contact || { phone: '', whatsapp: '', email: '' };

const root = document.documentElement;
const header = document.querySelector('header');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const film = document.querySelector('#intro-film');
const hero = document.querySelector('.hero');
const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
root.classList.add('enhanced');
menu.hidden = false;
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  if (open) nav.querySelector('a').focus({preventScroll:true});
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!document.querySelector('header').contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

// Three copies make the ribbon loop without a gap.
const strip = document.querySelector('.strip');
strip.after(strip.cloneNode(true), strip.cloneNode(true));


// The film plays, rests on the signature screen, then plays again.
const playback = document.querySelector('#playback');
const sound = document.querySelector('#sound');
let wanted = !calm.matches;   // false once the visitor pauses
let replay = 0;
function syncControls() {
  const playing = !film.paused || (film.ended && wanted);
  const silent = film.muted || film.volume === 0;
  playback.querySelector('span').textContent = playing ? 'Pause' : 'Play';
  playback.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
  sound.querySelector('span').textContent = silent ? 'Sound on' : 'Mute';
  sound.classList.toggle('audible', !silent);
}
// The signature still covers the film whenever it is not moving.
const still = on => hero.classList.toggle('still', on);
function tryPlay() {
  clearTimeout(replay);
  film.play().catch(() => { wanted = false; still(true); syncControls(); });
}
function rest() {
  clearTimeout(replay);
  film.pause();
}
film.addEventListener('playing', () => { still(false); syncControls(); });
film.addEventListener('pause', () => { still(true); syncControls(); });
film.addEventListener('volumechange', syncControls);
film.addEventListener('ended', () => {
  still(true);
  film.muted = true;          // sound is heard once, never on repeat
  syncControls();
  if (wanted) replay = setTimeout(tryPlay, 3500);
});
playback.addEventListener('click', () => {
  wanted = !(wanted && (!film.paused || film.ended));
  if (wanted) tryPlay(); else rest();
  syncControls();
});
sound.addEventListener('click', () => {
  const enable = film.muted || film.volume === 0;
  film.muted = !enable;
  if (enable) {                // start from the top so the music makes sense
    film.volume = 1;
    film.currentTime = 0;
    wanted = true;
    tryPlay();
  }
});
// Stop when the film is off screen, resume on return.
if (window.IntersectionObserver) {
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) rest();
    else if (wanted && !document.querySelector('dialog[open]')) tryPlay();
  }, { threshold: .15 }).observe(film);
}
playback.hidden = sound.hidden = false;
film.muted = true;
still(true);
syncControls();
if (wanted) tryPlay();
if (window.VTTCue && film.addTextTrack) {
  const captions = film.addTextTrack('captions', 'English', 'en');
  captions.mode = 'hidden';
  captions.addCue(new VTTCue(0, 2.4, '[Music builds with a swoosh]'));
  captions.addCue(new VTTCue(2.4, 7.8, '[Crowd cheering and applauding over music]'));
  captions.addCue(new VTTCue(7.8, 10, '[Music swells and fades]'));
}

// Booking
const digits = value => value.replace(/\D/g, '');
if (CONTACT.phone || CONTACT.whatsapp || CONTACT.email) {
  document.querySelectorAll('[data-contact]').forEach(el => el.hidden = false);
  document.querySelectorAll('[data-no-contact]').forEach(el => el.hidden = true);
  const link = (selector, value, href) => {
    const el = document.querySelector(selector);
    if (value) { el.href = href; el.hidden = false; }
  };
  link('[data-phone]', CONTACT.phone, 'tel:+' + digits(CONTACT.phone));
  link('[data-whatsapp]', CONTACT.whatsapp, 'https://wa.me/' + digits(CONTACT.whatsapp));
  link('[data-email]', CONTACT.email, 'mailto:' + CONTACT.email);
  const form = document.querySelector('#enquiry');
  form.hidden = !CONTACT.whatsapp && !CONTACT.email;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const d = new FormData(form);
    const text = `Hi Puvi, I’d like to book you.\nName: ${d.get('name')}\nEvent: ${d.get('type')}\nDate: ${d.get('date')}\nCity: ${d.get('city')}\n${d.get('details')}`;
    if (CONTACT.whatsapp) open('https://wa.me/' + digits(CONTACT.whatsapp) + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    else location.href = 'mailto:' + CONTACT.email + '?subject=Event%20enquiry&body=' + encodeURIComponent(text);
  });
}

// Event cards are built from events.js, which the photo manager writes.
const events = (window.EVENTS || []).filter(e => e.photos.length);
const gallery = document.querySelector('.gallery');
const filters = document.querySelector('.filters');
const source = (e, name) => 'photos/' + e.id + '/' + name;
const make = (tag, text, className) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
};
// One card per event; the card opens every photo of that event, each with its story.
const albumView = document.querySelector('#album');
const more = document.querySelector('.show-more');
// A photo only shows its own caption; the event story is never repeated under every photo.
const captionOf = (e, name) => (e.captions && e.captions[name]) || '';
const cards = events.map(e => {
  const card = make('button', '', 'card');
  card.type = 'button';
  card.dataset.group = e.category;
  card.setAttribute('aria-haspopup', 'dialog');
  const frame = make('span', '', 'frame');
  const img = make('img');
  img.loading = 'lazy'; img.alt = ''; img.src = source(e, e.photos[0]);
  frame.append(img);
  const words = make('span', '', 'words');
  words.append(make('small', e.kicker), make('b', e.title));
  card.append(frame, words);
  card.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#arrow"/></svg>');
  card.addEventListener('click', ev => openAlbum(e, ev));
  gallery.append(card);
  return card;
});
// A short mood animation when an event opens: balloons, confetti, spotlights or a shine.
function celebrate(e) {
  albumView.querySelector('.fx')?.remove();
  if (calm.matches) return;
  const mood = /birthday|kids/.test(e.id) ? 'balloons' : e.category === 'party' ? 'confetti' : e.category === 'stage' ? 'spotlight' : 'shine';
  const fx = make('div', '', 'fx ' + mood);
  fx.setAttribute('aria-hidden', 'true');
  const pieces = mood === 'spotlight' || mood === 'shine' ? 2 : innerWidth < 700 ? 12 : 20;
  for (let i = 0; i < pieces; i++) {
    const p = make('i');
    p.style.setProperty('--x', Math.round(Math.random() * 100) + '%');
    p.style.setProperty('--d', (Math.random() * 1.6).toFixed(2) + 's');
    p.style.setProperty('--t', (2.6 + Math.random() * 2).toFixed(2) + 's');
    p.style.setProperty('--h', Math.floor(Math.random() * 360));
    p.style.setProperty('--s', (0.7 + Math.random() * 0.8).toFixed(2));
    fx.append(p);
  }
  albumView.prepend(fx);
  setTimeout(() => fx.remove(), 5000);
}
// Browser history: each open view adds one entry; closing a view removes exactly the entries above its level.
let depth = 0;
let undo = 0, undoTimer = 0;
function settle(target) {
  if (depth <= target) return;
  undo += depth - target;
  depth = target;
  // One combined jump back, so two quick closes never cancel each other.
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => { const n = undo; undo = 0; history.go(-n); }, 60);
}
// Mask reveal: the new view opens as a circle growing from the tap point.
function reveal(dialog, ev) {
  if (calm.matches || !dialog.animate) return;
  const x = ev && ev.clientX ? ev.clientX : innerWidth / 2;
  const y = ev && ev.clientY ? ev.clientY : innerHeight / 2;
  dialog.animate(
    [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)` }],
    { duration: 750, easing: 'cubic-bezier(.7,0,.2,1)' });
}
function openAlbum(e, ev) {
  albumView.querySelector('small').textContent = e.kicker;
  albumView.querySelector('h3').textContent = e.title;
  albumView.querySelector('.album-head p').textContent = e.story;
  albumView.querySelector('.album-head span').textContent = e.photos.length + (e.photos.length > 1 ? ' photos' : ' photo');
  albumView.querySelector('.photos').replaceChildren(...e.photos.map((name, i) => {
    const button = make('button', '', 'photo');
    button.type = 'button';
    const img = make('img');
    img.loading = 'lazy'; img.alt = e.title + ', photo ' + (i + 1);
    img.addEventListener('load', () => img.classList.add('loaded'));
    img.src = source(e, name);
    button.append(img);
    if (captionOf(e, name)) button.append(make('span', captionOf(e, name)));
    button.addEventListener('click', ev => openStory(e, i, ev));
    return button;
  }));
  rest();
  history.pushState({ view: ++depth }, '');
  albumView.showModal();
  reveal(albumView, ev);
  celebrate(e);
  albumView.scrollTop = 0;
}
albumView.querySelector('.close').addEventListener('click', () => albumView.close());
albumView.querySelector('.back').addEventListener('click', () => albumView.close());
albumView.addEventListener('close', () => {
  settle(0);
  if (wanted) tryPlay();
});
let group = 'all';
function filterGallery(next, expanded = false) {
  const changed = next !== group;
  group = next;
  let matched = 0;
  cards.forEach(card => {
    const match = group === 'all' || card.dataset.group === group;
    if (match) matched++;
    card.hidden = !match || (!expanded && matched > 6);
    if (changed && !card.hidden) { card.style.setProperty('--i', matched - 1); card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); }
  });
  more.hidden = expanded || matched <= 6;
  for (const button of filters.children) button.setAttribute('aria-pressed', String(button.dataset.filter === group));
  document.querySelector('#count').textContent = ((window.CONTENT || {}).texts || {}).events_hint ?? 'Select an event to see all its photos and stories.';
}
more.addEventListener('click', () => {
  filterGallery(group, true);
  const next = cards.filter(c => !c.hidden)[6];
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest' });
});
filters.hidden = false;
filterGallery('all');
filters.addEventListener('click', event => {
  if (event.target.dataset.filter) filterGallery(event.target.dataset.filter);
});

// Story slideshow
const viewer = document.querySelector('#story');
const slides = [...viewer.querySelectorAll('.slide')];
const thumbs = viewer.querySelector('.thumbs');
const auto = viewer.querySelector('.auto');
let album, current = 0, front = 0, timer = 0, playing = false;
function schedule() {
  clearTimeout(timer);
  auto.textContent = playing ? 'Pause' : 'Play';
  if (playing && viewer.open && album.photos.length > 1) timer = setTimeout(() => show(current + 1), 4500);
}
function show(index) {
  current = (index + album.photos.length) % album.photos.length;
  front = 1 - front;
  const img = slides[front];
  img.src = source(album, album.photos[current]);
  img.alt = album.title + ', photo ' + (current + 1);
  slides.forEach((s, i) => s.classList.toggle('on', i === front));
  slides[1 - front].alt = '';
  const line = viewer.querySelector('.story-text p');
  line.textContent = captionOf(album, album.photos[current]);
  line.hidden = !line.textContent;
  viewer.querySelector('.position').textContent = (current + 1) + ' / ' + album.photos.length;
  [...thumbs.children].forEach((t, i) => t.setAttribute('aria-current', String(i === current)));
  const t = thumbs.children[current];
  thumbs.scrollTo({ left: t.offsetLeft - thumbs.clientWidth / 2 + t.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  schedule();
}
function openStory(e, start = 0, ev) {
  album = e;
  viewer.querySelector('small').textContent = e.kicker;
  viewer.querySelector('h3').textContent = e.title;
    thumbs.replaceChildren(...e.photos.map((name, i) => {
    const button = make('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Photo ' + (i + 1));
    const img = make('img');
    img.loading = 'lazy'; img.alt = ''; img.src = source(e, name);
    button.append(img);
    button.addEventListener('click', () => show(i));
    return button;
  }));
  const single = e.photos.length < 2;
  viewer.querySelectorAll('.prev, .next, .auto, .thumbs').forEach(el => el.hidden = single);
  playing = !calm.matches;
  rest();
  history.pushState({ view: ++depth }, '');
  viewer.showModal();
  reveal(viewer, ev);
  show(start);
}
auto.addEventListener('click', () => { playing = !playing; schedule(); });
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.querySelector('.back').addEventListener('click', () => viewer.close());
viewer.querySelector('.prev').addEventListener('click', () => show(current - 1));
viewer.querySelector('.next').addEventListener('click', () => show(current + 1));
viewer.addEventListener('close', () => {
  clearTimeout(timer);
  settle(albumView.open ? 1 : 0);   // a photo viewer opened on its own (editor sections) has no event page under it
  if (wanted && !albumView.open) tryPlay();
});
// The browser's Back button steps out one layer (photo -> event -> page) instead of leaving the site.
if (history.state && history.state.view) history.replaceState(null, '');
addEventListener('popstate', () => {
  const level = (history.state && history.state.view) || 0;
  const open = (albumView.open ? 1 : 0) + (viewer.open ? 1 : 0);
  if (level > open) { history.replaceState(null, ''); depth = 0; return; }   // a stale entry reached with Forward
  depth = level;
  if (viewer.open && level < (albumView.open ? 2 : 1)) viewer.close();
  if (albumView.open && level < 1) albumView.close();
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') show(current - 1);
  if (event.key === 'ArrowRight') show(current + 1);
});
let touch = null;
const stage = viewer.querySelector('.slides');
stage.addEventListener('touchstart', event => { touch = event.touches[0].clientX; }, { passive: true });
stage.addEventListener('touchend', event => {
  const moved = event.changedTouches[0].clientX - touch;
  if (Math.abs(moved) > 50) show(current + (moved < 0 ? 1 : -1));
});

// Gentle fade-up as sections scroll into view.
if (window.IntersectionObserver && !calm.matches) {
  const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('shown');
    watcher.unobserve(entry.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.print, .story, .kicker, h2, .card, .logos img, .links a, .club-inner > *, #enquiry').forEach((el, n) => {
    const siblings = el.parentElement ? [...el.parentElement.children].filter(c => c.tagName === el.tagName) : [];
    el.style.setProperty('--i', Math.min(siblings.indexOf(el), 6));
    el.classList.add('reveal');
    watcher.observe(el);
  });
}

// The events figure counts up once.
const figure = document.querySelector('[data-count]');
if (figure && !calm.matches) {
  const goal = Number(figure.dataset.count);
  let began = 0;
  const step = time => {
    began ||= time;
    const done = Math.min(1, (time - began) / 1600);
    figure.textContent = Math.round(goal * (1 - (1 - done) ** 3)) + '+';
    if (done < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Thin red progress line across the top while scrolling.
(() => {
  const bar = document.createElement('div');
  bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();
