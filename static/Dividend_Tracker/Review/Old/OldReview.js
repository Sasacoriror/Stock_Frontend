let ticker1 = null;
let pageSize = 10;
let currentPage = 0;
let analystChart = null;
let dividendHistoryChart = null;
let dividendChartRecords = [];
let dividendChartMode = 'payments';
let dividendChartRange = 'all';
let dividendYieldHistoryChart = null;
let dividendYieldRecords = [];
let dividendYieldCalculation = 'ttm';
let dividendYieldRange = '5';
let dividendYieldRequestId = 0;
let dividendYieldSymbol = '';

const $ = (selector) => document.querySelector(selector);

 document.addEventListener('DOMContentLoaded', () => {

    const searchForm = $('#stockSearchForm');
    const landingSlot = $('#landingSearchSlot');

    if (searchForm && landingSlot) {
        landingSlot.appendChild(searchForm);
    }
  

    $('#stockSearchForm')?.addEventListener('submit', event => {
      event.preventDefault();
      sendTicker();
    });
    document.querySelectorAll('[data-chart-mode]').forEach(button => {
      button.addEventListener('click', () => {
        dividendChartMode = button.dataset.chartMode;
        updateDividendChartControls();
        renderDividendHistoryChart();
      });
    });
    document.querySelectorAll('[data-chart-range]').forEach(button => {
      button.addEventListener('click', () => {
        dividendChartRange = button.dataset.chartRange;
        updateDividendChartControls();
        renderDividendHistoryChart();
      });
    });
    $('#rowsPerPage')?.addEventListener('change', event => {
      pageSize = Number.parseInt(event.target.value, 10) || 25;
      currentPage = 0;
      if (ticker1) getDividendHistory(ticker1);
    });
    $('#back-btn')?.addEventListener('click', () => {
      if (currentPage > 0) { currentPage--; getDividendHistory(ticker1); }
    });
    $('#next-btn')?.addEventListener('click', () => {
      if ($('#next-btn') && !$('#next-btn').disabled) { currentPage++; getDividendHistory(ticker1); }
    });

    const params = new URLSearchParams(window.location.search);
    const tickerFromUrl = params.get('ticker');
    if (tickerFromUrl) {
      $('#stockInput').value = tickerFromUrl;
      loadTicker(tickerFromUrl);
  }

  // Dividend yield calculation selector
  document.querySelectorAll('[data-yield-calculation]').forEach(button => {
      button.addEventListener('click', () => {
          dividendYieldCalculation = button.dataset.yieldCalculation;

          updateDividendYieldControls();
          renderDividendYieldChart();
      });
  });

  // Dividend yield time-range selector
  document.querySelectorAll('[data-yield-range]').forEach(button => {
      button.addEventListener('click', () => {
          dividendYieldRange = button.dataset.yieldRange;

          updateDividendYieldControls();
          renderDividendYieldChart();
      });
  });


});

function showResearchView() {

    const landing = $('#searchLanding');
    const app = $('#researchApp');
    const sidebar = $('#sidebar');

    const searchForm = $('#stockSearchForm');
    const researchSlot = $('#researchSearchSlot');

    // Hide the initial landing page
    if (landing) {
        landing.classList.add('is-hidden');
    }

    // Show the research application
    if (app) {
        app.classList.remove('is-hidden');
    }

    // Show the sidebar
    if (sidebar) {
        sidebar.classList.remove('is-hidden');
    }

    // Move the existing search form into the header
    if (searchForm && researchSlot) {
        researchSlot.appendChild(searchForm);
    }
}

async function sendTicker() {
  const ticker = $('#stockInput')?.value.trim().toUpperCase();
  if (!ticker) return;
  window.history.pushState({}, '', `?ticker=${encodeURIComponent(ticker)}`);
  await loadTicker(ticker);
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

async function loadTicker(ticker) {
  ticker1 = ticker.toUpperCase();
  currentPage = 0;
  $('#searchBtn').disabled = true;
  $('#searchBtn').textContent = 'Loading…';
  try {
    const data = await fetchJson(`http://localhost:8080/api/v1/search/${encodeURIComponent(ticker1)}`);
    showBasicStockTable(data);
    await getSummaryAndDividendData(ticker1);
    // Switch to the research page after loading
    showResearchView();
  } catch (error) {
    alert(`Unable to load ${ticker1}: ${error.message}`);
  } finally {
    $('#searchBtn').disabled = false;
    $('#searchBtn').innerHTML = 'Search stock <span aria-hidden="true">→</span>';
  }
}

function showBasicStockTable(data) {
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

async function addToWatchlist(ticker, button) {
  try {
    const response = await fetch('http://localhost:8080/api/v1/addWatchlist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stockTickerInn: ticker })
    });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const id = await response.json();
    button.textContent = 'Remove'; button.className = 'watchlist-btn remove-btn';
    button.onclick = () => removeFromWatchlist(id, ticker, button);
  } catch (error) { alert(`Could not add stock: ${error.message}`); }
}

async function removeFromWatchlist(id, ticker, button) {
  try {
    const response = await fetch(`http://localhost:8080/api/v1/deleteWatchlist/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    button.textContent = 'Add to watchlist'; button.className = 'watchlist-btn add-btn';
    button.onclick = () => addToWatchlist(ticker, button);
  } catch (error) { alert(`Could not remove stock: ${error.message}`); }
}

async function getSummaryAndDividendData(ticker) {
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

async function getDividendHistory(ticker) {
  if (!ticker) return;
  try {
    const history = await fetchJson(`http://localhost:8080/api/v1/searchDividendHistory?ticker=${encodeURIComponent(ticker)}&page=${currentPage}&size=${pageSize}`);
    setDividendHistory(history);
  } catch (error) { console.error('Dividend history:', error); }
}

async function getAllDividendHistoryForChart(ticker) {
  if (!ticker) return;
  try {
    const pageSizeForChart = 100;
    let page = 0;
    let allRecords = [];
    let totalPages = 1;

    do {
      const result = await fetchJson(
        `http://localhost:8080/api/v1/searchDividendHistory?ticker=${encodeURIComponent(ticker)}&page=${page}&size=${pageSizeForChart}`
      );
      allRecords = allRecords.concat(result.content ?? []);
      totalPages = Number(result.totalPages ?? 1);
      page += 1;
    } while (page < totalPages);

    // Ignore stale responses if the user searched for another ticker while loading.
    if (ticker1 !== ticker.toUpperCase()) return;

    dividendChartRecords = allRecords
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

async function getDividendYieldHistory(ticker) {
    if (!ticker) return;

    const requestId = ++dividendYieldRequestId;

    const meta = $('#dividendYieldChartMeta');

    if (meta) {
        meta.textContent = 'Loading dividend yield history...';
    }

    try {
        const result = await fetchJson(
            `http://127.0.0.1:8000/api/v1/stocks/${encodeURIComponent(ticker)}/dividend-yield-history`
        );

        // Ignore outdated responses if another stock was selected.
        if (
            requestId !== dividendYieldRequestId ||
            ticker1 !== ticker.toUpperCase()
        ) {
            return;
        }

        dividendYieldRecords = (result.data ?? [])
            .map(item => ({
                date: new Date(`${item.date}T00:00:00`),
                ttmYield: Number(item.ttm_dividend_yield),
                annualizedYield: Number(item.annualized_dividend_yield)
            }))
            .filter(item =>
                !Number.isNaN(item.date.getTime()) &&
                Number.isFinite(item.ttmYield) &&
                Number.isFinite(item.annualizedYield)
            )
            .sort((a, b) => a.date - b.date);

            dividendYieldSymbol = result.symbol;
/*
        if (meta) {
            meta.textContent =
                `${result.symbol} · ${dividendYieldRecords.length} observations`;
        }*/

        updateDividendYieldControls();
        renderDividendYieldChart();

    } catch (error) {
        if (requestId !== dividendYieldRequestId) return;

        console.error('Could not load dividend yield history:', error);

        dividendYieldRecords = [];

        if (meta) {
            meta.textContent = 'Dividend yield history could not be loaded';
        }

        renderDividendYieldChart();
    }
}

function updateDividendYieldControls() {

    document.querySelectorAll('[data-yield-calculation]').forEach(button => {

        const active =
            button.dataset.yieldCalculation === dividendYieldCalculation;

        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));

    });

    document.querySelectorAll('[data-yield-range]').forEach(button => {

        const active =
            button.dataset.yieldRange === dividendYieldRange;

        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));

    });
}

function renderDividendYieldChart() {

    const canvas = $('#dividendYieldHistoryChart');
    const empty = $('#dividendYieldChartEmpty');

    if (!canvas || !window.Chart) return;

    // Destroy the previous chart before creating another.
    if (dividendYieldHistoryChart) {
        dividendYieldHistoryChart.destroy();
        dividendYieldHistoryChart = null;
    }

    // Determine which yield calculation to display.
    const yieldKey = dividendYieldCalculation === 'ttm'
        ? 'ttmYield'
        : 'annualizedYield';

    const calculationLabel = dividendYieldCalculation === 'ttm'
        ? 'Trailing twelve-month dividend yield'
        : 'Historical annualized dividend yield';

    // Calculate the selected time range.
    const now = new Date();
    const cutoff = new Date(now);

    cutoff.setFullYear(
        cutoff.getFullYear() - Number(dividendYieldRange)
    );

    // Filter the five-year API dataset.
    const filtered = dividendYieldRecords.filter(item =>
        item.date >= cutoff && item.date <= now
    );

    // Get the latest yield for the selected calculation.
    const latestRecord = filtered[filtered.length - 1];

    const latestYield = latestRecord
        ? latestRecord[yieldKey]
        : null;

    // Update the chart information row.
    const meta = $('#dividendYieldChartMeta');

    if (meta) {
        meta.textContent = latestYield !== null
            ? `${dividendYieldSymbol} · ${filtered.length} observations: ${latestYield.toFixed(2)}%`
            : `${dividendYieldSymbol} · No yield data available`;
    }

    const labels = filtered.map(item =>
        item.date.toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        })
    );

    const values = filtered.map(item => item[yieldKey]);

    // Handle empty data.
    if (!values.length) {
        canvas.style.display = 'none';

        if (empty) {
            empty.hidden = false;
        }

        return;
    }

    canvas.style.display = 'block';

    if (empty) {
        empty.hidden = true;
    }

    // Create the line chart.
    dividendYieldHistoryChart = new Chart(canvas, {

        type: 'line',

        data: {
            labels,

            datasets: [{
                label: calculationLabel,

                data: values,

                borderColor: '#356df3',
                backgroundColor: 'rgba(53, 109, 243, 0.10)',

                borderWidth: 2,

                fill: true,

                tension: 0.25,

                pointRadius: 0,
                pointHoverRadius: 5,

                pointBackgroundColor: '#356df3',
                pointHoverBackgroundColor: '#2456d8',

                pointBorderColor: '#ffffff',
                pointHoverBorderColor: '#ffffff',

                pointBorderWidth: 2
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                mode: 'index',
                intersect: false
            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            ` ${calculationLabel}: ${Number(context.raw).toFixed(2)}%`
                    }
                }
            },

            scales: {

                x: {
                    grid: {
                        display: false
                    },

                    ticks: {
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: 12
                    }
                },

                y: {
                    title: {
                        display: true,
                        text: 'Dividend yield (%)'
                    },

                    ticks: {
                        callback: value => `${Number(value).toFixed(2)}%`
                    }
                }
            }
        }
    });
}

function updateDividendFrequencyLabel(records) {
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

function updateDividendChartControls() {
  document.querySelectorAll('[data-chart-mode]').forEach(button => {
    const active = button.dataset.chartMode === dividendChartMode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('[data-chart-range]').forEach(button => {
    const active = button.dataset.chartRange === dividendChartRange;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function renderDividendHistoryChart() {
  const canvas = $('#dividendHistoryChart');
  const empty = $('#dividendChartEmpty');
  if (!canvas || !window.Chart) return;

  const now = new Date();
  const cutoff = dividendChartRange === 'all'
    ? null
    : new Date(now.getFullYear() - Number(dividendChartRange), now.getMonth(), now.getDate());
  const filtered = dividendChartRecords.filter(item => !cutoff || item.chartDate >= cutoff);

  let labels = [];
  let values = [];
  let label = 'Dividend payment';

  if (dividendChartMode === 'payments') {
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
  if (dividendHistoryChart) {
    dividendHistoryChart.destroy();
    dividendHistoryChart = null;
  }
  if (!values.length) {
    canvas.style.display = 'none';
    empty.hidden = false;
    return;
  }

  canvas.style.display = 'block';
  empty.hidden = true;
  dividendHistoryChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label,
        data: values,
        backgroundColor: 'rgba(53, 109, 243, 0.78)',
        hoverBackgroundColor: '#2456d8',
        borderRadius: 5,
        maxBarThickness: dividendChartMode === 'payments' ? 24 : 42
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
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: dividendChartMode === 'payments' ? 12 : 15 } },
        y: { beginAtZero: true, title: { display: true, text: 'Dividend amount ($)' }, ticks: { callback: value => `$${value}` } }
      }
    }
  });
}

function createPriceChart(exchangeSymbol) {
  const container = $('#priceChart');
  container.innerHTML = '';
  if (!window.TradingView || !exchangeSymbol) {
    container.textContent = 'Price chart is not available for this ticker.';
    return;
  }
  new TradingView.widget({
    container_id: 'priceChart', style: 3, symbol: exchangeSymbol, interval: 'D', theme: 'light', autosize: true,
    hide_side_toolbar: true, hide_top_toolbar: true, allow_symbol_change: true, locale: 'en',
    backgroundColor: '#ffffff', gridColor: 'rgba(148, 163, 184, 0.12)', withdateranges: true
  });
}

function setChangeColor(element, value) {
  const number = Number.parseFloat(value);
  if (Number.isFinite(number)) element.classList.add(number > 0 ? 'positive' : number < 0 ? 'negative' : 'neutral');
}

function setText(selector, value, fallback = '—') {
  const element = $(selector);
  if (element) element.textContent = value === null || value === undefined || value === '' ? fallback : value;
}

function formatMoney(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `$${number.toFixed(2)}` : '—';
}

function getSummaryData(summary) {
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

function getDividendData(dividend) {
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

function renderAnalystData(summary) {
  const moneyFields = ['current_price', 'target_low', 'target_mean', 'target_high'];
  moneyFields.forEach(key => {
    document.querySelectorAll(`[data-analyst="${key}"]`).forEach(element => element.textContent = formatMoney(summary[key]));
  });
  setText('[data-analyst="percentage_Gain"]', summary.percentage_Gain == null ? '—' : `${Number(summary.percentage_Gain).toFixed(2)}%`);
  setText('[data-analyst="analyst_count"]', summary.analyst_count);
  setText('[data-analyst="number_recommendations"]', summary.number_recommendations);
  setText('[data-analyst="recommendation_key"]', summary.recommendation_key);
  setText('[data-analyst="recommendation_mean"]', summary.recommendation_mean);
  const upside = $('[data-analyst="percentage_Gain"]');
  if (upside && summary.percentage_Gain != null) setChangeColor(upside, summary.percentage_Gain);
  renderTargetRange(summary);
  renderAnalystPie(summary);
}

function renderTargetRange(summary) {
  const values = {
    low: summary.target_low,
    high: summary.target_high,
    mean: summary.target_mean,
    current: summary.current_price
  };

  const numbers = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, Number(value)])
  );

  const meanMarker = $('#targetMeanMarker');
  const currentMarker = $('#currentPriceMarker');
  const meanLabel = $('#targetMeanLabel');
  const currentLabel = $('#currentPriceLabel');

  const valid = Object.values(values).every(value =>
    value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))
  ) && numbers.high > numbers.low;

  if (!valid) {
    meanMarker.style.display = 'none';
    currentMarker.style.display = 'none';
    return;
  }

  const position = value =>
    `${Math.max(0, Math.min(100, ((value - numbers.low) / (numbers.high - numbers.low)) * 100))}%`;

  // Keep each value attached to its marker so it remains visible above the dot.
  meanLabel.textContent = formatMoney(numbers.mean);
  currentLabel.textContent = formatMoney(numbers.current);

  meanMarker.style.display = 'block';
  currentMarker.style.display = 'block';
  meanMarker.style.left = position(numbers.mean);
  currentMarker.style.left = position(numbers.current);
}


function extractRecommendationCounts(summary) {
    const aliases = {
        strongBuy: [
            'number_strongBuy',
            'strongBuy',
            'strong_buy',
            'strongBuyCount',
            'strong_buy_count'
        ],
        buy: [
            'number_buy',
            'buy',
            'buyCount',
            'buy_count'
        ],
        hold: [
            'number_hold',
            'hold',
            'holdCount',
            'hold_count'
        ],
        sell: [
            'number_sell',
            'sell',
            'sellCount',
            'sell_count'
        ],
        strongSell: [
            'number_strongSell',
            'strongSell',
            'strong_sell',
            'strongSellCount',
            'strong_sell_count'
        ]
    };

    const counts = {};

    for (const [category, keys] of Object.entries(aliases)) {
        const key = keys.find(candidate =>
            summary[candidate] !== undefined &&
            summary[candidate] !== null
        );

        if (!key) return null;

        const value = Number(summary[key]);

        if (!Number.isFinite(value) || value < 0) return null;

        counts[category] = value;
    }

    return Object.values(counts).some(value => value > 0)
        ? counts
        : null;
}

function renderAnalystPie(summary) {
  const canvas = $('#analystPieChart');
  const fallback = $('#analystChartFallback');
  const counts = extractRecommendationCounts(summary);
  const totalFromApi = Number(summary.number_recommendations);
  const total = Number.isFinite(totalFromApi) && totalFromApi >= 0
    ? totalFromApi
    : counts ? Object.values(counts).reduce((sum, value) => sum + value, 0) : null;

  setText('[data-analyst="number_recommendations"]', total);
  if (analystChart) { analystChart.destroy(); analystChart = null; }
  if (!counts || !window.Chart) {
    canvas.style.display = 'none'; fallback.style.display = 'grid';
    Object.keys({ strongBuy: 0, buy: 0, hold: 0, sell: 0, strongSell: 0 }).forEach(key => setText(`[data-count="${key}"]`, '—'));
    return;
  }
  canvas.style.display = 'block'; fallback.style.display = 'none';
  const labels = ['Strong Buy', 'Buy', 'Hold', 'Sell', 'Strong Sell'];
  const values = [counts.strongBuy, counts.buy, counts.hold, counts.sell, counts.strongSell];
  const keys = ['strongBuy', 'buy', 'hold', 'sell', 'strongSell'];
  keys.forEach(key => setText(`[data-count="${key}"]`, counts[key]));
  analystChart = new Chart(canvas, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: ['#16a36a', '#8ac9a7', '#e8b84b', '#e58b65', '#d65353'], borderColor: '#ffffff', borderWidth: 4, hoverOffset: 7 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '66%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => ` ${context.label}: ${context.raw} analysts` } } } }
  });
}

function setDividendHistory(data) {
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
  $('#pageInfo').textContent = `Page ${currentPage + 1} of ${data.totalPages ?? 1}`;
  $('#back-btn').disabled = Boolean(data.first);
  $('#next-btn').disabled = Boolean(data.last);
}
