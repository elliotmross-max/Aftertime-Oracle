/* Stargate is a visual instrument with a persistent navigation and performance strip. */
(() => {
  'use strict';
  let instance;
  function mount(root) {
    if (!root || root.querySelector('.gate-page-nav')) return instance;
    const take = selector => root.querySelector(selector) || document.querySelector(selector);
    const groups = [
      ['WORLD', [take('.environment-panel')]],
      ['TRAVEL', [take('#flight-console')]],
      ['LOCATION / TIME', [take('#world-locations'), take('#time-travel')]],
      ['ART / DANCE', [take('#art-direction')]],
      ['SOURCES', [take('.source-card'), take('#web-video'), take('.capture-tools')]],
      ['SCENE MODES', [take('#scene-tabs')]],
      ['LAYERS', [take('#video-layers'), take('#move-mirror')]],
      ['COLOR', [take('#field-palettes')]],
      ['PROJECTION', [take('#projection-lab')]],
      ['GLOBAL FX', [take('#global-video-fx')]],
      ['TOUCH', [take('#touch-settings')]],
      ['PERFORMANCE', [take('#visual-performance')]],
      ['SCOPE OVERLAY', [take('#scope-overlay')]],
      ['IMAGE FINISH', [take('#image-finish'), take('#post-fx')]],
      ['FILM / TEXTURE', [take('#film-lab'), take('#field-textures')]],
      ['SHAPES', [take('#shape-elements')]],
      ['SIGNAL', [take('#spectrum-display'), take('#signal-lab'), take('#field-presence')]],
      ['VISUAL SEQUENCE', [take('#visual-clips'), take('#visual-automation')]],
      ['MIDI MAP', [take('#video-midi-map')]],
      ['PLAYLIST', [take('#field-playlist')]],
      ['TITLE', [take('#text-panel')]]
    ].map(([name, nodes]) => [name, nodes.filter(Boolean)]).filter(([, nodes]) => nodes.length);
    const categories = [
      ['WORLD', ['WORLD', 'LOCATION / TIME', 'PLAYLIST']],
      ['TRAVEL', ['TRAVEL']],
      ['CULTURE', ['ART / DANCE']],
      ['MEDIA', ['SOURCES', 'SCENE MODES', 'LAYERS']],
      ['COLOR', ['COLOR', 'IMAGE FINISH']],
      ['FX', ['PROJECTION', 'GLOBAL FX', 'TOUCH', 'PERFORMANCE']],
      ['DETAIL', ['FILM / TEXTURE', 'SHAPES', 'SIGNAL']],
      ['CONTROL', ['VISUAL SEQUENCE', 'MIDI MAP']],
      ['DISPLAY', ['SCOPE OVERLAY', 'TITLE']]
    ];
    const pageByName = new Map(groups.map(([name], index) => [name, index]));
    const categoryFor = name => categories.findIndex(([, pages]) => pages.includes(name));
    const nav = document.createElement('nav');
    nav.className = 'gate-page-nav';
    nav.setAttribute('aria-label', 'Stargate controls');
    const actions = document.createElement('div');
    actions.className = 'gate-action-bar';
    actions.setAttribute('aria-label', 'Stargate performance controls');
    const existingActions = document.querySelector('.startup-random-actions');
    if (existingActions) actions.append(existingActions);
    nav.append(actions);

    const categoryRow = document.createElement('div');
    categoryRow.className = 'gate-section-tabs';
    categoryRow.setAttribute('aria-label', 'Stargate categories');
    const pageRow = document.createElement('div');
    pageRow.className = 'gate-bank-tabs';
    pageRow.setAttribute('aria-label', 'Pages in selected Stargate category');
    const searchWrap = document.createElement('label');
    searchWrap.className = 'gate-search-wrap';
    searchWrap.textContent = 'FIND CONTROL ';
    const search = document.createElement('input');
    search.type = 'search'; search.className = 'gate-control-search';
    search.placeholder = 'Search all visual controls';
    search.setAttribute('aria-label', 'Search all Stargate controls');
    searchWrap.append(search);
    const searchStatus = document.createElement('output');
    searchStatus.className = 'gate-search-status';
    searchStatus.setAttribute('aria-live', 'polite');
    nav.append(categoryRow, pageRow, searchWrap, searchStatus);

    const content = document.createElement('div');
    content.className = 'gate-page-content';
    content.setAttribute('aria-live', 'polite');
    const panels = groups.map(([name, nodes]) => {
      const panel = document.createElement('section');
      panel.className = 'gate-page-panel';
      panel.dataset.gatePage = name;
      panel.setAttribute('aria-label', name);
      const fold = document.createElement('details');
      fold.className = 'gate-section-fold'; fold.open = true;
      const summary = document.createElement('summary'); summary.textContent = name;
      const body = document.createElement('div'); body.className = 'gate-section-body';
      nodes.forEach(node => body.append(node));
      fold.append(summary, body); panel.append(fold); content.append(panel);
      return panel;
    });
    root.querySelector('.hero-copy')?.remove();
    for (const node of [...root.children]) if (node.tagName === 'H3' || node.tagName === 'P') node.remove();
    root.prepend(nav, content);

    let activePage = pageByName.has('WORLD') ? 'WORLD' : groups[0]?.[0];
    let activeCategory = categoryFor(activePage);
    let allMode = false;
    function buildPages(categoryIndex) {
      pageRow.replaceChildren();
      if (categoryIndex < 0) return;
      const names = categories[categoryIndex][1].filter(name => pageByName.has(name));
      for (const name of names) {
        const button = document.createElement('button');
        button.type = 'button'; button.dataset.gatePage = name; button.textContent = name;
        button.setAttribute('aria-pressed', String(!allMode && name === activePage));
        button.classList.toggle('active', !allMode && name === activePage);
        button.addEventListener('click', () => showPage(name));
        pageRow.append(button);
      }
    }
    function markCategory() {
      categoryRow.querySelectorAll('button').forEach(button => {
        const selected = button.dataset.gateCategory === (allMode ? 'all' : categories[activeCategory]?.[0]);
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    }
    function showPage(name) {
      if (!pageByName.has(name)) return false;
      activePage = name; activeCategory = categoryFor(name); allMode = false;
      search.value = ''; searchStatus.textContent = '';
      panels.forEach((panel, index) => { panel.hidden = groups[index][0] !== name; });
      buildPages(activeCategory); markCategory();
      content.dataset.view = 'page';
      return true;
    }
    function showAll(query = '') {
      allMode = true;
      const needle = query.trim().toLocaleLowerCase();
      let shown = 0;
      panels.forEach((panel, index) => {
        const match = !needle || (groups[index][0] + ' ' + panel.textContent).toLocaleLowerCase().includes(needle);
        panel.hidden = !match;
        if (match) { shown++; panel.querySelector('details').open = true; }
      });
      activeCategory = -1; buildPages(-1); markCategory();
      categoryRow.querySelectorAll('[data-gate-category="all"]').forEach(button => {
        button.classList.add('active'); button.setAttribute('aria-pressed', 'true');
      });
      content.dataset.view = 'all';
      searchStatus.textContent = needle ? `${shown} control groups match` : 'All Stargate control groups';
    }
    const allButton = document.createElement('button');
    allButton.type = 'button'; allButton.dataset.gateCategory = 'all'; allButton.textContent = 'ALL CONTROLS';
    allButton.addEventListener('click', () => { search.value = ''; showAll(); });
    categoryRow.append(allButton);
    categories.forEach(([name]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.gateCategory = name; button.textContent = name;
      button.addEventListener('click', () => {
        const first = categories.find(([category]) => category === name)?.[1].find(pageByName.has.bind(pageByName));
        if (first) showPage(first);
      });
      categoryRow.append(button);
    });
    search.addEventListener('input', () => search.value.trim() ? showAll(search.value) : showPage(activePage));

    panels.forEach(panel => panel.hidden = true);
    const requested = new URLSearchParams(window.location.search).get('gateSection');
    if (pageByName.has(requested)) {
      document.body.classList.add('gate-section-popout');
      const heading = document.createElement('header'); heading.className = 'section-popout-heading';
      const title = document.createElement('strong'); title.textContent = 'STARGATE / ' + requested;
      const close = document.createElement('button'); close.type = 'button'; close.textContent = 'CLOSE WINDOW';
      close.addEventListener('click', () => window.close());
      heading.append(title, close); root.prepend(heading); showPage(requested);
    } else showPage(activePage);
    instance = { open(name) { if (name === 'ALL CONTROLS') { showAll(); return true; } return showPage(name); }, showAll };
    return instance;
  }
  window.aftertimeStargatePages = { mount(root) { return mount(root); }, open(name) { return instance?.open(name); } };
})();
