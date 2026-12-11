// Small shared DOM and formatting for better viewing.
export const $ = (selector) => document.querySelector(selector);

export function setChangeColor(element, value) {
  const number = Number.parseFloat(value);
  if (Number.isFinite(number)) element.classList.add(number > 0 ? 'positive' : number < 0 ? 'negative' : 'neutral');
}

export function setText(selector, value, fallback = '—') {
  const element = $(selector);
  if (element) element.textContent = value === null || value === undefined || value === '' ? fallback : value;
}

export function formatMoney(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `$${number.toFixed(2)}` : '—';
}
