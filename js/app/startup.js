/* =========================================================
   TUX POS — APPLICATION STARTUP
   Loads application data and initializes the UI
   ========================================================= */

async function initializeApp() {

  try {

    console.log(
      'TUX POS — Starting application...'
    );


    /* =====================================================
       WORKERS
       ===================================================== */

    console.log(
      'TUX POS — Loading workers from Supabase...'
    );

    await loadWorkersFromSupabase();

    console.log(
      'TUX POS — Workers loaded:',
      workersList
    );


    /* =====================================================
       START WORKERS REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting workers realtime...'
    );

    startWorkersRealtime();


    /* =====================================================
       ATTENDANCE
       ===================================================== */

    console.log(
      'TUX POS — Loading attendance from Supabase...'
    );

    await loadAllAttendance();

    console.log(
      'TUX POS — Attendance loaded.'
    );


    /* =====================================================
       START ATTENDANCE REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting attendance realtime...'
    );

    startAttendanceRealtime();


    /* =====================================================
       LOGIN SESSION
       ===================================================== */

    console.log(
      'TUX POS — Restoring login session...'
    );

    if (
      typeof window.restoreLoginSession !== 'function'
    ) {
      throw new Error(
        'TUX POS — restoreLoginSession is unavailable. ' +
        'Check that auth.js loads before main.js.'
      );
    }

    await window.restoreLoginSession();

    console.log(
      'TUX POS — Login session restored.'
    );


    /* =====================================================
       MENU
       ===================================================== */

    console.log(
      'TUX POS — Loading menu from Supabase...'
    );

    await loadMenu();

    console.log(
      'TUX POS — Menu loaded:',
      menuItems
    );

    console.log(
      'TUX POS — Extras loaded:',
      extrasItems
    );


    /* =====================================================
       CATEGORY COLORS
       ===================================================== */

    console.log(
      'TUX POS — Loading category colors from Supabase...'
    );

    await loadCategoryColors();

    console.log(
      'TUX POS — Category colors loaded.'
    );


    /* =====================================================
       START CATEGORY COLORS REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting category colors realtime...'
    );

    initializeCategoryColorsRealtime();


    /* =====================================================
       SHIFT
       ===================================================== */

    console.log(
      'TUX POS — Loading shift data from Supabase...'
    );

    await loadSavedShiftData();

    console.log(
      'TUX POS — Shift data loaded.'
    );


    /* =====================================================
       START SHIFTS REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting shifts realtime...'
    );

    startShiftsRealtime();


    /* =====================================================
       STOCK
       ===================================================== */

    console.log(
      'TUX POS — Loading stock from Supabase...'
    );

    if (
      typeof window.loadStockFromSupabase !== 'function'
    ) {
      throw new Error(
        'TUX POS — loadStockFromSupabase is unavailable. ' +
        'Check js/services/stockService.js.'
      );
    }

    await window.loadStockFromSupabase();

    console.log(
      'TUX POS — Stock loaded:',
      stockInventory
    );


    /* =====================================================
       RECIPES
       ===================================================== */

    console.log(
      'TUX POS — Loading recipes from Supabase...'
    );

    if (
      typeof window.loadRecipesFromSupabase !== 'function'
    ) {
      throw new Error(
        'TUX POS — loadRecipesFromSupabase is unavailable. ' +
        'Check js/services/stockService.js.'
      );
    }

    await window.loadRecipesFromSupabase();

    console.log(
      'TUX POS — Recipes loaded:',
      recipes
    );


    /* =====================================================
       START STOCK REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting stock realtime...'
    );

    startStockRealtime();


    /* =====================================================
       HAWALK
       ===================================================== */

    console.log(
      'TUX POS — Loading Hawalk requests from Supabase...'
    );

    await loadHawalkRequestsFromSupabase();

    console.log(
      'TUX POS — Hawalk requests loaded:',
      getHawalkRequests()
    );


    /* =====================================================
       START HAWALK REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting Hawalk realtime...'
    );

    startHawalkRealtime();


    /* =====================================================
       EXPENSES
       ===================================================== */

    console.log(
      'TUX POS — Loading expenses from Supabase...'
    );

    await loadExpensesFromSupabase();

    console.log(
      'TUX POS — Expenses loaded:',
      expensesList
    );


    /* =====================================================
       START EXPENSES REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting expenses realtime...'
    );

    startExpensesRealtime();


    /* =====================================================
       HISTORICAL REPORTS
       ===================================================== */

    console.log(
      'TUX POS — Loading historical reports from Supabase...'
    );

    await loadReportsFromSupabase();

    console.log(
      'TUX POS — Historical reports loaded.'
    );


    /* =====================================================
       GAM3YA
       ===================================================== */

    console.log(
      'TUX POS — Loading Gam3ya from Supabase...'
    );

    await loadGamiyaFromSupabase();

    console.log(
      'TUX POS — Gam3ya loaded:',
      gamiyaOrders
    );


    /* =====================================================
       START GAM3YA REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting Gam3ya realtime...'
    );

    startGamiyaRealtime();


    /* =====================================================
       KITCHEN ORDERS
       ===================================================== */

    console.log(
      'TUX POS — Loading Kitchen orders from Supabase...'
    );

    if (
      typeof window.loadKitchenOrdersFromSupabase !== 'function'
    ) {
      throw new Error(
        'TUX POS — loadKitchenOrdersFromSupabase is unavailable. ' +
        'Check js/kitchen/kitchen.js.'
      );
    }

    await window.loadKitchenOrdersFromSupabase();

    console.log(
      'TUX POS — Kitchen orders loaded:',
      kitchenOrders
    );


    /* =====================================================
       START ORDERS REALTIME
       ===================================================== */

    console.log(
      'TUX POS — Starting orders realtime...'
    );

    startOrdersRealtime();


    /* =====================================================
       OLD DATA MIGRATION
       ===================================================== */

    migrateWorkerData();


    /* =====================================================
       RENDER APPLICATION
       ===================================================== */

    renderMenu();

    renderExtras();

    renderStockView();

    renderStockSettings();

    populateRecipeItemSelect();

    populateDeleteMenuSelect();

    populateExpenseStockSelect();

    renderExpensesTable();

    renderWorkersView();

    renderGamiyaView();

    renderShiftHistory();

    renderSalesReport();

    updateShiftUI();

    updateLiveClock();

    updateStaffUI();

    applyRolePermissions();

    applyHawalkRoleUI();

    renderHawalkView();

    renderCategoryColorsSettings();

    applyCategoryColorsToMenu();


    /* =====================================================
       LIVE CLOCK
       ===================================================== */

    setInterval(
      updateLiveClock,
      1000
    );


    /* =====================================================
       PERIODIC UI UPDATE
       ===================================================== */

    setInterval(
      function () {

        const workersView =
          document.getElementById(
            'workers-view'
          );

        if (
          workersView &&
          workersView.classList.contains('active')
        ) {
          renderWorkersView();
        }


        const hawalkView =
          document.getElementById(
            'hawalk-view'
          );

        if (
          hawalkView &&
          hawalkView.classList.contains('active')
        ) {
          renderHawalkView();
        }

        updateStaffUI();

      },
      30000
    );


    /* =====================================================
       SUCCESS
       ===================================================== */

    console.log(
      'TUX POS — Application started successfully.'
    );


  } catch (error) {

    console.error(
      'TUX POS — Application startup failed:',
      error
    );

    alert(
      'TUX POS could not load the application data. ' +
      'Please refresh the page and try again.'
    );

  }

}


/* =========================================================
   START APPLICATION
   Supports dynamically loaded startup.js.
   ========================================================= */

if (document.readyState === 'complete') {

  initializeApp();

} else {

  window.addEventListener('load', initializeApp, {
    once: true
  });

}