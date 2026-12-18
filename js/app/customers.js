
/* =========================================================
   TUX POS — CUSTOMERS
   Customer CRUD management
   ========================================================= */

let tuxCustomers = [];
let registeredCustomers = [];
let orderCustomers = [];
let customersInitialized = false;
let customersDataLoaded = false;
let customersDataDirty = false;


/* =========================================================
   PERMISSION CHECK
   ========================================================= */

function canManageCustomers() {
  return (
    typeof hasRole === 'function' &&
    (hasRole('admin') || hasRole('tuxadmin'))
  );
}


/* =========================================================
   HTML ESCAPING
   ========================================================= */

function escapeCustomerHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };

    return entities[char];
  });
}


/* =========================================================
   LOAD CUSTOMERS
   ========================================================= */

async function loadCustomers() {

  if (!canManageCustomers()) {
    throw new Error('You do not have permission to manage customers.');
  }

  if (typeof supabaseClient === 'undefined' || !supabaseClient) {
    throw new Error('Supabase client is unavailable.');
  }

  const { data, error } = await supabaseClient
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  registeredCustomers = (Array.isArray(data) ? data : []).map(customer => ({
    ...customer,
    source: 'registered'
  }));
  mergeCustomerRecords();
  renderCustomersTable();

}

function mergeCustomerRecords() {
  const customers = [...registeredCustomers];
  const customersByKey = new Map();

  const getCustomerKey = customer => {
    const phone = normalizeCustomerPhone(customer.phone);
    if (phone) return `phone:${phone}`;

    const name = String(customer.name || '').trim().toLowerCase();
    return name ? `name:${name}` : null;
  };

  customers.forEach(customer => {
    const key = getCustomerKey(customer);
    if (key && !customersByKey.has(key)) {
      customersByKey.set(key, customer);
    }
  });

  orderCustomers.forEach((orderCustomer, index) => {
    const key = getCustomerKey(orderCustomer);
    if (!key) return;

    const existingCustomer = customersByKey.get(key);
    if (existingCustomer) {
      if (!existingCustomer.phone) {
        existingCustomer.phone = orderCustomer.phone;
      }
      if (!existingCustomer.address) {
        existingCustomer.address = orderCustomer.address;
      }
      if (!existingCustomer.created_at) {
        existingCustomer.created_at = orderCustomer.created_at;
      }
      return;
    }

    const customer = {
      ...orderCustomer,
      id: `order-customer-${index}`,
      source: 'order'
    };

    customers.push(customer);
    customersByKey.set(key, customer);
  });

  tuxCustomers = customers;
}


/* =========================================================
   RENDER CUSTOMER TABLE
   ========================================================= */

function renderCustomersTable() {

  const tbody = document.getElementById('customersTableBody');
  const total = document.getElementById('totalCustomers');

  if (!tbody) return;

  if (total) {
    total.textContent = tuxCustomers.length;
  }

  const search = (
    document.getElementById('customerSearch')?.value || ''
  ).trim().toLowerCase();

  const filteredCustomers = tuxCustomers.filter(customer => {

    const name = String(customer.name || '').toLowerCase();
    const phone = String(customer.phone || '').toLowerCase();

    return name.includes(search) || phone.includes(search);
  });

  if (filteredCustomers.length === 0) {

    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="customer-empty">
          ${tuxCustomers.length === 0
            ? 'No customers have been added yet.'
            : 'No customers match your search.'}
        </td>
      </tr>
    `;

    return;
  }

  tbody.innerHTML = filteredCustomers.map(customer => {

    const date = customer.created_at
      ? new Date(customer.created_at).toLocaleDateString()
      : '-';
    const customerId = escapeCustomerHTML(customer.id);
    const actions = `
      ${customer.source === 'registered'
        ? `
            <button
              type="button"
              class="customer-action-btn customer-edit-btn"
              data-action="edit"
              data-id="${customerId}"
            >
              Edit
            </button>
          `
        : ''}
      ${customer.source === 'registered' || customer.phone
        ? `
            <button
              type="button"
              class="customer-action-btn customer-history-btn"
              data-action="history"
              data-id="${customerId}"
            >
              History
            </button>
          `
        : ''}
      <button
        type="button"
        class="customer-action-btn customer-delete-btn"
        data-action="delete"
        data-id="${customerId}"
      >
        Delete
      </button>
    `;

    return `
      <tr>
        <td>${escapeCustomerHTML(customer.name)}</td>
        <td>${escapeCustomerHTML(customer.phone || '-')}</td>
        <td>${escapeCustomerHTML(customer.address || '-')}</td>
        <td>${escapeCustomerHTML(date)}</td>
        <td>${actions}</td>
      </tr>
    `;

  }).join('');

}


/* =========================================================
   OPEN CUSTOMER FORM
   ========================================================= */

function openCustomerForm(customer = null) {

  const container = document.getElementById('customerFormContainer');
  const title = document.getElementById('customerFormTitle');

  if (!container) return;

  document.getElementById('customerForm').reset();

  document.getElementById('customerId').value =
    customer?.id || '';

  document.getElementById('customerName').value =
    customer?.name || '';

  document.getElementById('customerPhone').value =
    customer?.phone || '';

  document.getElementById('customerAddress').value =
    customer?.address || '';

  document.getElementById('customerNotes').value =
    customer?.notes || '';

  title.textContent = customer
    ? 'Edit Customer'
    : 'Add Customer';

  container.hidden = false;

  container.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });

}


/* =========================================================
   CLOSE CUSTOMER FORM
   ========================================================= */

function closeCustomerForm() {

  const container = document.getElementById('customerFormContainer');

  if (container) {
    container.hidden = true;
  }

  document.getElementById('customerForm')?.reset();

  document.getElementById('customerId').value = '';

}


/* =========================================================
   SAVE CUSTOMER
   ========================================================= */

async function saveCustomer(event) {

  event.preventDefault();

  if (!canManageCustomers()) {
    alert('You do not have permission to manage customers.');
    return;
  }

  const id = document.getElementById('customerId').value.trim();

  const customer = {
    name: document.getElementById('customerName').value.trim(),
    phone: document.getElementById('customerPhone').value.trim() || null,
    address: document.getElementById('customerAddress').value.trim() || null,
    notes: document.getElementById('customerNotes').value.trim() || null
  };

  if (!customer.name) {
    alert('Please enter the customer name.');
    return;
  }

  const saveButton = document.getElementById('saveCustomerBtn');

  saveButton.disabled = true;
  saveButton.textContent = 'Saving...';

  try {

    let result;

    if (id) {

      result = await supabaseClient
        .from('customers')
        .update(customer)
        .eq('id', id);

    } else {

      result = await supabaseClient
        .from('customers')
        .insert([customer]);

    }

    if (result.error) {
      throw result.error;
    }

    closeCustomerForm();

    await loadCustomers();

    alert(
      id
        ? 'Customer updated successfully.'
        : 'Customer added successfully.'
    );

  } catch (error) {

    console.error('TUX POS — Save customer failed:', error);

    alert(
      'Could not save customer. Please check your connection and permissions.'
    );

  } finally {

    saveButton.disabled = false;
    saveButton.textContent = 'Save Customer';

  }

}


/* =========================================================
   EDIT / DELETE CUSTOMER
   ========================================================= */

async function handleCustomerTableAction(event) {

  const button = event.target.closest('button[data-action]');

  if (!button) return;

  if (!canManageCustomers()) {
    alert('You do not have permission to manage customers.');
    return;
  }

  const id = button.dataset.id;
  const action = button.dataset.action;

  const customer = tuxCustomers.find(
    item => String(item.id) === String(id)
  );

  if (!customer) return;

  if (action === 'history') {

    openCustomerProfile(customer);
    return;

  }

  if (action === 'edit') {

    if (customer.source !== 'registered') return;

    openCustomerForm(customer);
    return;

  }

  if (action === 'delete') {

    if (!confirm(
      `Permanently delete ${customer.name} and all matching order history? This will change the customer totals.`
    )) {
      return;
    }

    button.disabled = true;
    let deletedOrderCount = 0;

    try {

      const orderIds = await loadCustomerOrderIds(customer);
      if (customer.source === 'order' && orderIds.length === 0) {
        throw new Error('No matching order history was found.');
      }

      const deleteBatchSize = 100;

      for (let offset = 0; offset < orderIds.length; offset += deleteBatchSize) {
        const batch = orderIds.slice(offset, offset + deleteBatchSize);
        const { data, error } = await supabaseClient
          .from('orders')
          .delete()
          .in('id', batch)
          .select('id');

        if (error) {
          throw error;
        }

        if (!Array.isArray(data) || data.length !== batch.length) {
          throw new Error('Not all matching orders were deleted.');
        }

        deletedOrderCount += batch.length;
      }

      if (customer.source === 'registered') {
        const { data, error } = await supabaseClient
          .from('customers')
          .delete()
          .eq('id', id)
          .select('id');

        if (error) {
          throw error;
        }

        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('The saved customer profile was not deleted.');
        }
      }

    } catch (error) {

      console.error('TUX POS — Delete customer failed:', error);
      const errorMessage =
        error?.message || String(error);
      alert(
        deletedOrderCount
          ? `Deletion was incomplete. ${deletedOrderCount} matching order(s) were already deleted. ${errorMessage} Refresh the page and verify the remaining records.`
          : `Could not delete this customer and its order history: ${errorMessage}`
      );
      button.disabled = false;
      return;

    }

    try {
      await loadCustomers();
      await loadCustomerSummary();
      alert('Customer and matching order history deleted. Totals updated.');
    } catch (error) {
      console.error('TUX POS — Customer deletion refresh failed:', error);
      alert('Customer and order history were deleted, but the table or totals could not refresh. Reopen Customers to reload them.');
    } finally {
      button.disabled = false;
    }

  }

}

async function loadCustomerOrderIds(customer) {
  const phone = normalizeCustomerPhone(customer.phone);
  const name = String(customer.name || '').trim().toLowerCase();
  if (!phone && !name) {
    throw new Error('Customer does not have a name or phone number.');
  }

  const pageSize = 500;
  const matchingIds = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabaseClient
      .from('orders')
      .select('id, customer_name, customer_phone')
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw error;
    }

    const orders = Array.isArray(data) ? data : [];
    matchingIds.push(
      ...orders
        .filter(order => phone
          ? normalizeCustomerPhone(order.customer_phone) === phone
          : String(order.customer_name || '').trim().toLowerCase() === name)
        .map(order => order.id)
    );

    if (orders.length < pageSize) {
      break;
    }
  }

  return matchingIds;
}


/* =========================================================
   CUSTOMER ORDER HISTORY
   ========================================================= */

let currentCustomerProfile = null;
let customerOrdersCache = [];
let customerFormWasHidden = true;
let customerProfileRequestId = 0;

function normalizeCustomerPhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function formatCustomerMoney(value) {
  return Number(value || 0).toLocaleString('en-EG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + ' EGP';
}

function getCustomerFoodSpend(order) {
  const discount = Math.max(0, Number(order.discount || 0));

  if (order.subtotal !== null && order.subtotal !== undefined) {
    return Math.max(0, Number(order.subtotal || 0) - discount);
  }

  const deliveryFee = Math.max(
    0,
    Number(order.delivery_fee ?? order.deliveryFee ?? 0)
  );

  return Math.max(0, Number(order.total || 0) - deliveryFee);
}

async function loadCustomerOrderHistory(customer) {
  if (!canManageCustomers()) {
    throw new Error('Permission denied.');
  }

  if (typeof supabaseClient === 'undefined' || !supabaseClient) {
    throw new Error('Supabase client is unavailable.');
  }

  const phone = normalizeCustomerPhone(customer.phone);

  if (!phone) {
    customerOrdersCache = [];
    return customerOrdersCache;
  }

  const pageSize = 500;
  const matchingOrders = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabaseClient
      .from('orders')
      .select(`
        id,
        order_number,
        customer_name,
        customer_phone,
        customer_address,
        total,
        subtotal,
        discount,
        status,
        created_at,
        delivery_fee,
        order_items (
          id,
          name,
          price,
          quantity,
          extras
        )
      `)
      .not('customer_phone', 'is', null)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw error;
    }

    const orders = Array.isArray(data) ? data : [];

    matchingOrders.push(
      ...orders.filter(order =>
        normalizeCustomerPhone(order.customer_phone) === phone
      )
    );

    if (orders.length < pageSize) {
      break;
    }
  }

  customerOrdersCache = matchingOrders;
  return customerOrdersCache;
}

async function openCustomerProfile(customer) {
  if (!canManageCustomers()) {
    alert('You do not have permission to view customer history.');
    return;
  }

  const profile = document.getElementById('customerProfileContainer');
  const customerList =
    document.querySelector('.customers-table-container');
  const toolbar = document.querySelector('.customers-toolbar');
  const stats = document.querySelector('.customers-stats');
  const form = document.getElementById('customerFormContainer');
  const history = document.getElementById('customerOrderHistory');

  if (!profile || !history) {
    console.error('TUX POS — Customer profile view is unavailable.');
    return;
  }

  currentCustomerProfile = customer;
  customerFormWasHidden = form ? form.hidden : true;
  profile.hidden = false;

  if (customerList) customerList.style.display = 'none';
  if (toolbar) toolbar.style.display = 'none';
  if (stats) stats.style.display = 'none';
  if (form) form.hidden = true;

  document.getElementById('profileCustomerName').textContent =
    customer.name || 'Unknown Customer';

  document.getElementById('profileCustomerPhone').textContent =
    customer.phone || 'No phone number';

  history.innerHTML =
    '<p class="customer-empty">Loading order history...</p>';

  await refreshCustomerProfileData(customer);
}

async function refreshCurrentCustomerProfile() {
  if (!currentCustomerProfile) return;

  await refreshCustomerProfileData(currentCustomerProfile);
}

async function refreshCustomerProfileData(customer) {
  const history = document.getElementById('customerOrderHistory');
  if (!history) return;

  const requestId = ++customerProfileRequestId;

  try {
    const orders = await loadCustomerOrderHistory(customer);

    if (
      currentCustomerProfile !== customer ||
      requestId !== customerProfileRequestId
    ) {
      return;
    }

    const completedOrders = orders.filter(order =>
      String(order.status || '').toLowerCase() === 'done'
    );

    const totalSpent = completedOrders.reduce(
      (sum, order) => sum + getCustomerFoodSpend(order),
      0
    );

    document.getElementById('profileOrderCount').textContent =
      completedOrders.length;

    document.getElementById('profileTotalSpent').textContent =
      formatCustomerMoney(totalSpent);

    document.getElementById('profileAverageOrder').textContent =
      formatCustomerMoney(
        completedOrders.length
          ? totalSpent / completedOrders.length
          : 0
      );

    renderCustomerOrderHistory(orders);
  } catch (error) {
    if (
      currentCustomerProfile !== customer ||
      requestId !== customerProfileRequestId
    ) {
      return;
    }

    console.error('TUX POS — Customer history failed:', error);

    history.innerHTML =
      '<p class="customer-empty">Could not load customer order history. Check Supabase permissions.</p>';
  }
}

function renderCustomerOrderHistory(orders) {
  const container = document.getElementById('customerOrderHistory');

  if (!container) return;

  if (!orders.length) {
    container.innerHTML =
      '<p class="customer-empty">No orders found for this customer.</p>';
    return;
  }

  container.innerHTML = orders.map(order => {
    const date = order.created_at
      ? new Date(order.created_at).toLocaleString()
      : '-';

    const completed =
      String(order.status || '').toLowerCase() === 'done';

    const items = Array.isArray(order.order_items)
      ? order.order_items
      : [];

    const deliveryFee = Math.max(
      0,
      Number(order.delivery_fee ?? order.deliveryFee ?? 0) || 0
    );

    return `
      <div class="customer-order-card">
        <div class="customer-order-header">
          <div>
            <strong>Order #${escapeCustomerHTML(order.order_number)}</strong>
            <small>${escapeCustomerHTML(date)}</small>
          </div>

          <span class="customer-order-status ${completed ? 'completed' : 'pending'}">
            ${completed
              ? 'Completed'
              : escapeCustomerHTML(order.status || 'Unknown')}
          </span>
        </div>

        <div class="customer-order-items">
          ${items.length
            ? items.map(item => `
                <div class="customer-order-item">
                  <span>
                    ${escapeCustomerHTML(item.name)}
                    × ${escapeCustomerHTML(item.quantity)}
                  </span>

                  <strong>
                    ${formatCustomerMoney(
                      Number(item.price || 0) * Number(item.quantity || 0)
                    )}
                  </strong>
                </div>
              `).join('')
            : '<p>No item details available.</p>'
          }
        </div>

        ${deliveryFee > 0
          ? `<div class="customer-order-delivery" style="text-align:right;font-size:12px;color:#aaa;">
              (${formatCustomerMoney(deliveryFee)} delivery)
            </div>`
          : ''
        }

        <div class="customer-order-total">
          <span>Order Total</span>
          <strong>${formatCustomerMoney(order.total)}</strong>
        </div>
      </div>
    `;
  }).join('');
}

function closeCustomerProfile() {
  const profile = document.getElementById('customerProfileContainer');
  const customerList =
    document.querySelector('.customers-table-container');
  const toolbar = document.querySelector('.customers-toolbar');
  const stats = document.querySelector('.customers-stats');
  const form = document.getElementById('customerFormContainer');

  if (profile) profile.hidden = true;
  if (customerList) customerList.style.display = '';
  if (toolbar) toolbar.style.display = '';
  if (stats) stats.style.display = '';
  if (form) form.hidden = customerFormWasHidden;

  currentCustomerProfile = null;
  customerProfileRequestId++;
  customerFormWasHidden = true;
}

async function loadCustomerSummary() {
  if (typeof supabaseClient === 'undefined' || !supabaseClient) {
    throw new Error('Supabase client is unavailable.');
  }

  const pageSize = 500;
  const completedOrders = [];
  const allOrders = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabaseClient
      .from('orders')
      .select(`
        id,
        total,
        subtotal,
        discount,
        delivery_fee,
        status,
        customer_name,
        customer_phone,
        customer_address,
        created_at
      `)
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw error;
    }

    const orders = Array.isArray(data) ? data : [];
    allOrders.push(...orders);

    completedOrders.push(
      ...orders.filter(order =>
        String(order.status || '').toLowerCase() === 'done' &&
        Boolean(order.customer_name || order.customer_phone)
      )
    );

    if (orders.length < pageSize) {
      break;
    }
  }

  orderCustomers = allOrders
    .filter(order => order.customer_name || order.customer_phone)
    .map(order => ({
      name: order.customer_name || 'Unknown customer',
      phone: order.customer_phone || null,
      address: order.customer_address || null,
      created_at: order.created_at || null,
      source: 'order'
    }));
  mergeCustomerRecords();
  renderCustomersTable();

  const totalOrders = document.getElementById('totalCustomerOrders');
  const totalSpending =
    document.getElementById('totalCustomerSpending');

  if (totalOrders) {
    totalOrders.textContent = completedOrders.length;
  }

  if (totalSpending) {
    totalSpending.textContent = formatCustomerMoney(
      completedOrders.reduce(
        (sum, order) => sum + getCustomerFoodSpend(order),
        0
      )
    );
  }

  customersDataDirty = false;
}


/* =========================================================
   INITIALIZE CUSTOMERS PAGE
   ========================================================= */

async function renderCustomersView(refresh = false) {

  if (!canManageCustomers()) {
    alert('You do not have permission to access Customers.');
    return;
  }

  const view = document.getElementById('customers-view');

  if (!view) {
    console.error('TUX POS — customers-view was not found.');
    return;
  }

  if (!customersInitialized) {

    document.getElementById('cancelCustomerBtn')
      ?.addEventListener('click', closeCustomerForm);

    document.getElementById('customerForm')
      ?.addEventListener('submit', saveCustomer);

    document.getElementById('customerSearch')
      ?.addEventListener('input', renderCustomersTable);

    document.getElementById('customersTableBody')
      ?.addEventListener('click', handleCustomerTableAction);

    document.getElementById('closeCustomerProfileBtn')
      ?.addEventListener('click', closeCustomerProfile);

    customersInitialized = true;

  }

  if (customersDataLoaded && !refresh && !customersDataDirty) {
    renderCustomersTable();
    return;
  }

  const hasLoadedData = customersDataLoaded;
  const tbody = document.getElementById('customersTableBody');

  if (!hasLoadedData && tbody) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="customer-empty">
          Loading customers...
        </td>
      </tr>
    `;
  }

  try {

    await loadCustomers();

  } catch (error) {

    console.error('TUX POS — Customers loading failed:', error);

    if (!hasLoadedData && tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="customer-empty">
            Could not load customers. Check your connection and Supabase permissions.
          </td>
        </tr>
      `;
    }

    return;
  }

  customersDataLoaded = true;

  try {
    await loadCustomerSummary();
  } catch (error) {
    console.error('TUX POS — Customer summary failed:', error);

    customersDataDirty = true;

    if (!hasLoadedData) {
      const totalOrders =
        document.getElementById('totalCustomerOrders');
      const totalSpending =
        document.getElementById('totalCustomerSpending');

      if (totalOrders) totalOrders.textContent = 'Unavailable';
      if (totalSpending) totalSpending.textContent = 'Unavailable';
    }
  }

}

/* =========================================================
   EXPOSE GLOBAL FUNCTION
   ========================================================= */

window.renderCustomersView = renderCustomersView;
window.refreshCurrentCustomerProfile =
  refreshCurrentCustomerProfile;
window.markCustomersViewStale = function () {
  customersDataDirty = true;
};

console.log('TUX POS — Customers module loaded.');
