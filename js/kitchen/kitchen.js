
/* =========================================================
   TUX POS — KITCHEN BOARD (KDS)
   Supabase-connected Kitchen Display System
   Supports order notes
   ========================================================= */


/* =========================================================
   KITCHEN REALTIME EVENT LISTENER
   ========================================================= */

const kitchenOrderStatusUpdatesInProgress = new Set();
const kitchenOrderEditsInProgress = new Set();

function canEditKitchenOrders() {
  const role =
    typeof getActiveRole === 'function'
      ? String(getActiveRole() || '').toLowerCase()
      : '';

  return role === 'admin' || role === 'tuxadmin';
}

window.addEventListener(
  'tux-orders-realtime-updated',
  async function () {
    console.log(
      'TUX POS — Kitchen received orders realtime update.'
    );

    await loadKitchenOrdersFromSupabase();
  }
);



/* =========================================================
   TUX POS — LOAD KITCHEN ORDERS FROM SUPABASE
   ========================================================= */

window.loadKitchenOrdersFromSupabase = async function () {

  try {

    if (!currentShift || !currentShift.supabaseId) {

      kitchenOrders = [];
      renderKitchenBoard();

      return [];

    }

    const orders = await loadCurrentShiftOrdersFromSupabase();

    kitchenOrders = (orders || []).map(function (order) {

      const items = Array.isArray(order.order_items)
        ? order.order_items.map(function (item) {

            return {
              menuItemId: item.menu_item_id || null,
              name: item.name,
              price: Number(item.price || 0),
              qty: Number(item.quantity || 1),
              extras: Array.isArray(item.extras) ? item.extras : []
            };

          })
        : [];

      return {

        supabaseId: order.id,

        orderNum: Number(order.order_number),

        note: String(order.note || ''),

        isDeliveryOrder:
          order.is_delivery_order === true ||
          order.isDeliveryOrder === true,

        customerName: String(
          order.customer_name ??
          order.customerName ??
          ''
        ),

        customerPhone: String(
          order.customer_phone ??
          order.customerPhone ??
          ''
        ),

        customerAddress: String(
          order.customer_address ??
          order.customerAddress ??
          ''
        ),

        items: items,

        subtotal: Number(order.subtotal || 0),

        deliveryFee: Number(
          order.delivery_fee ??
          order.deliveryFee ??
          0
        ),

        total: Number(order.total || 0),

        cashPaid: Number(
          order.cash_paid ??
          order.cashPaid ??
          0
        ),

        instaPaid: Number(
          order.insta_paid ??
          order.instaPaid ??
          0
        ),

        visaPaid: Number(
          order.visa_paid ??
          order.visaPaid ??
          0
        ),

        discount: Number(order.discount || 0),

        status: order.status || 'preparing',

        createdAt: order.created_at || null,

        time: order.created_at
          ? new Date(order.created_at).toLocaleTimeString(
              [],
              {
                hour: '2-digit',
                minute: '2-digit'
              }
            )
          : '',

        staffId: order.staff_id || null,

        staffName: order.staff_name || null

      };

    });

    renderKitchenBoard();

    console.log(
      'TUX POS — Kitchen orders loaded:',
      kitchenOrders
    );

    console.table(
      kitchenOrders.map(function (order) {
        return {
          orderNum: order.orderNum,
          deliveryFee: order.deliveryFee,
          total: order.total
        };
      })
    );

    return kitchenOrders;

  } catch (error) {

    console.error(
      'TUX POS — Failed to load Kitchen orders:',
      error
    );

    kitchenOrders = [];

    renderKitchenBoard();

    return [];

  }

};








/* =========================================================
   KITCHEN DISPLAY HELPERS
   ========================================================= */

function getKitchenRelativeTime(createdAt) {
  if (!createdAt) {
    return '';
  }

  const created = new Date(createdAt);

  if (Number.isNaN(created.getTime())) {
    return '';
  }

  const diff = Date.now() - created.getTime();
  const seconds = Math.floor(diff / 1000);

  if (seconds < 60) {
    return 'Just now';
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return (
      minutes +
      (minutes === 1 ? ' minute ago' : ' minutes ago')
    );
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return (
      hours +
      (hours === 1 ? ' hour ago' : ' hours ago')
    );
  }

  const days = Math.floor(hours / 24);

  return (
    days +
    (days === 1 ? ' day ago' : ' days ago')
  );
}


function getKitchenFullDate(createdAt) {
  if (!createdAt) {
    return '';
  }

  const date = new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleString(
    [],
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }
  );
}


function getKitchenExtraName(extra) {
  if (!extra) {
    return '';
  }

  if (typeof extra === 'string') {
    return extra;
  }

  return (
    extra.name ||
    extra.title ||
    extra.label ||
    ''
  );
}


function getKitchenExtraPrice(extra) {
  if (!extra || typeof extra === 'string') {
    return 0;
  }

  return Number(
    extra.price ||
    extra.amount ||
    extra.extraPrice ||
    0
  );
}


/* =========================================================
   SAFE HTML DISPLAY HELPER
   ========================================================= */

function escapeKitchenPrintText(value) {
  return String(value ?? '').replace(/[&<>"']/g, function (char) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char];
  });
}


/* =========================================================
   PAYMENT DISPLAY HELPER
   ========================================================= */

function getKitchenPaymentMethod(ord) {
  const payments = [];

  const cash = Number(ord.cashPaid || 0);
  const visa = Number(ord.visaPaid || 0);
  const insta = Number(ord.instaPaid || 0);

  if (cash > 0) {
    payments.push(`Cash ${cash.toFixed(2)} LE`);
  }

  if (visa > 0) {
    payments.push(`Visa ${visa.toFixed(2)} LE`);
  }

  if (insta > 0) {
    payments.push(`InstaPay ${insta.toFixed(2)} LE`);
  }

  if (payments.length === 0) {
    return 'Not specified';
  }

  return payments.join(' + ');
}


/* =========================================================
   RENDER KITCHEN BOARD
   ========================================================= */



function renderKitchenBoard() {

  const container = document.getElementById(
    'kdsOrdersContainer'
  );

  if (!container) {
    return;
  }

  if (
    !Array.isArray(kitchenOrders) ||
    kitchenOrders.length === 0
  ) {
    container.innerHTML = `
      <div style="
        color:#666;
        text-align:center;
        grid-column:span 3;
        margin-top:30px;
      ">
        No active orders... waiting for cashier
      </div>
    `;

    return;
  }

  let html = '';

  kitchenOrders.forEach(function (ord, index) {

    const statusClass = ord.status;

    const statusText =
      ord.status === 'preparing'
        ? 'Preparing'
        : (
            ord.status === 'done'
              ? 'Ready'
              : 'Cancelled'
          );

    const statusBg =
      ord.status === 'preparing'
        ? '#d4ac0d'
        : (
            ord.status === 'done'
              ? '#27ae60'
              : '#c0392b'
          );

    let itemsHtml = '';

    if (Array.isArray(ord.items)) {

      ord.items.forEach(function (it) {

        let extrasHtml = '';

        if (
          Array.isArray(it.extras) &&
          it.extras.length > 0
        ) {

          it.extras.forEach(function (extra) {

            const extraName =
              getKitchenExtraName(extra);

            if (!extraName) {
              return;
            }

            extrasHtml += `
              <div style="
                padding-left:22px;
                margin-top:4px;
                font-size:13px;
                color:#bdbdbd;
              ">
                <span>
                  + ${escapeKitchenPrintText(extraName)}
                </span>
              </div>
            `;
          });
        }

        itemsHtml += `
          <div style="margin-bottom:12px;">

            <div class="oc-item-row" style="
              display:flex;
              justify-content:space-between;
              align-items:center;
              gap:12px;
            ">
              <span>
                ${Number(it.qty || 1)}×
                ${escapeKitchenPrintText(it.name)}
              </span>
            </div>

            ${extrasHtml}

          </div>
        `;
      });
    }

    /*
     * PERMISSIONS
     */

    const statusActionDisabled =
      ord.status !== 'preparing' ||
      kitchenOrderStatusUpdatesInProgress.has(
        String(ord.supabaseId || '')
      );

    const statusActionDisabledStyle =
      statusActionDisabled
        ? 'opacity:0.5; cursor:not-allowed;'
        : '';

    const relativeTime =
      getKitchenRelativeTime(ord.createdAt);

    const fullDate =
      getKitchenFullDate(ord.createdAt);

    const paymentMethod =
      getKitchenPaymentMethod(ord);

    /*
     * MULTIPLE ORDER NOTES
     */

    let orderNotes = [];

    if (Array.isArray(ord.notes)) {

      orderNotes = ord.notes;

    } else if (typeof ord.note === 'string') {

      orderNotes = ord.note
        .split('\n')
        .map(function (note) {
          return note.trim();
        });

    }

    orderNotes = orderNotes.filter(function (note) {
      return String(note).trim().length > 0;
    });

    let noteHtml = '';

    if (orderNotes.length > 0) {

      let notesListHtml = '';

      orderNotes.forEach(function (note) {

        notesListHtml += `
          <li style="
            margin-bottom:5px;
            overflow-wrap:anywhere;
          ">
            ${escapeKitchenPrintText(note)}
          </li>
        `;
      });

      noteHtml = `
        <div style="
          margin:10px 0;
          padding:10px;
          background:#352f17;
          border-left:4px solid #f1c40f;
          border-radius:5px;
          color:#f1c40f;
        ">

          <div style="
            font-size:11px;
            font-weight:bold;
            margin-bottom:7px;
          ">
            📝 ORDER NOTES (${orderNotes.length})
          </div>

          <ol style="
            margin:0;
            padding-left:22px;
            font-size:14px;
            line-height:1.6;
          ">
            ${notesListHtml}
          </ol>

        </div>
      `;
    }

    /*
     * DELIVERY CUSTOMER DETAILS
     */

    const isDeliveryOrder =
      ord.isDeliveryOrder === true ||
      ord.is_delivery_order === true;

    let deliveryHtml = '';

    if (isDeliveryOrder) {

      const customerName =
        ord.customerName || ord.customer_name || '';

      const customerPhone =
        ord.customerPhone || ord.customer_phone || '';

      const customerAddress =
        ord.customerAddress || ord.customer_address || '';

      deliveryHtml = `
        <div style="
          margin:10px 0;
          font-size:13px;
          line-height:1.6;
          overflow-wrap:anywhere;
        ">
          <strong style="
            display:block;
            border-top:1px solid #fff;
            padding-top:8px;
            margin-top:8px;
          ">Delivery order</strong>
          Customer name: ${escapeKitchenPrintText(customerName)}<br>
          Phone: ${escapeKitchenPrintText(customerPhone)}<br>
          Address: ${escapeKitchenPrintText(customerAddress)}
        </div>
      `;
    }

    /*
     * ORDER CARD
     */

    html += `
      <div class="order-card ${statusClass}">

        <div class="oc-top">

          <span>
            Order #${Number(ord.orderNum)}
          </span>

          <button
            class="oc-btn btn-print"
            style="
              flex:0;
              padding:2px 6px;
              font-size:9px;
            "
            onclick="printKitchenOrder(${index}, 1)">
            Preview
          </button>

          ${canEditKitchenOrders() ? `
            <button
              class="oc-btn btn-edit"
              style="
                flex:0;
                padding:2px 6px;
                font-size:9px;
              "
              onclick="openKitchenOrderEditor(${index})">
              Edit
            </button>
          ` : ''}

        </div>

        <div style="
          display:flex;
          flex-direction:column;
          gap:3px;
          margin:4px 0 12px;
        ">

          <span style="
            font-size:13px;
            color:#d0d0d0;
          ">
            ${escapeKitchenPrintText(relativeTime)}
          </span>

          <span style="
            font-size:12px;
            color:#888;
          ">
            ${escapeKitchenPrintText(fullDate)}
          </span>

        </div>

        <div class="oc-items">
          ${itemsHtml}
        </div>

        ${deliveryHtml}

        ${noteHtml}

        <div style="
          display:flex;
          justify-content:flex-end;
          align-items:center;
          margin-top:8px;
        ">

          <span class="oc-status" style="
            background:${statusBg};
            color:white;
          ">
            ${statusText}
          </span>

        </div>

        <div class="oc-buttons">

          <button
            class="oc-btn btn-done"
            style="${statusActionDisabledStyle}"
            ${statusActionDisabled ? 'disabled' : ''}
            onclick="updateOrderStatus(${index}, 'done')">
            Done
          </button>

          <button
            class="oc-btn btn-k-cancel"
            style="${statusActionDisabledStyle}"
            ${statusActionDisabled ? 'disabled' : ''}
            onclick="updateOrderStatus(${index}, 'cancelled')">
            Cancel
          </button>

        </div>

      </div>
    `;
  });

  container.innerHTML = html;
}

function openKitchenOrderEditor(index) {
  if (!canEditKitchenOrders()) {
    alert('Only Admin or TUX Admin can edit kitchen orders.');
    return;
  }

  const order = kitchenOrders[index];
  if (!order || !order.supabaseId) {
    alert('This order is not connected to Supabase.');
    return;
  }
  if (
    kitchenOrderStatusUpdatesInProgress.has(String(order.supabaseId)) ||
    kitchenOrderEditsInProgress.has(String(order.supabaseId))
  ) {
    alert('Wait for the current order update to finish before editing.');
    return;
  }

  const existingPanel = document.getElementById('kitchenOrderEditPanel');
  if (existingPanel) existingPanel.remove();

  const panel = document.createElement('div');
  panel.id = 'kitchenOrderEditPanel';
  panel.style.cssText = `
    position:fixed;
    inset:0;
    z-index:10050;
    display:flex;
    align-items:center;
    justify-content:center;
    padding:16px;
    background:rgba(0,0,0,.72);
  `;

  const orderNumber = Number(order.orderNum || order.orderNumber || 0);
  const subtotal = Number(order.subtotal ?? order.sub_total ?? 0);
  const orderStatus = String(order.status || '').toLowerCase();
  const statusCanBeCancelled = ['preparing', 'done'].includes(orderStatus);
  panel.innerHTML = `
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="kitchenOrderEditTitle"
      style="
        width:min(460px,100%);
        max-height:90vh;
        overflow:auto;
        padding:20px;
        border:1px solid #4b4b62;
        border-radius:10px;
        background:#171722;
        color:#fff;
        box-shadow:0 16px 50px rgba(0,0,0,.5);
      ">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <h2 id="kitchenOrderEditTitle" style="margin:0;">Edit Order #${escapeKitchenPrintText(orderNumber)}</h2>
        <button type="button" data-close-edit aria-label="Close edit panel"
          style="padding:5px 10px;border:0;border-radius:5px;cursor:pointer;">Close</button>
      </div>
      <p style="color:#bbb;font-size:13px;">
        Food subtotal: ${subtotal.toFixed(2)} EGP. Payments must equal subtotal minus discount.
      </p>
      ${orderStatus === 'done' ? `
        <p style="color:#f5c16c;font-size:13px;">
          Cancelling a completed order will restore its stock deductions.
        </p>
      ` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        ${[
          ['cashPaid', 'Cash', order.cashPaid],
          ['instaPaid', 'InstaPay', order.instaPaid],
          ['visaPaid', 'Visa', order.visaPaid],
          ['discount', 'Discount', order.discount],
          ['deliveryFee', 'Delivery Fee', order.deliveryFee]
        ].map(function (field) {
          return `
            <label style="display:flex;flex-direction:column;gap:5px;font-size:13px;">
              ${field[1]}:
              <input
                name="${field[0]}"
                type="number"
                min="0"
                step="0.01"
                required
                value="${escapeKitchenPrintText(Number(field[2] || 0).toFixed(2))}"
                style="width:100%;padding:9px;border:1px solid #555;border-radius:5px;background:#242432;color:#fff;">
            </label>
          `;
        }).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;gap:10px;margin-top:20px;">
        <button
          type="button"
          ${statusCanBeCancelled ? '' : 'disabled'}
          onclick="cancelKitchenOrderFromEditor(${index})"
          style="padding:10px 12px;border:0;border-radius:5px;background:#a93226;color:#fff;font-weight:bold;cursor:${statusCanBeCancelled ? 'pointer' : 'not-allowed'};opacity:${statusCanBeCancelled ? '1' : '.5'};">
          ${orderStatus === 'done' ? 'Cancel & Restore Stock' : statusCanBeCancelled ? 'Mark as Cancelled' : 'Already Cancelled'}
        </button>
        <div style="display:flex;gap:8px;">
          <button type="button" data-close-edit
            style="padding:10px 12px;border:0;border-radius:5px;cursor:pointer;">Close</button>
          <button type="button" onclick="saveKitchenOrderEdits(${index})"
            style="padding:10px 14px;border:0;border-radius:5px;background:#2874a6;color:#fff;font-weight:bold;cursor:pointer;">Save Changes</button>
        </div>
      </div>
    </section>
  `;

  document.body.appendChild(panel);
  panel.addEventListener('click', function (event) {
    if (
      event.target === panel ||
      event.target.closest('[data-close-edit]')
    ) {
      panel.remove();
    }
  });
}

async function refreshKitchenOrderReports() {
  if (typeof refreshReportsFromSupabase === 'function') {
    await refreshReportsFromSupabase();
  } else if (typeof loadReportsFromSupabase === 'function') {
    await loadReportsFromSupabase();
    if (typeof renderSalesReport === 'function') {
      renderSalesReport();
    }
  }
}

async function saveKitchenOrderEdits(index) {
  if (!canEditKitchenOrders()) {
    alert('Only Admin or TUX Admin can edit kitchen orders.');
    return;
  }

  const order = kitchenOrders[index];
  const panel = document.getElementById('kitchenOrderEditPanel');
  if (!order || !order.supabaseId || !panel) return;

  const editKey = String(order.supabaseId);
  if (
    kitchenOrderEditsInProgress.has(editKey) ||
    kitchenOrderStatusUpdatesInProgress.has(editKey)
  ) return;

  try {
    const getAmount = function (name, label) {
      const input = panel.querySelector(`[name="${name}"]`);
      if (
        !input ||
        input.value.trim() === '' ||
        !input.checkValidity()
      ) {
        throw new Error(`${label} must be a valid non-negative amount.`);
      }
      const amount = Number(input.value);
      if (!Number.isFinite(amount) || amount < 0) {
        throw new Error(`${label} must be a non-negative number.`);
      }
      return amount;
    };
    const cashPaid = getAmount('cashPaid', 'Cash');
    const instaPaid = getAmount('instaPaid', 'InstaPay');
    const visaPaid = getAmount('visaPaid', 'Visa');
    const discount = getAmount('discount', 'Discount');
    const deliveryFee = getAmount('deliveryFee', 'Delivery Fee');
    const subtotal = Number(order.subtotal ?? order.sub_total ?? 0);

    if (!Number.isFinite(subtotal) || subtotal < 0) {
      throw new Error('The order food subtotal is invalid.');
    }
    if (discount > subtotal) {
      throw new Error('Discount cannot exceed the food subtotal.');
    }

    const requiredPayment = subtotal - discount;
    const enteredPayment = cashPaid + instaPaid + visaPaid;
    if (Math.abs(requiredPayment - enteredPayment) > 0.01) {
      throw new Error(
        `Payments must equal the food subtotal minus discount (${requiredPayment.toFixed(2)} EGP).`
      );
    }

    kitchenOrderEditsInProgress.add(editKey);
    const updatedOrder = await updateKitchenOrderInSupabase(
      order.supabaseId,
      {
        cash_paid: cashPaid,
        insta_paid: instaPaid,
        visa_paid: visaPaid,
        discount: discount,
        delivery_fee: deliveryFee,
        total: subtotal - discount + deliveryFee
      }
    );

    order.cashPaid = Number(updatedOrder.cash_paid);
    order.instaPaid = Number(updatedOrder.insta_paid);
    order.visaPaid = Number(updatedOrder.visa_paid);
    order.discount = Number(updatedOrder.discount);
    order.deliveryFee = Number(updatedOrder.delivery_fee);
    order.total = Number(updatedOrder.total);

    if (Array.isArray(completedSales)) {
      completedSales.forEach(function (sale) {
        if (
          String(sale.supabaseId || sale.id || '') === editKey ||
          sale.orderNum === order.orderNum
        ) {
          Object.assign(sale, {
            cashPaid: order.cashPaid,
            instaPaid: order.instaPaid,
            visaPaid: order.visaPaid,
            discount: order.discount,
            deliveryFee: order.deliveryFee,
            total: order.total
          });
        }
      });
    }

    panel.remove();
    renderKitchenBoard();

    try {
      await refreshKitchenOrderReports();
    } catch (refreshError) {
      console.error(
        'TUX POS — Order was saved, but reports could not be refreshed:',
        refreshError
      );
      alert(
        'Order changes were saved, but reports could not refresh. Reload the reports before printing.'
      );
      return;
    }

    if (typeof showToast === 'function') {
      showToast('Order payment details updated.', 'success');
    }
  } catch (error) {
    console.error('TUX POS — Could not edit kitchen order:', error);
    alert(error.message || 'Could not save the order changes.');
  } finally {
    kitchenOrderEditsInProgress.delete(editKey);
  }
}

async function cancelKitchenOrderFromEditor(index) {
  if (!canEditKitchenOrders()) {
    alert('Only Admin or TUX Admin can cancel kitchen orders from this panel.');
    return;
  }

  const order = kitchenOrders[index];
  if (!order || !order.supabaseId) {
    alert('This order is not connected to Supabase.');
    return;
  }

  const previousStatus = String(order.status || '').toLowerCase();
  if (!['preparing', 'done'].includes(previousStatus)) {
    alert('This order is already cancelled.');
    return;
  }

  if (
    !confirm(
      previousStatus === 'done'
        ? `Cancel completed order #${Number(order.orderNum || order.orderNumber || 0)} and restore its stock deductions?`
        : `Mark order #${Number(order.orderNum || order.orderNumber || 0)} as cancelled?`
    )
  ) {
    return;
  }

  const editKey = String(order.supabaseId);
  if (
    kitchenOrderEditsInProgress.has(editKey) ||
    kitchenOrderStatusUpdatesInProgress.has(editKey)
  ) return;
  kitchenOrderEditsInProgress.add(editKey);

  let stockRestored = false;
  try {
    if (previousStatus === 'done') {
      if (typeof deductStockForOrder !== 'function') {
        throw new Error('The stock service is not available.');
      }

      const restored = await deductStockForOrder(order, 'restore');
      if (!restored) return;
      stockRestored = true;
    }

    const updatedOrder = await updateKitchenOrderInSupabase(
      order.supabaseId,
      { status: 'cancelled' },
      previousStatus
    );
    order.status = updatedOrder.status;

    if (Array.isArray(completedSales)) {
      completedSales.forEach(function (sale) {
        if (
          String(sale.supabaseId || sale.id || '') === editKey ||
          sale.orderNum === order.orderNum
        ) {
          sale.status = updatedOrder.status;
        }
      });
    }

    document.getElementById('kitchenOrderEditPanel')?.remove();
    renderKitchenBoard();
    try {
      await refreshKitchenOrderReports();
    } catch (refreshError) {
      console.error(
        'TUX POS — Order was cancelled, but reports could not be refreshed:',
        refreshError
      );
      alert(
        'The order was cancelled, but reports could not refresh. Reload the reports before printing.'
      );
      return;
    }
  } catch (error) {
    if (stockRestored) {
      try {
        const stockReapplied = await deductStockForOrder(order, 'deduct');
        if (!stockReapplied) {
          throw new Error('Stock deductions could not be reapplied.');
        }
      } catch (compensationError) {
        console.error(
          'TUX POS — Order cancellation failed and stock rollback failed:',
          compensationError
        );
        alert(
          'The order was not cancelled, but its stock was restored. Stock could not be rolled back; please reconcile inventory.'
        );
        return;
      }
    }

    console.error('TUX POS — Could not cancel kitchen order:', error);
    alert(error.message || 'Could not cancel this order.');
  } finally {
    kitchenOrderEditsInProgress.delete(editKey);
  }
}



/* =========================================================
   UPDATE ORDER STATUS
   ========================================================= */


async function updateOrderStatus(index, newStatus) {

    /* =====================================================
       AUTHORIZATION
    ===================================================== */

    const activeRole =
        typeof getActiveRole === 'function'
            ? getActiveRole()
            : null;

    const isAdmin =
        activeRole === 'admin' ||
        activeRole === 'tuxadmin';

    const activeWorkers =
        typeof getActiveWorkers === 'function'
            ? getActiveWorkers()
            : [];

    if (!isAdmin && activeWorkers.length === 0) {

        alert('Please login as staff first.');

        return;
    }


    /* =====================================================
       FIND ORDER
    ===================================================== */

    const ord = kitchenOrders[index];

    if (!ord) {
        return;
    }

    if (!ord.supabaseId) {

        alert(
            'This order is not connected to Supabase.'
        );

        return;
    }


    /* =====================================================
       VALIDATE STATUS
    ===================================================== */

    const allowedStatuses = [
        'done',
        'cancelled'
    ];

    if (!allowedStatuses.includes(newStatus)) {

        alert('Invalid order status.');

        return;
    }


    /* =====================================================
       IGNORE SAME STATUS
    ===================================================== */

    if (ord.status === newStatus) {
        return;
    }

    if (ord.status !== 'preparing') {
        alert(
            'This order was already marked Done or Cancelled and cannot be changed again.'
        );
        return;
    }

    const orderStatusUpdateKey = String(ord.supabaseId);

    if (
        kitchenOrderStatusUpdatesInProgress.has(orderStatusUpdateKey) ||
        kitchenOrderEditsInProgress.has(orderStatusUpdateKey)
    ) {
        return;
    }

    kitchenOrderStatusUpdatesInProgress.add(
        orderStatusUpdateKey
    );

    renderKitchenBoard();

    const previousStatus = ord.status;

    try {

    /* =====================================================
       STOCK TRANSITION
    ===================================================== */

    const stockAction =
        newStatus === 'done'
            ? 'deduct'
            : null;


    /* =====================================================
       PROCESS STOCK
    ===================================================== */

    if (stockAction !== null) {

        if (
            typeof deductStockForOrder !== 'function'
        ) {

            alert('Stock service is not available.');

            return;
        }

        const stockUpdated =
            await deductStockForOrder(
                ord,
                stockAction
            );

        if (!stockUpdated) {

            alert(
                stockAction === 'restore'
                    ? 'Could not restore stock. The order was not cancelled.'
                    : 'Could not deduct stock. The order was not marked as Done.'
            );

            return;
        }

    }


    /* =====================================================
       SAVE STATUS TO SUPABASE
    ===================================================== */

    let updatedOrder;

    try {

        updatedOrder =
            await updateOrderStatusInSupabase(
                ord.supabaseId,
                newStatus
            );

    } catch (error) {

        console.error(
            'TUX POS — Failed to update order status:',
            error
        );

        alert(
            'Could not update the order status in Supabase.'
        );

        return;
    }


    if (!updatedOrder) {

        alert(
            'Could not update the order status in Supabase.'
        );

        return;
    }


    /* =====================================================
       UPDATE LOCAL ORDER
    ===================================================== */

    ord.status = updatedOrder.status;


    /* =====================================================
       UPDATE COMPLETED SALES
    ===================================================== */

    if (Array.isArray(completedSales)) {

        completedSales.forEach(function (sale) {

            if (sale.orderNum === ord.orderNum) {

                sale.status = updatedOrder.status;

            }

        });

    }


    /* =====================================================
       REFRESH UI
    ===================================================== */

    if (
        typeof renderKitchenBoard === 'function'
    ) {

        renderKitchenBoard();

    }

    if (
        typeof renderSalesReport === 'function'
    ) {

        renderSalesReport();

    }


    console.log(
        'TUX POS — Order status updated:',
        {
            order: ord.orderNum,
            previousStatus: previousStatus,
            newStatus: updatedOrder.status,
            stockAction: stockAction
        }
    );

    } finally {
        kitchenOrderStatusUpdatesInProgress.delete(
            orderStatusUpdateKey
        );

        if (typeof renderKitchenBoard === 'function') {
            renderKitchenBoard();
        }
    }

}



/* =========================================================
   LEGACY FUNCTION
   ========================================================= */

async function loadKitchenOrders() {
  await loadKitchenOrdersFromSupabase();
}



/* =========================================================
   PRINT KITCHEN ORDER
   TUX branded receipt with logo and menu image.
   Preserves order items, extras, notes, and total.
   ========================================================= */

/* =========================================================
   PRINT KITCHEN ORDER
   TUX Receipt + Logo + Scannable Menu QR Code
   Includes items, extras, notes, payment summary and footer.
   ========================================================= */


async function printKitchenOrder(
  index,
  copies = 1,
  autoPrint = false
) {

  /* =========================================================
     GET ORDER
     ========================================================= */

  const ord = kitchenOrders[index];

  if (!ord) {
    alert('Order not found!');
    return;
  }

  console.log('PRINT ORDER DATA:', ord);

  /* =========================================================
     HELPERS
     ========================================================= */

  function money(amount) {
    return 'E£' + Number(amount || 0).toFixed(2);
  }

  function escape(value) {
    return escapeKitchenPrintText(value);
  }

  /* =========================================================
     LOAD SHARED PRINT SETTINGS
     ========================================================= */

  let printSettings = {
    print_format: 'thermal',
    thermal_width_mm: 80
  };

  try {
    if (typeof getTuxPrintSettings === 'function') {
      printSettings = await getTuxPrintSettings();
    } else {
      console.warn(
        'Shared print settings service unavailable. Using 80 mm thermal.'
      );
    }
  } catch (error) {
    console.error(
      'Could not load shared print settings:',
      error
    );

    if (receiptWindow && !receiptWindow.closed) {
      receiptWindow.close();
    }

    alert(
      'Could not load the shared print settings. ' +
      'Please check your connection and try printing again.'
    );

    return;
  }

  const printFormat =
    printSettings.print_format === 'a4'
      ? 'a4'
      : 'thermal';

  const thermalWidthMm =
    Math.max(
      20,
      Math.min(
        300,
        Number(printSettings.thermal_width_mm) || 80
      )
    );

  const copiesToPrint =
    Number.isFinite(Number(copies))
      ? Math.max(1, Math.floor(Number(copies)))
      : 1;

  /* =========================================================
     ORDER INFORMATION
     ========================================================= */

  const orderId =
    ord.supabaseId ||
    ord.id ||
    null;

  const orderNum =
    ord.orderNum ??
    ord.order_number ??
    ord.orderNumber ??
    'N/A';

  let total = Number(ord.total || 0);

  let discount = Number(ord.discount || 0);

  let subtotal = Number(
    ord.subtotal ??
    ord.sub_total ??
    0
  );

  /* =========================================================
     DELIVERY FEE AND SAVED ORDER TOTALS
     ========================================================= */

  let deliveryFee = Number(
    ord.deliveryFee ??
    ord.delivery_fee ??
    0
  );

  if (
    orderId &&
    typeof supabaseClient !== 'undefined'
  ) {
    try {
      const {
        data: savedOrder,
        error
      } = await supabaseClient
        .from('orders')
        .select(
          'delivery_fee, total, subtotal, discount, cash_paid, insta_paid, visa_paid'
        )
        .eq('id', orderId)
        .maybeSingle();

      if (error) {
        console.error(
          'Could not retrieve saved order totals:',
          error
        );
      } else if (savedOrder) {
        deliveryFee = Number(
          savedOrder.delivery_fee ?? deliveryFee
        );

        total = Number(
          savedOrder.total ?? total
        );

        subtotal = Number(
          savedOrder.subtotal ?? subtotal
        );

        discount = Number(
          savedOrder.discount ?? discount
        );

        ord.cashPaid = Number(
          savedOrder.cash_paid ?? ord.cashPaid ?? 0
        );
        ord.instaPaid = Number(
          savedOrder.insta_paid ?? ord.instaPaid ?? 0
        );
        ord.visaPaid = Number(
          savedOrder.visa_paid ?? ord.visaPaid ?? 0
        );
      }
    } catch (error) {
      console.error(
        'Saved order lookup failed:',
        error
      );
    }
  }

  /* =========================================================
     PAYMENT INFORMATION
     ========================================================= */

  const workerName =
    ord.staffName ||
    ord.staff_name ||
    'Not specified';

  const orderType =
    ord.orderType ||
    ord.order_type ||
    'Not specified';

  const isDeliveryOrder =
    ord.isDeliveryOrder === true ||
    ord.is_delivery_order === true;

  const customerName =
    ord.customerName ||
    ord.customer_name ||
    '';

  const customerPhone =
    ord.customerPhone ||
    ord.customer_phone ||
    '';

  const customerAddress =
    ord.customerAddress ||
    ord.customer_address ||
    '';

  const deliveryCustomerPrintHtml =
    isDeliveryOrder
      ? `
        <div class="info-row">
          <strong>Delivery order</strong>
        </div>
        <div class="info-row">
          <span>Customer name</span>
          <span>${escape(customerName)}</span>
        </div>
        <div class="info-row">
          <span>Phone</span>
          <span>${escape(customerPhone)}</span>
        </div>
        <div class="info-row">
          <span>Address</span>
          <span>${escape(customerAddress)}</span>
        </div>
      `
      : '';

  const cashPaid = Number(
    ord.cashPaid ??
    ord.cash_paid ??
    0
  );

  const visaPaid = Number(
    ord.visaPaid ??
    ord.visa_paid ??
    0
  );

  const instaPaid = Number(
    ord.instaPaid ??
    ord.insta_paid ??
    0
  );

  const note = String(
    ord.note || ''
  ).trim();

  /* =========================================================
     ORDER ITEMS
     ========================================================= */

  const items = Array.isArray(ord.items)
    ? ord.items
    : Array.isArray(ord.order_items)
      ? ord.order_items
      : Array.isArray(ord.savedItems)
        ? ord.savedItems
        : [];

  let itemsSubtotal = 0;
  let itemsHTML = '';

  items.forEach(function (item) {

    const itemName = item.name || 'Item';
    const itemNotePrefix = String(itemName) + ' (';
    const orderItemNotes = note
      .split(/\r?\n/)
      .map(function (orderNote) {
        return orderNote.trim();
      })
      .filter(function (orderNote) {
        return (
          orderNote.startsWith(itemNotePrefix) &&
          orderNote.endsWith(')')
        );
      })
      .map(function (orderNote) {
        return orderNote.slice(itemNotePrefix.length, -1);
      });
    const directItemNotes = Array.isArray(item.notes)
      ? item.notes.map(function (itemNote) {
          return String(itemNote).trim();
        }).filter(Boolean)
      : [];
    const itemNotes = directItemNotes.length > 0
      ? directItemNotes
      : orderItemNotes;
    const itemNotesHtml = itemNotes.length > 0
      ? `
        <span style="font-size:0.9em;font-weight:600;">
          (${escape(itemNotes.join(', '))})
        </span>
      `
      : '';

    const quantity = Number(
      item.qty ??
      item.quantity ??
      1
    );

    const price = Number(item.price || 0);

    const lineTotal = price * quantity;

    itemsSubtotal += lineTotal;

    itemsHTML += `
      <tr>
        <td>${escape(itemName)}${itemNotesHtml}</td>
        <td class="numeric">${quantity}</td>
        <td class="numeric">${money(price)}</td>
        <td class="numeric">${money(lineTotal)}</td>
      </tr>
    `;

    const extras = Array.isArray(item.extras)
      ? item.extras
      : [];

    extras.forEach(function (extra) {

      const extraName =
        typeof getKitchenExtraName === 'function'
          ? getKitchenExtraName(extra)
          : (
              typeof extra === 'string'
                ? extra
                : extra.name || 'Extra'
            );

      const extraPrice = Number(
        typeof getKitchenExtraPrice === 'function'
          ? getKitchenExtraPrice(extra)
          : (
              typeof extra === 'object'
                ? extra.price || 0
                : 0
            )
      );

      const extraTotal = extraPrice * quantity;

      itemsSubtotal += extraTotal;

      itemsHTML += `
        <tr class="extra-row">
          <td>&nbsp;&nbsp;+ ${escape(extraName)}</td>
          <td class="numeric">${quantity}</td>
          <td class="numeric">${money(extraPrice)}</td>
          <td class="numeric">${money(extraTotal)}</td>
        </tr>
      `;

    });

  });

  /* =========================================================
     SUBTOTAL FALLBACK
     ========================================================= */

  if (!Number.isFinite(subtotal) || subtotal < 0) {
    subtotal = itemsSubtotal;
  }

  /* =========================================================
     RECEIPT HTML
     ========================================================= */
const logoPath = 'assets/TuxLogo.jpeg';
const menuPdfUrl =
  'https://cvujjgknuwltzeqzfitc.supabase.co/storage/v1/object/public/menu/TUX_Menu_Optimized.pdf';
const linkTreeImagePath = 'assets/link%20tree.jpeg';
  const date = new Date(
    ord.createdAt ||
    ord.created_at ||
    Date.now()
  );

  const pageCSS = printFormat === 'a4'
    ? `
      @page {
        size: A4;
        margin: 12mm;
      }

      body {
        width: 100%;
        max-width: none;
        margin: 0;
        padding: 0;
        font-size: 12px;
      }

      .logo {
        width: 110px;
        max-height: 110px;
      }

      table {
        font-size: 12px;
        font-weight: 700;
      }

      th,
      td {
        padding: 8px 6px;
        font-weight: 700;
      }

      .extra-row {
        font-size: 11px;
      }

      .grand-total {
        font-size: 20px;
      }

      .menu-image {
        max-width: 100%;
        width: auto;
        max-height: 180mm;
        object-fit: contain;
      }
    `
    : `
      @page {
        size: ${thermalWidthMm}mm auto;
        margin: 0;
      }

      body {
        width: ${thermalWidthMm}mm;
        max-width: ${thermalWidthMm}mm;
        margin: 0 auto;
        padding: 3mm;
        font-size: 12px;
      }

      .logo {
        width: 90px;
        max-height: 90px;
      }

      table {
        font-size: 10px;
        font-weight: 700;
      }

      th,
      td {
        padding: 5px 2px;
        font-weight: 700;
      }

      .extra-row {
        font-size: 9px;
      }

      .grand-total {
        font-size: 16px;
      }

      .menu-image {
        width: 100%;
        height: auto;
      }
    `;

  const receiptHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">

      <title>TUX Receipt - Order #${escape(orderNum)}</title>

      <style>
        * {
          box-sizing: border-box;
        }

        html,
        body {
          font-family: Arial, sans-serif;
          color: #111;
        }

        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .header {
          text-align: center;
          margin-bottom: 12px;
        }

        .logo {
          object-fit: contain;
        }

        .divider {
          border-top: 1px dashed #333;
          margin: 10px 0;
        }

        .info-row,
        .summary-row {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin: 6px 0;
        }

        .info-row span:last-child,
        .summary-row strong {
          text-align: right;
          overflow-wrap: anywhere;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: auto;
          font-weight: 700;
        }

        th,
        td {
          border-bottom: 1px dotted #ccc;
          vertical-align: top;
          font-weight: 700;
        }

        th {
          border-top: 1px solid #111;
          border-bottom: 1px solid #111;
        }

        th:first-child,
        td:first-child {
          text-align: left;
          overflow-wrap: anywhere;
        }

        .numeric {
          text-align: right;
          white-space: nowrap;
        }

        .delivery-row {
          font-weight: bold;
        }

        .grand-total {
          font-weight: 900;
          border-top: 2px solid #111;
          border-bottom: 2px solid #111;
          padding: 8px 0;
          margin-top: 10px;
        }

        .footer,
        .qr-section,
        .menu-section {
          text-align: center;
          margin-top: 15px;
          line-height: 1.5;
        }

        .qr-section {
          display: flex;
          justify-content: center;
          align-items: flex-start;
          gap: 12px;
        }

        .qr-card {
          flex: 1;
          min-width: 0;
        }

        #qrcode {
          display: flex;
          justify-content: center;
          margin: 8px auto;
        }

        #qrcode img,
        #qrcode canvas,
        .linktree-qr {
          display: block;
          width: 110px;
          max-width: 100%;
          height: auto;
          margin: 8px auto;
        }

        .menu-image {
          height: auto;
        }

        ${pageCSS}

        @media print {
          body {
            break-inside: auto;
          }

          table,
          .summary-row {
            break-inside: avoid;
          }
        }
      </style>
    </head>

    <body>

      <div class="header">
        <img
          src="${logoPath}"
          class="logo"
          alt="TUX Logo"
          onerror="this.style.display='none'"
        >

        <div>Order Receipt</div>
      </div>

      <div class="divider"></div>

      <div class="info-row">
        <span>Order Number</span>
        <strong>#${escape(orderNum)}</strong>
      </div>

      <div class="info-row">
        <span>Date</span>
        <span>${escape(date.toLocaleDateString())}</span>
      </div>

      <div class="info-row">
        <span>Time</span>
        <span>
          ${escape(
            ord.time ||
            date.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })
          )}
        </span>
      </div>

      <div class="info-row">
        <span>Staff</span>
        <span>${escape(workerName)}</span>
      </div>

      <div class="info-row">
        <span>Order Type</span>
        <span>${escape(orderType)}</span>
      </div>

      ${deliveryCustomerPrintHtml}

      <div class="divider"></div>

      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th class="numeric">Qty</th>
            <th class="numeric">Price</th>
            <th class="numeric">Total</th>
          </tr>
        </thead>

        <tbody>
          ${itemsHTML || `
            <tr>
              <td colspan="4">No items found</td>
            </tr>
          `}
        </tbody>
      </table>

      <div class="divider"></div>

      <div class="summary-row">
        <span>Items Subtotal</span>
        <strong>${money(itemsSubtotal)}</strong>
      </div>

      <div class="summary-row delivery-row">
        <span>Delivery Fee</span>
        <strong>${money(deliveryFee)}</strong>
      </div>

      ${
        discount > 0
          ? `
            <div class="summary-row">
              <span>Discount</span>
              <strong>-${money(discount)}</strong>
            </div>
          `
          : ''
      }

      <div class="summary-row grand-total">
        <span>TOTAL</span>
        <strong>${money(total)}</strong>
      </div>

      <div class="summary-row">
        <span>Paid by Cash</span>
        <strong>${money(cashPaid)}</strong>
      </div>

      <div class="summary-row">
        <span>Paid by Visa</span>
        <strong>${money(visaPaid)}</strong>
      </div>

      <div class="summary-row">
        <span>Paid by InstaPay</span>
        <strong>${money(instaPaid)}</strong>
      </div>

      <div class="footer">
        Thank you for ordering from TUX!
        <br>
        For delivery, call:
        <br>
        <strong>011-5196-0048</strong>
      </div>

      <div class="qr-section">
        <div class="qr-card">
          <div>Scan to view our menu</div>
          <div id="qrcode"></div>
        </div>
        <div class="qr-card">
          <div>Find us on Linktree</div>
          <img
            class="linktree-qr"
            src="${linkTreeImagePath}"
            alt="TUX Linktree QR code">
        </div>
      </div>


      <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>

      <script>
        window.onload = function () {
          try {
            if (typeof QRCode !== 'undefined') {
              document
                .querySelectorAll('[id="qrcode"]')
                .forEach(function (element) {
                  new QRCode(
                    element,
                    {
                      text: '${menuPdfUrl}',
                      width: 110,
                      height: 110
                    }
                  );
                });
            }
          } catch (error) {
            console.error(
              'QR code generation failed:',
              error
            );
          }

          if (${autoPrint}) {
            let copiesPrinted = 0;

            function printNextCopy() {
              copiesPrinted += 1;
              window.print();
            }

            window.addEventListener('afterprint', function () {
              if (copiesPrinted < ${copiesToPrint}) {
                setTimeout(printNextCopy, 500);
              }
            });

            setTimeout(function () {
              printNextCopy();
            }, 700);
          }

        };
      <\/script>

    </body>
    </html>
  `;

  if (autoPrint) {
    const printFrame = document.createElement('iframe');
    printFrame.title = 'Kitchen order print';
    printFrame.tabIndex = -1;
    printFrame.setAttribute('aria-hidden', 'true');
    printFrame.style.position = 'fixed';
    printFrame.style.left = '-10000px';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';

    document.body.appendChild(printFrame);

    const printWindow = printFrame.contentWindow;
    const printDocument = printFrame.contentDocument;

    if (!printWindow || !printDocument) {
      printFrame.remove();
      console.error('Could not create the kitchen print frame.');
      alert('Could not prepare the kitchen order for printing.');
      return;
    }

    let completedPrintJobs = 0;

    printWindow.addEventListener('afterprint', function () {
      completedPrintJobs += 1;

      if (completedPrintJobs >= copiesToPrint) {
        printFrame.remove();
      }
    });

    printDocument.open();
    printDocument.write(receiptHTML);
    printDocument.close();
    return;
  }

  const existingPreview =
    document.getElementById('kitchenReceiptPreview');

  if (existingPreview) {
    existingPreview.remove();
  }

  const previewModal = document.createElement('div');
  previewModal.id = 'kitchenReceiptPreview';
  previewModal.style.cssText = `
    position:fixed;
    inset:0;
    z-index:100000;
    display:flex;
    align-items:center;
    justify-content:center;
    padding:16px;
    background:rgba(0,0,0,0.78);
  `;
  previewModal.innerHTML = `
    <div style="
      display:flex;
      flex-direction:column;
      width:94vw;
      max-width:900px;
      height:92vh;
      background:#1e1e2d;
      border:1px solid #555;
      border-radius:8px;
      overflow:hidden;
    ">
      <div style="
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
        padding:12px 16px;
        color:#fff;
      ">
        <strong>Receipt preview — Order #${escape(orderNum)}</strong>
        <button type="button" data-close-preview style="padding:7px 12px;">
          Close
        </button>
      </div>
      <iframe
        title="Kitchen receipt preview"
        style="flex:1;width:100%;border:0;background:#fff;">
      </iframe>
      <div style="
        display:flex;
        justify-content:flex-end;
        gap:10px;
        padding:12px 16px;
      ">
        <button type="button" data-close-preview style="padding:9px 16px;">
          Cancel
        </button>
        <button type="button" data-print-receipt style="padding:9px 16px;">
          Print ${copiesToPrint} ${copiesToPrint === 1 ? 'copy' : 'copies'}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(previewModal);

  const previewFrame =
    previewModal.querySelector('iframe');

  const previewDocument =
    previewFrame?.contentDocument;

  if (!previewFrame || !previewDocument) {
    previewModal.remove();
    console.error('Could not create the receipt preview.');
    alert('Could not prepare the receipt preview.');
    return;
  }

  previewDocument.open();
  previewDocument.write(receiptHTML);
  previewDocument.close();

  previewModal
    .querySelectorAll('[data-close-preview]')
    .forEach(function (button) {
      button.addEventListener('click', function () {
        previewModal.remove();
      });
    });

  previewModal
    .querySelector('[data-print-receipt]')
    .addEventListener('click', function () {
      const previewWindow = previewFrame.contentWindow;

      if (!previewWindow) {
        alert('The receipt preview is not available for printing.');
        return;
      }

      previewWindow.focus();
      previewWindow.print();
    });

}







