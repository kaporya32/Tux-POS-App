
/* =========================================================
   TUX POS — REPORT PRINT
   Shift Snapshot and Printing
   ========================================================= */


/* =========================================================
   HAWALK REPORT HELPERS
   ========================================================= */

function getHawalkShiftBoundary(dateValue, timeValue, timestampValue) {
  if (timestampValue) {
    const timestamp = new Date(timestampValue);

    return Number.isNaN(timestamp.getTime())
      ? null
      : timestamp;
  }

  if (!dateValue || !timeValue || timeValue === '-') {
    return null;
  }

  const parsed = new Date(`${dateValue} ${timeValue}`);

  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }

  const dateText = String(dateValue).trim();
  const dateParts =
    dateText.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/) ||
    dateText.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  const timeParts = String(timeValue)
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);

  if (!dateParts || !timeParts) {
    return null;
  }

  const isIsoDate = dateText.includes('-') &&
    dateParts[1].length === 4;
  const year = Number(isIsoDate ? dateParts[1] : dateParts[3]);
  const month = Number(dateParts[2]);
  const day = Number(isIsoDate ? dateParts[3] : dateParts[1]);
  const meridiem = String(timeParts[4] || '').toLowerCase();
  let hour = Number(timeParts[1]);

  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;

  const result = new Date(
    year,
    month - 1,
    day,
    hour,
    Number(timeParts[2]),
    Number(timeParts[3] || 0)
  );

  return (
    result.getFullYear() === year &&
    result.getMonth() === month - 1 &&
    result.getDate() === day
  )
    ? result
    : null;
}

function filterHawalkRequestsForShift(requests, shift) {
  if (!Array.isArray(requests) || !shift) {
    return [];
  }

  const start = getHawalkShiftBoundary(
    shift.startDate,
    shift.startTime,
    shift.startTimestamp || shift.start_time
  );

  const end = getHawalkShiftBoundary(
    shift.endDate,
    shift.endTime,
    shift.endTimestamp || shift.end_time || shift.closedAt
  ) || (shift.active ? new Date() : null);

  if (!start || !end) {
    return [];
  }

  return requests.filter(function (request) {
    if (!request || !request.created_at) {
      return false;
    }

    const createdAt = new Date(request.created_at);

    return (
      !Number.isNaN(createdAt.getTime()) &&
      createdAt >= start &&
      createdAt <= end
    );
  });
}

function getHawalkRequestsForShift(shift) {
  const requests =
    typeof getHawalkRequests === 'function'
      ? getHawalkRequests()
      : Array.isArray(hawalkRequests)
        ? hawalkRequests
        : [];

  return filterHawalkRequestsForShift(requests, shift);
}

function getHawalkOtherRequestsForShift(shift) {
  const requests =
    Array.isArray(window.hawalkOtherRequests)
      ? window.hawalkOtherRequests
      : [];

  return filterHawalkRequestsForShift(requests, shift);
}

function buildHawalkHtml(stockRequests, otherRequests) {
  const stockList = Array.isArray(stockRequests)
    ? stockRequests.filter(function (request) {
        return request && typeof request === 'object';
      })
    : [];
  const otherList = Array.isArray(otherRequests)
    ? otherRequests.filter(function (request) {
        return request && typeof request === 'object';
      })
    : [];

  if (stockList.length === 0 && otherList.length === 0) {
    return '<p>No Hawalk requests found for this shift.</p>';
  }

  const escapeHtml = function (value) {
    if (typeof escapeHawalkHtml === 'function') {
      return escapeHawalkHtml(value == null ? '' : String(value));
    }

    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const formatDate = function (value) {
    if (!value) return '-';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? '-'
      : date.toLocaleString();
  };

  const formatQuantity = function (value) {
    const quantity = Number(value);

    return Number.isFinite(quantity)
      ? quantity.toLocaleString('en-US', {
          maximumFractionDigits: 4
        })
      : '-';
  };

  const getStatusColor = function (status) {
    const normalized = String(status || '').toLowerCase();

    if (normalized === 'accepted') return '#16803c';
    if (normalized === 'declined') return '#c0392b';
    return '#a36b00';
  };

  const buildRequestCard = function (request, requestType, detailsHtml) {
    const status = String(request.status || 'Pending');
    const requestId = request.id == null ? '-' : request.id;
    const workerId = request.worker_id || request.workerId;
    const workerName = request.worker_name || request.workerName || '-';
    const reviewedBy =
      request.reviewed_by ||
      request.reviewer ||
      request.reviewer_name ||
      request.reviewedBy ||
      request.approved_by ||
      request.accepted_by ||
      request.declined_by ||
      '-';
    const reviewedAt =
      request.reviewed_at ||
      request.reviewedAt ||
      request.approved_at ||
      request.accepted_at ||
      request.declined_at;

    return `
      <article style="border:1px solid #aaa;border-radius:5px;padding:8px;margin:8px 0;page-break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong>${escapeHtml(requestType)} #${escapeHtml(requestId)}</strong>
          <strong style="color:${getStatusColor(status)};">${escapeHtml(status)}</strong>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:4px 10px;margin-top:6px;">
          <div><strong>Worker:</strong> ${escapeHtml(workerName)}${workerId ? ` (${escapeHtml(workerId)})` : ''}</div>
          <div><strong>Submitted:</strong> ${escapeHtml(formatDate(request.created_at))}</div>
          <div><strong>Reviewed by:</strong> ${escapeHtml(reviewedBy)}</div>
          <div><strong>Reviewed at:</strong> ${escapeHtml(formatDate(reviewedAt))}</div>
        </div>
        ${detailsHtml}
      </article>
    `;
  };

  const stockCards = stockList.map(function (request) {
    const items = Array.isArray(request.items)
      ? request.items.filter(function (item) {
          return item && typeof item === 'object';
        })
      : [];

    const itemRows = items.map(function (item) {
      const itemId = item.stockItemId || item.stock_item_id;

      return `
        <tr>
          <td>${escapeHtml(item.itemName || item.item_name || item.name || 'Unknown item')}${itemId ? `<br><small>ID: ${escapeHtml(itemId)}</small>` : ''}</td>
          <td>${formatQuantity(item.quantity)}</td>
          <td>${escapeHtml(item.unit || 'piece')}</td>
        </tr>
      `;
    }).join('');

    const detailsHtml = `
      <div style="margin-top:7px;">
        <strong>Requested stock items</strong>
        ${items.length
          ? `
            <table style="width:100%;border-collapse:collapse;margin-top:4px;">
              <thead>
                <tr>
                  <th style="text-align:left;">Item</th>
                  <th style="text-align:left;">Quantity</th>
                  <th style="text-align:left;">Unit</th>
                </tr>
              </thead>
              <tbody>${itemRows}</tbody>
            </table>
          `
          : '<div>No item details were saved.</div>'
        }
      </div>
    `;

    return buildRequestCard(request, 'Stock Request', detailsHtml);
  }).join('');

  const otherCards = otherList.map(function (request) {
    const details = [];
    const type = request.request_type || request.requestType || 'Other Request';
    const name = request.name || request.item_name;

    if (name) {
      details.push(`<div><strong>Item / Request:</strong> ${escapeHtml(name)}</div>`);
    }

    if (request.quantity !== null && request.quantity !== undefined) {
      details.push(
        `<div><strong>Quantity:</strong> ${formatQuantity(request.quantity)} ${escapeHtml(request.unit || '')}</div>`
      );
    }

    if (request.cost !== null && request.cost !== undefined) {
      details.push(
        `<div><strong>Estimated cost:</strong> ${formatQuantity(request.cost)} EGP</div>`
      );
    }

    if (request.reason || request.note || request.notes) {
      details.push(
        `<div style="white-space:pre-wrap;"><strong>Reason / Notes:</strong> ${escapeHtml(request.reason || request.note || request.notes)}</div>`
      );
    }

    return buildRequestCard(
      request,
      type,
      `<div style="display:grid;gap:4px;margin-top:7px;">${details.join('') || '<div>No additional details were saved.</div>'}</div>`
    );
  }).join('');

  return `
    ${stockList.length
      ? `<h3>Stock Requests</h3>${stockCards}`
      : ''
    }
    ${otherList.length
      ? `<h3>Other Requests</h3>${otherCards}`
      : ''
    }
  `;
}

function renderHawalkReport() {
  const container =
    document.getElementById('hawalkReportContainer');

  if (!container) return;

  if (!currentShift || !currentShift.active) {
    container.innerHTML =
      '<div>No active shift.</div>';
    return;
  }

  container.innerHTML = buildHawalkHtml(
    getHawalkRequestsForShift(currentShift),
    getHawalkOtherRequestsForShift(currentShift)
  );
}


/* =========================================================
   SHIFT SNAPSHOT
   ========================================================= */

function getShiftReportStaffName(order) {
  const accounts =
    typeof workersList !== 'undefined' &&
    Array.isArray(workersList)
      ? workersList
      : [];

  const staffId =
    order && (order.staffId ?? order.staff_id);

  if (staffId !== null && staffId !== undefined) {
    const account = accounts.find(
      item => String(item.id) === String(staffId)
    );

    if (account && account.name) {
      return String(account.name);
    }
  }

  const storedName = String(
    order && (order.staffName || order.staff_name) || ''
  ).trim();

  if (!storedName) {
    return '-';
  }

  const passwordOwner = accounts.find(
    account =>
      account.password !== null &&
      account.password !== undefined &&
      String(account.password) === storedName
  );

  if (passwordOwner && passwordOwner.name) {
    return String(passwordOwner.name);
  }

  const namedAccount = accounts.find(
    account =>
      String(account.name || '').trim() === storedName
  );

  if (namedAccount && namedAccount.name) {
    return String(namedAccount.name);
  }

  if (/^tux admin$/i.test(storedName)) {
    return 'Tux Admin';
  }

  if (/^admin$/i.test(storedName)) {
    return 'Admin';
  }

  return '-';
}

function getAllTimeDeliveryNumber(fallbackSales) {
  const historicalSales =
    typeof reportSales !== 'undefined' &&
    Array.isArray(reportSales) &&
    reportSales.length > 0
      ? reportSales
      : Array.isArray(fallbackSales)
        ? fallbackSales
        : [];
  const deliveryResetTime =
    typeof monthlyFinance !== 'undefined' &&
    monthlyFinance &&
    monthlyFinance.deliveryResetAt
      ? new Date(monthlyFinance.deliveryResetAt).getTime()
      : 0;

  return historicalSales.filter(function (order) {
    const orderDate =
      order.createdAt ||
      order.created_at ||
      order.createdAtTime ||
      null;
    const orderTime = orderDate
      ? new Date(orderDate).getTime()
      : NaN;

    return (
      (!deliveryResetTime ||
        (Number.isFinite(orderTime) &&
          orderTime >= deliveryResetTime)) &&
      ['done', 'completed'].includes(
        String(order.status || '').toLowerCase()
      ) &&
      (
        order.isDeliveryOrder === true ||
        order.is_delivery_order === true
      )
    );
  }).length;
}


function buildShiftSnapshot() {

  let totalCash = 0;
  let totalInsta = 0;
  let totalVisa = 0;
  let totalDisc = 0;
  let totalSales = 0;
  let totalExpenses = 0;
  let deliveryToday = 0;
  let cancelledOrders = 0;

  let snapshotSales = [];
  let snapshotExpenses = [];

  /* =========================================================
     1. CURRENT SHIFT SALES
     ========================================================= */

  if (
    typeof getReportSalesForCurrentShift === 'function'
  ) {

    snapshotSales =
      getReportSalesForCurrentShift();

  }

  if (!Array.isArray(snapshotSales)) {

    snapshotSales = [];

  }

  if (snapshotSales.length === 0) {

    snapshotSales =
      Array.isArray(completedSales)
        ? completedSales
        : [];

  }

  /* =========================================================
     2. CURRENT SHIFT EXPENSES
     Never fall back to expensesList.
     ========================================================= */

  if (
    typeof getReportExpensesForCurrentShift !== 'function'
  ) {

    throw new Error(
      'Current-shift expense filtering is unavailable.'
    );

  }

  snapshotExpenses =
    getReportExpensesForCurrentShift();

  if (!Array.isArray(snapshotExpenses)) {

    throw new Error(
      'Could not retrieve current-shift expenses.'
    );

  }

  /* =========================================================
     3. CALCULATE SALES
     ========================================================= */

  snapshotSales.forEach(function (ord) {

    const status =
      String(ord.status || '').toLowerCase();

    if (
      status === 'cancelled' ||
      status === 'canceled'
    ) {

      cancelledOrders++;

      return;

    }

    if (status !== 'done') {

      return;

    }

    totalCash += Number(ord.cashPaid || 0);

    totalInsta += Number(ord.instaPaid || 0);

    totalVisa += Number(ord.visaPaid || 0);

    totalDisc += Number(ord.discount || 0);

    totalSales +=
      Number(ord.cashPaid || 0) +
      Number(ord.instaPaid || 0);

    deliveryToday += Math.max(
      0,
      Number(
        ord.deliveryFee ??
        ord.delivery_fee ??
        0
      )
    );

  });

  const deliveryNumber =
    getAllTimeDeliveryNumber(snapshotSales);

  /* =========================================================
     4. CALCULATE CURRENT SHIFT EXPENSES ONLY
     ========================================================= */

  snapshotExpenses.forEach(function (exp) {

    totalExpenses += Number(exp.cost || 0);

  });

  ensureMonthlyFinance();

  const stockUsage =
    typeof stockInventory !== 'undefined' &&
    stockInventory &&
    typeof stockInventory === 'object'
      ? Object.keys(stockInventory).map(function (key) {
          const item = stockInventory[key] || {};
          const opening = Number(item.opening || 0);
          const ending = Number(item.current || 0);

          return {
            name: String(item.name || key),
            unit: String(item.unit || ''),
            opening: opening,
            ending: ending,
            used: opening - ending
          };
        })
      : [];

  /* =========================================================
     5. OVERALL DELIVERY
     ========================================================= */

  let overallDelivery = 0;

  if (
    typeof monthlyFinance !== 'undefined' &&
    monthlyFinance
  ) {

    overallDelivery = Number(
      monthlyFinance.overallDelivery ??
      monthlyFinance.deliveryTotal ??
      monthlyFinance.totalDelivery ??
      0
    );

  }

  /* =========================================================
     6. ADMIN REPORT SNAPSHOT
     ========================================================= */

  let adminCash = 0;
  let adminInstaPay = 0;
  let adminDailyNetSales = 0;
  let adminBank = 0;
  let adminProfit = 0;

  if (
    typeof ensureAdminReportFinance === 'function'
  ) {

    ensureAdminReportFinance();

    adminCash =
      Number(adminReportFinance.cash || 0);

    adminInstaPay =
      Number(adminReportFinance.instaPay || 0);

    adminDailyNetSales =
      Number(adminReportFinance.dailyNetSales || 0);

    adminBank =
      Number(adminReportFinance.bank || 0);

    adminProfit =
      Number(adminReportFinance.profit || 0);

  }

  /* =========================================================
     7. BUILD SNAPSHOT
     ========================================================= */

  const snapshot = {

    id: currentShift
      ? currentShift.id
      : 'S' + Date.now(),

    supabaseId: currentShift
      ? currentShift.supabaseId || null
      : null,

    startDate: currentShift
      ? currentShift.startDate
      : new Date().toLocaleDateString(),

    startTime: currentShift
      ? currentShift.startTime
      : '-',

    startTimestamp: currentShift
      ? currentShift.startTimestamp ||
        currentShift.start_time ||
        null
      : null,

    endDate:
      new Date().toLocaleDateString('en-GB', {
        timeZone: 'Africa/Cairo'
      }),

    endTime:
      new Date().toLocaleTimeString('en-GB', {
        timeZone: 'Africa/Cairo',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }),

    endTimestamp: new Date().toISOString(),

    shiftNumber:
      currentShift
        ? currentShift.shiftNumber ??
          currentShift.shift_number ??
          null
        : null,

    totalCash: totalCash,

    totalInsta: totalInsta,

    totalVisa: totalVisa,

    totalDiscount: totalDisc,

    totalSales: totalSales,

    totalExpenses: totalExpenses,

    dailyExpenses: totalExpenses,

    netProfit:
      totalSales - totalExpenses,

    totalOrders:
      snapshotSales.filter(function (ord) {

        return (
          String(ord.status || '').toLowerCase() === 'done'
        );

      }).length,

    dailyOrders:
      snapshotSales.filter(function (ord) {

        return (
          String(ord.status || '').toLowerCase() === 'done'
        );

      }).length,

    deliveryToday: deliveryToday,

    deliveryNumber: deliveryNumber,

    overallDelivery: overallDelivery,

    cancelledOrders: cancelledOrders,

    bank: monthlyFinance.bank,

    overallExpenses:
      monthlyFinance.overallExpenses,

    overallOrders:
      monthlyFinance.overallOrders,

    hurryApp:
      monthlyFinance.hurryApp || 0,

    dailyHurryApp:
      totalVisa + totalDisc,

    adminReports: {

      cash: adminCash,

      instaPay: adminInstaPay,

      dailyNetSales: adminDailyNetSales,

      bank: adminBank,

      profit: adminProfit

    },

    gamiyaSummary:
      buildGamiyaSummary(
        gamiyaOrders,
        currentShift ? currentShift.id : null
      ),

    sales:
      JSON.parse(
        JSON.stringify(snapshotSales)
      ),

    expenses:
      JSON.parse(
        JSON.stringify(snapshotExpenses)
      ),

    stockUsage:
      JSON.parse(
        JSON.stringify(stockUsage)
      ),

    gamiya:
      JSON.parse(
        JSON.stringify(
          gamiyaOrders.filter(function (rec) {

            return (
              currentShift &&
              rec.shiftId === currentShift.id
            );

          })
        )
      )

  };

  snapshot.hawalkRequests =
    getHawalkRequestsForShift(snapshot);

  snapshot.hawalkOtherRequests =
    getHawalkOtherRequestsForShift(snapshot);

  return snapshot;

}



/* =========================================================
   SHIFT DISPLAY NUMBER
   ========================================================= */

function getShiftDisplayNumber(shift) {
  const savedNumber =
    shift &&
    (shift.shiftNumber ?? shift.shift_number);

  if (
    Number.isFinite(Number(savedNumber)) &&
    Number(savedNumber) > 0
  ) {
    return `Shift #${Number(savedNumber)}`;
  }

  const targetIds = shift
    ? [
        shift.supabaseId,
        shift.shift_id,
        shift.shiftId
      ].filter(function (id) {
        return id !== undefined && id !== null && String(id).trim() !== '';
      }).map(String)
    : [];
  const targetId = shift && shift.id;

  const sortedShifts = [...(shiftHistory || [])].sort(function (a, b) {
    const dateA = new Date(
      `${a.startDate || ''} ${a.startTime || ''}`
    ).getTime();

    const dateB = new Date(
      `${b.startDate || ''} ${b.startTime || ''}`
    ).getTime();

    return dateA - dateB;
  });

  const index = sortedShifts.findIndex(function (candidate) {
    const savedIds = [
      candidate.supabaseId,
      candidate.shift_id,
      candidate.shiftId
    ].filter(function (id) {
      return id !== undefined && id !== null && String(id).trim() !== '';
    }).map(String);

    if (targetIds.length > 0) {
      return targetIds.some(function (id) {
        return savedIds.includes(id);
      });
    }

    return String(candidate.id) === String(targetId);
  });

  return index === -1
    ? String(
        shift && (shift.shiftId || shift.id) || '-'
      )
    : `Shift #${index + 1}`;
}

function getShiftReportEndDateTime(snapshot) {
  const endTimestamp =
    snapshot.closedAt ||
    snapshot.endTimestamp ||
    snapshot.end_time;

  const date = endTimestamp
    ? new Date(endTimestamp)
    : null;

  if (!date || Number.isNaN(date.getTime())) {
    return {
      date: snapshot.endDate || '-',
      time: snapshot.endTime || '-'
    };
  }

  return {
    date: date.toLocaleDateString('en-GB', {
      timeZone: 'Africa/Cairo'
    }),
    time: date.toLocaleTimeString('en-GB', {
      timeZone: 'Africa/Cairo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  };
}


/* =========================================================
   PRINT SHIFT REPORT
   ========================================================= */

function printShiftReport(snapshot) {

  /* =========================================================
     SOURCE DATA
     ========================================================= */

  const sales = Array.isArray(snapshot.sales)
    ? snapshot.sales
    : [];

  const expenses = Array.isArray(snapshot.expenses)
    ? snapshot.expenses
    : [];

  const stockUsage = Array.isArray(snapshot.stockUsage)
    ? snapshot.stockUsage
    : [];


  /* =========================================================
     HELPER FUNCTIONS
     ========================================================= */

  const escapeHtml = function (value) {

    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  };


  const getDeliveryFee = function (order) {

    return Math.max(
      0,
      Number(
        order.deliveryFee ??
        order.delivery_fee ??
        0
      ) || 0
    );

  };


  const isCancelledOrder = function (order) {

    const status = String(
      order.status || ''
    ).toLowerCase();

    return (
      status === 'cancelled' ||
      status === 'canceled'
    );

  };


  const isCompletedOrder = function (order) {

    return (
      String(order.status || '').toLowerCase() === 'done'
    );

  };


  const formatMoney = function (value) {

    return Number(value || 0).toFixed(2);

  };

  const formatQuantity = function (value) {

    return Number(value || 0).toFixed(2);

  };

  const stockUsageRows = stockUsage.map(function (item) {
    const opening = Number(item.opening || 0);
    const ending = Number(item.ending || 0);
    const used = Number.isFinite(Number(item.used))
      ? Number(item.used)
      : opening - ending;

    return `
      <tr>
        <td>${escapeHtml(item.name || 'Stock item')}</td>
        <td>${escapeHtml(item.unit || '-')}</td>
        <td>${formatQuantity(opening)}</td>
        <td>${formatQuantity(ending)}</td>
        <td>${formatQuantity(used)}</td>
      </tr>
    `;
  }).join('');


  /* =========================================================
     DELIVERY TODAY
     Counts delivery fees for completed orders only.
     ========================================================= */

  const calculatedDeliveryToday = sales.reduce(
    function (total, order) {

      if (!isCompletedOrder(order)) {
        return total;
      }

      return total + getDeliveryFee(order);

    },
    0
  );


  const deliveryToday = Number(
    snapshot.deliveryToday ??
    snapshot.dailyDelivery ??
    calculatedDeliveryToday
  ) || 0;

  const deliveryNumber =
    getAllTimeDeliveryNumber(sales);


  /* =========================================================
     OVERALL DELIVERY
     Use the saved overall value when available.
     ========================================================= */

  let overallDelivery = 0;

  if (
    snapshot.overallDelivery !== undefined &&
    snapshot.overallDelivery !== null
  ) {

    overallDelivery = Number(
      snapshot.overallDelivery
    ) || 0;

  } else if (
    typeof monthlyFinance !== 'undefined' &&
    monthlyFinance
  ) {

    overallDelivery = Number(
      monthlyFinance.overallDelivery ??
      monthlyFinance.deliveryTotal ??
      monthlyFinance.totalDelivery ??
      0
    ) || 0;

  }


  /* =========================================================
     CANCELLED ORDERS
     ========================================================= */

  const calculatedCancelledOrders = sales.filter(
    function (order) {
      return isCancelledOrder(order);
    }
  ).length;


  const cancelledOrders = Number(
    snapshot.cancelledOrders ??
    calculatedCancelledOrders
  ) || 0;


  /* =========================================================
     SALES TABLE ROWS
     ========================================================= */

  const salesRows = sales.length

    ? [...sales]

      .sort(function (a, b) {

        return (
          Number(a.orderNum || a.orderNumber || 0) -
          Number(b.orderNum || b.orderNumber || 0)
        );

      })

      .map(function (ord) {

        const items = (
          Array.isArray(ord.items)
            ? ord.items
            : []
        )

          .map(function (item) {

            const itemName = escapeHtml(
              item.name || 'Item'
            );

            const quantity = Number(
              item.qty ??
              item.quantity ??
              0
            );

            const extras = Array.isArray(item.extras)
              ? item.extras
              : [];

            const extrasText = extras

              .map(function (extra) {

                if (typeof extra === 'string') {
                  return escapeHtml(extra);
                }

                return escapeHtml(
                  extra.name ||
                  extra.itemName ||
                  ''
                );

              })

              .filter(Boolean)

              .join(', ');

            return `
              <div>
                ${itemName} × ${quantity}

                ${extrasText
                ? `<br><small>Extras: ${extrasText}</small>`
                : ''
              }
              </div>
            `;

          })

          .join('');


        const orderNumber = escapeHtml(
          ord.orderNum ??
          ord.orderNumber ??
          '-'
        );


        const orderTime = escapeHtml(
          ord.time || '-'
        );


        const cashPaid = Number(
          ord.cashPaid ??
          ord.cash_paid ??
          0
        );


        const instaPaid = Number(
          ord.instaPaid ??
          ord.insta_paid ??
          0
        );


        const visaPaid = Number(
          ord.visaPaid ??
          ord.visa_paid ??
          0
        );


        const discount = Number(
          ord.discount || 0
        );


        const total = Number(
          ord.total || 0
        );


        const deliveryFee = getDeliveryFee(ord);


        const status = String(
          ord.status || 'unknown'
        ).toLowerCase();


        let statusLabel = status;
        let statusColor = '#555';

        if (status === 'done') {

          statusLabel = 'Completed';
          statusColor = '#16803c';

        } else if (isCancelledOrder(ord)) {

          statusLabel = 'Cancelled';
          statusColor = '#c0392b';

        } else if (status === 'preparing') {

          statusLabel = 'Preparing';
          statusColor = '#b8860b';

        }


        const note = String(
          ord.note || ''
        ).trim();


        const staffName = escapeHtml(
          getShiftReportStaffName(ord)
        );


        return `
          <tr>

            <td>
              #${orderNumber}
            </td>

            <td>
              ${orderTime}
            </td>

            <td>
              ${items || '-'}
            </td>

            <td>
              ${staffName}
            </td>

            <td>
              ${formatMoney(cashPaid)}
            </td>

            <td>
              ${formatMoney(instaPaid)}
            </td>

            <td>
              ${formatMoney(visaPaid)}
            </td>

            <td>
              ${formatMoney(discount)}
            </td>

            <td>
              ${formatMoney(deliveryFee)}
            </td>

            <td>
              ${formatMoney(total)}
            </td>

            <td style="
              color:${statusColor};
              font-weight:bold;
            ">
              ${escapeHtml(statusLabel)}
            </td>

            <td style="
              white-space:pre-wrap;
              overflow-wrap:anywhere;
            ">
              ${escapeHtml(note || '-')}
            </td>

          </tr>
        `;

      })

      .join('')

    : `
      <tr>
        <td colspan="12">
          No orders found for this shift.
        </td>
      </tr>
    `;


  /* =========================================================
     EXPENSE TABLE ROWS
     ========================================================= */

  const expenseRows = expenses.length

    ? expenses

      .map(function (exp) {

        const date = escapeHtml(
          exp.date || '-'
        );

        const time = escapeHtml(
          exp.time || ''
        );

        const name = escapeHtml(
          exp.name || '-'
        );

        const quantity = escapeHtml(
          exp.qty ?? exp.quantity ?? 0
        );

        const cost = Number(
          exp.cost || 0
        );

        const notes = escapeHtml(
          exp.notes || '-'
        );


        return `
          <tr>

            <td>
              ${date} ${time}
            </td>

            <td>
              ${name}
            </td>

            <td>
              ${quantity}
            </td>

            <td>
              ${formatMoney(cost)}
            </td>

            <td>
              ${notes}
            </td>

          </tr>
        `;

      })

      .join('')

    : `
      <tr>
        <td colspan="5">
          No expenses recorded.
        </td>
      </tr>
    `;


  /* =========================================================
     ADMIN REPORT VALUES
     ========================================================= */

  const savedAdminReports =
    snapshot.adminReports &&
    typeof snapshot.adminReports === 'object'
      ? snapshot.adminReports
      : {};

  const adminReports =
    snapshot.adminReportsAfterEnd === true
      ? savedAdminReports
      : (
          snapshot.monthlyFinanceProcessed === true &&
          snapshot.adminBank !== undefined &&
          snapshot.adminProfit !== undefined
        )
        ? {
            ...savedAdminReports,
            cash: 0,
            instaPay: 0,
            dailyNetSales: 0,
            bank: snapshot.adminBank,
            profit: snapshot.adminProfit
          }
        : savedAdminReports;

  const adminCash = Number(
    adminReports.cash || 0
  );


  const adminInstaPay = Number(
    adminReports.instaPay || 0
  );


  const adminDailyNetSales = Number(
    adminReports.dailyNetSales || 0
  );


  const adminBank = Number(
    adminReports.bank || 0
  );


  const adminProfit = Number(
    adminReports.profit || 0
  );

  const reportBank = Number(snapshot.bank || 0);
  const reportOverallExpenses =
    Number(snapshot.overallExpenses || 0);
  const reportProfit =
    reportBank - reportOverallExpenses;
  const pureMarginPercent =
    reportBank === 0
      ? 0
      : (reportProfit / reportBank) * 100;


  /* =========================================================
     HAWALK REQUESTS
     ========================================================= */

  const hawalkRequests = Array.isArray(
    snapshot.hawalkRequests
  )

    ? snapshot.hawalkRequests

    : (
      typeof getHawalkRequestsForShift === 'function'
        ? getHawalkRequestsForShift(snapshot)
        : []
    );

  const hawalkOtherRequests = Array.isArray(
    snapshot.hawalkOtherRequests
  )
    ? snapshot.hawalkOtherRequests
    : getHawalkOtherRequestsForShift(snapshot);


  /* =========================================================
     SHIFT DISPLAY
     ========================================================= */

  const shiftDisplayNumber =
    typeof getShiftDisplayNumber === 'function'

      ? getShiftDisplayNumber(snapshot)

      : String(snapshot.id || '-');

  const shiftEndDateTime =
    getShiftReportEndDateTime(snapshot);


  /* =========================================================
     BUILD PRINT HTML
     ========================================================= */

  const html = `

    <!DOCTYPE html>

    <html>

    <head>

      <meta charset="UTF-8">

      <title>
        TUX Shift Report ${escapeHtml(shiftDisplayNumber)}
      </title>

      <style>

        * {
          box-sizing: border-box;
        }

        body {
          font-family: Arial, sans-serif;
          color: #000;
          padding: 20px;
          font-size: 12px;
        }

        h1 {
          margin-bottom: 8px;
        }

        h2 {
          margin-top: 24px;
          margin-bottom: 8px;
          border-bottom: 1px solid #999;
          padding-bottom: 5px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin: 10px 0 20px;
        }

        th,
        td {
          border: 1px solid #999;
          padding: 5px;
          text-align: left;
          vertical-align: top;
          overflow-wrap: anywhere;
        }

        th {
          background: #eee;
        }

        .shift-info {
          margin: 5px 0;
          line-height: 1.6;
        }

        .summary {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          margin: 15px 0;
        }

        .payment-summary {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }

        .admin-summary {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 8px;
          margin: 15px 0;
        }

        .box {
          border: 1px solid #999;
          padding: 8px;
          overflow-wrap: anywhere;
        }

        .admin-box {
          border: 1px solid #3498db;
          padding: 8px;
          overflow-wrap: anywhere;
        }

        .delivery-box {
          border: 1px solid #d4a900;
          padding: 8px;
          background: #fffbea;
          overflow-wrap: anywhere;
        }

        .cancelled-box {
          border: 1px solid #c0392b;
          padding: 8px;
          background: #fff0f0;
          overflow-wrap: anywhere;
        }

        .section-note {
          font-size: 11px;
          color: #444;
          line-height: 1.5;
        }

        @media print {

          body {
            padding: 0;
            font-size: 10px;
          }

          h2 {
            page-break-after: avoid;
          }

          table {
            page-break-inside: auto;
          }

          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }

          .summary,
          .admin-summary {
            break-inside: avoid;
          }

        }

      </style>

    </head>


    <body>

      <h1>TUX - Shift Report</h1>


      <div class="shift-info">

        <div>
          <strong>Shift:</strong>
          ${escapeHtml(shiftDisplayNumber)}
        </div>

        <div>
          <strong>Start:</strong>
          ${escapeHtml(snapshot.startDate || '-')}
          ${escapeHtml(snapshot.startTime || '-')}
        </div>

        <div>
          <strong>End:</strong>
          ${escapeHtml(shiftEndDateTime.date)}
          ${escapeHtml(shiftEndDateTime.time)}
        </div>

      </div>


      <!-- ===================================================
           FINANCIAL SUMMARY
           =================================================== -->

      <h2>Shift Summary</h2>

      <div class="summary payment-summary">

        <div class="box">
          <strong>Cash</strong><br>
          ${formatMoney(snapshot.totalCash)} LE
        </div>

        <div class="box">
          <strong>InstaPay</strong><br>
          ${formatMoney(snapshot.totalInsta)} LE
        </div>

        <div class="box">
          <strong>Visa</strong><br>
          ${formatMoney(snapshot.totalVisa)} LE
        </div>

        <div class="box">
          <strong>Discount</strong><br>
          ${formatMoney(snapshot.totalDiscount)} LE
        </div>

      </div>

      <div class="summary">

        <div class="box">
          <strong>Daily Net Sales (Cash + InstaPay)</strong><br>
          ${formatMoney(snapshot.totalSales)} LE
        </div>

        <div class="box">
          <strong>Daily Hurry App (Visa + Discount)</strong><br>
          ${formatMoney(snapshot.dailyHurryApp)} LE
        </div>

        <div class="box">
          <strong>Hurry App (Total)</strong><br>
          ${formatMoney(snapshot.hurryApp)} LE
        </div>

        <div class="box">
          <strong>Delivery Today</strong><br>
          ${deliveryToday.toFixed(2)} LE
        </div>

        <div class="box">
          <strong>Overall Delivery</strong><br>
          ${overallDelivery.toFixed(2)} LE
        </div>

        <div class="box">
          <strong>Daily Expenses</strong><br>
          ${formatMoney(
            snapshot.dailyExpenses ??
            snapshot.totalExpenses ??
            0
          )} LE
        </div>

        <div class="box">
          <strong>Cancelled Orders</strong><br>
          ${cancelledOrders}
        </div>

        <div class="box">
          <strong>Delivery Number</strong><br>
          ${deliveryNumber}
        </div>

        <div class="box">
          <strong>Overall Expenses</strong><br>
          ${formatMoney(reportOverallExpenses)} LE
        </div>

        <div class="box">
          <strong>Daily Orders</strong><br>
          ${Number(
            snapshot.dailyOrders ??
            snapshot.totalOrders ??
            0
          )}
        </div>

        <div class="box">
          <strong>Overall Orders</strong><br>
          ${Number(snapshot.overallOrders || 0)}
        </div>

        <div class="box">
          <strong>Bank</strong><br>
          ${formatMoney(reportBank)} LE
        </div>

        <div class="box">
          <strong>Profit</strong><br>
          ${formatMoney(reportProfit)} LE
        </div>

        <div class="box">
          <strong>Pure Margin %</strong><br>
          ${pureMarginPercent.toFixed(2)}%
        </div>

      </div>


      <!-- ===================================================
           STOCK USAGE
           =================================================== -->

      <h2>Stock Usage</h2>

      <p class="section-note">
        Used is calculated as opening balance minus ending balance.
        A negative value means the stock balance increased during the shift.
      </p>

      <table>
        <thead>
          <tr>
            <th>Stock Item</th>
            <th>Unit</th>
            <th>Opening Balance</th>
            <th>Ending Balance</th>
            <th>Used (Opening - Ending)</th>
          </tr>
        </thead>
        <tbody>
          ${stockUsageRows || `
            <tr>
              <td colspan="5">
                No stock usage snapshot is available for this shift.
              </td>
            </tr>
          `}
        </tbody>
      </table>


      <!-- ===================================================
           ADMIN REPORTS
           =================================================== -->

      <h2>Admin Reports</h2>

      <div class="admin-summary">

        <div class="admin-box">
          <strong>Admin Cash</strong><br>
          ${formatMoney(adminCash)} LE
        </div>

        <div class="admin-box">
          <strong>Admin InstaPay</strong><br>
          ${formatMoney(adminInstaPay)} LE
        </div>

        <div class="admin-box">
          <strong>Admin Daily Net Sales</strong><br>
          ${formatMoney(adminDailyNetSales)} LE
        </div>

        <div class="admin-box">
          <strong>Admin Bank</strong><br>
          ${formatMoney(adminBank)} LE
        </div>

        <div class="admin-box">
          <strong>Admin Profit</strong><br>
          ${formatMoney(adminProfit)} LE
        </div>

      </div>


      <!-- ===================================================
           SALES DETAILS
           =================================================== -->

      <h2>Sales Details</h2>

      <table>

        <thead>

          <tr>
            <th>Order</th>
            <th>Time</th>
            <th>Items</th>
            <th>Staff</th>
            <th>Cash</th>
            <th>InstaPay</th>
            <th>Visa</th>
            <th>Discount</th>
            <th>Delivery Fee</th>
            <th>Total</th>
            <th>Status</th>
            <th>Order Note</th>
          </tr>

        </thead>

        <tbody>
          ${salesRows}
        </tbody>

      </table>


      <!-- ===================================================
           EXPENSES
           =================================================== -->

      <h2>Expenses</h2>

      <table>

        <thead>

          <tr>
            <th>Date/Time</th>
            <th>Expense</th>
            <th>Qty</th>
            <th>Cost</th>
            <th>Notes</th>
          </tr>

        </thead>

        <tbody>
          ${expenseRows}
        </tbody>

      </table>


      <!-- ===================================================
           GAM3YA
           =================================================== -->

      <h2>Gam3ya</h2>

      ${typeof buildGamiyaHtml === 'function'

      ? buildGamiyaHtml(
        snapshot.gamiyaSummary ||
        (
          typeof buildGamiyaSummary === 'function'

            ? buildGamiyaSummary(
              snapshot.gamiya,
              snapshot.id
            )

            : null
        )
      )

      : '<p>Gam3ya report is unavailable.</p>'
    }


      <!-- ===================================================
           HAWALK REQUESTS
           =================================================== -->

      <h2>Hawalk Requests</h2>

      <p class="section-note">
        Includes stock and other requests created during this shift,
        with requester, requested details, review status, and reviewer information.
        Stock is deducted only when an authorized reviewer accepts a stock request.
      </p>

      ${typeof buildHawalkHtml === 'function'
        ? buildHawalkHtml(hawalkRequests, hawalkOtherRequests)
        : '<p>Hawalk report is unavailable.</p>'
      }


      <!-- ===================================================
           FOOTER
           =================================================== -->

      <p>
        <strong>
          Report saved automatically in TUX Shift History.
        </strong>
      </p>


    </body>

    </html>

  `;


  /* =========================================================
     OPEN PRINT WINDOW
     ========================================================= */

  const reportWindow = window.open(
    '',
    '_blank'
  );


  if (!reportWindow) {

    alert(
      'Please allow pop-ups so the Shift Report can be printed.'
    );

    return;

  }


  reportWindow.document.open();

  reportWindow.document.write(html);

  reportWindow.document.close();

  reportWindow.focus();


  setTimeout(function () {

    reportWindow.print();

  }, 300);

}


/* =========================================================
   PRINT CURRENT SHIFT
   ========================================================= */

async function printCurrentShiftReport() {
  if (!currentShift || !currentShift.active) {
    alert(
      'There is no active shift report to print. Select a saved shift from Shift History instead.'
    );

    return;
  }

  await loadMonthlyFinanceFromSupabase();

  if (typeof loadReportsFromSupabase === 'function') {
    await loadReportsFromSupabase();
  }

  if (typeof loadAdminReportFinanceFromSupabase === 'function') {
    await loadAdminReportFinanceFromSupabase();
  }

  if (typeof loadAdminReportShiftFinances === 'function') {
    await loadAdminReportShiftFinances();

    if (adminShiftFinanceError) {
      alert(
        'Could not load Admin Cash / InstaPay for the active shift: ' +
        adminShiftFinanceError
      );
      return;
    }
  }

  if (typeof loadHawalkRequestsFromSupabase === 'function') {
    await loadHawalkRequestsFromSupabase();
  }

  if (typeof loadHawalkOtherRequestsFromSupabase === 'function') {
    await loadHawalkOtherRequestsFromSupabase();
  }

  const snapshot = buildShiftSnapshot();

  const activeShiftId = String(
    currentShift.supabaseId ||
    currentShift.shiftId ||
    currentShift.id ||
    ''
  );

  if (
    activeShiftId &&
    typeof getAdminReportShiftFinance === 'function'
  ) {
    const shiftFinance =
      getAdminReportShiftFinance(activeShiftId);

    snapshot.adminReports = {
      ...(snapshot.adminReports || {}),
      cash: shiftFinance.cash,
      instaPay: shiftFinance.instaPay,
      dailyNetSales: shiftFinance.cash + shiftFinance.instaPay
    };
  }

  snapshot.bank =
    Number(monthlyFinance.bank || 0) +
    Number(snapshot.totalSales || 0);

  snapshot.overallExpenses =
    Number(monthlyFinance.overallExpenses || 0) +
    Number(snapshot.totalExpenses || 0);

  snapshot.overallOrders =
    Number(monthlyFinance.overallOrders || 0) +
    Number(snapshot.totalOrders || 0);

  snapshot.hurryApp =
    Number(monthlyFinance.hurryApp || 0) +
    Number(snapshot.dailyHurryApp || 0);

  printShiftReport(snapshot);
}


/* =========================================================
   PRINT SAVED SHIFT
   ========================================================= */


function printShiftReportById(shiftId) {
  const history = Array.isArray(shiftHistory)
    ? shiftHistory
    : [];

  const shift = history.find(function (item) {
    return String(
      item.supabaseId ||
      item.shift_id ||
      item.shiftId ||
      item.id ||
      ''
    ) === String(shiftId);
  });

  if (!shift) {
    alert('The selected shift report could not be found.');
    return;
  }

  // Print the selected shift's report only.
  printShiftReport(shift);
}


