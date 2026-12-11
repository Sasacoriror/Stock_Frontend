const apiUrl = "http://localhost:8080/api/v1/Watchlist";
const deleteUrl = "http://localhost:8080/api/v1/deleteWatchlist";
const reviewUrl = "http://127.0.0.1:5500/static/Dividend_Tracker/Review/Review.html";

let pageSize = 10;
let currentPage = 0;

const rowSelect = document.getElementById("rowsPerPage");
const backBtn = document.getElementById("back-btn");
const nextBtn = document.getElementById("next-btn");
const pageInfo = document.getElementById("pageInfo");

const tbody = document.querySelector("#watchlistTable tbody");
const tableMessage = document.getElementById("tableMessage");

// Initialize page
fetchWatchlist();


// Helpers

function parseNumber(value) {
    if (value === null || value === undefined || value === "") {
        return NaN;
    }

    return Number(String(value).replace(/[$,%\s,]/g, ""));
}

function formatCurrency(value) {
    const number = parseNumber(value);

    return Number.isFinite(number)
        ? "$" + number.toFixed(2)
        : "--";
}

function formatPercentage(value) {
    const number = parseNumber(value);

    return Number.isFinite(number)
        ? number.toFixed(2) + "%"
        : "--";
}

function formatMarketCap(value) {
    const number = parseNumber(value);

    if (!Number.isFinite(number)) return "--";

    if (number >= 1e12) return "$" + (number / 1e12).toFixed(2) + "T";
    if (number >= 1e9) return "$" + (number / 1e9).toFixed(2) + "B";
    if (number >= 1e6) return "$" + (number / 1e6).toFixed(2) + "M";
    if (number >= 1e3) return "$" + (number / 1e3).toFixed(2) + "K";

    return "$" + number.toFixed(2);
}

function createCell(value, className = "") {
    const td = document.createElement("td");
    td.textContent = value ?? "--";

    if (className) td.className = className;

    return td;
}

// Pagination

rowSelect.addEventListener("change", () => {
    pageSize = Number(rowSelect.value);
    currentPage = 0;
    fetchWatchlist();
});

backBtn.addEventListener("click", () => {
    if (currentPage > 0) {
        currentPage--;
        fetchWatchlist();
    }
});

nextBtn.addEventListener("click", () => {
    if (!nextBtn.disabled) {
        currentPage++;
        fetchWatchlist();
    }
});

// Fetch watchlist

async function fetchWatchlist() {

    tableMessage.style.display = "block";
    tableMessage.textContent = "Loading your watchlist...";

    tbody.innerHTML = "";

    try {

        const response = await fetch(
            `${apiUrl}?page=${currentPage}&size=${pageSize}`
        );

        if (!response.ok) {
            throw new Error("Unable to retrieve watchlist.");
        }

        const data = await response.json();

        renderTable(data);

    } catch (error) {

        console.error("Watchlist error:", error);

        tableMessage.textContent =
            "Unable to load your watchlist. Please try again.";

        updateSummary([], 0);
    }
}

// Render table

function renderTable(watchList) {

    const stocks = watchList.content || [];
    const pagination = watchList.page || {};

    tbody.innerHTML = "";

    if (stocks.length === 0) {

        tableMessage.style.display = "block";
        tableMessage.textContent = "Your watchlist is empty.";

    } else {

        tableMessage.style.display = "none";

        stocks.forEach(item => {

            const tr = document.createElement("tr");
            tr.dataset.id = item.id;

            // Stock name and ticker

            const stockTd = document.createElement("td");

            const identity = document.createElement("div");
            identity.className = "stock-identity";

            const tickerLink = document.createElement("a");
            tickerLink.className = "stock-ticker";
            tickerLink.textContent = item.stockTickerInn || "--";

            tickerLink.href =
                `${reviewUrl}?ticker=${encodeURIComponent(item.stockTickerInn || "")}`;

            const companyName = document.createElement("span");
            companyName.className = "stock-name";
            companyName.textContent = item.companyName || "Unknown company";

            identity.append(tickerLink, companyName);
            stockTd.appendChild(identity);

            tr.appendChild(stockTd);

            // Price

            tr.appendChild(
                createCell(
                    formatCurrency(item.latestPrice),
                    "price-value"
                )
            );

            // Price change

            const change = parseNumber(item.change_Price);

            const changeTd = createCell(
                formatCurrency(item.change_Price),
                Number.isFinite(change)
                    ? change >= 0 ? "positive" : "negative"
                    : ""
            );

            tr.appendChild(changeTd);

            // 52-week range

            const low = formatCurrency(item.low);
            const high = formatCurrency(item.high ?? item.High);

            tr.appendChild(
                createCell(`${low} - ${high}`)
            );

            // Dividend yield

            tr.appendChild(
                createCell(
                    formatPercentage(item.dividendYield),
                    "yield-value"
                )
            );

            // P/E ratio

            const pe = parseNumber(item.PE_Ratio);

            tr.appendChild(
                createCell(
                    Number.isFinite(pe) ? pe.toFixed(2) : "--"
                )
            );

            // Market capitalization

            tr.appendChild(
                createCell(formatMarketCap(item.market_Cap))
            );

            // Delete action

            const actionTd = document.createElement("td");

            const deleteBtn = document.createElement("button");

            deleteBtn.className = "delete-btn";
            deleteBtn.type = "button";
            deleteBtn.dataset.deleteId = item.id;
            deleteBtn.title = "Remove from watchlist";
            deleteBtn.setAttribute("aria-label", "Remove stock");

            deleteBtn.textContent = "×";

            actionTd.appendChild(deleteBtn);
            tr.appendChild(actionTd);

            tbody.appendChild(tr);

        });
    }

    // Summary and pagination

    const totalStocks = pagination.totalElements ?? stocks.length;
    const totalPages = pagination.totalPages ?? 1;

    updateSummary(stocks, totalStocks);

    pageInfo.textContent =
        `Page ${totalPages === 0 ? 0 : currentPage + 1} of ${totalPages}`;

    backBtn.disabled = currentPage === 0;
    nextBtn.disabled =
        pagination.totalPages !== undefined
            ? currentPage >= totalPages - 1
            : Boolean(watchList.last);

}

// Summary cards

function updateSummary(stocks, totalStocks) {

    const gainers = stocks.filter(item =>
        parseNumber(item.change_Price) > 0
    ).length;

    const decliners = stocks.filter(item =>
        parseNumber(item.change_Price) < 0
    ).length;

    const yields = stocks
        .map(item => parseNumber(item.dividendYield))
        .filter(value => Number.isFinite(value));

    const averageYield = yields.length
        ? yields.reduce((sum, value) => sum + value, 0) / yields.length
        : 0;

    document.getElementById("totalStocks").textContent = totalStocks;

    document.getElementById("stockCount").textContent =
        `${totalStocks} stocks tracked`;

    document.getElementById("gainers").textContent = gainers;

    document.getElementById("decliners").textContent = decliners;

    document.getElementById("averageYield").textContent =
        yields.length ? averageYield.toFixed(2) + "%" : "--";
}

// Delete stock

tbody.addEventListener("click", async event => {

    const button = event.target.closest("[data-delete-id]");

    if (!button) return;

    const id = button.dataset.deleteId;

    if (!confirm("Remove this stock from your watchlist?")) {
        return;
    }

    button.disabled = true;

    try {

        const response = await fetch(`${deleteUrl}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Failed to delete stock.");
        }

        // Handle deletion of the final row on a page

        if (tbody.children.length === 1 && currentPage > 0) {
            currentPage--;
        }

        await fetchWatchlist();

    } catch (error) {

        console.error("Delete failed:", error);

        alert("Unable to remove stock. Please try again.");

        button.disabled = false;
    }

});
