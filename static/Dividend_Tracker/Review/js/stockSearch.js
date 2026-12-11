import { state } from './state.js';
import { fetchJson } from './api.js';
import { $, setChangeColor } from './dom.js';
import { getSummaryAndDividendData } from './research.js';

export function showResearchView() {
  const landing = $('#searchLanding');
  const researchApp = $('#researchApp');
  const sidebar = $('#sidebar');
  const searchForm = $('#stockSearchForm');
  const researchSearchSlot = $('#researchSearchSlot');

  if (landing) landing.classList.add('is-hidden');
  if (researchApp) researchApp.classList.remove('is-hidden');
  if (sidebar) sidebar.classList.remove('is-hidden');
  if (searchForm && researchSearchSlot) researchSearchSlot.appendChild(searchForm);
}

export async function sendTicker() {
  const ticker = $('#stockInput')?.value.trim().toUpperCase();

  if (!ticker) return;
  
  window.history.pushState({}, '', `?ticker=${encodeURIComponent(ticker)}`);
  await loadTicker(ticker);
}

export async function loadTicker(ticker) {
  state.ticker1 = ticker.toUpperCase();
  state.currentPage = 0;

  $('#searchBtn').disabled = true;
  $('#searchBtn').textContent = 'Loading…';

  try {
    const data = await fetchJson(`http://localhost:8080/api/v1/search/${encodeURIComponent(state.ticker1)}`);

    showBasicStockTable(data);
    await getSummaryAndDividendData(state.ticker1);
    showResearchView();

  } catch (error) {

    alert(`Unable to load ${state.ticker1}: ${error.message}`);

  } finally {

    $('#searchBtn').disabled = false;
    $('#searchBtn').innerHTML = 'Search stock <span aria-hidden="true">→</span>';
  }
}

export function showBasicStockTable(data) {
  const tbody = $('#searchTable1 tbody');
  tbody.innerHTML = '';
  const tr = document.createElement('tr');

  const fields = ['ticker', 'company_Name', 'current_Stock_Price', 'days_Change_Dollars', 'days_Change_Percent'];

  fields.forEach(key => {
    const td = document.createElement('td');
    const raw = data[key];

    let value = raw ?? '—';

    if (raw !== null && raw !== undefined && key === 'days_Change_Percent') value = `${Number(raw).toFixed(2)}%`;
    if (raw !== null && raw !== undefined && ['current_Stock_Price', 'days_Change_Dollars'].includes(key)) value = `$${Number(raw).toFixed(2)}`;
    td.textContent = value;
    
    if (['days_Change_Dollars', 'days_Change_Percent'].includes(key)) setChangeColor(td, raw);
    tr.appendChild(td);
  });

  const actionTd = document.createElement('td');
  const button = document.createElement('button');

  button.className = data.inside_Watchlist ? 'watchlist-btn remove-btn' : 'watchlist-btn add-btn';
  button.textContent = data.inside_Watchlist ? 'Remove' : 'Add to watchlist';
  button.onclick = () => data.inside_Watchlist
    ? removeFromWatchlist(data.id_Of_Stock, data.ticker, button)
    : addToWatchlist(data.ticker, button);

  actionTd.appendChild(button);
  tr.appendChild(actionTd);
  tbody.appendChild(tr);
}

export async function addToWatchlist(ticker, button) {
  try {
    const response = await fetch('http://localhost:8080/api/v1/addWatchlist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stockTickerInn: ticker })
    });

    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    
    const id = await response.json();
    
    button.textContent = 'Remove'; button.className = 'watchlist-btn remove-btn';
    button.onclick = () => removeFromWatchlist(id, ticker, button);
  } catch (error) { 

    alert(`Could not add stock: ${error.message}`); 
  }
}

export async function removeFromWatchlist(id, ticker, button) {
  try {
    const response = await fetch(`http://localhost:8080/api/v1/deleteWatchlist/${id}`, { 
      method: 'DELETE' 
    });

    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);

    button.textContent = 'Add to watchlist'; button.className = 'watchlist-btn add-btn';
    button.onclick = () => addToWatchlist(ticker, button);
  } catch (error) { 
    alert(`Could not remove stock: ${error.message}`); 
  }
}
