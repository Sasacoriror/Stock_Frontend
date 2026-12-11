// Dynamically loading and inserting html components into the review page

const components = [
  ['searchLanding', 'components/Landing.html'],
  ['reviewHeader', 'components/PageHeader.html'],
  ['stockOverview', 'components/StockOverview.html'],
  ['tabNavigation', 'components/TabNavigation.html'],
  ['summaryTabSlot', 'components/tabs/Summary.html'],
  ['dividendTabSlot', 'components/tabs/Dividend.html'],
  ['analystTabSlot', 'components/tabs/Analyst.html']
];

export async function loadReviewComponents() {
  const loaded = await Promise.all(components.map(async ([targetId, path]) => {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`Could not load ${path}: ${response.status} ${response.statusText}`);
    }
    return [targetId, await response.text()];
  }));

  loaded.forEach(([targetId, markup]) => {
    const target = document.getElementById(targetId);
    if (!target) throw new Error(`Component target #${targetId} was not found`);
    target.innerHTML = markup;
  });
}
