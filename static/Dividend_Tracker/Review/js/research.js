//import { state } from './state.js';
import { fetchJson } from './api.js';
import { $, setChangeColor } from './dom.js';
import { createPriceChart } from './charts.js';
import { renderAnalystData } from './analyst.js';
import { getDividendHistory, getAllDividendHistoryForChart } from './dividendHistory.js';
import { getDividendYieldHistory } from './dividendYield.js';


//////////////////////////////////////
//// Get the dividend summary data
//////////////////////////////////////

export async function getSummaryAndDividendData(ticker) {

  try {

    const [summary, dividend] = await Promise.all([
      fetchJson(`http://localhost:8080/api/v1/searchSummary/${encodeURIComponent(ticker)}`),
      fetchJson(`http://localhost:8080/api/v1/searchDividendSummary/${encodeURIComponent(ticker)}`)
    ]);

    createPriceChart(summary.Exchange);
    getSummaryData(summary);
    getDividendData(dividend);
    renderAnalystData(summary);

    await Promise.all([getDividendHistory(ticker), getAllDividendHistoryForChart(ticker), getDividendYieldHistory(ticker)]);
  } catch (error) {

    alert(`Could not load research data: ${error.message}`);
  }
}

export function getSummaryData(summary) {
  document.querySelectorAll('#summary [data-field]').forEach(element => {

    const key = element.dataset.field;
    let value = summary[key];
    
    if (key === 'Market_Cap' && value !== null && value !== undefined) {
      const amount = Number(value);
      if (Number.isFinite(amount)) value = amount >= 1e12 ? `$${(amount / 1e12).toFixed(2)}T` : amount >= 1e9 ? `$${(amount / 1e9).toFixed(2)}B` : amount >= 1e6 ? `$${(amount / 1e6).toFixed(2)}M` : `$${amount.toLocaleString()}`;
    }
    
    element.textContent = value ?? '—';
  });
  
  const tbody = $('#priceGainLoss tbody');
  tbody.innerHTML = '';
  const tr = document.createElement('tr');
  
  ['one_Day', 'five_day', 'one_Month', 'six_Month', 'year_To_Date', 'one_Year', 'three_Year', 'five_Year', 'ten_Year'].forEach(key => {
    const td = document.createElement('td');
    const raw = summary[key];

    td.textContent = raw === null || raw === undefined ? '—' : `${Number(raw).toFixed(2)}%`;
    if (raw !== null && raw !== undefined) setChangeColor(td, raw);
    tr.appendChild(td);
  });
  
  tbody.appendChild(tr);
}

export function getDividendData(dividend) {
  document.querySelectorAll('#dividend [data-field]').forEach(element => {
    element.textContent = dividend[element.dataset.field] ?? '—';
  });

  document.querySelectorAll('[data-cagr]').forEach(element => {
    const raw = dividend[element.dataset.cagr];

    element.textContent = raw === null || raw === undefined ? '—' : `${Number(raw).toFixed(2)}%`;
    element.classList.remove('positive', 'negative', 'neutral');
    if (raw !== null && raw !== undefined) setChangeColor(element, raw);
  });
}
