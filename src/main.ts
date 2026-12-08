/**
 * Everything on the page works without this file: the content is plain HTML.
 * This adds the sticky header state, the phone menu, the screenshot tour that
 * follows the scroll, the hero film, and sending the demo form without
 * leaving the page.
 */

import film1440 from './video/alloc8-tour-1440.mp4';
import film1080 from './video/alloc8-tour-1080.mp4';
import film720 from './video/alloc8-tour-720.mp4';

const $ = <T extends Element>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector);
const $$ = <T extends Element>(selector: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(selector));

/* ---------- Header ---------- */

const header = $<HTMLElement>('.site-header');
if (header) {
  const update = () => header.classList.toggle('is-stuck', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

/* ---------- Phone menu ---------- */

const toggle = $<HTMLButtonElement>('.nav-toggle');
const toggleLabel = $<HTMLElement>('.nav-toggle-label');
const navList = $<HTMLElement>('.nav-list');
if (toggle && toggleLabel && navList) {
  const setOpen = (open: boolean) => {
    navList.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggleLabel.textContent = open ? 'Close' : 'Menu';
  };
  toggle.addEventListener('click', () =>
    setOpen(toggle.getAttribute('aria-expanded') !== 'true')
  );
  navList.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
}

/* ---------- Which section is on screen ---------- */

const navLinks = $$<HTMLAnchorElement>('.nav-list a[href^="#"]');
const sections = navLinks
  .map((link) => $<HTMLElement>(link.getAttribute('href') ?? ''))
  .filter((section): section is HTMLElement => section !== null);

if (sections.length && 'IntersectionObserver' in window) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const link of navLinks) {
          if (link.getAttribute('href') === `#${entry.target.id}`) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        }
      }
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  sections.forEach((section) => spy.observe(section));
}

/* ---------- Tour ---------- */

const steps = $$<HTMLElement>('.tour .step');
const shots = $$<HTMLElement>('.tour .shot');

function showStep(index: number) {
  steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
  shots.forEach((shot, i) => {
    shot.classList.toggle('is-active', i === index);
    shot.classList.toggle('is-past', i < index);
  });
}

if (steps.length && 'IntersectionObserver' in window) {
  showStep(0);
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) showStep(steps.indexOf(entry.target as HTMLElement));
      }
    },
    { rootMargin: '-50% 0px -50% 0px' }
  );
  steps.forEach((step) => watcher.observe(step));
}

/* ---------- Hero film ----------
   The still picture is what the page loads with. Once everything else has
   arrived, the film is fetched in the background and laid over the picture;
   it plays while at least half of it is on screen and pauses when it is not.
   `film-on` is set in the page head, and is missing where the visitor has
   asked for less motion or less data. */

const film = $<HTMLElement>('#hero-film');
const filmVideo = film ? $<HTMLVideoElement>('video', film) : null;
const filmButton = film ? $<HTMLButtonElement>('.film-toggle', film) : null;
const filmBar = film ? $<HTMLElement>('.film-bar span', film) : null;

if (
  film &&
  filmVideo &&
  filmButton &&
  filmBar &&
  document.documentElement.classList.contains('film-on') &&
  'IntersectionObserver' in window
) {
  let loaded = false;
  let inView = false;
  let stopped = false; // the visitor pressed pause, or the browser refused to autoplay
  let frame = 0;

  const play = () => {
    filmVideo.play().catch(() => {
      // Autoplay is blocked (Low Power Mode, for one): leave the button to start it.
      stopped = true;
    });
  };

  const sync = () => {
    if (!loaded) return;
    if (inView && !stopped && !document.hidden) play();
    else filmVideo.pause();
  };

  const tick = () => {
    if (filmVideo.duration) filmBar.style.setProperty('--played', String(filmVideo.currentTime / filmVideo.duration));
    frame = requestAnimationFrame(tick);
  };

  const load = () => {
    const stage = film.parentElement;
    const pixels = (stage ? stage.clientWidth : window.innerWidth) * (window.devicePixelRatio || 1);
    // The smallest file that still looks sharp at the size it is shown.
    filmVideo.src = pixels > 2200 ? film1440 : pixels > 1400 ? film1080 : film720;
    filmVideo.preload = 'auto';
    filmVideo.load();
    film.hidden = false;
    loaded = true;
    sync();
  };

  filmVideo.addEventListener('playing', () => {
    film.classList.add('is-on', 'is-playing');
    filmButton.setAttribute('aria-label', 'Pause the film');
    cancelAnimationFrame(frame);
    tick();
  });

  filmVideo.addEventListener('pause', () => {
    film.classList.remove('is-playing');
    filmButton.setAttribute('aria-label', 'Play the film');
    cancelAnimationFrame(frame);
  });

  // If the file cannot be played, go back to the picture alone.
  filmVideo.addEventListener('error', () => {
    cancelAnimationFrame(frame);
    film.hidden = true;
  });

  filmButton.addEventListener('click', () => {
    stopped = !filmVideo.paused;
    if (stopped) filmVideo.pause();
    else play();
  });

  new IntersectionObserver(
    ([entry]) => {
      inView = entry.intersectionRatio >= 0.5;
      sync();
    },
    { threshold: [0, 0.5, 1] },
  ).observe(film.parentElement ?? film);

  document.addEventListener('visibilitychange', sync);

  const whenIdle = () =>
    'requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 2500 }) : setTimeout(load, 300);
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle, { once: true });
}

/* ---------- Demo form ---------- */

const form = $<HTMLFormElement>('#demo-form');
const sent = $<HTMLElement>('#demo-sent');
const statusBox = $<HTMLElement>('#demo-status');

function fieldError(input: HTMLInputElement | HTMLTextAreaElement, message: string) {
  const slot = $<HTMLElement>(`#${input.id}-error`);
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (slot) {
    slot.textContent = message;
    slot.hidden = !message;
  }
}

function validate(target: HTMLFormElement): boolean {
  let firstBad: HTMLElement | null = null;
  const required = $$<HTMLInputElement>('[required]', target);
  for (const input of required) {
    const value = input.value.trim();
    let message = '';
    if (!value) {
      message = `Enter ${input.dataset.label ?? 'this'}.`;
    } else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      message = 'Enter an email address like name@university.ac.uk.';
    }
    fieldError(input, message);
    if (message && !firstBad) firstBad = input;
  }
  firstBad?.focus();
  return !firstBad;
}

if (form && sent && statusBox) {
  form.noValidate = true;

  form.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.getAttribute('aria-invalid') === 'true') fieldError(input, '');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    statusBox.hidden = true;
    if (!validate(form)) return;

    const button = $<HTMLButtonElement>('button[type="submit"]', form);
    const label = button?.textContent ?? '';
    if (button) {
      button.disabled = true;
      button.textContent = 'Sending…';
    }

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json().catch(() => ({ ok: false }));
      if (!response.ok || !result.ok) throw new Error('not sent');

      form.hidden = true;
      sent.hidden = false;
      sent.focus();
    } catch {
      statusBox.hidden = false;
      statusBox.focus();
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = label;
      }
    }
  });
}

/* Returning from the no-JavaScript form post. */
const returned = new URLSearchParams(location.search).get('sent');
if (form && sent && returned === '1') {
  form.hidden = true;
  sent.hidden = false;
} else if (returned === '0') {
  const status = document.getElementById('demo-status');
  if (status) status.hidden = false;
}

export {};
