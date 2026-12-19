/* =========================================================
   TUX POS — REALTIME UI UPDATES
   ========================================================= */


/* =========================================================
   WORKERS REALTIME UI UPDATE
   ========================================================= */

window.addEventListener(
  'tux-workers-updated',
  function (event) {

    console.log(
      'TUX POS — Workers UI updated from realtime:',
      event.detail
    );

    if (
      typeof renderWorkersView === 'function'
    ) {
      renderWorkersView();
    }

    if (
      typeof updateStaffUI === 'function'
    ) {
      updateStaffUI();
    }

  }
);


/* =========================================================
   ATTENDANCE REALTIME UI UPDATE
   ========================================================= */

window.addEventListener(
  'tux-attendance-updated',
  function () {

    console.log(
      'TUX POS — Attendance UI updated from realtime.'
    );

    if (
      typeof renderWorkersView === 'function'
    ) {
      renderWorkersView();
    }

    if (
      typeof updateStaffUI === 'function'
    ) {
      updateStaffUI();
    }

  }
);


/* =========================================================
   SHIFTS REALTIME UI UPDATE
   ========================================================= */

window.addEventListener(
  'tux-shifts-updated',
  function () {

    console.log(
      'TUX POS — Shifts UI updated from realtime.'
    );

    if (
      typeof updateShiftUI === 'function'
    ) {
      updateShiftUI();
    }

    if (
      typeof renderShiftHistory === 'function'
    ) {
      renderShiftHistory();
    }

    if (
      typeof updateStaffUI === 'function'
    ) {
      updateStaffUI();
    }

  }
);

/* =========================================================
   CUSTOMER VIEW AND AUTOCOMPLETE ORDER UPDATES
   ========================================================= */

window.addEventListener(
  'tux-orders-realtime-updated',
  async function () {

    if (typeof window.markCustomersViewStale === 'function') {
      window.markCustomersViewStale();
    }

    const customersView =
      document.getElementById('customers-view');

    if (
      customersView &&
      customersView.classList.contains('active') &&
      typeof renderCustomersView === 'function'
    ) {
      await renderCustomersView(true);

      if (
        typeof window.refreshCurrentCustomerProfile === 'function'
      ) {
        await window.refreshCurrentCustomerProfile();
      }
    }

    if (
      typeof window.refreshCashierCustomerSuggestions === 'function'
    ) {
      window.refreshCashierCustomerSuggestions();
    }

  }
);


/* =========================================================
   STOCK REALTIME UI UPDATE
   ========================================================= */

window.addEventListener(
  'tux-stock-realtime-updated',
  function () {

    console.log(
      'TUX POS — Stock UI updated from realtime.'
    );

    if (
      typeof renderStockView === 'function'
    ) {
      renderStockView();
    }

    if (
      typeof renderStockSettings === 'function'
    ) {
      renderStockSettings();
    }

    if (
      typeof populateRecipeItemSelect === 'function'
    ) {
      populateRecipeItemSelect();
    }

    if (
      typeof renderHawalkView === 'function'
    ) {

      const hawalkView =
        document.getElementById(
          'hawalk-view'
        );

      if (
        hawalkView &&
        hawalkView.classList.contains(
          'active'
        )
      ) {
        renderHawalkView();
      }

    }

    if (typeof renderHawalkReport === 'function') {
      renderHawalkReport();
    }

  }
);

window.addEventListener(
  'tux-hawalk-other-updated',
  function () {
    if (typeof renderHawalkReport === 'function') {
      renderHawalkReport();
    }
  }
);


/* =========================================================
   HAWALK REALTIME UI UPDATE
   ========================================================= */

window.addEventListener(
  'tux-hawalk-updated',
  function () {

    console.log(
      'TUX POS — Hawalk UI updated from realtime.'
    );

    if (
      typeof renderHawalkView === 'function'
    ) {

      const hawalkView =
        document.getElementById(
          'hawalk-view'
        );

      if (
        hawalkView &&
        hawalkView.classList.contains(
          'active'
        )
      ) {
        renderHawalkView();
      }

    }

  }
);


console.log('TUX POS — Realtime UI module loaded.');