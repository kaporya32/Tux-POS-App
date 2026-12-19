/* =========================================================
   TUX POS — APPLICATION STARTUP
   Loads application data and initializes the UI
   ========================================================= */

async function initializeApp() {

  try {

    console.log(
      'TUX POS — Starting application...'
    );

    const menuLoadPromise = loadMenu().then(
      function (result) {
        return {
          result: result
        };
      },
      function (error) {
        return {
          error: error
        };
      }
    );
    const categoryColorsLoadPromise = loadCategoryColors();
    const workersAndSessionLoadPromise = (async function () {
      console.log(
        'TUX POS — Loading workers from Supabase...'
      );

      await loadWorkersFromSupabase();

      console.log(
        'TUX POS — Workers loaded:',
        workersList
      );

      startWorkersRealtime();

      console.log(
        'TUX POS — Loading attendance from Supabase...'
      );

      await loadAllAttendance();

      console.log(
        'TUX POS — Attendance loaded.'
      );

      startAttendanceRealtime();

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
    })();

    const shiftLoadPromise = (async function () {
      console.log(
        'TUX POS — Loading shift data from Supabase...'
      );

      await loadSavedShiftData();

      console.log(
        'TUX POS — Shift data loaded.'
      );
    })();

    const stockAndRecipesLoadPromise = (async function () {
      if (
        typeof window.loadStockFromSupabase !== 'function'
      ) {
        throw new Error(
          'TUX POS — loadStockFromSupabase is unavailable. ' +
          'Check js/services/stockService.js.'
        );
      }

      if (
        typeof window.loadRecipesFromSupabase !== 'function'
      ) {
        throw new Error(
          'TUX POS — loadRecipesFromSupabase is unavailable. ' +
          'Check js/services/stockService.js.'
        );
      }

      await Promise.all([
        window.loadStockFromSupabase(),
        window.loadRecipesFromSupabase()
      ]);

      console.log(
        'TUX POS — Stock and recipes loaded:',
        stockInventory,
        recipes
      );
    })();

    const gamiyaLoadPromise = (async function () {
      console.log(
        'TUX POS — Loading Gam3ya from Supabase...'
      );

      await loadGamiyaFromSupabase();

      console.log(
        'TUX POS — Gam3ya loaded:',
        gamiyaOrders
      );
    })();

    const hawalkLoadPromise = (async function () {
      console.log(
        'TUX POS — Loading Hawalk requests from Supabase...'
      );

      await loadHawalkRequestsFromSupabase();
      await loadHawalkOtherRequestsFromSupabase();

      console.log(
        'TUX POS — Hawalk requests loaded:',
        getHawalkRequests()
      );
    })();

    const expensesLoadPromise = (async function () {
      console.log(
        'TUX POS — Loading expenses from Supabase...'
      );

      await loadExpensesFromSupabase();

      console.log(
        'TUX POS — Expenses loaded:',
        expensesList
      );
    })();

    const reportsLoadPromise = (async function () {
      console.log(
        'TUX POS — Loading historical reports from Supabase...'
      );

      await loadReportsFromSupabase();

      console.log(
        'TUX POS — Historical reports loaded.'
      );
    })();

    const kitchenOrdersLoadPromise = shiftLoadPromise.then(
      async function () {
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
      }
    );

    console.log(
      'TUX POS — Loading application data concurrently...'
    );

    const loadResults = await Promise.all([
      menuLoadPromise,
      categoryColorsLoadPromise,
      workersAndSessionLoadPromise,
      shiftLoadPromise,
      stockAndRecipesLoadPromise,
      gamiyaLoadPromise,
      hawalkLoadPromise,
      expensesLoadPromise,
      reportsLoadPromise,
      kitchenOrdersLoadPromise
    ]);
    const menuLoadResult = loadResults[0];

    if (
      Object.prototype.hasOwnProperty.call(
        menuLoadResult,
        'error'
      )
    ) {
      throw menuLoadResult.error;
    }

    console.log(
      'TUX POS — Menu loaded:',
      menuItems
    );

    console.log(
      'TUX POS — Extras loaded:',
      extrasItems
    );

    console.log(
      'TUX POS — Starting category colors realtime...'
    );
    initializeCategoryColorsRealtime();

    console.log(
      'TUX POS — Starting shifts realtime...'
    );
    startShiftsRealtime();

    console.log(
      'TUX POS — Starting stock realtime...'
    );
    startStockRealtime();

    console.log(
      'TUX POS — Starting Gam3ya realtime...'
    );
    startGamiyaRealtime();

    console.log(
      'TUX POS — Starting orders realtime...'
    );
    startOrdersRealtime();

    console.log(
      'TUX POS — Starting Hawalk realtime...'
    );
    startHawalkRealtime();

    console.log(
      'TUX POS — Starting expenses realtime...'
    );
    startExpensesRealtime();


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

    if (typeof window.hideAppStartupLoader === 'function') {
      window.hideAppStartupLoader();
    }


  } catch (error) {

    console.error(
      'TUX POS — Application startup failed:',
      error
    );

    if (typeof window.hideAppStartupLoader === 'function') {
      window.hideAppStartupLoader();
    }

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