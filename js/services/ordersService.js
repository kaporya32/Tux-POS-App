 /* =========================================================
   TUX POS — ORDERS SERVICE
   Supabase persistence for cashier orders.
   ========================================================= */


/* =========================================================
   ADMIN READ-ONLY PROTECTION
   ========================================================= */


function isTuxPosAdminReadOnlyOrders() {
  // Admin and Tux Admin are both allowed to modify orders.
  return false;
}




function blockTuxPosAdminOrderMutation(action) {
  const role =
    typeof getActiveRole === 'function'
      ? getActiveRole()
      : null;

  // Admin and Tux Admin are allowed to create and modify orders.
  if (role === 'admin' || role === 'tuxadmin') {
    return false;
  }

  // Preserve the existing restriction for other roles.
  if (!isTuxPosAdminReadOnlyOrders()) {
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
   ORDERS REALTIME
   ========================================================= */

let ordersRealtimeChannel = null;
let ordersRealtimeRefreshTimer = null;


/* =========================================================
   START ORDERS REALTIME
   ========================================================= */

function startOrdersRealtime() {

  /*
   * Prevent duplicate realtime channels.
   */

  if (ordersRealtimeChannel) {

    supabaseClient.removeChannel(
      ordersRealtimeChannel
    );

    ordersRealtimeChannel = null;

  }


  ordersRealtimeChannel =
    supabaseClient

      /*
       * =====================================================
       * ORDERS TABLE
       * =====================================================
       */

      .channel('tux-orders-realtime')

      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders'
        },

        function (payload) {

          console.log(
            'TUX POS — Orders realtime event:',
            payload.eventType,
            payload
          );

          scheduleOrdersRealtimeRefresh();

        }
      )


      /*
       * =====================================================
       * ORDER ITEMS TABLE
       * =====================================================
       */

      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'order_items'
        },

        function (payload) {

          console.log(
            'TUX POS — Order items realtime event:',
            payload.eventType,
            payload
          );

          scheduleOrdersRealtimeRefresh();

        }
      )


      /*
       * =====================================================
       * SUBSCRIBE
       * =====================================================
       */

      .subscribe(function (status) {

        console.log(
          'TUX POS — Orders realtime status:',
          status
        );

      });

}


/* =========================================================
   SCHEDULE ORDERS REFRESH
   ========================================================= */

function scheduleOrdersRealtimeRefresh() {

  /*
   * The cashier inserts:
   *
   * 1. orders
   * 2. order_items
   *
   * We wait a short moment so both records are available
   * before loading the Kitchen data.
   *
   * This also combines multiple realtime events into
   * one refresh instead of refreshing several times.
   */

  if (ordersRealtimeRefreshTimer) {

    clearTimeout(
      ordersRealtimeRefreshTimer
    );

  }


  ordersRealtimeRefreshTimer =
    setTimeout(
      async function () {

        ordersRealtimeRefreshTimer = null;


        try {

          /* =================================================
             REFRESH KITCHEN ORDERS
             ================================================= */

          if (
            typeof loadKitchenOrdersFromSupabase ===
            'function'
          ) {

            await loadKitchenOrdersFromSupabase();

          }


          /* =================================================
             REFRESH REPORTS
             ================================================= */

          if (
            typeof refreshReportsFromSupabase ===
            'function'
          ) {

            await refreshReportsFromSupabase();

          }


          /* =================================================
             UPDATE SALES UI
             ================================================= */

          if (
            typeof renderSalesReport ===
            'function'
          ) {

            renderSalesReport();

          }


          /* =================================================
             NOTIFY OTHER MODULES
             ================================================= */

          window.dispatchEvent(
            new CustomEvent(
              'tux-orders-realtime-updated'
            )
          );


          console.log(
            'TUX POS — Orders refreshed after realtime event.'
          );


        } catch (error) {

          console.error(
            'TUX POS — Failed to refresh orders after realtime event:',
            error
          );

        }

      },
      300
    );

}


/* =========================================================
   STOP ORDERS REALTIME
   ========================================================= */

function stopOrdersRealtime() {

  if (ordersRealtimeRefreshTimer) {

    clearTimeout(
      ordersRealtimeRefreshTimer
    );

    ordersRealtimeRefreshTimer = null;

  }


  if (!ordersRealtimeChannel) {

    return;

  }


  supabaseClient.removeChannel(
    ordersRealtimeChannel
  );


  ordersRealtimeChannel = null;


  console.log(
    'TUX POS — Orders realtime stopped.'
  );

}


/* =========================================================
   SAVE ORDER TO SUPABASE
   ========================================================= */




async function saveOrderToSupabase(orderData) {

    /*
     * =======================================================
     * ADMIN READ-ONLY PROTECTION
     * =======================================================
     */

    if (
        blockTuxPosAdminOrderMutation(
            'create orders'
        )
    ) {
        return null;
    }

    try {

        if (!orderData) {
            console.error(
                'TUX POS — Cannot save empty order.'
            );
            return null;
        }

        if (
            !currentShift ||
            !currentShift.supabaseId
        ) {
            alert(
                'There is no active Supabase shift. Please start the shift first.'
            );
            return null;
        }

        /* =====================================================
           PREPARE MULTIPLE ORDER NOTES
           ===================================================== */

        const savedNotes = String(orderData.note || '')
            .split(/\r?\n/)
            .map(function (note) {
                return String(note).trim();
            })
            .filter(Boolean);

        (Array.isArray(orderData.items) ? orderData.items : [])
            .forEach(function (item) {

                const itemNotes = Array.isArray(item.notes)
                    ? item.notes
                        .map(function (note) {
                            return String(note).trim();
                        })
                        .filter(Boolean)
                    : [];

                if (itemNotes.length > 0) {
                    savedNotes.push(
                        String(item.name || 'Item') +
                        ' (' + itemNotes.join(', ') + ')'
                    );
                }
            });

        const combinedOrderNote =
            savedNotes.join('\n');

        /* =====================================================
           INSERT ORDER HEADER
           ===================================================== */

        const orderPayload = {

            shift_id: currentShift.supabaseId,

            staff_id: orderData.staffId || null,

            staff_name: orderData.staffName || null,

            subtotal: Number(orderData.subtotal || 0),

            delivery_fee: Number(orderData.deliveryFee || 0),

            is_delivery_order: orderData.isDeliveryOrder === true,

            customer_name: orderData.customerName || null,

            customer_phone: orderData.customerPhone || null,

            customer_address: orderData.customerAddress || null,

            total: Number(orderData.total || 0),

            cash_paid: Number(orderData.cashPaid || 0),

            insta_paid: Number(orderData.instaPaid || 0),

            visa_paid: Number(orderData.visaPaid || 0),

            discount: Number(orderData.discount || 0),

            status: orderData.status || 'preparing',

            note: combinedOrderNote

        };

        const {
            data: order,
            error: orderError
        } = await supabaseClient
            .from('orders')
            .insert(orderPayload)
            .select('*')
            .single();

        if (orderError) {

            console.error(
                'TUX POS — Failed to save order:',
                orderError
            );

            alert(
                'Could not save the order to Supabase.\n\n' +
                orderError.message
            );

            return null;
        }

        /* =====================================================
           PREPARE ORDER ITEMS
           ===================================================== */

        const items = Array.isArray(orderData.items)
            ? orderData.items
            : [];

        const orderItems = items.map(function (item) {

            let menuItemId = null;

            /*
             * Find the corresponding Supabase menu item
             * by name and identify its category.
             */

            Object.keys(menuItems || {}).some(
                function (category) {

                    const categoryItems = menuItems[category];

                    if (!Array.isArray(categoryItems)) {
                        return false;
                    }

                    const found = categoryItems.find(
                        function (menuItem) {
                            return (
                                String(menuItem.name)
                                    .trim()
                                    .toLowerCase() ===
                                String(item.name)
                                    .trim()
                                    .toLowerCase()
                            );
                        }
                    );

                    if (found) {

                        menuItemId = found.id || null;

                        return true;
                    }

                    return false;
                }
            );

            /*
             * Prefer the category already stored in the order.
             * Fall back to the menu category if necessary.
             */

            const itemCategory =
                String(
                    item.category ||
                    Object.keys(menuItems || {}).find(function (category) {

                        const categoryItems = menuItems[category];

                        return Array.isArray(categoryItems) &&
                            categoryItems.some(function (menuItem) {
                                return (
                                    String(menuItem.name)
                                        .trim()
                                        .toLowerCase() ===
                                    String(item.name)
                                        .trim()
                                        .toLowerCase()
                                );
                            });

                    }) ||
                    ''
                ).trim().toLowerCase();

            return {

                order_id: order.id,

                menu_item_id: menuItemId,

                name: item.name,

                category: itemCategory,

                price: Number(item.price || 0),

                quantity: Number(item.qty || 1),

                extras: Array.isArray(item.extras)
                    ? item.extras
                    : []

            };

        });

        /* =====================================================
           INSERT ORDER ITEMS
           ===================================================== */

        if (orderItems.length > 0) {

            const {
                data: savedItems,
                error: itemsError
            } = await supabaseClient
                .from('order_items')
                .insert(orderItems)
                .select('*');

            if (itemsError) {

                console.error(
                    'TUX POS — Failed to save order items:',
                    itemsError
                );

                /*
                 * Delete the order header so we do not
                 * leave an incomplete order in Supabase.
                 */

                await supabaseClient
                    .from('orders')
                    .delete()
                    .eq('id', order.id);

                alert(
                    'Could not save the order items to Supabase.\n\n' +
                    itemsError.message
                );

                return null;
            }

            order.savedItems = savedItems || [];

        } else {

            order.savedItems = [];

        }

        console.log(
            'TUX POS — Order saved to Supabase:',
            order
        );

        return order;

    } catch (error) {

        console.error(
            'TUX POS — Order save failed:',
            error
        );

        alert(
            'Could not save the order to Supabase.\n\n' +
            error.message
        );

        return null;
    }
}





/* =========================================================
   TUX POS — RESTORE ORDER COUNTER FOR CURRENT SHIFT
   ========================================================= */

/* =========================================================
   LOAD CURRENT SHIFT ORDERS
   Used by Kitchen.
   ========================================================= */


async function loadCurrentShiftOrdersFromSupabase() {

  try {

    if (
      !currentShift ||
      !currentShift.supabaseId
    ) {

      return [];

    }

    const {
      data,
      error
    } =
      await supabaseClient
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq(
          'shift_id',
          currentShift.supabaseId
        )
        .order(
          'created_at',
          {
            ascending: false
          }
        );

    if (error) {

      console.error(
        'TUX POS — Failed to load current shift orders:',
        error
      );

      return [];

    }

    return (data || []).map(function (order) {

      return {

        ...order,

        // Preserve the delivery fee under both names.
        deliveryFee: Number(
          order.delivery_fee ??
          order.deliveryFee ??
          0
        ),

        // Preserve the saved total and payment amounts.
        subtotal: Number(
          order.subtotal || 0
        ),

        total: Number(
          order.total || 0
        ),

        discount: Number(
          order.discount || 0
        ),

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
        )

      };

    });

  } catch (error) {

    console.error(
      'TUX POS — Loading current shift orders failed:',
      error
    );

    return [];

  }

}




/* =========================================================
   LOAD ALL ORDERS
   Used later by Reports.
   ========================================================= */

async function loadOrdersFromSupabase() {

  try {

    const {
      data,
      error
    } =
      await supabaseClient
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .order(
          'created_at',
          {
            ascending: false
          }
        );


    if (error) {

      console.error(
        'TUX POS — Failed to load orders:',
        error
      );

      return [];

    }


    return data || [];

  } catch (error) {

    console.error(
      'TUX POS — Loading orders failed:',
      error
    );

    return [];

  }

}


/* =========================================================
   UPDATE ORDER STATUS
   Used by Kitchen.
   ========================================================= */


async function updateOrderStatusInSupabase(
  orderId,
  status
) {
  try {
    /*
     * VALIDATE STATUS
     */

    const allowedStatuses = [
      'preparing',
      'done',
      'cancelled'
    ];

    if (!allowedStatuses.includes(status)) {
      console.error(
        'TUX POS — Invalid order status:',
        status
      );

      return null;
    }

    if (!orderId) {
      console.error(
        'TUX POS — Cannot update order: missing order ID.'
      );

      return null;
    }

    /*
     * PREPARE UPDATE
     */

    const updateData = {
      status: status
    };

    /*
     * SAVE COMPLETION TIMESTAMP
     */

    if (status === 'done') {
      updateData.completed_at =
        new Date().toISOString();
    }

    /*
     * CLEAR COMPLETION TIMESTAMP
     * IF ORDER RETURNS TO PREPARING
     */

    if (status === 'preparing') {
      updateData.completed_at = null;
    }

    /*
     * SAVE TO SUPABASE
     */

    const {
      data,
      error
    } = await supabaseClient
      .from('orders')
      .update(updateData)
      .eq('id', orderId)
      .select('*')
      .single();

    if (error) {
      console.error(
        'TUX POS — Failed to update order status:',
        error
      );

      return null;
    }

    if (!data) {
      console.error(
        'TUX POS — Supabase returned no updated order.'
      );

      return null;
    }

    console.log(
      'TUX POS — Order status saved to Supabase:',
      data
    );

    return data;

  } catch (error) {
    console.error(
      'TUX POS — Order status update failed:',
      error
    );

    return null;
  }
}


/* =========================================================
   UPDATE ORDER DETAILS — ADMIN + TUX ADMIN
   ========================================================= */

async function updateKitchenOrderInSupabase(
  orderId,
  changes,
  expectedStatus
) {
  const role =
    typeof getActiveRole === 'function'
      ? String(getActiveRole() || '').toLowerCase()
      : '';

  if (role !== 'admin' && role !== 'tuxadmin') {
    throw new Error('Only Admin or TUX Admin can edit kitchen orders.');
  }

  if (!orderId || !changes || typeof changes !== 'object') {
    throw new Error('A valid order and order changes are required.');
  }

  let orderClient;

  if (role === 'tuxadmin') {
    if (
      typeof tuxAdminAuthClient === 'undefined' ||
      !tuxAdminAuthClient
    ) {
      throw new Error('TUX Admin authentication is unavailable.');
    }

    const { data: sessionData, error: sessionError } =
      await tuxAdminAuthClient.auth.getSession();

    if (sessionError) {
      throw sessionError;
    }

    const userId = sessionData?.session?.user?.id;
    if (!userId) {
      throw new Error(
        'A valid authenticated TUX Admin session is required.'
      );
    }

    const { data: roleData, error: roleError } =
      await tuxAdminAuthClient
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

    if (roleError) {
      throw roleError;
    }

    if (
      !roleData ||
      String(roleData.role).toLowerCase() !== 'tuxadmin'
    ) {
      throw new Error(
        'The authenticated Supabase user is not authorized as TUX Admin.'
      );
    }

    orderClient = tuxAdminAuthClient;
  } else {
    if (
      typeof supabaseClient === 'undefined' ||
      !supabaseClient
    ) {
      throw new Error('Admin order access is unavailable.');
    }

    orderClient = supabaseClient;
  }

  const allowedFields = [
    'cash_paid',
    'insta_paid',
    'visa_paid',
    'discount',
    'delivery_fee',
    'total',
    'status'
  ];
  const payload = {};

  Object.keys(changes).forEach(function (field) {
    if (!allowedFields.includes(field)) {
      throw new Error(`Order field cannot be edited: ${field}`);
    }

    if (field === 'status') {
      if (changes[field] !== 'cancelled') {
        throw new Error('Only cancellation status can be set here.');
      }
      payload[field] = changes[field];
      return;
    }

    const amount = Number(changes[field]);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error(`${field} must be a non-negative number.`);
    }
    payload[field] = amount;
  });

  if (Object.keys(payload).length === 0) {
    throw new Error('No valid order changes were provided.');
  }

  let updateQuery = orderClient
    .from('orders')
    .update(payload)
    .eq('id', orderId);

  if (payload.status === 'cancelled') {
    if (!['preparing', 'done'].includes(expectedStatus)) {
      throw new Error(
        'Only preparing or completed orders can be cancelled.'
      );
    }
    updateQuery = updateQuery.eq('status', expectedStatus);
  }

  const { data, error } = await updateQuery
    .select('*')
    .maybeSingle();

  if (error) {
    console.error(
      'TUX POS — TUX Admin order edit failed:',
      error
    );
    throw error;
  }

  if (!data) {
    throw new Error(
      payload.status === 'cancelled'
        ? 'The order status changed or the order could not be found, so it was not cancelled.'
        : 'Supabase did not return the edited order. Check the TUX Admin database permissions.'
    );
  }

  return data;
}
