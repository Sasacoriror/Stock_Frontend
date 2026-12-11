import { state } from './state.js';
import { fetchJson } from './api.js';
import { $, setChangeColor } from './dom.js';


///////////////////////////////////////////////////
/// Getting the dividend history from the backend
///////////////////////////////////////////////////

export async function getDividendHistory(ticker) {
  if (!ticker) return;
  try {
    const history = await fetchJson(`http://localhost:8080/api/v1/searchDividendHistory?ticker=${encodeURIComponent(ticker)}&page=${state.currentPage}&size=${state.pageSize}`);
    setDividendHistory(history);
  } catch (error) { console.error('Dividend history:', error); }
}

// Getting dividend history for the bar chart

export async function getAllDividendHistoryForChart(ticker) {
  if (!ticker) return;
  try {
    const pageSizeForChart = 100;
    let page = 0;
    let allRecords = [];
    let totalPages = 1;

    do {
      const result = await fetchJson(`http://localhost:8080/api/v1/searchDividendHistory?ticker=${encodeURIComponent(ticker)}&page=${page}&size=${pageSizeForChart}`);

      allRecords = allRecords.concat(result.content ?? []);
      totalPages = Number(result.totalPages ?? 1);
      page += 1;

    } while (page < totalPages);

    // Ignoreing stale responses if the user searched for another ticker while loading.
    if (state.ticker1 !== ticker.toUpperCase()) return;

    state.dividendChartRecords = allRecords
      .map(item => {

        const rawDate = item.Payment_Date ?? item.paymentDate ?? item.Payment_date ?? item.Ex_Dividend_Day ?? item.Ex_Dividend_Date;
        const date = rawDate ? new Date(rawDate) : null;
        const amount = Number(item.Amount ?? item.amount);

        return { ...item, chartDate: date, chartAmount: amount };
      })

      .filter(item => item.chartDate && !Number.isNaN(item.chartDate.getTime()) && Number.isFinite(item.chartAmount))
      .sort((a, b) => a.chartDate - b.chartDate);

    updateDividendFrequencyLabel(allRecords);
    renderDividendHistoryChart();

  } catch (error) {

    console.error('Could not load dividend chart history:', error);
    $('#dividendChartCount').textContent = 'Dividend chart data could not be loaded';
  }
}

export function updateDividendFrequencyLabel(records) {
  const counts = new Map();

  records.forEach(item => {

    const raw = String(item.Frequenzy ?? item.Frequency ?? item.frequency ?? '').toLowerCase();
    let normalized = '';

    if (raw.includes('month')) normalized = 'Monthly';
    else if (raw.includes('quarter')) normalized = 'Quarterly';
    else if (raw.includes('semi') || raw.includes('half') || raw.includes('biannual')) normalized = 'Semi-annual';
    else if (raw.includes('annual') || raw.includes('year')) normalized = 'Annual';
    if (normalized) counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  
  });

  const mostCommon = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  $('#dividendFrequencyLabel').textContent = `Payment frequency: ${mostCommon?.[0] ?? 'Not provided by API'}`;
}

export function updateDividendChartControls() {

  document.querySelectorAll('[data-chart-mode]').forEach(button => {

    const active = button.dataset.chartMode === state.dividendChartMode;

    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));

  });

  document.querySelectorAll('[data-chart-range]').forEach(button => {

    const active = button.dataset.chartRange === state.dividendChartRange;

    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

export function renderDividendHistoryChart() {
  const canvas = $('#dividendHistoryChart');
  const empty = $('#dividendChartEmpty');
  if (!canvas || !window.Chart) return;

  const now = new Date();
  const cutoff = state.dividendChartRange === 'all'
    ? null
    : new Date(now.getFullYear() - Number(state.dividendChartRange), now.getMonth(), now.getDate());

  const filtered = state.dividendChartRecords.filter(item => !cutoff || item.chartDate >= cutoff);

  let labels = [];
  let values = [];
  let label = 'Dividend payment';

  if (state.dividendChartMode === 'payments') {

    labels = filtered.map(item => item.chartDate.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }));
    values = filtered.map(item => item.chartAmount);
    label = 'Dividend per payment';

  } else {

    const totals = new Map();

    filtered.forEach(item => {

      const year = item.chartDate.getFullYear();
      totals.set(year, (totals.get(year) ?? 0) + item.chartAmount);

    });

    const sortedYears = [...totals.keys()].sort((a, b) => a - b);

    labels = sortedYears.map(String);
    values = sortedYears.map(year => Number(totals.get(year).toFixed(4)));
    label = 'Annual dividend total';
  }

  $('#dividendChartCount').textContent = `${filtered.length} payment${filtered.length === 1 ? '' : 's'} in selected range`;
  
  if (state.dividendHistoryChart) {
    state.dividendHistoryChart.destroy();
    state.dividendHistoryChart = null;
  }
  if (!values.length) {
    canvas.style.display = 'none';
    empty.hidden = false;
    return;
  }

  canvas.style.display = 'block';
  empty.hidden = true;
  state.dividendHistoryChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label,
        data: values,
        backgroundColor: 'rgba(53, 109, 243, 0.78)',
        hoverBackgroundColor: '#2456d8',
        borderRadius: 5,
        maxBarThickness: state.dividendChartMode === 'payments' ? 24 : 42
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: context => ` ${context.dataset.label}: $${Number(context.raw).toFixed(4)}` } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: state.dividendChartMode === 'payments' ? 12 : 15 } },
        y: { beginAtZero: true, title: { display: true, text: 'Dividend amount ($)' }, ticks: { callback: value => `$${value}` } }
      }
    }
  });
}

export function setDividendHistory(data) {
  const tbody = $('#dividendTable tbody');
  tbody.innerHTML = '';

  (data.content ?? []).forEach(item => {
    const tr = document.createElement('tr');

    ['Declared_date', 'Ex_Dividend_Day', 'Record_Date', 'Payment_Date', 'Frequenzy', 'Amount', 'Change'].forEach(key => {
      const td = document.createElement('td');
      const raw = item[key];
      td.textContent = raw == null ? '—' : key === 'Change' ? `${Number(raw).toFixed(2)}%` : key === 'Amount' ? `$${Number(raw).toFixed(2)}` : raw;
      if (key === 'Change' && raw != null) setChangeColor(td, raw);
      tr.appendChild(td);
    });
    
    tbody.appendChild(tr);
  });

  if (!data.content?.length) tbody.innerHTML = '<tr><td colspan="7" class="empty-row">No dividend history available.</td></tr>';
  $('#pageInfo').textContent = `Page ${state.currentPage + 1} of ${data.totalPages ?? 1}`;
  $('#back-btn').disabled = Boolean(data.first);
  $('#next-btn').disabled = Boolean(data.last);
}
