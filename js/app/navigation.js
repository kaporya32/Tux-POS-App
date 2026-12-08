/* =========================================================
   TUX POS — PAGE NAVIGATION
   View switching and role-based access
   ========================================================= */


/* =========================================================
   RESTRICTED VIEWS
   Worker cannot access these pages.
   Stock and Hawalk are intentionally excluded.
   ========================================================= */

const RESTRICTED_VIEWS = [
  'expenses',
  'sales',
  'workers',
  'gamiya',
  'settings'
];


/* =========================================================
   PAGE NAVIGATION
   ========================================================= */

async function switchView(viewName, btnElement) {

  const role = String(
    typeof getActiveRole === 'function'
      ? getActiveRole() || ''
      : ''
  ).trim().toLowerCase();


  /*
   * TUX POS PAGE ACCESS
   *
   * Logged out:
   *   Cashier only
   *
   * Worker:
   *   Cannot access restricted admin pages
   *   Can access Stock and Hawalk
   *
   * Admin:
   *   Can access admin pages
   *
   * Tux Admin:
   *   Can access admin pages and Tux Admin controls
   */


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
     WORKER PERMISSIONS
     ===================================================== */

  if (
    role === 'worker' &&
    viewName !== 'stock' &&
    viewName !== 'hawalk' &&
    Array.isArray(RESTRICTED_VIEWS) &&
    RESTRICTED_VIEWS.includes(viewName)
  ) {

    alert(
      'You do not have permission to access this page. ' +
      'Please log in as Admin or Tux Admin.'
    );

    return;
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

    if (typeof initializePrintSettingsUI === 'function') {
      initializePrintSettingsUI();
    }

    if (typeof loadPrintSettings === 'function') {
      await loadPrintSettings();
    }

  }

}


/* =========================================================
   EXPOSE GLOBAL NAVIGATION FUNCTION
   ========================================================= */

window.switchView = switchView;

console.log('TUX POS — Navigation module loaded.');