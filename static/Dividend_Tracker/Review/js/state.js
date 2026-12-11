// Shared state for the Stock Research page. Keep mutable page state here.
export const state = {
  ticker1: null,
  pageSize: 10,
  currentPage: 0,
  analystChart: null,
  dividendHistoryChart: null,
  dividendChartRecords: [],
  dividendChartMode: 'payments',
  dividendChartRange: 'all',
  dividendYieldHistoryChart: null,
  dividendYieldRecords: [],
  dividendYieldCalculation: 'ttm',
  dividendYieldRange: '5',
  dividendYieldRequestId: 0,
  dividendYieldSymbol: ''
};
