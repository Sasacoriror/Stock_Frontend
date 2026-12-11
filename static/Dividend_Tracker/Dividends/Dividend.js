const apiURL = "http://localhost:8080/api/v2/dividend_Summary";
const reviewUrl = "http://127.0.0.1:5500/static/Dividend_Tracker/Review/Review.html";

let dividendPayments = [];

let calendarMonth = new Date();
calendarMonth.setDate(1);

document.addEventListener("DOMContentLoaded", () => {    
    getDividendData();
});

////////////////////////////////////
/////// Formatting helpers
////////////////////////////////////

function parseNumber(value) {

    if (value === null || value === undefined || value === "") {
        return NaN;
    }

    return Number(String(value).replace(/[$,%\s,]/g, ""));
}

function formatCurrency(value) {
    const number = parseNumber(value);

    if (!Number.isFinite(number)) return "--";

    return "$" + number.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatPercentage(value) {
    const number = parseNumber(value);

    return Number.isFinite(number)
        ? number.toFixed(2) + "%"
        : "--";
}


// Determine payment status

function isPaid(value) {
    if (value === true || value === 1) return true;

    const normalized = String(value).trim().toLowerCase();

    return ["true", "yes", "paid", "1"].includes(normalized);
}

///////////////////////////////////////////////
/////// Date helper for the dividend calender
///////////////////////////////////////////////

function getDateOnly(value) {
    if (!value) return null;

    const stringValue = String(value);

    // Handles ISO date strings without timezone conversion
    const isoMatch = stringValue.match(/^\d{4}-\d{2}-\d{2}/);

    if (isoMatch) {
        return isoMatch[0];
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(value) {
    const dateString = getDateOnly(value);

    if (!dateString) return "--";

    const date = new Date(dateString + "T12:00:00");

    return date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getPaymentStatus(record) {

    if (isPaid(record.IsPaid)) {
        return "paid";
    }

    const paymentDate = getDateOnly(record.Payment_Date);

    if (!paymentDate) {
        return "pending";
    }

    if (paymentDate < getToday()) {
        return "overdue";
    }

    return "upcoming";
}

/////////////////////////////////////////////
/////// Fetching API data from the backend
/////////////////////////////////////////////

async function getDividendData() {

    const message = document.getElementById("calendarMessage");

    message.style.display = "block";
    message.textContent = "Loading dividend information...";

    try {

        const response = await fetch(apiURL);

        if (!response.ok) {
            throw new Error("Unable to retrieve dividend data.");
        }

        const data = await response.json();

        renderDividendSummary(data);
        renderDividendCalendar(data);

    } catch (error) {

        console.error("Dividend error:", error);

        message.textContent =
            "Unable to load dividend information. Please try again.";

        document.getElementById("annualDividend").textContent = "--";
        document.getElementById("monthlyDividend").textContent = "--";
        document.getElementById("dailyDividend").textContent = "--";
        document.getElementById("hourlyDividend").textContent = "--";
        document.getElementById("yieldOnCost").textContent = "--";

        updatePaymentStatistics([]);
    }
}

///////////////////////////////////////////////////////////////////
/////// Dividend summary, showing more detailed data for the year
///////////////////////////////////////////////////////////////////

function renderDividendSummary(dividends) {

    const summaryFields = [
        {
            id: "annualDividend",
            key: "Annual_Dividend",
            format: formatCurrency
        },
        {
            id: "monthlyDividend",
            key: "Monthly_Dividend",
            format: formatCurrency
        },
        {
            id: "dailyDividend",
            key: "Days_Dividend",
            format: formatCurrency
        },
        {
            id: "hourlyDividend",
            key: "Hourly_Dividend",
            format: formatCurrency
        },
        {
            id: "yieldOnCost",
            key: "Yield_On_Cost",
            format: formatPercentage
        }
    ];

    summaryFields.forEach(field => {

        const element = document.getElementById(field.id);

        element.textContent = field.format(dividends[field.key]);

    });
}

//////////////////////////////////////////////////
/////// Setting up the dividend payment calender
//////////////////////////////////////////////////

function renderDividendCalendar(calendar) {

    const tbody = document.querySelector("#dividendCalender tbody");
    const message = document.getElementById("calendarMessage");

    tbody.innerHTML = "";

    const payments = calendar.Dividend_Payments || [];

    dividendPayments = payments;

    renderMonthlyCalendar();

    updatePaymentStatistics(payments);

    document.getElementById("calendarCount").textContent =
        `${payments.length} payments`;

    if (payments.length === 0) {

        message.style.display = "block";
        message.textContent = "No dividend payments available.";

        return;
    }

    message.style.display = "none";

    payments.forEach(record => {

        const tr = document.createElement("tr");

        // Specific stock ID, from the portfolio

        const stockTd = document.createElement("td");

        const identity = document.createElement("div");
        identity.className = "stock-identity";

        const tickerLink = document.createElement("a");

        tickerLink.className = "stock-ticker";
        tickerLink.textContent = record.ticker || "--";

        tickerLink.href =
            `${reviewUrl}?ticker=${encodeURIComponent(record.ticker || "")}`;

        const companyName = document.createElement("span");

        companyName.className = "stock-name";
        companyName.textContent = record.Company_Name || "Unknown company";

        identity.append(tickerLink, companyName);
        stockTd.appendChild(identity);

        tr.appendChild(stockTd);

        // Ex-dividend date

        tr.appendChild(
            createCell(formatDate(record.Ex_Date))
        );

        // Payment date

        tr.appendChild(
            createCell(formatDate(record.Payment_Date))
        );

        // Payment frequency

        tr.appendChild(
            createCell(record.Frequency || "--")
        );

        // Dividend yield

        tr.appendChild(
            createCell(
                formatPercentage(record.Dividend_Yield),
                "yield-value"
            )
        );

        // Dividend payment

        tr.appendChild(
            createCell(
                formatCurrency(record.Dividend_Payment),
                "payment-value"
            )
        );

        // Showing the payment status

        const status = getPaymentStatus(record);

        const statusTd = document.createElement("td");

        const badge = document.createElement("span");

        badge.className = `status-badge ${status}`;

        const dot = document.createElement("span");
        dot.className = "status-dot";

        const labels = {
            paid: "Paid",
            upcoming: "Upcoming",
            overdue: "Overdue",
            pending: "Pending"
        };

        badge.append(dot, document.createTextNode(labels[status]));

        statusTd.appendChild(badge);
        tr.appendChild(statusTd);

        tbody.appendChild(tr);

    });

}

// Create table cells

function createCell(value, className = "") {

    const td = document.createElement("td");

    td.textContent = value ?? "--";

    if (className) {
        td.className = className;
    }

    return td;
}

////////////////////////////////////////////////
/////// Showing the payment stats dividend stats
////////////////////////////////////////////////

function updatePaymentStatistics(payments) {

    const paid = payments.filter(record =>
        getPaymentStatus(record) === "paid"
    );

    const upcoming = payments.filter(record =>
        getPaymentStatus(record) === "upcoming"
    );

    const upcomingIncome = upcoming.reduce((total, record) => {

        const amount = parseNumber(record.Dividend_Payment);

        return total + (Number.isFinite(amount) ? amount : 0);

    }, 0);

    document.getElementById("totalPayments").textContent =
        payments.length;

    document.getElementById("paidPayments").textContent =
        paid.length;

    document.getElementById("upcomingPayments").textContent =
        upcoming.length;

    document.getElementById("upcomingIncome").textContent =
        formatCurrency(upcomingIncome);

}


///////////////////////////////////////////
/////// Monthly dividend payment calendar
///////////////////////////////////////////

// calendar navigation, moving between months

document.addEventListener("DOMContentLoaded", () => {

    document.getElementById("previousMonth")
        .addEventListener("click", () => {

            calendarMonth.setMonth(calendarMonth.getMonth() - 1);

            renderMonthlyCalendar();

        });

    document.getElementById("nextMonth")
        .addEventListener("click", () => {

            calendarMonth.setMonth(calendarMonth.getMonth() + 1);

            renderMonthlyCalendar();

        });

});


document.addEventListener("DOMContentLoaded", () => {
    
    // Return to today
    document.getElementById("todayButton")
        .addEventListener("click", () => {

            const today = new Date();

            calendarMonth = new Date(
                today.getFullYear(),
                today.getMonth(),
                1
            );

            renderMonthlyCalendar();

        });

});


// Render monthly calendar

function renderMonthlyCalendar() {

    const grid = document.getElementById("monthlyCalendarGrid");
    const monthLabel = document.getElementById("currentMonth");
    const paymentCount = document.getElementById("monthlyCalendarCount");

    if (!grid) return;

    grid.innerHTML = "";

    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    // Display month and year

    monthLabel.textContent = calendarMonth.toLocaleDateString("nb-NO", {
        month: "long",
        year: "numeric"
    });

    // First day of month

    const firstDay = new Date(year, month, 1);

    // Monday = 0, Sunday = 6

    const startingDay = (firstDay.getDay() + 6) % 7;

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Calculate required calendar rows

    const totalCells = Math.ceil((startingDay + daysInMonth) / 7) * 7;

    // Group payments by payment date

    const paymentsByDate = {};

    dividendPayments.forEach(record => {

        const paymentDate = getDateOnly(record.Payment_Date);

        if (!paymentDate) return;

        if (!paymentsByDate[paymentDate]) {

            paymentsByDate[paymentDate] = [];
        }

        paymentsByDate[paymentDate].push(record);

    });

    // Current date

    const today = getToday();

    let monthPayments = 0;

    // Generate calendar days

    for (let i = 0; i < totalCells; i++) {

        const dayNumber = i - startingDay + 1;

        const cell = document.createElement("div");
        cell.className = "calendar-day";

        // Days outside current month

        if (dayNumber < 1 || dayNumber > daysInMonth) {

            cell.classList.add("other-month");

            grid.appendChild(cell);

            continue;
        }

        // Create date string

        const dateString =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNumber).padStart(2, "0")}`;

        // Highlight today

        if (dateString === today) {
            cell.classList.add("today");
        }

        // Day number

        const dayHeader = document.createElement("div");
        dayHeader.className = "calendar-day-number";
        dayHeader.textContent = dayNumber;

        cell.appendChild(dayHeader);

        // Retrieve payments for this date

        const dayPayments = paymentsByDate[dateString] || [];

        monthPayments += dayPayments.length;

        // Dividend dates are clickable on the calender

        if (dayPayments.length > 0) {

            cell.classList.add("has-payments");

            cell.setAttribute("role", "button");
            cell.setAttribute("tabindex", "0");

            cell.setAttribute(
                "aria-label",
                `${formatDate(dateString)}, ${dayPayments.length} dividend payments`
            );

            cell.addEventListener("click", () => {
                openDividendModel(dateString, dayPayments);
            });

        }

        // Generate payment entries in  the calender

        dayPayments.forEach(record => {

            const status = getPaymentStatus(record);

            const payment = document.createElement("div");

            payment.className = `calendar-payment ${status}`;

            // Stock ticker

            const ticker = document.createElement("span");
            ticker.className = "calendar-payment-ticker";
            ticker.textContent = record.ticker || "--";

            // Payment amount

            const amount = document.createElement("span");
            amount.className = "calendar-payment-amount";
            amount.textContent = formatCurrency(record.Dividend_Payment);

            // Status badge

            const badge = document.createElement("span");
            badge.className = `calendar-payment-status ${status}`;

            const labels = {
                paid: "Paid",
                upcoming: "Upcoming",
                overdue: "Overdue",
                pending: "Pending"
            };

            badge.textContent = labels[status];

            payment.append(ticker, amount, badge);

            cell.appendChild(payment);

        });

        grid.appendChild(cell);

    }

    // Update monthly payment count

    paymentCount.textContent =
        `${monthPayments} ${monthPayments === 1 ? "payment" : "payments"} this month`;

}


//////////////////////////////////
//////// Dividend payment model
//////////////////////////////////

function openDividendModel(date, payments) {

    // An empty calender date will not open as there is no dividend to open

    if (!payments || payments.length === 0) {
        return;
    }

    const model = document.getElementById("dividendModel");

    const modelDate = document.getElementById("modelPaymentDate");

    const paymentContainer = document.getElementById(
        "modelDividendPayments"
    );

    // Prepare the dividend popup model in html

    modelDate.textContent = formatDate(date);

    // Clear previous payments in html

    paymentContainer.innerHTML = "";

    // Generate payment information

    payments.forEach(record => {

        const status = getPaymentStatus(record);

        const labels = {
            paid: "Paid",
            upcoming: "Upcoming",
            overdue: "Overdue",
            pending: "Pending"
        };

        const paymentCard = document.createElement("div");
        paymentCard.className = "model-payment-card";

        // Stock data information inside the pop-up

        const stockInfo = document.createElement("div");
        stockInfo.className = "model-stock-info";

        const ticker = document.createElement("span");
        ticker.className = "model-stock-ticker";
        ticker.textContent = record.ticker || "--";

        const company = document.createElement("span");
        company.className = "model-company-name";
        company.textContent = record.Company_Name || "Unknown company";

        stockInfo.append(ticker, company);

        const paymentInfo = document.createElement("div");
        paymentInfo.className = "model-payment-info";

        const amountLabel = document.createElement("span");
        amountLabel.className = "model-payment-label";
        amountLabel.textContent = "Dividend payment";

        const amount = document.createElement("strong");
        amount.className = "model-payment-amount";
        amount.textContent = formatCurrency(record.Dividend_Payment);

        paymentInfo.append(amountLabel, amount);

        // Payment status

        const badge = document.createElement("span");

        badge.className = `model-status-badge ${status}`;
        badge.textContent = labels[status];

        // Assemble card

        paymentCard.append(
            stockInfo,
            paymentInfo,
            badge
        );

        paymentContainer.appendChild(paymentCard);

    });

    // Display model

    model.hidden = false;
}


// Close model pop-up

function closeDividendModel() {

    document.getElementById("dividendModel").hidden = true;

}


// Model event listeners, to close outside the pop-up

document.addEventListener("DOMContentLoaded", () => {

    const model = document.getElementById("dividendModel");

    const closeButton = document.getElementById("closeDividendModel");

    // Close button

    closeButton.addEventListener("click", closeDividendModel);

    // Close when clicking outside the model content

    model.addEventListener("click", event => {

        if (event.target === model) {
            closeDividendModel();
        }

    });

    // Close using Escape key

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && !model.hidden) {
            closeDividendModel();
        }

    });

});
