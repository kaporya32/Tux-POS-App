/* =========================================================
   TUX POS — REPORT SALES
   Sales Report
   ========================================================= */


/* =========================================================
   SALES REPORT — REPORTS PAGE
   TUX POS
   - Preserves current financial calculations
   - Preserves Admin Reports
   - Displays stock usage, Hawalk, and Gam3ya reports
   - Displays orders from the active shift only
   - Overall Delivery includes CLOSED shifts only
   ========================================================= */



/* =========================================================
   TUX POS — REPORT SALES
   Sales Report
   ========================================================= */



let bestSellingCategorySales = [];

function renderBestSellingCategoryReports(sales) {
    if (Array.isArray(sales)) {
        bestSellingCategorySales = sales;
    }

    const categoryOptions = [
        {
            key: 'sandwiches',
            label: 'Sandwiches & Burgers',
            badge: 'SANDWICHES',
            title: 'OTHER SANDWICHES & BURGERS'
        },
        {
            key: 'combos',
            label: 'Combos & Meals',
            badge: 'COMBOS',
            title: 'OTHER COMBOS & MEALS'
        },
        {
            key: 'fries',
            label: 'Fries & Loaded',
            badge: 'FRIES',
            title: 'OTHER FRIES & LOADED'
        },
        {
            key: 'hawawshi',
            label: 'Hawawshi',
            badge: 'HAWAWSHI',
            title: 'OTHER HAWAWSHI'
        },
        {
            key: 'drinks',
            label: 'Drinks',
            badge: 'DRINKS',
            title: 'OTHER DRINKS'
        },
        {
            key: 'dessert',
            label: 'Zalabya',
            badge: 'ZALABYA',
            title: 'OTHER ZALABYA'
        },
        {
            key: 'extras',
            label: 'Extras',
            badge: 'EXTRAS',
            title: 'OTHER EXTRAS'
        }
    ];

    const select = document.getElementById(
        'bestSellingCategorySelect'
    );
    const content = document.getElementById(
        'bestSellingCategoryContent'
    );

    if (!content) return;

    if (select) {
        const previousValue = select.value;
        select.replaceChildren();

        categoryOptions.forEach(function (category) {
            const option = document.createElement('option');
            option.value = category.key;
            option.textContent = category.label;
            select.appendChild(option);
        });

        select.value = categoryOptions.some(function (category) {
            return category.key === previousValue;
        })
            ? previousValue
            : categoryOptions[0].key;
    }

    const selectedKey = select
        ? select.value
        : categoryOptions[0].key;
    const selectedCategory = categoryOptions.find(function (category) {
        return category.key === selectedKey;
    }) || categoryOptions[0];
    const categories = [selectedCategory];

    content.innerHTML = `
        <div class="best-selling-category__header">
            <div>
                <h3>${selectedCategory.label.toUpperCase()}</h3>
                <p>Top performing ${selectedCategory.label.toLowerCase()} products</p>
            </div>
            <span class="best-selling-category__badge ${selectedCategory.key === 'combos' ? 'best-selling-category__badge--combo' : ''}">
                ${selectedCategory.badge}
            </span>
        </div>

        <div class="best-selling-stats">
            <div class="best-selling-stat">
                <span class="best-selling-stat__label">TOTAL UNITS</span>
                <strong id="bestSellingUnits">0</strong>
            </div>
            <div class="best-selling-stat">
                <span class="best-selling-stat__label">TOTAL REVENUE</span>
                <strong id="bestSellingRevenue">0.00 LE</strong>
            </div>
            <div class="best-selling-stat">
                <span class="best-selling-stat__label">BEST SELLER</span>
                <strong id="bestSellingBestSeller">No sales yet</strong>
            </div>
        </div>

        <div class="best-selling-panel">
            <div class="best-selling-panel__header">
                <h4>TOP 3 PRODUCTS</h4>
                <span>By units sold</span>
            </div>
            <div id="bestSellingChart"></div>
        </div>

        <div id="bestSellingOthers"></div>
    `;

    function getItemCategory(item) {

        const savedCategory =
            String(item.category || '').trim().toLowerCase();

        if (savedCategory) return savedCategory;

        const itemName =
            String(item.name || item.productName || '')
                .trim()
                .toLowerCase();

        if (!itemName) return '';

        const menu =
            typeof menuItems !== 'undefined' ? menuItems : {};

        for (const category of Object.keys(menu)) {

            const categoryItems = menu[category];

            if (!Array.isArray(categoryItems)) continue;

            const found = categoryItems.some(function (menuItem) {
                return String(menuItem.name || '')
                    .trim()
                    .toLowerCase() === itemName;
            });

            if (found) return String(category).toLowerCase();
        }

        const extras =
            typeof extrasItems !== 'undefined' &&
            Array.isArray(extrasItems)
                ? extrasItems
                : [];
        const foundExtra = extras.some(function (menuItem) {
            return String(menuItem.name || '')
                .trim()
                .toLowerCase() === itemName;
        });

        if (foundExtra) return 'extras';

        return '';
    }

    function normalizeCategory(category) {

        const value = String(category || '').toLowerCase();

        if (value.includes('sandwich') || value.includes('burger')) {
            return 'sandwiches';
        }

        if (value.includes('combo') || value.includes('meal')) {
            return 'combos';
        }

        if (value.includes('fries') || value.includes('fry') || value.includes('loaded')) {
            return 'fries';
        }

        if (value.includes('hawawshi')) {
            return 'hawawshi';
        }

        if (value.includes('drink')) {
            return 'drinks';
        }

        if (value.includes('zalabya') || value.includes('dessert')) {
            return 'dessert';
        }

        if (value.includes('extra')) {
            return 'extras';
        }

        return value;
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    categories.forEach(function (config) {

        const productTotals = {};

        let totalUnits = 0;
        let totalRevenue = 0;

        bestSellingCategorySales.forEach(function (order) {

            if (String(order.status || '').toLowerCase() !== 'done') {
                return;
            }

            const items =
                Array.isArray(order.items) ? order.items : [];

            items.forEach(function (item) {

                const category = normalizeCategory(
                    getItemCategory(item)
                );

                if (category !== config.key) return;

                const name = String(
                    item.name || item.productName || 'Unknown item'
                ).trim();

                const quantity = Math.max(
                    0,
                    Number(item.qty ?? item.quantity ?? 0) || 0
                );

                const price = Math.max(
                    0,
                    Number(item.price ?? 0) || 0
                );

                if (quantity <= 0) return;

                if (!productTotals[name]) {
                    productTotals[name] = {
                        name: name,
                        quantity: 0,
                        revenue: 0
                    };
                }

                productTotals[name].quantity += quantity;
                productTotals[name].revenue += price * quantity;

                totalUnits += quantity;
                totalRevenue += price * quantity;

            });

        });

        const products = Object.values(productTotals).sort(
            (a, b) => b.quantity - a.quantity || b.revenue - a.revenue
        );

        const topProducts = products.slice(0, 3);
        const otherProducts = products.slice(3);

        // SUMMARY CARDS

        const unitsElement = document.getElementById('bestSellingUnits');
        const revenueElement = document.getElementById('bestSellingRevenue');
        const bestSellerElement = document.getElementById('bestSellingBestSeller');

        if (unitsElement) {
            unitsElement.innerText = totalUnits;
        }

        if (revenueElement) {
            revenueElement.innerText = totalRevenue.toFixed(2) + ' LE';
        }

        if (bestSellerElement) {
            bestSellerElement.innerText =
                products.length ? products[0].name : 'No sales yet';
        }

        // TOP 3 BAR CHART

        const chartElement = document.getElementById('bestSellingChart');

        if (chartElement) {

            if (!topProducts.length) {

                chartElement.innerHTML = `
                    <div class="best-chart__empty">
                        No sales recorded for this category.
                    </div>
                `;

            } else {

                const highestQuantity = Math.max(
                    ...topProducts.map(product => product.quantity)
                );

                chartElement.innerHTML = `
                    <div class="best-chart">
                        <div class="best-chart__columns">

                            ${topProducts.map(function (product, index) {

                    const barHeight = Math.max(
                        8,
                        (product.quantity / highestQuantity) * 160
                    );

                    return `
                                    <div class="best-chart__item">

                                        <span class="best-chart__value">
                                            ${product.quantity}
                                        </span>

                                        <div class="best-chart__bar-wrapper">
                                            <div
                                                class="best-chart__bar best-chart__bar--${index + 1}"
                                                style="height:${barHeight}px"
                                                title="${escapeHtml(product.name)}: ${product.quantity} units"
                                            ></div>
                                        </div>

                                        <span class="best-chart__name">
                                            ${escapeHtml(product.name)}
                                        </span>

                                        <span class="best-chart__revenue">
                                            ${product.revenue.toFixed(2)} LE
                                        </span>

                                    </div>
                                `;

                }).join('')}

                        </div>
                    </div>
                `;
            }
        }

        // OTHER PRODUCTS TABLE

        const othersElement = document.getElementById('bestSellingOthers');

        if (othersElement) {

            if (!otherProducts.length) {

                othersElement.innerHTML = `
                    <div class="best-chart__empty">
                        No other products.
                    </div>
                `;

            } else {

                othersElement.innerHTML = `
                    <div class="best-others">

                        <h4 class="best-others__title">
                            ${config.title}
                        </h4>

                        <div class="best-others__table">

                            <div class="best-others__row best-others__header">
                                <span>PRODUCT</span>
                                <span>UNITS</span>
                                <span>REVENUE</span>
                            </div>

                            ${otherProducts.map(function (product) {

                    return `
                                    <div class="best-others__row">

                                        <span class="best-others__name">
                                            ${escapeHtml(product.name)}
                                        </span>

                                        <span class="best-others__units">
                                            ${product.quantity}
                                        </span>

                                        <span class="best-others__revenue">
                                            ${product.revenue.toFixed(2)} LE
                                        </span>

                                    </div>
                                `;

                }).join('')}

                        </div>

                        <div class="best-others__total">
                            <span>
                                Other products: ${otherProducts.length}
                            </span>

                            <span>
                                ${otherProducts.reduce(
                    (sum, product) => sum + product.quantity, 0
                )} units
                            </span>
                        </div>

                    </div>
                `;
            }
        }

    });
}




/* =========================================================
   RESET BEST SELLING REPORTS
   Visual reset only - DOES NOT delete sales or orders
   ========================================================= */


async function resetBestSellingReports() {

    const confirmed = confirm(
        'RESET BEST SELLING REPORTS?\n\n' +
        'This will permanently delete all order items belonging to completed orders.\n\n' +
        'All categories will be included.\n\n' +
        'Orders, pending items, and cancelled items will remain.\n\n' +
        'This action cannot be undone. Continue?'
    );

    if (!confirmed) return;

    try {

        // 1. Load all completed order IDs.
        const {
            data: completedOrders,
            error: ordersError
        } = await supabaseClient
            .from('orders')
            .select('id')
         .not('id', 'is', null);

        if (ordersError) {
            throw ordersError;
        }

        if (!completedOrders || completedOrders.length === 0) {

            alert('No completed orders found.');

            return;
        }

        const completedOrderIds = completedOrders.map(
            function (order) {
                return order.id;
            }
        );

        // 2. Confirm the number of orders affected.
        const finalConfirmation = confirm(
            'Found ' + completedOrderIds.length +
            ' completed orders.\n\n' +
            'Their product details will be permanently deleted from order_items.\n\n' +
            'The orders themselves will remain.\n\n' +
            'Are you absolutely sure?'
        );

        if (!finalConfirmation) return;

        // 3. Delete order items in batches.
        let deletedCount = 0;

        for (
            let i = 0;
            i < completedOrderIds.length;
            i += 100
        ) {

            const batch = completedOrderIds.slice(
                i,
                i + 100
            );

            const {
                data: deletedItems,
                error: deleteError
            } = await supabaseClient
                .from('order_items')
                .delete()
                .in('order_id', batch)
                .select('id');

            if (deleteError) {
                throw deleteError;
            }

            deletedCount += (deletedItems || []).length;
        }

        // 4. Reload all report data from Supabase.
        if (typeof loadReportSalesFromSupabase === 'function') {
            await loadReportSalesFromSupabase();
        }

        // 5. Refresh the reports.
        if (typeof renderSalesReport === 'function') {
            renderSalesReport();
        }

        alert(
            'Best Selling Reports reset successfully!\n\n' +
            'Deleted items: ' + deletedCount +
            '\nCompleted orders preserved: ' +
            completedOrderIds.length
        );

        console.log(
            'TUX POS — Best Selling reset completed:',
            {
                completedOrders: completedOrderIds.length,
                deletedItems: deletedCount
            }
        );

    } catch (error) {

        console.error(
            'TUX POS — Best Selling reset failed:',
            error
        );

        alert(
            'Could not reset Best Selling Reports.\n\n' +
            error.message
        );
    }
}



/* =========================================================
   SALES REPORT — REPORTS PAGE
   TUX POS

   - Preserves current financial calculations
   - Preserves Admin Reports
   - Preserves Gard and Gam3ya reports
   - Displays orders from the active shift only
   - Overall Delivery includes CLOSED shifts only
   - Adds selectable best-selling reports for all menu categories
   ========================================================= */


function renderSalesReport() {

    /* =====================================================
       INITIALIZE REPORT COMPONENTS
       ===================================================== */

    ensureAdminReportFinance();

    startAdminReportFinanceRealtime();

    renderAdminReports();

    renderStockUsageReport();
    renderHawalkReport();


    /* =====================================================
       CURRENT SHIFT FINANCIAL TOTALS
       ===================================================== */

    let totalCash = 0;
    let totalInsta = 0;
    let totalVisa = 0;
    let totalDisc = 0;
    let totalSales = 0;


    const currentShiftSales =
        typeof getReportSalesForCurrentShift === 'function'
            ? getReportSalesForCurrentShift().filter(
                order =>
                    String(order.status || '').toLowerCase() === 'done'
            )
            : [];


    const totalOrders =
        currentShiftSales.length;


    currentShiftSales.forEach(function (order) {

        totalCash +=
            Number(order.cashPaid || 0);

        totalInsta +=
            Number(order.instaPaid || 0);

        totalVisa +=
            Number(order.visaPaid || 0);

        totalDisc +=
            Number(order.discount || 0);


        /*
         * Net Sales = Cash + InstaPay only.
         */

        totalSales +=
            Number(order.cashPaid || 0) +
            Number(order.instaPaid || 0);

    });


    /* =====================================================
       BEST-SELLING PRODUCTS
       SELECTED MENU CATEGORY
       ===================================================== */
  renderBestSellingCategoryReports(
    Array.isArray(reportSales) ? reportSales : []
);

    /* =====================================================
       CURRENT SHIFT EXPENSES
       ===================================================== */

    const currentShiftExpenses =
        typeof getReportExpensesForCurrentShift === 'function'
            ? getReportExpensesForCurrentShift()
            : [];

    const totalExpenses =
        Array.isArray(currentShiftExpenses)
            ? currentShiftExpenses.reduce(function (total, expense) {
                return total + Number(expense.cost || 0);
            }, 0)
            : 0;


    /* =====================================================
       MONTHLY FINANCE
       ===================================================== */

    ensureMonthlyFinance();


    const bankAmount =
        Number(monthlyFinance.bank || 0);
    const netProfit =
        bankAmount -
        Number(monthlyFinance.overallExpenses || 0);
    const pureMarginPercent =
        bankAmount === 0
            ? 0
            : (netProfit / bankAmount) * 100;


    /* =====================================================
       DAILY HURRY APP
       Visa + Discount
       ===================================================== */

    const dailyHurryEl =
        document.getElementById('repDailyHurry');

    if (dailyHurryEl) {

        dailyHurryEl.innerText =
            (
                totalVisa +
                totalDisc
            ).toFixed(2) + ' LE';

    }


    /* =====================================================
       MONTHLY HURRY APP
       ===================================================== */

    const hurryEl =
        document.getElementById('repHurry');

    if (hurryEl) {

        hurryEl.innerText =
            Number(
                monthlyFinance.hurryApp || 0
            ).toFixed(2) + ' LE';

    }


    /* =====================================================
       GAM3YA REPORT
       ===================================================== */

    renderGamiyaReport();


    /* =====================================================
       UPDATE REPORT FIELDS SAFELY
       ===================================================== */

    function setReportValue(elementId, value) {

        const element =
            document.getElementById(elementId);

        if (element) {

            element.innerText = value;

        }

    }


    /* =====================================================
       ACTIVE SHIFT ID
       ===================================================== */

    const activeShiftId =
        currentShift &&
            currentShift.active === true &&
            currentShift.supabaseId
            ? String(currentShift.supabaseId)
            : null;


    /* =====================================================
       DELIVERY & CANCELLED ORDERS
       ===================================================== */

    const deliveryResetTime = monthlyFinance?.deliveryResetAt
        ? new Date(monthlyFinance.deliveryResetAt).getTime()
        : 0;


    function isOrderAfterDeliveryReset(order) {

        if (!deliveryResetTime) return true;

        const orderDate =
            order.createdAt ||
            order.created_at ||
            order.createdAtTime ||
            null;

        if (!orderDate) return false;

        const orderTime = new Date(orderDate).getTime();

        return Number.isFinite(orderTime) &&
            orderTime >= deliveryResetTime;

    }


    const allReportOrders =
        Array.isArray(reportSales)
            ? reportSales
            : [];


    /*
     * DELIVERY TODAY
     *
     * Completed orders belonging to the current shift.
     */

    const dailyDelivery =
        currentShiftSales.reduce(function (total, order) {

            const deliveryFee =
                Number(
                    order.deliveryFee ??
                    order.delivery_fee ??
                    0
                ) || 0;

            return total + Math.max(0, deliveryFee);

        }, 0);

    const allTimeSales =
        Array.isArray(reportSales) && reportSales.length > 0
            ? reportSales
            : currentShiftSales;

    const deliveryNumber =
        allTimeSales.filter(function (order) {
            return (
                isOrderAfterDeliveryReset(order) &&
                ['done', 'completed'].includes(
                    String(order.status || '').toLowerCase()
                ) &&
                (
                    order.isDeliveryOrder === true ||
                    order.is_delivery_order === true
                )
            );
        }).length;


    /*
     * OVERALL DELIVERY
     *
     * Completed orders from CLOSED shifts only.
     *
     * Orders belonging to the active shift are excluded.
     */

    const overallDelivery =
        allReportOrders
            .filter(function (order) {

                const status =
                    String(order.status || '').toLowerCase();

                const orderShiftId =
                    order.shiftId ??
                    order.shift_id ??
                    null;

                const isCompleted =
                    status === 'done' ||
                    status === 'completed';

                const belongsToActiveShift =
                    activeShiftId !== null &&
                    orderShiftId !== null &&
                    String(orderShiftId) === activeShiftId;

                return (
                    isCompleted &&
                    !belongsToActiveShift &&
                    isOrderAfterDeliveryReset(order)
                );

            })
            .reduce(function (total, order) {

                const deliveryFee =
                    Number(
                        order.deliveryFee ??
                        order.delivery_fee ??
                        0
                    ) || 0;

                return total + Math.max(0, deliveryFee);

            }, 0);


    /*
     * CANCELLED ORDERS
     */

    const cancelledOrders =
        allReportOrders.filter(function (order) {

            const status =
                String(order.status || '').toLowerCase();

            return (
                status === 'cancelled' &&
                isOrderAfterDeliveryReset(order)
            );

        }).length;


    /* =====================================================
       UPDATE DELIVERY & CANCELLED HTML
       ===================================================== */

    setReportValue(
        'repDailyDelivery',
        dailyDelivery.toFixed(2) + ' LE'
    );

    setReportValue(
        'repDeliveryNumber',
        deliveryNumber
    );


    setReportValue(
        'repOverallDelivery',
        overallDelivery.toFixed(2) + ' LE'
    );


    setReportValue(
        'repCancelledOrders',
        cancelledOrders
    );


    /* =====================================================
       UPDATE NORMAL REPORT FIELDS
       ===================================================== */

    setReportValue(
        'repTotalCash',
        totalCash.toFixed(2) + ' LE'
    );


    setReportValue(
        'repTotalInsta',
        totalInsta.toFixed(2) + ' LE'
    );


    setReportValue(
        'repTotalVisa',
        totalVisa.toFixed(2) + ' LE'
    );


    setReportValue(
        'repTotalDisc',
        totalDisc.toFixed(2) + ' LE'
    );


    setReportValue(
        'repTotalSales',
        totalSales.toFixed(2) + ' LE'
    );


    setReportValue(
        'repBank',
        Number(
            monthlyFinance.bank || 0
        ).toFixed(2) + ' LE'
    );


    setReportValue(
        'repDailyExpenses',
        totalExpenses.toFixed(2) + ' LE'
    );


    setReportValue(
        'repTotalExpenses',
        Number(
            monthlyFinance.overallExpenses || 0
        ).toFixed(2) + ' LE'
    );


    setReportValue(
        'repOverallOrders',
        Number(
            monthlyFinance.overallOrders || 0
        )
    );


    setReportValue(
        'repNetProfit',
        netProfit.toFixed(2) + ' LE'
    );

    setReportValue(
        'repPureMargin',
        pureMarginPercent.toFixed(2) + '%'
    );


    const netProfitElement =
        document.getElementById('repNetProfit');

    if (netProfitElement) {

        netProfitElement.style.color =
            netProfit >= 0
                ? '#2ecc71'
                : '#e74c3c';

    }

    const pureMarginElement =
        document.getElementById('repPureMargin');

    if (pureMarginElement) {
        pureMarginElement.style.color =
            pureMarginPercent >= 0
                ? '#2ecc71'
                : '#e74c3c';
    }


    setReportValue(
        'repTotalOrders',
        totalOrders
    );


    /* =====================================================
       ORDER DETAILS CONTAINER
       ===================================================== */

    const listContainer =
        document.getElementById('salesListContainer');


    if (!listContainer) {

        return;

    }


    /* =====================================================
       CHECK THE ACTIVE SHIFT
       ===================================================== */

    if (!activeShiftId) {

        listContainer.innerHTML = `
            <div style="
                color:#666;
                text-align:center;
                margin-top:20px;
                padding:12px;
            ">
                No active shift.<br>
                Start a shift to view its orders.
            </div>
        `;

        return;

    }


    /* =====================================================
       FILTER SUPABASE ORDERS BY ACTIVE SHIFT
       ===================================================== */

    const historicalSales =
        Array.isArray(reportSales)
            ? reportSales
            : [];


    const matchingReportSales =
        historicalSales.filter(function (order) {

            const orderShiftId =
                order.shiftId ??
                order.shift_id ??
                null;

            return (
                orderShiftId !== null &&
                String(orderShiftId) === activeShiftId
            );

        });


    /* =====================================================
       FALLBACK TO LOCAL ORDERS
       ONLY IF THEY HAVE THE ACTIVE SHIFT ID
       ===================================================== */

    const localSales =
        Array.isArray(completedSales)
            ? completedSales
            : [];


    const matchingLocalSales =
        localSales.filter(function (order) {

            const orderShiftId =
                order.shiftId ??
                order.shift_id ??
                null;

            return (
                orderShiftId !== null &&
                String(orderShiftId) === activeShiftId
            );

        });


    /*
     * Prefer Supabase report data.
     */

    const sessionSales =
        matchingReportSales.length > 0
            ? matchingReportSales
            : matchingLocalSales;


    /* =====================================================
       NO ORDERS FOR THIS SHIFT
       ===================================================== */

    if (sessionSales.length === 0) {

        listContainer.innerHTML = `
            <div style="
                color:#666;
                text-align:center;
                margin-top:20px;
                padding:12px;
            ">
                No orders recorded for this shift.
            </div>
        `;

        return;

    }


    /* =====================================================
       SORT ORDERS BY CREATION TIME
       NEWEST FIRST
       ===================================================== */

    const sortedSales =
        [...sessionSales].sort(function (a, b) {

            const dateA =
                a.createdAt
                    ? new Date(a.createdAt).getTime()
                    : 0;

            const dateB =
                b.createdAt
                    ? new Date(b.createdAt).getTime()
                    : 0;

            return dateB - dateA;

        });


    /* =====================================================
       BUILD ORDER DETAILS
       ===================================================== */

    let html = '';


    sortedSales.forEach(function (order) {

        const items =
            Array.isArray(order.items)
                ? order.items
                : [];


        const itemsNames =
            items.map(function (item) {

                const itemName =
                    String(item.name || 'Item');

                const quantity =
                    Number(
                        item.qty ??
                        item.quantity ??
                        0
                    );

                return (
                    itemName +
                    ' (x' +
                    quantity +
                    ')'
                );

            }).join(', ');


        const status =
            String(
                order.status || 'preparing'
            ).toLowerCase();


        const statusColor =
            status === 'cancelled'
                ? '#e74c3c'
                : (
                    status === 'done' ||
                        status === 'completed'
                        ? '#2ecc71'
                        : '#f1c40f'
                );


        const statusLabel =
            status === 'cancelled'
                ? 'Cancelled'
                : (
                    status === 'done' ||
                        status === 'completed'
                        ? 'Completed'
                        : 'Preparing'
                );


        const orderNumber =
            order.orderNum ??
            order.orderNumber ??
            '-';


        const orderTime =
            order.time ||
            (
                order.createdAt
                    ? new Date(
                        order.createdAt
                    ).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                    })
                    : '-'
            );


        const staffName =
            String(
                order.staffName || '-'
            );


        const orderTotal =
            Number(
                order.total || 0
            );


        /* =====================================================
           MULTIPLE ORDER NOTES
           Supports both new and old orders
           ===================================================== */

        const orderNotes =
            Array.isArray(order.notes)
                ? order.notes
                : String(order.note || '').split(/\r?\n/);


        const cleanOrderNotes =
            orderNotes
                .map(function (note) {
                    return String(note).trim();
                })
                .filter(Boolean);


        function escapeReportNote(value) {

            return String(value)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');

        }


        const orderNotesHtml =
            cleanOrderNotes.length > 0
                ? `
                    <br>

                    <div style="
                        color:#f1c40f;
                        font-size:10px;
                        margin-top:5px;
                    ">

                        📝 Order Notes:

                        <ol style="
                            margin:4px 0 0 0;
                            padding-left:20px;
                        ">

                            ${cleanOrderNotes.map(function (note) {

                    return `
                                    <li style="
                                        margin-bottom:3px;
                                        overflow-wrap:anywhere;
                                    ">
                                        ${escapeReportNote(note)}
                                    </li>
                                `;

                }).join('')}

                        </ol>

                    </div>
                `
                : '';


        /* =====================================================
           ORDER HTML
           ===================================================== */

        html += `
            <div style="
                background:#1c1c2b;
                padding:8px 10px;
                border-radius:5px;
                display:flex;
                justify-content:space-between;
                align-items:flex-start;
                gap:12px;
                font-size:11px;
                margin-bottom:5px;
            ">

                <div style="
                    flex:1;
                    min-width:0;
                ">

                    <strong>
                        Order #${orderNumber}
                    </strong>

                    <span style="
                        color:#888;
                    ">
                        (${orderTime})
                    </span>

                    <br>

                    <span style="
                        color:#aaa;
                        font-size:10px;
                        overflow-wrap:anywhere;
                    ">
                        ${itemsNames || 'No items'}
                    </span>

                    <br>

                    <span style="
                        color:#888;
                        font-size:9px;
                    ">
                        Staff: ${staffName}
                    </span>

                    ${orderNotesHtml}

                </div>


                <div style="
                    text-align:right;
                    flex-shrink:0;
                ">

                    <span style="
                        color:#f1c40f;
                        font-weight:bold;
                        white-space:nowrap;
                    ">
                        ${orderTotal.toFixed(2)} LE
                    </span>

                    <br>

                    <span style="
                        font-size:9.5px;
                        color:${statusColor};
                    ">
                        ${statusLabel}
                    </span>

                </div>

            </div>
        `;

    });


    /* =====================================================
       DISPLAY ACTIVE SHIFT ORDERS
       ===================================================== */

    listContainer.innerHTML = html;

}
