
/* =========================================================
   TUX POS — PAGE NAVIGATION
   View switching and role-based access
   ========================================================= */


/* =========================================================
   RESTRICTED VIEWS
   ========================================================= */

const RESTRICTED_VIEWS = [
  'expenses',
  'sales',
  'workers',
  'gamiya',
  'settings',
  'customers'
];


/* =========================================================
   CUSTOMERS NAVIGATION VISIBILITY
   Admin and TUX Admin only.
   ========================================================= */

function updateCustomersNavigation() {

  const role = String(
    typeof getActiveRole === 'function'
      ? getActiveRole() || ''
      : ''
  ).trim().toLowerCase();

  const customersButton =
    document.getElementById('navCustomers');

  if (!customersButton) return;

  customersButton.style.display =
    role === 'admin' || role === 'tuxadmin'
      ? ''
      : 'none';
}


/* =========================================================
   REFRESH ROLE-BASED NAVIGATION
   Call after successful login and logout.
   ========================================================= */

function refreshRoleNavigation() {

  updateCustomersNavigation();

  const role = String(
    typeof getActiveRole === 'function'
      ? getActiveRole() || ''
      : ''
  ).trim().toLowerCase();

  const customersView =
    document.getElementById('customers-view');

  if (
    role === 'worker' &&
    customersView?.classList.contains('active')
  ) {

    switchView(
      'cashier',
      document.getElementById('navCashier')
    );

  }
}

function updateTuxFullscreenState() {
  const isFullscreen = Boolean(document.fullscreenElement);
  const activeView = document.querySelector('.view-section.active');

  document
    .querySelectorAll('.fullscreen-active-container')
    .forEach(container => {
      container.classList.remove('fullscreen-active-container');
    });

  if (
    isFullscreen &&
    activeView?.id === 'cashier-view' &&
    activeView.parentElement
  ) {
    activeView.parentElement.classList.add(
      'fullscreen-active-container'
    );
  }

  const button = document.getElementById('toggleFullscreenBtn');

  if (button) {
    button.textContent = isFullscreen
      ? '⛶ Exit Fullscreen'
      : '⛶ Fullscreen';
    button.setAttribute('aria-pressed', String(isFullscreen));
    button.setAttribute(
      'aria-label',
      isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
    );
  }
}

async function toggleTuxFullscreen() {
  const activeView = document.querySelector('.view-section.active');

  if (
    !document.fullscreenElement &&
    activeView?.id !== 'cashier-view'
  ) {
    alert('Fullscreen mode is available from the Cashier page.');
    return;
  }

  if (
    !document.documentElement.requestFullscreen ||
    !document.exitFullscreen
  ) {
    alert('Fullscreen is not supported by this browser.');
    return;
  }

  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch (error) {
    console.error('TUX POS — Could not change fullscreen mode:', error);
    alert(
      'Could not change fullscreen mode. ' +
      (error.message || String(error))
    );
  }
}


/* =========================================================
   PAGE NAVIGATION
   ========================================================= */

async function switchView(viewName, btnElement) {

  const role = String(
    typeof getActiveRole === 'function'
      ? getActiveRole() || ''
      : ''
  ).trim().toLowerCase();


  /* =====================================================
     VALIDATE REQUESTED VIEW
     ===================================================== */

  const requestedView = document.getElementById(
    viewName + '-view'
  );

  if (!requestedView) {

    console.error(
      'TUX POS — View not found:',
      viewName + '-view'
    );

    return;
  }


  /* =====================================================
     LOGGED-OUT PERMISSIONS
     ===================================================== */

  if (!role && viewName !== 'cashier') {

    alert('Please log in to access this page.');

    const cashierButton =
      document.getElementById('navCashier');

    switchView('cashier', cashierButton);

    return;
  }


  /* =====================================================
     CUSTOMERS — ADMIN AND TUX ADMIN ONLY
     ===================================================== */

  if (
    viewName === 'customers' &&
    role !== 'admin' &&
    role !== 'tuxadmin'
  ) {

    alert(
      'You do not have permission to access Customers.'
    );

    updateCustomersNavigation();

    return;
  }


  /* =====================================================
     WORKER PERMISSIONS
     ===================================================== */

  if (
    role === 'worker' &&
    viewName !== 'stock' &&
    viewName !== 'hawalk' &&
    RESTRICTED_VIEWS.includes(viewName)
  ) {

    alert(
      'You do not have permission to access this page. ' +
      'Please log in as Admin or Tux Admin.'
    );

    return;
  }


  if (document.fullscreenElement && viewName !== 'cashier') {
    try {
      await document.exitFullscreen();
    } catch (error) {
      console.error(
        'TUX POS — Could not exit cashier fullscreen mode:',
        error
      );
      alert(
        'Could not exit fullscreen mode. ' +
        (error.message || String(error))
      );
      return;
    }
  }

  /* =====================================================
     CHANGE ACTIVE VIEW
     ===================================================== */

  document.querySelectorAll('.view-section').forEach(
    function (el) {
      el.classList.remove('active');
    }
  );

  document.querySelectorAll('.nav-btn').forEach(
    function (el) {
      el.classList.remove('active');
    }
  );

  requestedView.classList.add('active');
  updateTuxFullscreenState();


  /* =====================================================
     ACTIVATE NAVIGATION BUTTON
     ===================================================== */

  const actualButton =
    btnElement || document.getElementById(
      'nav' +
      viewName.charAt(0).toUpperCase() +
      viewName.slice(1)
    );

  if (actualButton) {
    actualButton.classList.add('active');
  }


  /* =====================================================
     LOAD REQUESTED VIEW
     ===================================================== */

  if (viewName === 'board') {

    loadKitchenOrdersFromSupabase();

  } else if (viewName === 'expenses') {

    populateExpenseStockSelect();
    renderExpensesTable();

  } else if (viewName === 'sales') {

    refreshReportsFromSupabase();

  } else if (viewName === 'stock') {

    renderStockView();
    renderStockSettings();

  } else if (viewName === 'hawalk') {

    renderHawalkView();

  } else if (viewName === 'workers') {

    renderWorkersView();

  } else if (viewName === 'onlineWorkers') {

    renderOnlineWorkersView();

  } else if (viewName === 'gamiya') {

    renderGamiyaView();

  } else if (viewName === 'settings') {

    renderStockSettings();
    populateRecipeItemSelect();
    renderCategoryColorsSettings();

    if (typeof initializeMenuItemTextSettings === 'function') {
      await initializeMenuItemTextSettings();
    }

    if (typeof initializePrintSettingsUI === 'function') {
      initializePrintSettingsUI();
    }

    if (typeof loadPrintSettings === 'function') {
      await loadPrintSettings();
    }

  } else if (viewName === 'customers') {

    if (typeof renderCustomersView === 'function') {
      renderCustomersView();
    }

  }


  /* =====================================================
     REFRESH NAVIGATION VISIBILITY
     ===================================================== */

  updateCustomersNavigation();

}


/* =========================================================
   EXPOSE GLOBAL FUNCTIONS
   ========================================================= */

window.switchView = switchView;

window.updateCustomersNavigation =
  updateCustomersNavigation;

window.refreshRoleNavigation =
  refreshRoleNavigation;

window.toggleTuxFullscreen =
  toggleTuxFullscreen;

document.addEventListener(
  'fullscreenchange',
  updateTuxFullscreenState
);


/* =========================================================
   INITIAL NAVIGATION VISIBILITY
   ========================================================= */

document.addEventListener(
  'DOMContentLoaded',
  refreshRoleNavigation
);


console.log('TUX POS — Navigation module loaded.');
