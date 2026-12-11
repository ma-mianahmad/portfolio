const windows = [...document.querySelectorAll<HTMLElement>('[data-window]')];
const tasks = [...document.querySelectorAll<HTMLButtonElement>('[data-task]')];
const startButton = document.querySelector<HTMLButtonElement>('.start-button')!;
const startMenu = document.querySelector<HTMLElement>('#start-menu')!;
const grid = document.querySelector<HTMLElement>('.window-grid')!;
const mobile = matchMedia('(max-width: 760px)');
const defaults = windows.filter((window) => window.hasAttribute('data-default'));
const routeWindow = windows.find((window) => window.classList.contains('detail-window'));
const opened = new Set(windows);
const minimized = new Set<HTMLElement>();
const maximized = new Set<HTMLElement>();
const origins = new Map<HTMLElement, HTMLElement>();
let focusOrder = [...defaults].reverse();
if (routeWindow) focusOrder.push(routeWindow);
let active: HTMLElement | undefined = routeWindow ?? defaults[0];
let view: HTMLElement | undefined;

function isDetail(window: HTMLElement) {
  return !window.hasAttribute('data-default');
}

function isVisible(window: HTMLElement) {
  return opened.has(window) && !minimized.has(window);
}

function render() {
  view = active && (isDetail(active) || maximized.has(active)) ? active : undefined;
  document.body.toggleAttribute('data-focused-window', Boolean(view));
  document.body.toggleAttribute('data-route-visible', view === routeWindow && Boolean(routeWindow));
  grid.inert = Boolean(view && isDetail(view));

  for (const window of windows) {
    const id = window.dataset.window;
    const task = tasks.find((button) => button.dataset.task === id)!;
    const maximize = window.querySelector<HTMLButtonElement>('[data-command="maximize"]')!;
    const expanded = maximized.has(window);
    const verb = expanded ? 'Restore' : 'Maximize';

    window.hidden = !isVisible(window) || (isDetail(window) && view !== window);
    window.inert = Boolean(view && view !== window && (mobile.matches || !isDetail(view)));
    window.toggleAttribute('data-active', active === window);
    window.toggleAttribute('data-maximized', expanded);
    maximize.setAttribute('aria-label', `${verb} ${maximize.dataset.label}`);
    maximize.title = verb;
    task.hidden = !opened.has(window);
    task.setAttribute('aria-pressed', String(active === window));
    task.toggleAttribute('data-minimized', minimized.has(window));
  }
}

function activate(window: HTMLElement, focus = true) {
  const previousView = view;
  active = window;
  focusOrder = [...focusOrder.filter((entry) => entry !== window), window];
  render();
  if (focus) window.focus({ preventScroll: true });
  if (mobile.matches && view && view !== previousView) {
    window.scrollIntoView({ block: 'start' });
  }
}

function show(window: HTMLElement, origin: HTMLElement) {
  if (!isVisible(window) || active !== window) origins.set(window, origin);
  opened.add(window);
  minimized.delete(window);
  activate(window);
}

function restoreFocus(origin?: HTMLElement) {
  if (origin && origin.getClientRects().length && !origin.closest('[inert]')) {
    origin.focus({ preventScroll: !mobile.matches });
  } else if (active) {
    active.focus({ preventScroll: true });
  } else {
    document.querySelector<HTMLButtonElement>('.task-home')?.focus();
  }
}

function dismiss(window: HTMLElement, minimize: boolean) {
  const returnPath = document.body.dataset.routeReturn;
  if (!minimize && window === routeWindow && returnPath) {
    const previous = document.referrer && new URL(document.referrer);
    const desktopPath = document.querySelector<HTMLAnchorElement>('.task-home')!.pathname;
    if (history.length > 1 && previous &&
        previous.origin === location.origin && previous.pathname.startsWith(desktopPath) &&
        previous.pathname !== location.pathname && !previous.pathname.endsWith('.html')) {
      history.back();
    } else {
      location.assign(returnPath);
    }
    return;
  }
  if (minimize) {
    minimized.add(window);
  } else {
    opened.delete(window);
    minimized.delete(window);
    maximized.delete(window);
  }
  const origin = origins.get(window);
  if (!minimize) origins.delete(window);
  if (active === window) active = focusOrder.findLast(isVisible);
  render();
  restoreFocus(origin);
}

function home() {
  opened.clear();
  defaults.forEach((window) => opened.add(window));
  minimized.clear();
  maximized.clear();
  origins.clear();
  focusOrder = [...defaults].reverse();
  activate(defaults[0]);
  scrollTo(0, 0);
}

function toggleStart(open: boolean, returnFocus = false) {
  startMenu.hidden = !open;
  startButton.setAttribute('aria-expanded', String(open));
  if (open) startMenu.querySelector('a')?.focus();
  if (returnFocus) startButton.focus();
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const button = event.target.closest<HTMLButtonElement>('button');
  if (button === startButton) {
    const opening = startMenu.hasAttribute('hidden');
    toggleStart(opening, !opening);
    return;
  }

  toggleStart(false);
  const shortcut = event.target.closest<HTMLElement>('[data-open]')?.dataset.open;
  if (shortcut) {
    event.preventDefault();
    if (shortcut === 'home') {
      home();
      return;
    }
    if (shortcut === 'whats-new') {
      if (view && mobile.matches) home();
      const note = document.querySelector<HTMLElement>('.sticky-note');
      note?.focus({ preventScroll: true });
      note?.scrollIntoView({ block: 'nearest' });
      return;
    }
  }

  if (button?.dataset.task) {
    const window = windows.find((entry) => entry.dataset.window === button.dataset.task)!;
    if (active === window && isVisible(window)) {
      dismiss(window, true);
      button.focus();
    } else {
      show(window, button);
    }
    return;
  }

  const window = event.target.closest<HTMLElement>('[data-window]');
  if (!window) return;
  switch (button?.dataset.command) {
    case 'close':
    case 'minimize':
      dismiss(window, button.dataset.command === 'minimize');
      break;
    case 'maximize':
      if (maximized.has(window)) maximized.delete(window);
      else maximized.add(window);
      activate(window, false);
      break;
    default:
      if (active !== window) activate(window, false);
  }
});

document.addEventListener('focusin', (event) => {
  if (!(event.target instanceof Element)) return;
  const window = event.target.closest<HTMLElement>('[data-window]');
  if (window && window !== active && isVisible(window)) activate(window, false);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!startMenu.hidden) toggleStart(false, true);
  else if (active && isDetail(active)) dismiss(active, false);
});

mobile.addEventListener('change', render);
render();
if (routeWindow && !location.hash) routeWindow.focus({ preventScroll: true });
if (!routeWindow && ['#blog', '#contact'].includes(location.hash)) {
  const link = document.querySelector<HTMLAnchorElement>(location.hash);
  if (link) location.replace(link.href);
}

const clock = document.querySelector<HTMLElement>('.clock')!;
const time = clock.querySelector('time')!;
const formatTime = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
function updateClock() {
  const now = new Date();
  time.dateTime = now.toISOString();
  time.textContent = formatTime.format(now);
}
updateClock();
clock.hidden = false;
setInterval(updateClock, 1000);
