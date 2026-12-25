/* =========================================================
   TUX POS — ADMIN REPORTS
   Admin + Tux Admin can edit Admin Cash / InstaPay
   Worker can only view
   Tux Admin can reset all Admin Reports
   ========================================================= */


/* =========================================================
   STATE
   ========================================================= */

let adminReportFinance = {
  monthKey: '',
  cash: 0,
  instaPay: 0,
  dailyNetSales: 0,
  bank: 0,
  profit: 0
};

let adminReportFinanceChannel = null;
let adminReportFinanceRealtimeStarted = false;
let adminReportFinanceLoading = false;
let adminShiftFinanceByMonth = {};
let adminShiftFinanceByShiftId = {};
let adminShiftFinanceHistory = [];
let adminShiftFinanceLoading = false;
let adminShiftFinanceLoadPromise = null;
let adminShiftFinanceLoaded = false;
let adminShiftFinanceError = '';
let selectedAdminReportShiftId = '';


/* =========================================================
   MONTH KEY
   ========================================================= */

function getAdminReportMonthKey() {

  const now = new Date();

  return (
    now.getFullYear() +
    '-' +
    String(now.getMonth() + 1).padStart(2, '0')
  );

}


/* =========================================================
   ENSURE STATE
   ========================================================= */

function ensureAdminReportFinance() {

  const monthKey = getAdminReportMonthKey();

  if (
    !adminReportFinance ||
    typeof adminReportFinance !== 'object'
  ) {

    adminReportFinance = {
      monthKey: monthKey,
      cash: 0,
      instaPay: 0,
      dailyNetSales: 0,
      bank: 0,
      profit: 0
    };

  }

  if (
    typeof adminReportFinance.monthKey !== 'string' ||
    !adminReportFinance.monthKey
  ) {

    adminReportFinance.monthKey = monthKey;

  }

  if (
    adminReportFinance.monthKey !== monthKey
  ) {

    adminReportFinance = {
      monthKey: monthKey,
      cash: 0,
      instaPay: 0,
      dailyNetSales: 0,
      bank: 0,
      profit: 0
    };

  }

  if (
    typeof adminReportFinance.cash !== 'number'
  ) {

    adminReportFinance.cash =
      Number(
        adminReportFinance.cash || 0
      );

  }

  if (
    typeof adminReportFinance.instaPay !== 'number'
  ) {

    adminReportFinance.instaPay =
      Number(
        adminReportFinance.instaPay || 0
      );

  }

  if (
    typeof adminReportFinance.bank !== 'number'
  ) {

    adminReportFinance.bank =
      Number(
        adminReportFinance.bank || 0
      );

  }

  adminReportFinance.cash =
    Math.max(
      0,
      Number(
        adminReportFinance.cash
      ) || 0
    );

  adminReportFinance.instaPay =
    Math.max(
      0,
      Number(
        adminReportFinance.instaPay
      ) || 0
    );

  adminReportFinance.bank =
    Math.max(
      0,
      Number(
        adminReportFinance.bank
      ) || 0
    );


  /* ---------------------------------------------------------
     AUTOMATIC DAILY NET SALES
     --------------------------------------------------------- */

  adminReportFinance.dailyNetSales =
    adminReportFinance.cash +
    adminReportFinance.instaPay;


  /* ---------------------------------------------------------
     AUTOMATIC PROFIT
     --------------------------------------------------------- */

  let overallExpenses = 0;

  try {

    ensureMonthlyFinance();

    overallExpenses =
      Number(
        monthlyFinance &&
        monthlyFinance.overallExpenses
          ? monthlyFinance.overallExpenses
          : 0
      );

  } catch (error) {

    overallExpenses = 0;

  }

  adminReportFinance.profit =
    adminReportFinance.bank -
    overallExpenses;

}


/* =========================================================
   CHECK ADMIN REPORT EDIT PERMISSION
   ADMIN + TUX ADMIN CAN EDIT CASH / INSTAPAY
   WORKER CANNOT EDIT
   ========================================================= */

function canEditAdminReports() {

  try {

    if (
      typeof getActiveRole !== 'function'
    ) {

      return false;

    }

    const role =
      String(
        getActiveRole() || ''
      )
        .toLowerCase()
        .trim();

    return (
      role === 'admin' ||
      role === 'tuxadmin' ||
      role === 'tux_admin' ||
      role === 'tux-admin'
    );

  } catch (error) {

    console.error(
      'canEditAdminReports error:',
      error
    );

    return false;

  }

}

function getAdminReportShiftFinance(shiftId) {
  const key = String(shiftId || '');
  const saved = adminShiftFinanceByShiftId[key];

  if (saved) {
    return {
      cash: Math.max(0, Number(saved.cash) || 0),
      instaPay: Math.max(0, Number(saved.instaPay) || 0)
    };
  }

  return {
    cash: 0,
    instaPay: 0
  };
}

function getAdminReportShiftMonthKey(shift) {
  const businessDate = String(
    shift &&
    (
      shift.businessDate ||
      shift.business_date ||
      shift.shiftDate ||
      ''
    )
  );

  if (/^\d{4}-\d{2}-\d{2}$/.test(businessDate)) {
    return businessDate.slice(0, 7);
  }

  if (/^\d{4}-\d{2}/.test(businessDate)) {
    return businessDate.slice(0, 7);
  }

  return getAdminReportMonthKey();
}

function renderAdminReportShiftSelector() {
  const wrapper = document.getElementById(
    'adminReportShiftSelectorWrap'
  );
  const select = document.getElementById(
    'adminReportShiftSelect'
  );

  if (!wrapper || !select) {
    return;
  }

  const canEdit = canEditAdminReports();
  wrapper.style.display = canEdit ? 'inline-flex' : 'none';

  if (!canEdit) {
    return;
  }

  const shifts = getAdminReportCashShifts();
  const previousSelection =
    selectedAdminReportShiftId || select.value;

  select.replaceChildren();

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = shifts.length
    ? 'Choose a shift'
    : 'No shifts available';
  select.appendChild(placeholder);

  shifts.forEach(function (shift) {
    const option = document.createElement('option');
    option.value = shift.id;
    option.textContent = shift.label;
    select.appendChild(option);
  });

  const previousExists = shifts.some(function (shift) {
    return shift.id === previousSelection;
  });

  if (previousExists) {
    select.value = previousSelection;
  } else if (shifts.length) {
    select.value = shifts[0].id;
  }

  selectedAdminReportShiftId = select.value;
}

function selectAdminReportShift() {
  const select = document.getElementById(
    'adminReportShiftSelect'
  );

  selectedAdminReportShiftId =
    select ? select.value : '';

  renderAdminReports();

  const editPanel = document.getElementById(
    'adminReportEditPanel'
  );

  if (editPanel && editPanel.style.display !== 'none') {
    const shiftFinance =
      getAdminReportShiftFinance(selectedAdminReportShiftId);

    const cashInput = document.getElementById(
      'adminReportCashInput'
    );
    const instaPayInput = document.getElementById(
      'adminReportInstaPayInput'
    );

    if (cashInput) {
      cashInput.value = shiftFinance.cash.toFixed(2);
    }

    if (instaPayInput) {
      instaPayInput.value = shiftFinance.instaPay.toFixed(2);
    }
  }
}

function renderAdminReportShiftHistory() {
  const panel = document.getElementById(
    'adminReportShiftHistoryPanel'
  );
  const tbody = document.getElementById(
    'adminReportShiftHistoryBody'
  );

  if (!panel || !tbody) {
    return;
  }

  const canView = canEditAdminReports();
  panel.style.display = canView ? 'block' : 'none';

  if (!canView) {
    return;
  }

  tbody.replaceChildren();

  function addMessage(message) {
    const row = tbody.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
    cell.textContent = message;
  }

  if (adminShiftFinanceLoading) {
    addMessage('Loading shift history...');
    return;
  }

  if (adminShiftFinanceError) {
    addMessage(
      'Could not load shift history: ' +
      adminShiftFinanceError
    );
    return;
  }

  const availableShifts = getAdminReportCashShifts();

  if (!availableShifts.length) {
    addMessage('No shifts available.');
    return;
  }

  const entries = adminShiftFinanceHistory
    .filter(function (entry) {
      return (
        !selectedAdminReportShiftId ||
        String(entry.shiftId) === selectedAdminReportShiftId
      );
    })
    .sort(function (left, right) {
      return new Date(right.updatedAt).getTime() -
        new Date(left.updatedAt).getTime();
    });

  if (!entries.length) {
    addMessage('No Admin Cash / InstaPay edits for this shift yet.');
    return;
  }

  const shiftsById = new Map(
    availableShifts.map(function (shift) {
      return [shift.id, shift.label];
    })
  );

  entries.forEach(function (entry) {
    const row = tbody.insertRow();

    row.insertCell().textContent =
      formatAdminShiftCashDate(entry.updatedAt);
    row.insertCell().textContent =
      shiftsById.get(String(entry.shiftId)) ||
      entry.shiftLabel ||
      ('Shift ' + (entry.shiftNumber || '?'));
    row.insertCell().textContent =
      formatAdminReportShiftAmount(entry.cash);
    row.insertCell().textContent =
      formatAdminReportShiftAmount(entry.instaPay);
    row.insertCell().textContent =
      entry.updatedBy || 'Admin';
  });
}

function dedupeAdminShiftFinanceHistory(entries, shiftId) {
  const seen = new Set();

  return entries.filter(function (entry) {
    if (!entry || typeof entry !== 'object') {
      return false;
    }

    const updatedAt = String(entry.updatedAt || '');

    if (!updatedAt) {
      return true;
    }

    const key = JSON.stringify([
      String(entry.shiftId || shiftId || ''),
      updatedAt,
      Number(entry.cash) || 0,
      Number(entry.instaPay) || 0,
      String(entry.updatedBy || '')
    ]);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function loadAdminReportShiftFinances() {
  if (adminShiftFinanceLoadPromise) {
    return adminShiftFinanceLoadPromise;
  }

  if (adminShiftFinanceLoaded && !adminShiftFinanceError) {
    return Promise.resolve();
  }

  adminShiftFinanceLoading = true;
  adminShiftFinanceError = '';
  renderAdminReportShiftHistory();

  adminShiftFinanceLoadPromise = (async function () {
    try {
      const { data, error } = await supabaseClient
        .from('report_finance')
        .select('month_key, admin_shift_finances');

      if (error) {
        throw error;
      }

      adminShiftFinanceByMonth = {};
      adminShiftFinanceByShiftId = {};
      adminShiftFinanceHistory = [];

      (data || []).forEach(function (row) {
        const monthMap =
          row.admin_shift_finances &&
          typeof row.admin_shift_finances === 'object' &&
          !Array.isArray(row.admin_shift_finances)
            ? row.admin_shift_finances
            : {};

        adminShiftFinanceByMonth[row.month_key] = monthMap;

        Object.keys(monthMap).forEach(function (shiftId) {
          const shiftFinance = monthMap[shiftId];

          if (!shiftFinance || typeof shiftFinance !== 'object') {
            return;
          }

          adminShiftFinanceByShiftId[shiftId] = shiftFinance;

          const history = Array.isArray(shiftFinance.history)
            ? shiftFinance.history
            : [];

          history.forEach(function (entry) {
            adminShiftFinanceHistory.push({
              ...entry,
              shiftId: shiftId,
              shiftNumber:
                shiftFinance.shiftNumber ||
                entry.shiftNumber ||
                '?',
              shiftDate:
                shiftFinance.shiftDate ||
                entry.shiftDate ||
                '',
              shiftLabel:
                shiftFinance.shiftLabel ||
                entry.shiftLabel ||
                ''
            });
          });
        });
      });

      adminShiftFinanceHistory =
        dedupeAdminShiftFinanceHistory(adminShiftFinanceHistory);

      adminShiftFinanceLoaded = true;
    } catch (error) {
      console.error(
        'Could not load shift-specific Admin Reports:',
        error
      );
      adminShiftFinanceError =
        error.message || 'Unknown database error.';
      adminShiftFinanceLoaded = true;
    } finally {
      adminShiftFinanceLoading = false;
      adminShiftFinanceLoadPromise = null;
      renderAdminReports();
    }
  })();

  return adminShiftFinanceLoadPromise;
}

async function saveAdminReportShiftFinance(
  shift,
  cash,
  instaPay
) {
  const shiftId = String(shift.id);
  const monthKey = getAdminReportShiftMonthKey(shift);
  const currentFinance = getAdminReportShiftFinance(shiftId);
  const hasHistory = adminShiftFinanceHistory.some(function (entry) {
    return String(entry.shiftId) === shiftId;
  });

  if (
    hasHistory &&
    cash === currentFinance.cash &&
    instaPay === currentFinance.instaPay
  ) {
    return false;
  }

  const updatedAt = new Date().toISOString();
  const actorName = getAdminShiftCashActorName();
  const historyEntry = {
    cash: cash,
    instaPay: instaPay,
    updatedBy: actorName,
    updatedAt: updatedAt,
    shiftNumber: shift.shiftNumber,
    shiftDate: shift.shiftDate,
    shiftLabel: shift.label
  };

  if (shift.status === 'Closed') {
    const { data, error } = await supabaseClient.rpc(
      'update_closed_shift_admin_finance',
      {
        p_shift_id: shiftId,
        p_cash: cash,
        p_instapay: instaPay,
        p_updated_by: actorName
      }
    );

    if (error) {
      throw error;
    }

    if (!data || data.success !== true) {
      throw new Error(
        data && data.message
          ? data.message
          : 'The closed shift finance update was not confirmed.'
      );
    }

    const savedShiftFinance = data.shift_finance;
    const savedMonthMap = data.admin_shift_finances;

    if (
      !savedShiftFinance ||
      !savedMonthMap ||
      !data.snapshot ||
      !data.finance
    ) {
      throw new Error(
        'The closed shift update did not return its saved finance data.'
      );
    }

    adminShiftFinanceByMonth[monthKey] = savedMonthMap;
    adminShiftFinanceByShiftId[shiftId] = savedShiftFinance;
    adminShiftFinanceHistory = dedupeAdminShiftFinanceHistory(
      adminShiftFinanceHistory
        .filter(function (entry) {
          return String(entry.shiftId) !== shiftId;
        })
        .concat(
          (Array.isArray(savedShiftFinance.history)
            ? savedShiftFinance.history
            : []
          ).map(function (entry) {
            return {
              ...entry,
              shiftId: shiftId,
              shiftNumber:
                savedShiftFinance.shiftNumber ||
                entry.shiftNumber ||
                '?',
              shiftDate:
                savedShiftFinance.shiftDate ||
                entry.shiftDate ||
                '',
              shiftLabel:
                savedShiftFinance.shiftLabel ||
                entry.shiftLabel ||
                ''
            };
          })
        )
    );

    if (
      monthKey === getAdminReportMonthKey() &&
      data.finance
    ) {
      adminReportFinance.cash =
        Number(data.finance.admin_cash || 0);
      adminReportFinance.instaPay =
        Number(data.finance.admin_instapay || 0);
      adminReportFinance.dailyNetSales =
        Number(data.finance.admin_daily_net_sales || 0);
      adminReportFinance.bank =
        Number(data.finance.admin_bank || 0);
      adminReportFinance.profit =
        Number(data.finance.admin_profit || 0);
    }

    const historyIndex = Array.isArray(shiftHistory)
      ? shiftHistory.findIndex(function (item) {
          return String(
            item.supabaseId ||
            item.shift_id ||
            item.shiftId ||
            item.id ||
            ''
          ) === shiftId;
        })
      : -1;

    if (historyIndex >= 0) {
      shiftHistory[historyIndex] = {
        ...shiftHistory[historyIndex],
        ...data.snapshot,
        supabaseId: shiftId
      };
      localStorage.setItem(
        'tuxShiftHistory',
        JSON.stringify(shiftHistory)
      );

      if (typeof renderShiftHistory === 'function') {
        renderShiftHistory();
      }

      if (typeof showShiftHistory === 'function') {
        showShiftHistory(shiftId);
      }
    }

    return;
  }

  const monthMap = {
    ...(adminShiftFinanceByMonth[monthKey] || {})
  };
  const previous = monthMap[shiftId] || {
    cash: 0,
    instaPay: 0,
    history: []
  };

  monthMap[shiftId] = {
    shiftId: shiftId,
    shiftNumber: shift.shiftNumber,
    shiftDate: shift.shiftDate,
    shiftLabel: shift.label,
    cash: cash,
    instaPay: instaPay,
    history: dedupeAdminShiftFinanceHistory(
      Array.isArray(previous.history) ? previous.history : [],
      shiftId
    ).concat(historyEntry)
  };

  const monthRow = await supabaseClient
    .from('report_finance')
    .select(
      'month_key, admin_cash, admin_instapay, admin_daily_net_sales, admin_bank, admin_profit'
    )
    .eq('month_key', monthKey)
    .maybeSingle();

  if (monthRow.error) {
    throw monthRow.error;
  }

  let saveResult;

  if (monthRow.data) {
    saveResult = await supabaseClient
      .from('report_finance')
      .update({
        admin_shift_finances: monthMap,
        updated_at: updatedAt
      })
      .eq('month_key', monthKey);
  } else {
    saveResult = await supabaseClient
      .from('report_finance')
      .insert({
        month_key: monthKey,
        admin_cash: 0,
        admin_instapay: 0,
        admin_daily_net_sales: 0,
        admin_bank: 0,
        admin_profit: 0,
        admin_shift_finances: monthMap,
        updated_at: updatedAt
      });
  }

  if (saveResult.error) {
    throw saveResult.error;
  }

  adminShiftFinanceByMonth[monthKey] = monthMap;
  adminShiftFinanceByShiftId[shiftId] = monthMap[shiftId];
  adminShiftFinanceHistory =
    dedupeAdminShiftFinanceHistory(
      adminShiftFinanceHistory.concat({
        ...historyEntry,
        shiftId: shiftId
      })
    );
}

function getAdminReportCashShifts() {
  const shifts = [];
  const seenShiftIds = new Set();

  function addShift(shift, status) {
    if (!shift) {
      return;
    }

    const shiftId = String(
      shift.supabaseId ||
      shift.supabase_id ||
      shift.shiftId ||
      shift.id ||
      ''
    );

    if (!shiftId || seenShiftIds.has(shiftId)) {
      return;
    }

    seenShiftIds.add(shiftId);

    const shiftNumber =
      shift.shiftNumber ??
      shift.shift_number ??
      '?';

    const shiftDate =
      shift.businessDate ||
      shift.business_date ||
      shift.startDate ||
      shift.start_date ||
      shift.startTime ||
      shift.start_time ||
      '';

    shifts.push({
      id: shiftId,
      shiftNumber: shiftNumber,
      shiftDate: shiftDate,
      status: status,
      label:
        'Shift ' + shiftNumber +
        (shiftDate ? ' — ' + shiftDate : '') +
        ' (' + status + ')'
    });
  }

  if (
    currentShift &&
    currentShift.active === true
  ) {
    addShift(currentShift, 'Active');
  }

  (Array.isArray(shiftHistory) ? shiftHistory : [])
    .forEach(function (shift) {
      if (
        shift &&
        shift.active !== true &&
        String(shift.status || '').toLowerCase() !== 'open'
      ) {
        addShift(shift, 'Closed');
      }
    });

  return shifts;
}

function formatAdminReportShiftAmount(value) {
  const amount = Number(value);
  return (Number.isFinite(amount) ? amount : 0).toFixed(2) + ' LE';
}

function formatAdminShiftCashDate(value) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleString();
}

function getAdminShiftCashActorName() {
  if (tuxAdminActive === true) {
    return 'TUX Admin';
  }

  const admin = Array.isArray(workersList)
    ? workersList.find(function (worker) {
        return String(worker.id) === String(activeAdminId);
      })
    : null;

  return admin
    ? admin.name || admin.display_name || 'Admin'
    : 'Admin';
}

/* =========================================================
   CHECK TUX ADMIN RESET PERMISSION
   ONLY TUX ADMIN CAN RESET
   ========================================================= */

function canResetAdminReports() {

  try {

    if (
      typeof getActiveRole !== 'function'
    ) {

      return false;

    }

    const role =
      String(
        getActiveRole() || ''
      )
        .toLowerCase()
        .trim();

    return (
      role === 'tuxadmin' ||
      role === 'tux_admin' ||
      role === 'tux-admin'
    );

  } catch (error) {

    console.error(
      'canResetAdminReports error:',
      error
    );

    return false;

  }

}


/* =========================================================
   LOAD FROM SUPABASE
   ========================================================= */

async function loadAdminReportFinanceFromSupabase() {

  if (
    adminReportFinanceLoading
  ) {

    return;

  }

  adminReportFinanceLoading = true;

  try {

    ensureAdminReportFinance();

    const monthKey =
      getAdminReportMonthKey();


    const { data, error } =
      await supabaseClient
        .from('report_finance')
        .select(
          'month_key, admin_cash, admin_instapay, admin_daily_net_sales, admin_bank, admin_profit'
        )
        .eq(
          'month_key',
          monthKey
        )
        .maybeSingle();


    if (error) {

      console.error(
        'Failed to load Admin Reports:',
        error
      );

      return;

    }


    if (data) {

      adminReportFinance = {

        monthKey:
          monthKey,

        cash:
          Math.max(
            0,
            Number(
              data.admin_cash || 0
            )
          ),

        instaPay:
          Math.max(
            0,
            Number(
              data.admin_instapay || 0
            )
          ),

        dailyNetSales:
          0,

        bank:
          Math.max(
            0,
            Number(
              data.admin_bank || 0
            )
          ),

        profit:
          0

      };

    } else {

      adminReportFinance = {

        monthKey:
          monthKey,

        cash:
          0,

        instaPay:
          0,

        dailyNetSales:
          0,

        bank:
          0,

        profit:
          0

      };

    }


    ensureAdminReportFinance();

    renderAdminReports();

  } catch (error) {

    console.error(
      'loadAdminReportFinanceFromSupabase error:',
      error
    );

  } finally {

    adminReportFinanceLoading =
      false;

  }

}

async function refreshAdminFinanceAfterShiftDeletion() {
  await loadAdminReportFinanceFromSupabase();

  adminShiftFinanceLoaded = false;
  adminShiftFinanceError = '';
  await loadAdminReportShiftFinances();

  renderAdminReports();
}


/* =========================================================
   SAVE TO SUPABASE
   ========================================================= */

async function saveAdminReportFinanceToSupabase() {
  ensureAdminReportFinance();

  const monthKey =
    getAdminReportMonthKey();

  const payload = {
    month_key: monthKey,

    admin_cash:
      Number(adminReportFinance.cash || 0),

    admin_instapay:
      Number(adminReportFinance.instaPay || 0),

    admin_daily_net_sales:
      Number(adminReportFinance.dailyNetSales || 0),

    admin_bank:
      Number(adminReportFinance.bank || 0),

    admin_profit:
      Number(adminReportFinance.profit || 0),

    updated_at:
      new Date().toISOString()
  };

  const { error } = await supabaseClient
    .from('report_finance')
    .upsert(
      payload,
      {
        onConflict: 'month_key'
      }
    );

  if (error) {
    console.error(
      'Failed to save Admin Reports:',
      error
    );

    throw error;
  }
}

/* =========================================================
   REALTIME
   ========================================================= */

function startAdminReportFinanceRealtime() {

  if (
    adminReportFinanceRealtimeStarted &&
    adminReportFinanceChannel
  ) {

    return;

  }


  if (
    typeof supabaseClient === 'undefined' ||
    !supabaseClient
  ) {

    return;

  }


  adminReportFinanceRealtimeStarted =
    true;


  adminReportFinanceChannel =
    supabaseClient
      .channel(
        'tux-admin-report-finance-realtime'
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'report_finance'
        },
        async function () {

          await loadAdminReportFinanceFromSupabase();

        }
      )
      .subscribe(
        function (status) {

          console.log(
            'Admin Reports realtime:',
            status
          );

        }
      );

}


/* =========================================================
   FORMAT MONEY
   ========================================================= */

function formatAdminReportMoney(value) {

  const number =
    Number(
      value || 0
    );

  return (
    number.toFixed(2) +
    ' LE'
  );

}


/* =========================================================
   RENDER ADMIN REPORTS
   ========================================================= */

function renderAdminReports() {

  ensureAdminReportFinance();
  renderAdminReportShiftSelector();

  const selectedShiftFinance =
    canEditAdminReports() && selectedAdminReportShiftId
      ? getAdminReportShiftFinance(selectedAdminReportShiftId)
      : adminReportFinance;


  /* ---------------------------------------------------------
     ADMIN CASH
     --------------------------------------------------------- */

  const cashElement =
    document.getElementById(
      'adminReportCash'
    );

  if (cashElement) {

    cashElement.textContent =
      formatAdminReportMoney(
        selectedShiftFinance.cash
      );

  }


  /* ---------------------------------------------------------
     ADMIN INSTAPAY
     --------------------------------------------------------- */

  const instaElement =
    document.getElementById(
      'adminReportInstaPay'
    );

  if (instaElement) {

    instaElement.textContent =
      formatAdminReportMoney(
        selectedShiftFinance.instaPay
      );

  }


  /* ---------------------------------------------------------
     ADMIN DAILY NET SALES
     --------------------------------------------------------- */

  const dailyNetElement =
    document.getElementById(
      'adminReportDailyNetSales'
    );

  if (dailyNetElement) {

    dailyNetElement.textContent =
      formatAdminReportMoney(
        selectedShiftFinance.cash +
        selectedShiftFinance.instaPay
      );

  }


  /* ---------------------------------------------------------
     ADMIN BANK
     --------------------------------------------------------- */

  const bankElement =
    document.getElementById(
      'adminReportBank'
    );

  if (bankElement) {

    bankElement.textContent =
      formatAdminReportMoney(
        adminReportFinance.bank
      );

  }


  /* ---------------------------------------------------------
     ADMIN PROFIT
     --------------------------------------------------------- */

  const profitElement =
    document.getElementById(
      'adminReportProfit'
    );

  if (profitElement) {

    profitElement.textContent =
      formatAdminReportMoney(
        adminReportFinance.profit
      );

  }


  /* =========================================================
     EDIT BUTTON
     ========================================================= */

  const editButton =
    document.getElementById(
      'adminReportEditBtn'
    );


  if (editButton) {

    if (
      canEditAdminReports()
    ) {

      editButton.style.display =
        'inline-block';

    } else {

      editButton.style.display =
        'none';

    }

  }


  /* =========================================================
     RESET BUTTON
     ONLY TUX ADMIN
     ========================================================= */

  const resetButton =
    document.getElementById(
      'adminReportResetBtn'
    );


  if (resetButton) {

    if (
      canResetAdminReports()
    ) {

      resetButton.style.display =
        'inline-block';

    } else {

      resetButton.style.display =
        'none';

    }

  }


  /* =========================================================
     EDIT INPUTS
     ========================================================= */

  const cashInput =
    document.getElementById(
      'adminReportCashInput'
    );

  const instaInput =
    document.getElementById(
      'adminReportInstaPayInput'
    );


  const canEdit =
    canEditAdminReports();


  if (cashInput) {

    cashInput.disabled =
      !canEdit;

  }


  if (instaInput) {

    instaInput.disabled =
      !canEdit;

  }

  renderAdminReportShiftHistory();

  if (
    canEditAdminReports() &&
    !adminShiftFinanceLoading &&
    !adminShiftFinanceLoaded
  ) {
    loadAdminReportShiftFinances();
  }

}


/* =========================================================
   OPEN ADMIN EDIT PANEL
   ========================================================= */

async function openAdminReportEditPanel() {

  if (
    !canEditAdminReports()
  ) {

    alert(
      'Only Admin or Tux Admin can edit Admin Reports.'
    );

    return;

  }

  const requestedShiftId = selectedAdminReportShiftId;

  await loadAdminReportShiftFinances();

  if (adminShiftFinanceError) {
    showToast(
      'Could not load this shift: ' + adminShiftFinanceError,
      'error'
    );
    return;
  }

  if (requestedShiftId !== selectedAdminReportShiftId) {
    return;
  }

  const shift = getAdminReportCashShifts().find(
    function (item) {
      return item.id === requestedShiftId;
    }
  );

  if (!shift) {
    showToast('Choose a shift first.', 'error');
    return;
  }

  ensureAdminReportFinance();
  const shiftFinance =
    getAdminReportShiftFinance(shift.id);


  const panel =
    document.getElementById(
      'adminReportEditPanel'
    );

  const cashInput =
    document.getElementById(
      'adminReportCashInput'
    );

  const instaInput =
    document.getElementById(
      'adminReportInstaPayInput'
    );


  if (!panel) {

    console.error(
      'adminReportEditPanel was not found.'
    );

    return;

  }


  if (cashInput) {

    cashInput.value = shiftFinance.cash.toFixed(2);

  }


  if (instaInput) {

    instaInput.value = shiftFinance.instaPay.toFixed(2);

  }


  panel.style.display =
    'block';


  if (cashInput) {

    setTimeout(
      function () {

        cashInput.focus();

        cashInput.select();

      },
      50
    );

  }

}


/* =========================================================
   CLOSE EDIT PANEL
   ========================================================= */

function closeAdminReportEditPanel() {

  const panel =
    document.getElementById(
      'adminReportEditPanel'
    );

  if (panel) {

    panel.style.display =
      'none';

  }

}


/* =========================================================
   SAVE EDIT PANEL
   ========================================================= */

async function saveAdminReportEditPanel() {

  if (
    !canEditAdminReports()
  ) {

    alert(
      'Only Admin or Tux Admin can edit Admin Reports.'
    );

    return;

  }

  await loadAdminReportShiftFinances();

  if (adminShiftFinanceError) {
    showToast(
      'Could not load shift history: ' + adminShiftFinanceError,
      'error'
    );
    return;
  }

  const cashInput =
    document.getElementById(
      'adminReportCashInput'
    );

  const instaInput =
    document.getElementById(
      'adminReportInstaPayInput'
    );


  if (
    !cashInput ||
    !instaInput
  ) {

    alert(
      'Admin edit fields were not found.'
    );

    return;

  }


  const cash =
    Number(
      cashInput.value
    );

  const instaPay =
    Number(
      instaInput.value
    );


  if (
    !Number.isFinite(cash) ||
    cash < 0
  ) {

    alert(
      'Admin Cash must be a valid number greater than or equal to 0.'
    );

    cashInput.focus();

    return;

  }


  if (
    !Number.isFinite(instaPay) ||
    instaPay < 0
  ) {

    alert(
      'Admin InstaPay must be a valid number greater than or equal to 0.'
    );

    instaInput.focus();

    return;

  }


  const shift = getAdminReportCashShifts().find(
    function (item) {
      return item.id === selectedAdminReportShiftId;
    }
  );

  if (!shift) {
    showToast('Choose a shift first.', 'error');
    return;
  }


  const saveButton =
    document.querySelector(
      '#adminReportEditPanel button[onclick="saveAdminReportEditPanel()"]'
    );


  if (saveButton) {

    saveButton.disabled =
      true;

    saveButton.textContent =
      'Saving...';

  }


  try {

    const saved = await saveAdminReportShiftFinance(
      shift,
      cash,
      instaPay
    );

    if (saved === false) {
      showToast(
        'No changes to save; duplicate history was not added.',
        'success'
      );
      return;
    }

    renderAdminReports();

    closeAdminReportEditPanel();
    showToast(
      shift.status === 'Closed'
        ? 'Shift ' + shift.shiftNumber +
          ' updated. Admin Bank, Profit, and the saved print were adjusted.'
        : 'Admin Cash and InstaPay saved for Shift ' +
          shift.shiftNumber + '.',
      'success'
    );

  } catch (error) {

    console.error(
      'saveAdminReportEditPanel error:',
      error
    );

    showToast(
      'Could not save this shift: ' +
      (error.message || 'Unknown database error.'),
      'error'
    );

  } finally {

    if (saveButton) {

      saveButton.disabled =
        false;

      saveButton.textContent =
        '💾 Save';

    }

  }

}


/* =========================================================
   RESET ADMIN REPORTS
   TUX ADMIN ONLY
   ========================================================= */

async function resetAdminReports() {

  if (
    !canResetAdminReports()
  ) {

    alert(
      'Only Tux Admin can reset Admin Reports.'
    );

    return;

  }

const confirmed = await tuxConfirm(
  '⚠️ RESET ADMIN REPORTS\n\n' +
  'This will reset ALL Admin Reports for the current month:\n\n' +
  '• Admin Cash → 0\n' +
  '• Admin InstaPay → 0\n' +
  '• Admin Daily Net Sales → 0\n' +
  '• Admin Bank → 0\n' +
  '• Admin Profit → 0\n\n' +
  'This action cannot be undone.\n\n' +
  'Are you sure you want to continue?'
);


  if (!confirmed) {

    return;

  }


  const resetButton =
    document.getElementById(
      'adminReportResetBtn'
    );


  if (resetButton) {

    resetButton.disabled =
      true;

    resetButton.textContent =
      'Resetting...';

  }


  try {

    ensureAdminReportFinance();
    await loadAdminReportShiftFinances();


    /* ---------------------------------------------------------
       RESET ALL ADMIN VALUES
       --------------------------------------------------------- */

    adminReportFinance.cash =
      0;

    adminReportFinance.instaPay =
      0;

    adminReportFinance.dailyNetSales =
      0;

    adminReportFinance.bank =
      0;

    adminReportFinance.profit =
      0;


    /* ---------------------------------------------------------
       SAVE RESET TO SUPABASE
       --------------------------------------------------------- */

    await saveAdminReportFinanceToSupabase();

    const monthKey = getAdminReportMonthKey();
    const monthMap = {
      ...(adminShiftFinanceByMonth[monthKey] || {})
    };
    const resetAt = new Date().toISOString();
    const resetBy = getAdminShiftCashActorName();
    const resetHistoryEntries = [];

    Object.keys(monthMap).forEach(function (shiftId) {
      const shiftFinance = monthMap[shiftId];

      if (!shiftFinance || typeof shiftFinance !== 'object') {
        return;
      }

      const history = Array.isArray(shiftFinance.history)
        ? shiftFinance.history
        : [];

      const resetEntry = {
        cash: 0,
        instaPay: 0,
        updatedBy: resetBy,
        updatedAt: resetAt,
        shiftNumber: shiftFinance.shiftNumber,
        shiftDate: shiftFinance.shiftDate,
        shiftLabel: shiftFinance.shiftLabel
      };

      monthMap[shiftId] = {
        ...shiftFinance,
        cash: 0,
        instaPay: 0,
        appliedCash: 0,
        appliedInstaPay: 0,
        history: history.concat(resetEntry)
      };

      resetHistoryEntries.push({
        ...resetEntry,
        shiftId: shiftId
      });
    });

    (Array.isArray(shiftHistory) ? shiftHistory : [])
      .forEach(function (shift) {
        const shiftId = String(
          shift.supabaseId ||
          shift.supabase_id ||
          shift.shift_id ||
          shift.shiftId ||
          shift.id ||
          ''
        );

        if (
          !shiftId ||
          monthMap[shiftId] ||
          getAdminReportShiftMonthKey(shift) !== monthKey
        ) {
          return;
        }

        monthMap[shiftId] = {
          shiftId: shiftId,
          shiftNumber:
            shift.shiftNumber ||
            shift.shift_number ||
            '?',
          shiftDate:
            shift.businessDate ||
            shift.business_date ||
            shift.startDate ||
            shift.start_date ||
            '',
          shiftLabel:
            'Shift ' +
            (shift.shiftNumber || shift.shift_number || '?') +
            ' (Closed)',
          cash: 0,
          instaPay: 0,
          appliedCash: 0,
          appliedInstaPay: 0,
          history: []
        };
      });

    const { error: shiftFinanceResetError } =
      await supabaseClient
        .from('report_finance')
        .update({
          admin_shift_finances: monthMap,
          updated_at: resetAt
        })
        .eq('month_key', monthKey);

    if (shiftFinanceResetError) {
      throw shiftFinanceResetError;
    }

    adminShiftFinanceByMonth[monthKey] = monthMap;
    adminShiftFinanceHistory =
      adminShiftFinanceHistory.concat(resetHistoryEntries);
    Object.keys(monthMap).forEach(function (shiftId) {
      adminShiftFinanceByShiftId[shiftId] = monthMap[shiftId];
    });


    /* ---------------------------------------------------------
       REFRESH UI
       --------------------------------------------------------- */

    ensureAdminReportFinance();

    renderAdminReports();

    closeAdminReportEditPanel();


    alert(
      'Admin Reports were reset successfully.'
    );

  } catch (error) {

    console.error(
      'resetAdminReports error:',
      error
    );

    alert(
      'Failed to reset Admin Reports. Please try again.'
    );

  } finally {

    if (resetButton) {

      resetButton.disabled =
        false;

      resetButton.textContent =
        '♻ Reset Admin Reports';

    }

  }

}


/* =========================================================
   END SHIFT
   ADMIN BANK ACCUMULATION
   ========================================================= */


/* =========================================================
   TUX POS — UPDATE ADMIN REPORTS AT END SHIFT
   ========================================================= */

async function updateAdminReportsAtEndShift(options = {}) {

  try {

    /* =======================================================
       1. GET CLOSED SHIFT DETAILS
       ======================================================= */

    const shiftId = String(
      options.shiftId ||
      currentShift?.supabaseId ||
      currentShift?.id ||
      ''
    ).trim();

    const businessDate = String(
      options.businessDate ||
      currentShift?.businessDate ||
      currentShift?.business_date ||
      ''
    ).trim();

    if (!shiftId) {
      throw new Error(
        'Cannot update Admin Reports: shift ID is missing.'
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(businessDate)) {
      throw new Error(
        'Cannot update Admin Reports: business date is invalid.'
      );
    }

    const [year, month, day] = businessDate
      .split('-')
      .map(Number);

    const parsedDate = new Date(
      Date.UTC(year, month - 1, day)
    );

    if (
      parsedDate.getUTCFullYear() !== year ||
      parsedDate.getUTCMonth() !== month - 1 ||
      parsedDate.getUTCDate() !== day
    ) {
      throw new Error(
        'Cannot update Admin Reports: business date is invalid.'
      );
    }

    const monthKey =
      `${year}-${String(month).padStart(2, '0')}`;


    /* =======================================================
       2. ENSURE FINANCE OBJECTS EXIST
       ======================================================= */

    ensureAdminReportFinance();
    ensureMonthlyFinance();


    /* =======================================================
       3. APPLY DATABASE TRANSACTION

       The database reads the amounts from the saved
       shift snapshot. No financial amounts are sent here.
       ======================================================= */

    const {
      data,
      error
    } = await supabaseClient.rpc(
      'apply_shift_admin_reports_once',
      {
        p_shift_id: shiftId
      }
    );

    if (error) {

      console.error(
        'TUX POS — Admin Reports RPC failed:',
        error
      );

      throw error;

    }

    if (!data || data.success !== true) {

      throw new Error(
        data?.message ||
        'Admin Reports transaction returned an unexpected result.'
      );

    }


    /* =======================================================
       4. RELOAD SAVED FINANCE ROW
       ======================================================= */

    const {
      data: financeRow,
      error: financeLoadError
    } = await supabaseClient
      .from('report_finance')
      .select(`
        admin_cash,
        admin_instapay,
        admin_daily_net_sales,
        admin_bank,
        admin_profit
      `)
      .eq('month_key', monthKey)
      .maybeSingle();

    if (financeLoadError) {

      console.error(
        'TUX POS — Admin Reports finance reload failed:',
        financeLoadError
      );

      throw financeLoadError;

    }

    if (!financeRow) {

      throw new Error(
        `Admin Reports finance row for ${monthKey} was not found.`
      );

    }


    /* =======================================================
       5. SYNCHRONIZE LOCAL VALUES
       ======================================================= */

    adminReportFinance.cash =
      Number(financeRow.admin_cash || 0);

    adminReportFinance.instaPay =
      Number(financeRow.admin_instapay || 0);

    adminReportFinance.dailyNetSales =
      Number(financeRow.admin_daily_net_sales || 0);

    adminReportFinance.bank =
      Number(financeRow.admin_bank || 0);

    adminReportFinance.profit =
      Number(financeRow.admin_profit || 0);


    /* =======================================================
       6. REFRESH UI
       ======================================================= */

    if (typeof renderAdminReports === 'function') {
      renderAdminReports();
    }

    if (typeof renderSalesReport === 'function') {
      renderSalesReport();
    }


    console.log(
      'TUX POS — Admin Reports processed:',
      {
        shiftId,
        monthKey,
        alreadyProcessed:
          data.already_processed === true,
        bank: adminReportFinance.bank,
        profit: adminReportFinance.profit
      }
    );

    return true;


  } catch (error) {

    console.error(
      'TUX POS — Admin Reports processing failed:',
      error
    );

    return false;

  }

}






/* =========================================================
   SNAPSHOT
   ========================================================= */

function addAdminReportFieldsToSnapshot(snapshot) {

  ensureAdminReportFinance();


  if (
    !snapshot ||
    typeof snapshot !== 'object'
  ) {

    return snapshot;

  }


  const shiftId = String(
    snapshot.supabaseId ||
    snapshot.shiftId ||
    ''
  );
  const savedShiftFinance =
    adminShiftFinanceByShiftId[shiftId];
  const shiftFinance = savedShiftFinance
    ? getAdminReportShiftFinance(shiftId)
    : {
        cash: Number(
          snapshot.adminReports &&
          snapshot.adminReports.cash !== undefined
            ? snapshot.adminReports.cash
            : snapshot.adminCashBeforeEnd || 0
        ),
        instaPay: Number(
          snapshot.adminReports &&
          snapshot.adminReports.instaPay !== undefined
            ? snapshot.adminReports.instaPay
            : snapshot.adminInstaPayBeforeEnd || 0
        )
      };

  snapshot.adminReports = {
    ...(snapshot.adminReports || {}),

    cash:
      Number(
        shiftFinance.cash || 0
      ),

    instaPay:
      Number(
        shiftFinance.instaPay || 0
      ),

    dailyNetSales:
      Number(
        shiftFinance.cash + shiftFinance.instaPay
      ),

    bank:
      Number(
        adminReportFinance.bank || 0
      ),

    profit:
      Number(
        adminReportFinance.profit || 0
      )

  };


  return snapshot;

}


/* =========================================================
   INITIALIZE
   ========================================================= */

async function initializeAdminReports() {

  ensureAdminReportFinance();

  renderAdminReports();

  startAdminReportFinanceRealtime();

  await loadAdminReportFinanceFromSupabase();

  renderAdminReports();

}


/* =========================================================
   KEEP ADMIN REPORTS UPDATED WHEN ROLE CHANGES
   ========================================================= */

function refreshAdminReportsPermissions() {

  try {

    renderAdminReports();

  } catch (error) {

    console.error(
      'refreshAdminReportsPermissions error:',
      error
    );

  }

}


/* =========================================================
   AUTO INITIALIZATION
   ========================================================= */

if (
  document.readyState === 'loading'
) {

  document.addEventListener(
    'DOMContentLoaded',
    function () {

      initializeAdminReports();

    }
  );

} else {

  initializeAdminReports();

}