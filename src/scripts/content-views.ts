const explorer = document.querySelector<HTMLElement>('[data-article-explorer]');

if (explorer) {
  const filters = explorer.querySelector<HTMLElement>('[data-filters]')!;
  const search = explorer.querySelector<HTMLInputElement>('[data-search]')!;
  const category = explorer.querySelector<HTMLSelectElement>('[data-category]')!;
  const results = explorer.querySelector<HTMLElement>('[data-results]')!;
  const empty = explorer.querySelector<HTMLElement>('[data-empty]')!;
  const entries = [...results.querySelectorAll<HTMLElement>('[data-article]')];
  const viewButtons = [...explorer.querySelectorAll<HTMLButtonElement>('[data-view]')];
  const key = 'mianos-article-explorer';
  let view = 'list';

  try {
    const saved = new URLSearchParams(sessionStorage.getItem(key) ?? '');
    search.value = saved.get('q') ?? '';
    const previousCategory = saved.get('category');
    if ([...category.options].some(({ value }) => value === previousCategory)) {
      category.value = previousCategory!;
    }
    if (saved.get('view') === 'icons') view = 'icons';
  } catch {
    // Keep filters functional when browser storage is unavailable.
  }

  function updateArticles() {
    const words = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    for (const entry of entries) {
      const text = entry.dataset.searchText!.toLocaleLowerCase();
      const matchesCategory = !category.value || category.value === entry.dataset.articleCategory;
      entry.hidden = !matchesCategory || !words.every((word) => text.includes(word));
    }
    empty.hidden = entries.some((entry) => !entry.hidden);
    results.dataset.layout = view;
    viewButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    try {
      const state = new URLSearchParams({ q: search.value, category: category.value, view });
      sessionStorage.setItem(key, state.toString());
    } catch {
      // The current view still works without saved state.
    }
  }

  search.addEventListener('input', updateArticles);
  category.addEventListener('change', updateArticles);
  for (const button of viewButtons) button.addEventListener('click', () => {
    view = button.dataset.view!;
    updateArticles();
  });
  updateArticles();
  filters.hidden = false;
}

for (const tablist of document.querySelectorAll<HTMLElement>('[data-tablist]')) {
  const tabs = [...tablist.querySelectorAll<HTMLButtonElement>('button')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')!)!);
  tablist.setAttribute('role', 'tablist');
  tablist.hidden = false;

  function select(index: number, focus = false) {
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !selected;
    });
    if (focus) tabs[index].focus();
  }

  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', (event) => {
      const keys: Record<string, number> = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      select(keys[event.key], true);
    });
  });
  select(0);
}
