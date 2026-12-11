import { loadReviewComponents } from './components.js';
import { loadSidebar } from './sidebar.js';
import { initializeTabs } from './Tab.js';
import { state } from './state.js';
import { $ } from './dom.js';
import { loadTicker, sendTicker } from './stockSearch.js';
import {
  getDividendHistory,
  updateDividendChartControls,
  renderDividendHistoryChart
} from './dividendHistory.js';
import {
  updateDividendYieldControls,
  renderDividendYieldChart
} from './dividendYield.js';

function initializeReviewPage() {
  $('#stockSearchForm')?.addEventListener('submit', event => {
    event.preventDefault();
    sendTicker();
  });

  document.querySelectorAll('[data-chart-mode]').forEach(button => {
    button.addEventListener('click', () => {
      state.dividendChartMode = button.dataset.chartMode;
      updateDividendChartControls();
      renderDividendHistoryChart();
    });
  });

  document.querySelectorAll('[data-chart-range]').forEach(button => {
    button.addEventListener('click', () => {
      state.dividendChartRange = button.dataset.chartRange;
      updateDividendChartControls();
      renderDividendHistoryChart();
    });
  });

  $('#rowsPerPage')?.addEventListener('change', event => {
    state.pageSize = Number.parseInt(event.target.value, 10) || 10;
    state.currentPage = 0;
    if (state.ticker1) getDividendHistory(state.ticker1);
  });

  $('#back-btn')?.addEventListener('click', () => {
    if (state.currentPage > 0) {
      state.currentPage--;
      getDividendHistory(state.ticker1);
    }
  });

  $('#next-btn')?.addEventListener('click', () => {
    if ($('#next-btn') && !$('#next-btn').disabled) {
      state.currentPage++;
      getDividendHistory(state.ticker1);
    }
  });

  document.querySelectorAll('[data-yield-calculation]').forEach(button => {
    button.addEventListener('click', () => {
      state.dividendYieldCalculation = button.dataset.yieldCalculation;
      updateDividendYieldControls();
      renderDividendYieldChart();
    });
  });

  document.querySelectorAll('[data-yield-range]').forEach(button => {
    button.addEventListener('click', () => {
      state.dividendYieldRange = button.dataset.yieldRange;
      updateDividendYieldControls();
      renderDividendYieldChart();
    });
  });

  const tickerFromUrl = new URLSearchParams(window.location.search).get('ticker');
  if (tickerFromUrl) {
    const input = $('#stockInput');
    if (input) input.value = tickerFromUrl;
    loadTicker(tickerFromUrl);
  }
}

async function startReviewPage() {
  try {
    await loadReviewComponents();
    initializeTabs();
    initializeReviewPage();
    await loadSidebar();
  } catch (error) {
    console.error('MarketLab Review page could not be initialized:', error);
    const main = document.querySelector('main');
    if (main) {
      const message = document.createElement('p');
      message.className = 'data-disclaimer';
      message.textContent = `The Stock Research page could not be loaded: ${error.message}`;
      main.prepend(message);
    }
  }
}

startReviewPage();