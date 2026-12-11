import { $ } from './dom.js';

// Setting up the Tradingview widget.
export function createPriceChart(exchangeSymbol) {
  const container = $('#priceChart');
  container.innerHTML = '';
  if (!window.TradingView || !exchangeSymbol) {
    container.textContent = 'Price chart is not available for this ticker.';
    return;
  }
  new TradingView.widget({
    container_id: 'priceChart', 
    style: 3, 
    symbol: exchangeSymbol, 
    interval: 'D', 
    theme: 'light', 
    autosize: true,
    hide_side_toolbar: true, 
    hide_top_toolbar: true, 
    allow_symbol_change: true, 
    locale: 'en',
    backgroundColor: '#ffffff', 
    gridColor: 'rgba(148, 163, 184, 0.12)', 
    withdateranges: true
  });
}
