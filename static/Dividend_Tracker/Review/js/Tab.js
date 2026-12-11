// Tab navigation for the Stock Research page.
export function initializeTabs() {
  const tabButtons = [...document.querySelectorAll('.tab-nav .tab-item')];
  const tabPanels = [...document.querySelectorAll('.tab-content')];

  function activateTab(tabId) {
    tabPanels.forEach(panel => {
      const active = panel.id === tabId;
      panel.style.display = active ? 'block' : 'none';
      panel.setAttribute('aria-hidden', String(!active));
    });

    tabButtons.forEach(button => {
      const active = button.dataset.tab === tabId;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
  }

  tabButtons.forEach(button => {
    button.addEventListener('click', () => activateTab(button.dataset.tab));
  });

  const initialTab = tabButtons.find(button => button.classList.contains('active'))?.dataset.tab
    ?? tabButtons[0]?.dataset.tab;
  if (initialTab) activateTab(initialTab);
}
