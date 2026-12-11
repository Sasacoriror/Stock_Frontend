import { state } from './state.js';
import { fetchJson } from './api.js';
import { $ } from './dom.js';


/////////////////////////////////////////////////////////
/// Getting the dividend yiled history from the backend
/////////////////////////////////////////////////////////

export async function getDividendYieldHistory(ticker) {
    if (!ticker) return;

    const requestId = ++state.dividendYieldRequestId;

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
            requestId !== state.dividendYieldRequestId ||
            state.ticker1 !== ticker.toUpperCase()
        ) {
            return;
        }

        state.dividendYieldRecords = (result.data ?? [])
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

            state.dividendYieldSymbol = result.symbol;
/*
        if (meta) {
            meta.textContent =
                `${result.symbol} · ${state.dividendYieldRecords.length} observations`;
        }*/

        updateDividendYieldControls();
        renderDividendYieldChart();

    } catch (error) {
        if (requestId !== state.dividendYieldRequestId) return;

        console.error('Could not load dividend yield history:', error);

        state.dividendYieldRecords = [];

        if (meta) {
            meta.textContent = 'Dividend yield history could not be loaded';
        }

        renderDividendYieldChart();
    }
}

export function updateDividendYieldControls() {

    document.querySelectorAll('[data-yield-calculation]').forEach(button => {

        const active =
            button.dataset.yieldCalculation === state.dividendYieldCalculation;

        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));

    });

    document.querySelectorAll('[data-yield-range]').forEach(button => {

        const active =
            button.dataset.yieldRange === state.dividendYieldRange;

        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));

    });
}

export function renderDividendYieldChart() {

    const canvas = $('#dividendYieldHistoryChart');
    const empty = $('#dividendYieldChartEmpty');

    if (!canvas || !window.Chart) return;

    // Destroys the previous chart before creating another.
    if (state.dividendYieldHistoryChart) {
        state.dividendYieldHistoryChart.destroy();
        state.dividendYieldHistoryChart = null;
    }

    // Determines which yield calculation to display.
    const yieldKey = state.dividendYieldCalculation === 'ttm'
        ? 'ttmYield'
        : 'annualizedYield';

    const calculationLabel = state.dividendYieldCalculation === 'ttm'
        ? 'Trailing twelve-month dividend yield'
        : 'Historical annualized dividend yield';

    // Calculates the selected time range.
    const now = new Date();
    const cutoff = new Date(now);

    cutoff.setFullYear(
        cutoff.getFullYear() - Number(state.dividendYieldRange)
    );

    // Filters the five-year API dataset.
    const filtered = state.dividendYieldRecords.filter(item =>
        item.date >= cutoff && item.date <= now
    );

    // Gets the latest yield for the selected calculation.
    const latestRecord = filtered[filtered.length - 1];

    const latestYield = latestRecord
        ? latestRecord[yieldKey]
        : null;

    // Updates the chart information row.
    const meta = $('#dividendYieldChartMeta');

    if (meta) {
        meta.textContent = latestYield !== null
            ? `${state.dividendYieldSymbol} · ${filtered.length} observations: ${latestYield.toFixed(2)}%`
            : `${state.dividendYieldSymbol} · No yield data available`;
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
    state.dividendYieldHistoryChart = new Chart(canvas, {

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
