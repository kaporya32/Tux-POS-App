/* =========================================================
   TUX POS — GAMIYA SERVICE
   Supabase persistence + Realtime for Gam3ya staff meals.
   ========================================================= */


/* =========================================================
   ADMIN VIEW-ONLY PROTECTION
   ========================================================= */

function isTuxPosGamiyaAdminReadOnly() {

  return (
    typeof adminActive !== 'undefined' &&
    adminActive === true &&
    !(
      typeof tuxAdminActive !== 'undefined' &&
      tuxAdminActive === true
    )
  );

}


function blockTuxPosGamiyaMutation(action) {

  /*
    ONLY normal Admin is view-only.

    Worker:
      allowed

    Tux Admin:
      allowed

    Admin:
      blocked
  */

  if (!isTuxPosGamiyaAdminReadOnly()) {

    return false;

  }


  alert(
    'Admin is view-only. You cannot ' +
    action +
    '.'
  );


  return true;
}


/* =========================================================
   GAMIYA REALTIME
   ========================================================= */

let gamiyaRealtimeChannel =
  null;

let gamiyaRealtimeRefreshTimer =
  null;


/* =========================================================
   CONVERT SUPABASE RECORDS TO APP RECORDS
   ========================================================= */

function mapGamiyaRecords(
  orders,
  items
) {

  const safeOrders =
    Array.isArray(orders)
      ? orders
      : [];


  const safeItems =
    Array.isArray(items)
      ? items
      : [];


  return safeOrders.map(
    function (order) {

      const orderItems =
        safeItems
          .filter(
            function (item) {

              return String(
                item.gamiya_order_id
              ) ===
                String(
                  order.id
                );

            }
          )
          .map(
            function (item) {

              return {

                id:
                  item.id,

                name:
                  item.name,

                price:
                  Number(
                    item.price || 0
                  ),

                qty:
                  Number(
                    item.quantity || 0
                  )

              };

            }
          );


      const createdAt =
        order.created_at
          ? new Date(
            order.created_at
          )
          : new Date();


      return {

        id:
          order.id,

        supabaseId:
          order.id,

        shiftId:
          order.shift_id || null,

        workerId:
          order.worker_id || null,

        workerName:
          order.worker_name || '',

        items:
          orderItems,

        total:
          Number(
            order.total || 0
          ),

        time:
          createdAt.toLocaleTimeString(
            [],
            {
              hour: '2-digit',
              minute: '2-digit'
            }
          ),

        date:
          createdAt.toLocaleDateString(),

        createdAt:
          order.created_at || null

      };

    }
  );

}


/* =========================================================
   LOAD GAMIYA FROM SUPABASE
   ========================================================= */

async function loadGamiyaFromSupabase() {

  try {

    const {
      data: orders,
      error: ordersError
    } =
      await supabaseClient
        .from('gamiya_orders')
        .select('*')
        .order(
          'created_at',
          {
            ascending: false
          }
        );


    if (ordersError) {

      console.error(
        'TUX POS — Failed to load Gam3ya orders:',
        ordersError
      );

      gamiyaOrders =
        [];

      return gamiyaOrders;
    }


    const orderRows =
      orders || [];


    if (
      orderRows.length === 0
    ) {

      gamiyaOrders =
        [];

      return gamiyaOrders;
    }


    const orderIds =
      orderRows.map(
        function (order) {

          return order.id;

        }
      );


    const {
      data: items,
      error: itemsError
    } =
      await supabaseClient
        .from('gamiya_order_items')
        .select('*')
        .in(
          'gamiya_order_id',
          orderIds
        );


    if (itemsError) {

      console.error(
        'TUX POS — Failed to load Gam3ya items:',
        itemsError
      );

      gamiyaOrders =
        [];

      return gamiyaOrders;
    }


    gamiyaOrders =
      mapGamiyaRecords(
        orderRows,
        items || []
      );


    console.log(
      'TUX POS — Gam3ya loaded:',
      gamiyaOrders
    );


    return gamiyaOrders;

  }

  catch (error) {

    console.error(
      'TUX POS — Gam3ya load failed:',
      error
    );

    gamiyaOrders =
      [];

    return gamiyaOrders;

  }

}


/* =========================================================
   SAVE GAMIYA ORDER
   Worker ALLOWED
   Tux Admin ALLOWED
   Normal Admin BLOCKED
   ========================================================= */

async function saveGamiyaToSupabase(record) {

  /*
    PERMISSIONS:
    Worker     = Allowed
    TUX Admin  = Allowed
    Normal Admin = Blocked
  */

  if (
    blockTuxPosGamiyaMutation(
      'register Gam3ya meals'
    )
  ) {
    return null;
  }

  if (!record) {
    return null;
  }

  try {

    const role =
      typeof getActiveRole === 'function'
        ? getActiveRole()
        : null;


    /*
      Only Worker and TUX Admin can save.
    */

    if (
      role !== 'worker' &&
      role !== 'tuxadmin'
    ) {

      alert(
        'You are not allowed to register Gam3ya meals.'
      );

      return null;
    }


    /*
      Get online presence tokens.
    */

    if (
      typeof getTuxOnlinePresenceTokens !== 'function'
    ) {

      throw new Error(
        'Online session tokens function was not found.'
      );

    }

    const tokens =
      getTuxOnlinePresenceTokens() || {};


    let sessionToken = null;


    /*
      Find the correct session token.
    */

    if (role === 'worker') {

      const workerId =
        record.workerId &&
        String(record.workerId) !== 'admin_account'
          ? String(record.workerId)
          : null;


      if (!workerId) {

        throw new Error(
          'Worker ID is missing.'
        );

      }


      const workerSession =
        tokens[`worker:${workerId}`];


      sessionToken =
        typeof workerSession === 'string'
          ? workerSession
          : workerSession?.token ||
            workerSession?.session_token ||
            null;

    }


    if (role === 'tuxadmin') {

      const tuxAdminKey =
        Object.keys(tokens).find(
          key => key.startsWith('tuxadmin:')
        );


      if (tuxAdminKey) {

        const tuxAdminSession =
          tokens[tuxAdminKey];

        sessionToken =
          typeof tuxAdminSession === 'string'
            ? tuxAdminSession
            : tuxAdminSession?.token ||
              tuxAdminSession?.session_token ||
              null;

      }

    }


    if (!sessionToken) {

      throw new Error(
        'Your online session token was not found. Please log in again.'
      );

    }


    /*
      Validate Gam3ya items.
    */

    const items =
      Array.isArray(record.items)
        ? record.items
        : [];


    if (items.length === 0) {

      alert(
        'Cannot save an empty Gam3ya meal.'
      );

      return null;

    }


    const itemPayload =
      items.map(function (item) {

        return {

          name:
            String(item.name || '').trim(),

          price:
            Number(item.price || 0),

          qty:
            Number(item.qty || 0)

        };

      });


    /*
      Call the secure Supabase RPC.

      The database determines the worker identity
      from the validated online session token.
    */

    const {
      data,
      error
    } = await supabaseClient.rpc(
      'save_gamiya_order',
      {

        p_session_token:
          sessionToken,

        p_shift_id:
          record.shiftId || null,

        p_total:
          Number(record.total || 0),

        p_items:
          itemPayload

      }
    );


    if (error) {

      console.error(
        'TUX POS — Failed to save Gam3ya order:',
        error
      );

      alert(
        'Could not save the Gam3ya order.\n\n' +
        error.message
      );

      return null;

    }


    if (
      !data ||
      data.ok !== true ||
      !data.order
    ) {

      throw new Error(
        'Supabase did not return a valid saved Gam3ya order.'
      );

    }


    const order = data.order;


    /*
      Build the local record.

      Preserve the original workerId because
      Admin Gam3ya filters may use it.
    */

    const savedRecord = {

      id:
        order.id,

      supabaseId:
        order.id,

      shiftId:
        order.shift_id || null,

      workerId:
        order.worker_id || record.workerId || null,

      workerName:
        order.worker_name || record.workerName || '',

      items:
        itemPayload.map(function (item) {

          return {

            name:
              item.name,

            price:
              item.price,

            qty:
              item.qty

          };

        }),

      total:
        Number(order.total || 0),

      time:
        order.created_at
          ? new Date(
              order.created_at
            ).toLocaleTimeString(
              [],
              {
                hour: '2-digit',
                minute: '2-digit'
              }
            )
          : new Date().toLocaleTimeString(
              [],
              {
                hour: '2-digit',
                minute: '2-digit'
              }
            ),

      date:
        order.created_at
          ? new Date(
              order.created_at
            ).toLocaleDateString()
          : new Date().toLocaleDateString(),

      createdAt:
        order.created_at || null

    };


    /*
      Update local state.
    */

    gamiyaOrders = [

      savedRecord,

      ...(Array.isArray(gamiyaOrders)
        ? gamiyaOrders
        : [])

    ];


    /*
      Render only for accounts allowed
      to view the Gam3ya page.
    */

    if (
      role === 'admin' ||
      role === 'tuxadmin'
    ) {

      if (
        typeof renderGamiyaView === 'function'
      ) {

        renderGamiyaView();

      }


      if (
        typeof renderGamiyaReport === 'function'
      ) {

        renderGamiyaReport();

      }

    }


    console.log(
      'TUX POS — Gam3ya order saved successfully:',
      savedRecord
    );


    return savedRecord;

  }

  catch (error) {

    console.error(
      'TUX POS — Gam3ya save failed:',
      error
    );

    alert(
      'Could not save the Gam3ya meal.\n\n' +
      error.message
    );

    return null;

  }

}

/* =========================================================
   RESET GAMIYA IN SUPABASE
   TUX ADMIN ONLY
   ========================================================= */

async function resetGamiyaInSupabase() {

  if (
    typeof getActiveRole === 'function' &&
    getActiveRole() !== 'tuxadmin'
  ) {

    alert(
      'Only Tux Admin can reset Gam3ya.'
    );

    return false;
  }


  try {

    const {
      data: orders,
      error: ordersError
    } =
      await supabaseClient
        .from('gamiya_orders')
        .select('id');


    if (ordersError) {

      console.error(
        'TUX POS — Failed to load Gam3ya IDs for reset:',
        ordersError
      );


      alert(
        'Could not reset Gam3ya.\n\n' +
        ordersError.message
      );


      return false;
    }


    const orderIds =
      (orders || [])
        .map(
          function (order) {

            return order.id;

          }
        );


    if (
      orderIds.length === 0
    ) {

      gamiyaOrders =
        [];


      renderGamiyaView();


      if (
        typeof renderGamiyaReport === 'function'
      ) {

        renderGamiyaReport();

      }


      return true;
    }


    /*
      Delete child items first.
    */

    const {
      error: itemsDeleteError
    } =
      await supabaseClient
        .from('gamiya_order_items')
        .delete()
        .in(
          'gamiya_order_id',
          orderIds
        );


    if (itemsDeleteError) {

      console.error(
        'TUX POS — Failed to delete Gam3ya items:',
        itemsDeleteError
      );


      alert(
        'Could not reset Gam3ya items.\n\n' +
        itemsDeleteError.message
      );


      return false;
    }


    /*
      Delete parent orders.
    */

    const {
      error: ordersDeleteError
    } =
      await supabaseClient
        .from('gamiya_orders')
        .delete()
        .in(
          'id',
          orderIds
        );


    if (ordersDeleteError) {

      console.error(
        'TUX POS — Failed to delete Gam3ya orders:',
        ordersDeleteError
      );


      alert(
        'Could not reset Gam3ya orders.\n\n' +
        ordersDeleteError.message
      );


      return false;
    }


    gamiyaOrders =
      [];


    renderGamiyaView();


    if (
      typeof renderGamiyaReport === 'function'
    ) {

      renderGamiyaReport();

    }


    console.log(
      'TUX POS — Gam3ya reset completed.'
    );


    return true;

  }

  catch (error) {

    console.error(
      'TUX POS — Gam3ya reset failed:',
      error
    );


    alert(
      'Could not reset Gam3ya.\n\n' +
      error.message
    );


    return false;

  }

}


/* =========================================================
   REFRESH AFTER REALTIME
   ========================================================= */

function scheduleGamiyaRealtimeRefresh() {

  clearTimeout(
    gamiyaRealtimeRefreshTimer
  );


  gamiyaRealtimeRefreshTimer =
    setTimeout(
      async function () {

        try {

          await loadGamiyaFromSupabase();


          /*
            Only Admin/Tux Admin should
            refresh the Gam3ya UI.
          */

          const canViewGamiya =
            typeof getActiveRole !== 'function' ||
            getActiveRole() === 'admin' ||
            getActiveRole() === 'tuxadmin';


          if (canViewGamiya) {

            if (
              typeof renderGamiyaView === 'function'
            ) {

              renderGamiyaView();

            }


            if (
              typeof renderGamiyaReport === 'function'
            ) {

              renderGamiyaReport();

            }

          }


          console.log(
            'TUX POS — Gam3ya UI refreshed after Realtime change.'
          );

        }

        catch (error) {

          console.error(
            'TUX POS — Failed to refresh Gam3ya after Realtime event:',
            error
          );

        }

      },
      250
    );

}


/* =========================================================
   START GAMIYA REALTIME
   ========================================================= */

function startGamiyaRealtime() {

  if (
    typeof supabaseClient === 'undefined'
  ) {

    console.error(
      'TUX POS — Supabase client is not available for Gam3ya Realtime.'
    );

    return;
  }


  if (gamiyaRealtimeChannel) {

    console.log(
      'TUX POS — Gam3ya Realtime is already running.'
    );

    return;
  }


  console.log(
    'TUX POS — Starting Gam3ya Realtime...'
  );


  gamiyaRealtimeChannel =
    supabaseClient
      .channel(
        'tux-gamiya-realtime'
      )


      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'gamiya_orders'
        },
        function (payload) {

          console.log(
            'TUX POS — Gam3ya orders Realtime event:',
            payload.eventType,
            payload
          );


          scheduleGamiyaRealtimeRefresh();

        }
      )


      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'gamiya_order_items'
        },
        function (payload) {

          console.log(
            'TUX POS — Gam3ya items Realtime event:',
            payload.eventType,
            payload
          );


          scheduleGamiyaRealtimeRefresh();

        }
      )


      .subscribe(
        function (status) {

          console.log(
            'TUX POS — Gam3ya Realtime status:',
            status
          );

        }
      );

}


/* =========================================================
   STOP GAMIYA REALTIME
   ========================================================= */

function stopGamiyaRealtime() {

  if (
    gamiyaRealtimeChannel
  ) {

    supabaseClient.removeChannel(
      gamiyaRealtimeChannel
    );


    gamiyaRealtimeChannel =
      null;
  }


  clearTimeout(
    gamiyaRealtimeRefreshTimer
  );


  gamiyaRealtimeRefreshTimer =
    null;


  console.log(
    'TUX POS — Gam3ya Realtime stopped.'
  );

}

/*  handle reset button */





async function handleResetGamiya() {
  if (
    typeof getActiveRole !== 'function' ||
    getActiveRole() !== 'tuxadmin'
  ) {
    alert('Only Tux Admin can reset Gam3ya.');
    return;
  }

  if (
    !window.confirm(
      'This will permanently delete all Gam3ya orders and meal items.\n\nAre you sure?'
    )
  ) {
    return;
  }

  const button = document.getElementById('gamiyaResetBtn');

  if (button) {
    button.disabled = true;
    button.textContent = 'Resetting...';
  }

  try {
    const success = await resetGamiyaInSupabase();

    if (success) {
      alert('Gam3ya data reset successfully.');
    }
  } catch (error) {
    console.error('TUX POS — Gam3ya reset failed:', error);
    alert('Failed to reset Gam3ya data.');
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = '♻ Reset All Data';
    }
  }
}

// separated function

function updateGamiyaResetButtonVisibility() {
  const button = document.getElementById('gamiyaResetBtn');

  if (!button) return;

  button.style.display =
    typeof getActiveRole === 'function' &&
    getActiveRole() === 'tuxadmin'
      ? 'inline-block'
      : 'none';
}

document.addEventListener(
  'DOMContentLoaded',
  updateGamiyaResetButtonVisibility
);
