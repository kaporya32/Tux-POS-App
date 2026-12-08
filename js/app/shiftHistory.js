/* =========================================================
   TUX POS — SHIFT HISTORY
   Merge saved shift history from Supabase
   ========================================================= */

async function mergeSavedShiftSnapshotsIntoHistory() {

  try {

    /* =====================================================
       CHECK SUPABASE
       ===================================================== */

    if (
      typeof supabaseClient === 'undefined' ||
      !supabaseClient
    ) {

      throw new Error(
        'Supabase client is unavailable.'
      );

    }


    /* =====================================================
       LOAD SAVED SHIFT SNAPSHOTS
       ===================================================== */

    const {
      data,
      error
    } = await supabaseClient
      .from('shift_history')
      .select('shift_id, snapshot, closed_at')
      .order('closed_at', {
        ascending: false
      });


    if (error) {
      throw error;
    }


    /* =====================================================
       PREPARE HISTORY DATA
       ===================================================== */

    const savedSnapshots = Array.isArray(data)
      ? data
      : [];

    const existingHistory =
      Array.isArray(shiftHistory)
        ? shiftHistory
        : [];

    const historyByShiftId = new Map();


    /* =====================================================
       ADD EXISTING HISTORY
       ===================================================== */

    existingHistory.forEach(snapshot => {

      if (!snapshot) return;

      const shiftId = String(
        snapshot.supabaseId ||
        snapshot.shift_id ||
        ''
      ).trim();

      if (shiftId) {

        historyByShiftId.set(
          shiftId,
          snapshot
        );

      }

    });


    /* =====================================================
       MERGE SAVED SNAPSHOTS
       ===================================================== */

    savedSnapshots.forEach(row => {

      if (
        !row ||
        !row.shift_id ||
        !row.snapshot
      ) {
        return;
      }

      const shiftId = String(row.shift_id);

      const savedSnapshot = {

        ...row.snapshot,

        supabaseId: shiftId,

        closedAt:
          row.closed_at ||
          row.snapshot.closedAt ||
          null

      };

      const existingSnapshot =
        historyByShiftId.get(shiftId);


      if (existingSnapshot) {

        historyByShiftId.set(
          shiftId,
          {
            ...savedSnapshot,
            ...existingSnapshot,
            supabaseId: shiftId
          }
        );

      } else {

        historyByShiftId.set(
          shiftId,
          savedSnapshot
        );

      }

    });


    /* =====================================================
       SORT SHIFT HISTORY
       ===================================================== */

    shiftHistory = Array.from(
      historyByShiftId.values()
    ).sort((a, b) => {

      const dateA = new Date(
        a.endDate ||
        a.closedAt ||
        a.startDate ||
        0
      ).getTime();

      const dateB = new Date(
        b.endDate ||
        b.closedAt ||
        b.startDate ||
        0
      ).getTime();

      return dateB - dateA;

    });


    /* =====================================================
       SAVE TO LOCAL STORAGE
       ===================================================== */

    localStorage.setItem(
      'tuxShiftHistory',
      JSON.stringify(shiftHistory)
    );


    /* =====================================================
       SUCCESS
       ===================================================== */

    console.log(
      'Shift History merged successfully:',
      shiftHistory.length
    );

    return shiftHistory;


  } catch (error) {

    console.error(
      'Failed to merge saved Shift History:',
      error
    );

    throw error;

  }

}


console.log(
  'TUX POS — Shift History module loaded.'
);