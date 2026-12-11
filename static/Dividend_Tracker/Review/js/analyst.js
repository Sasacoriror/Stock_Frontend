import { state } from './state.js';
import { $, setChangeColor, setText, formatMoney } from './dom.js';


////////////////////////////////////////////////////////
///////// Analyst data set up. Showing recommendations
////////////////////////////////////////////////////////

export function renderAnalystData(summary) {

    const moneyFields = [
        'current_price',
        'target_low',
        'target_mean',
        'target_high'
    ];

    moneyFields.forEach(key => {
        document.querySelectorAll(`[data-analyst="${key}"]`)
            .forEach(element => {
                element.textContent = formatMoney(summary[key]);
            });
    });

    setText(
        '[data-analyst="percentage_Gain"]',
        summary.percentage_Gain == null
            ? '—'
            : `${Number(summary.percentage_Gain).toFixed(2)}%`
    );

    setText('[data-analyst="analyst_count"]', summary.analyst_count);
    setText('[data-analyst="number_recommendations"]', summary.number_recommendations);

    const recommendationLabels = {
        strong_buy: 'Strong Buy',
        buy: 'Buy',
        hold: 'Hold',
        sell: 'Sell',
        strong_sell: 'Strong Sell'
    };

    setText(
        '[data-analyst="recommendation_key"]',
        recommendationLabels[summary.recommendation_key] ?? '—'
    );
    
    setText('[data-analyst="recommendation_mean"]', summary.recommendation_mean);

    const upside = $('[data-analyst="percentage_Gain"]');

    if (upside && summary.percentage_Gain != null) {
        setChangeColor(upside, summary.percentage_Gain);
    }

    renderTargetRange(summary);
    renderAnalystPie(summary);
}


// Price target range.

export function renderTargetRange(summary) {

    const values = {
        low: summary.target_low,
        high: summary.target_high,
        mean: summary.target_mean,
        current: summary.current_price
    };

    const numbers = Object.fromEntries(
        Object.entries(values).map(([key, value]) => [
            key,
            Number(value)
        ])
    );

    const meanMarker = $('#targetMeanMarker');
    const currentMarker = $('#currentPriceMarker');
    const meanLabel = $('#targetMeanLabel');
    const currentLabel = $('#currentPriceLabel');

    const valid = Object.values(values).every(value =>
        value !== null &&
        value !== undefined &&
        value !== '' &&
        Number.isFinite(Number(value))
    ) && numbers.high > numbers.low;

    if (!valid) {
        if (meanMarker) meanMarker.style.display = 'none';
        if (currentMarker) currentMarker.style.display = 'none';
        return;
    }

    const position = value =>
        `${Math.max(
            0,
            Math.min(100, ((value - numbers.low) / (numbers.high - numbers.low)) * 100)
        )}%`;

    if (meanLabel) {
        meanLabel.textContent = formatMoney(numbers.mean);
    }

    if (currentLabel) {
        currentLabel.textContent = formatMoney(numbers.current);
    }

    if (meanMarker) {
        meanMarker.style.display = 'block';
        meanMarker.style.left = position(numbers.mean);
    }

    if (currentMarker) {
        currentMarker.style.display = 'block';
        currentMarker.style.left = position(numbers.current);
    }
}


// Extracting recommendation numbers

export function extractRecommendationCounts(summary) {

    if (!summary) return null;

    const counts = {
        strongBuy: Number(summary.number_strongBuy),
        buy: Number(summary.number_buy),
        hold: Number(summary.number_hold),
        sell: Number(summary.number_sell),
        strongSell: Number(summary.number_strongSell)
    };

    const values = Object.values(counts);

    const valid = values.every(value =>
        Number.isFinite(value) && value >= 0
    );

    if (!valid) return null;

    return values.some(value => value > 0)
        ? counts
        : null;
}


// Pie chart, based on the recommendation numbers

export function renderAnalystPie(summary) {

    const canvas = $('#analystPieChart');
    const fallback = $('#analystChartFallback');

    const counts = extractRecommendationCounts(summary);

    // Destroy previous chart before creating a new one
    if (state.analystChart) {
        state.analystChart.destroy();
        state.analystChart = null;
    }

    if (!canvas || !fallback) return;

    // Handle missing data or Chart.js
    if (!counts || !window.Chart) {

        canvas.style.display = 'none';
        fallback.style.display = 'grid';

        ['strongBuy', 'buy', 'hold', 'sell', 'strongSell']
            .forEach(key => {
                setText(`[data-count="${key}"]`, '—');
            });

        return;
    }

    canvas.style.display = 'block';
    fallback.style.display = 'none';

    const labels = [
        'Strong Buy',
        'Buy',
        'Hold',
        'Sell',
        'Strong Sell'
    ];

    const keys = [
        'strongBuy',
        'buy',
        'hold',
        'sell',
        'strongSell'
    ];

    const values = [
        counts.strongBuy,
        counts.buy,
        counts.hold,
        counts.sell,
        counts.strongSell
    ];

    // Updates recommendation counts in the HTML
    keys.forEach(key => {
        setText(`[data-count="${key}"]`, counts[key]);
    });

    state.analystChart = new Chart(canvas, {

        type: 'doughnut',

        data: {
            labels,

            datasets: [{
                data: values,
                backgroundColor: [
                    '#16a36a',
                    '#8ac9a7',
                    '#e8b84b',
                    '#e58b65',
                    '#d65353'
                ],
                borderColor: '#ffffff',
                borderWidth: 4,
                hoverOffset: 7
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            cutout: '66%',

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            ` ${context.label}: ${context.raw} recommendations`
                    }
                }
            }
        }
    });
}

