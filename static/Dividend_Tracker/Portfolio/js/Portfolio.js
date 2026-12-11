window.addEventListener("DOMContentLoaded", fetchPortfolios);

let reRun = 0;


////////////////////////////////////////////////////////////////////////////////////////////////////
/////// Fetches the portfolio and makes sure that the first portfolio shows up when opening page.
////////////////////////////////////////////////////////////////////////////////////////////////////

async function fetchPortfolios() {
    try {
        const response = await fetch("http://localhost:8080/api/v2/portfolios");
        const data = await response.json();
        renderOptions(data);

        if (reRun === 1) {
            const lastId = data.at(-1).id;
            document.getElementById("selectPortfolio").value = lastId;
            console.log("Loading last portfolio ID: "+ lastId);
            fetchStocks(lastId);
            reRun = 0;
        } else {
            const firstId = data[0].id;
            document.getElementById("selectPortfolio").value = firstId;
            console.log("Loading first portfolio ID: "+ firstId);
            fetchStocks(firstId);
        }
    } catch (error){
        console.log("Error fetching portfolios: "+error);
    }
}

function renderOptions(portfolios){
    const select = document.getElementById('selectPortfolio');

    select.innerHTML = "";

    portfolios.forEach(data => {
        const option = document.createElement('option');
        option.value = data.id;
        option.textContent = data.name;
        select.appendChild(option);
    });

    select.onchange = (event) => {
        const selectedID = event.target.value;

        console.log("Portfolio ID: " + selectedID);

        summaryPort = false;
        currentPage = 0;

        fetchStocks(selectedID);
    };
}

var IDs = 1;


// The portfolio can only have 10 stocks per page and can be regulated here

let pageSize = 10;
let currentPage = 0;


const rowSelect = document.getElementById('rowsPerPage');
const backBtn = document.getElementById('back-btn');
const nextBtn = document.getElementById('next-btn');
const pageInfo = document.getElementById('pageInfo');

rowSelect.addEventListener('change', ()=> {
    pageSize = parseInt(rowSelect.value);
    currentPage = 0;
    fetchStocks(IDs);
});

backBtn.addEventListener('click', () => {
    if (currentPage > 0){
        currentPage--;
        fetchStocks(IDs);
    }
});

nextBtn.addEventListener('click', () => {
    if (!nextBtn.disabled){
        currentPage++;
        fetchStocks(IDs);
    }
});


// Fetches the stock based on the id for the portfolio and page the stocks are on.

async function fetchStocks(id) {

    IDs = id;
    
    try {
        const response = await fetch(`http://localhost:8080/api/v2/${id}/stocks?page=${currentPage}&size=${pageSize}`);
        const data = await response.json();

        renderTable(data);
        getSummary(id);  
    } catch (error) {
        console.error("Error fetching stock data: "+error);
    }
}

// Set up the table with what data to show in a table

function renderTable(stocks) {
    const tbody = document.querySelector('#stocksTable tbody');
    tbody.innerHTML = '';

    stocks.content.forEach((stock) => {
        const tr = document.createElement('tr');

        // Regular columns (performance columns are added separately)
        const fields = [
            'stockTickerInn',
            'companyName',
            'priceInn',
            'sharesInn',
            'currentPrice',
            'dividendFrequency',
            'drip',
            'totalDividend',
            'totalPrice',
            'totalInvested'
        ];

        fields.forEach(key => {

            const td = document.createElement('td');
            let value = stock[key];

            if (['priceInn', 'currentPrice', 'totalDividend', 'totalPrice', 'totalInvested'].includes(key)) {
                value = `$${parseFloat(value).toFixed(2)}`;
            } else if (key === 'drip') {
                value = `${parseFloat(value).toFixed(2)}`;
            }

            // Link to the revies page for further reserch about a stock

            if (key === 'stockTickerInn') {
                const link = document.createElement('a');
                link.textContent = value;
                link.href = "http://127.0.0.1:5500/static/Dividend_Tracker/Review/Review.html?ticker=" + encodeURIComponent(value);
                td.appendChild(link);
            } else {
                td.textContent = value;
            }

            tr.appendChild(td);
        });


        // Returns dollar amount + percentage. With dollar amount above the percentage (Returns)

        const returnValue = parseFloat(stock.return);
        const percentageReturn = parseFloat(stock.percentageReturn);

        const returnTd = document.createElement('td');

        returnTd.innerHTML = `
            <div class="performance-cell">
                <span class="${returnValue >= 0 ? 'positive' : 'negative'}">
                    ${Number.isFinite(returnValue) ? '$' + returnValue.toFixed(2) : '—'}
                </span>
                <span class="performance-percentage ${percentageReturn >= 0 ? 'positive' : 'negative'}">
                    ${Number.isFinite(percentageReturn) ? percentageReturn.toFixed(2) + '%' : '—'}
                </span>
            </div>
        `;

        tr.appendChild(returnTd);


        // Returns dollar amount + percentage. With dollar amount above the percentage (Today)

        const todayValue = parseFloat(stock.Todays_return_Dollars);
        const todayPercentage = parseFloat(stock.Todays_return_Percentage);

        const todayTd = document.createElement('td');

        todayTd.innerHTML = `
            <div class="performance-cell">
                <span class="${todayValue >= 0 ? 'positive' : 'negative'}">
                    ${Number.isFinite(todayValue) ? '$' + todayValue.toFixed(2) : '—'}
                </span>
                <span class="performance-percentage ${todayPercentage >= 0 ? 'positive' : 'negative'}">
                    ${Number.isFinite(todayPercentage) ? todayPercentage.toFixed(2) + '%' : '—'}
                </span>
            </div>
        `;

        tr.appendChild(todayTd);


        // Delete and edit function

        const actionTd = document.createElement('td');

        actionTd.innerHTML = `
            <button class="delete-btn" id="delete-Btn" onclick="deleteRow('${stock.id}')">Delete</button>
            <button class="edit-btn" id="edit-Btn" onclick="openEditRow('${stock.id}', '${stock.sharesInn}', '${stock.priceInn}')">Edit</button>
        `;

        tr.dataset.id = stock.id;
        tr.appendChild(actionTd);

        tbody.appendChild(tr);
    });

    // Pagination
    pageInfo.textContent = `Page ${currentPage + 1} of ${stocks.page.totalPages}`;

    backBtn.disabled = stocks.first;
    nextBtn.disabled = stocks.last;
}


// Specific portfolio summary fetching data

async function getSummary(id){
    try {
        const response = await fetch(`http://localhost:8080/api/v2/${id}/summary2`);
        const data = await response.json();
        renderSummary2(data);
    } catch (error) {
        console.error("Error fetching stock data: "+error);
    }
}


function renderSummary2(stock) {

    const container = document.getElementById('summaryCards');
    container.innerHTML = '';

    const cards = [
        {
            label: 'Total Portfolio Value',
            key: 'Total_Value',
            icon: '◈',
            description: 'Current market value',
            type: 'currency'
        },
        {
            label: 'Total Invested',
            key: 'total_Invested',
            icon: '↗',
            description: 'Capital invested',
            type: 'currency'
        },
        {
            label: 'Unrealised Gain / Loss',
            key: 'unrealised_Gain_Loss',
            icon: '⇧',
            description: 'Current investment return',
            type: 'currency',
            colored: true
        },
        {
            label: 'Percentage Gain / Loss',
            key: 'percentage_Gain_Loss',
            icon: '%',
            description: 'Overall portfolio performance',
            type: 'percentage',
            colored: true
        },
        {
            label: 'Yearly Dividend Income',
            key: 'yearly_Dividend_Income',
            icon: '💰',
            description: 'Estimated annual dividend income',
            type: 'currency'
        },
        {
            label: 'Daily Change',
            key: 'daily_Change',
            icon: '↕',
            description: 'Portfolio change today',
            type: 'currency',
            colored: true
        },
        {
            label: 'Daily Change (%)',
            key: 'daily_Change_Percentage',
            icon: '%',
            description: 'Daily percentage movement',
            type: 'percentage',
            colored: true
        }
    ];

    cards.forEach(card => {

        const rawValue = parseFloat(stock[card.key]) || 0;

        let formattedValue;

        if (card.type === 'percentage') {
            formattedValue = `${rawValue.toFixed(2)}%`;
        } else {
            formattedValue = `$${rawValue.toFixed(2)}`;
        }

        const valueClass = card.colored
            ? (rawValue >= 0 ? 'positive' : 'negative')
            : '';

        const cardElement = document.createElement('div');
        cardElement.className = 'summary-card';

        cardElement.innerHTML = `
            <div class="summary-card-top">
                <span class="summary-label">${card.label}</span>
                <span class="summary-icon">${card.icon}</span>
            </div>

            <div class="summary-value ${valueClass}">
                ${formattedValue}
            </div>

            <div class="summary-description">
                ${card.description}
            </div>
        `;

        container.appendChild(cardElement);

    });

}


// edit specific stock within a portfolio

let id= "";

function openEditRow(id1, shares, price){

    id = id1;
    document.getElementById("editShares").value = shares;
    document.getElementById("editPrice").value = price;
    document.getElementById("editModel").style.display = "block";
}

async function editRow(){
    let sharesInn = document.getElementById("editShares").value;
    let priceInn = document.getElementById("editPrice").value;

    const response = await fetch(`http://localhost:8080/api/v1/updateData/${id}/${IDs}`, {
        method: "PUT",
        headers: {"Content-Type": "application/json" },
        body: JSON.stringify({sharesInn, priceInn})
    });
    await response.text();
    console.log("Sending to backend to update data.")
    closeEditModel();
    fetchStocks(IDs);
}


/*
window.onclick = function(event) {
    const model = document.getElementById("editModel");
    if (event.target === model) {
        closeEditModel();
    }
};
*/

function closeEditModel() {
    document.getElementById("editModel").style.display = "none";
}

function deleteRow(id) {
    fetch(`http://localhost:8080/api/v1/delete/${id}/${IDs}`, {
        method: 'DELETE'
    })
        .then(() =>{ fetchStocks(IDs);})
        .catch(error => console.error("Delete failed:", error));
}


function openAddPortfolio() {
    document.getElementById("addPortfolio").style.display = "block";
}


// Create a new portfolio

async function createPortfolio(){
    let name = document.getElementById("portfolioName").value;

    reRun = 1;

    try {
        const response = await fetch(`http://localhost:8080/api/v2/createPortfolio`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({name})
        });

        if (!response.ok){
                throw new Error(`Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        //console.log("Data: "+data.id+" || Name: "+name);
        closePortfolioModel();
        fetchPortfolios();

    } catch(error){
        alert(`Failed to send data: ${error.message}`);
    }
}

function closePortfolioModel(){
    document.getElementById("portfolioName").value = "";
    document.getElementById("addPortfolio").style.display = "none";
}
/*
window.onclick = function(event) {
    const model = document.getElementById("addPortfolio");
    if (event.target === model) {
        closePortfolioModel();
    }
};
*/
//Load page
fetchStocks(IDs);

// SCloses the correct function after clicking if pressing add-stock, edit-stock or add-portfolio.

['addStock', 'editModel', 'addPortfolio'].forEach(modelId => {

    const model = document.getElementById(modelId);

    model.addEventListener('click', event => {

        if (event.target !== model) return;

        if (modelId === 'addStock') {
            emptyField();
            closeStockModel();
        }

        if (modelId === 'editModel') {
            closeEditModel();
        }

        if (modelId === 'addPortfolio') {
            closePortfolioModel();
        }

    });

});
