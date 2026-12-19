(function () {
  const TABLE_NAME = 'tux_menu_display_settings';
  const MIN_SIZE = 8;
  const MAX_SIZE = 24;
  const DEFAULT_SIZE = 12;

  let savedSize = DEFAULT_SIZE;
  let realtimeStatus = 'CONNECTING';
  let realtimeChannel = null;

  function normalizeSize(value) {
    const size = Number(value);

    if (
      !Number.isInteger(size) ||
      size < MIN_SIZE ||
      size > MAX_SIZE
    ) {
      throw new Error(
        `Menu item text size must be between ${MIN_SIZE} and ${MAX_SIZE} px.`
      );
    }

    return size;
  }

  function applySize(size) {
    document.documentElement.style.setProperty(
      '--menu-item-name-font-size',
      `${size}px`
    );
  }

  function updateSizeDisplay(size) {
    const input =
      document.getElementById('menuItemTextSize');

    const output =
      document.getElementById('menuItemTextSizeValue');

    if (input) {
      input.value = String(size);
    }

    if (output) {
      output.value = `${size} px`;
    }
  }

  function setStatus(message, isError) {
    const status =
      document.getElementById('menuItemTextSizeStatus');

    if (!status) {
      return;
    }

    status.textContent = message;
    status.style.color = isError ? '#e74c3c' : '#9ca3af';
  }

  function requireClient(clientName) {
    const client =
      clientName === 'admin'
        ? window.tuxAdminAuthClient
        : window.supabaseClient;

    if (!client || typeof client.from !== 'function') {
      throw new Error('The required Supabase client is unavailable.');
    }

    return client;
  }

  function startRealtimeUpdates() {
    if (realtimeChannel) {
      return;
    }

    let client;

    try {
      client = requireClient('main');
    } catch (error) {
      console.error(
        'TUX POS — Could not start menu text size Realtime:',
        error
      );
      return;
    }

    if (typeof client.channel !== 'function') {
      console.error(
        'TUX POS — Supabase Realtime is unavailable for menu text settings.'
      );
      return;
    }

    realtimeChannel = client
      .channel('tux-menu-display-settings-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: TABLE_NAME,
          filter: 'id=eq.1'
        },
        function (payload) {
          try {
            savedSize = normalizeSize(
              payload.new.menu_item_text_size_px
            );
            applySize(savedSize);
            updateSizeDisplay(savedSize);
            setStatus(
              'Menu text size updated live from the database.',
              false
            );
          } catch (error) {
            console.error(
              'TUX POS — Received an invalid menu text setting:',
              error
            );
            setStatus(
              `Could not apply the live menu text update: ${error.message}`,
              true
            );
          }
        }
      )
      .subscribe(function (status) {
        realtimeStatus = status;

        if (status === 'SUBSCRIBED') {
          console.log(
            'TUX POS — Menu text settings Realtime connected.'
          );
          return;
        }

        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error(
            'TUX POS — Menu text settings Realtime connection failed:',
            status
          );
          setStatus(
            `Live updates are unavailable (${status}). Check the Supabase Realtime publication.`,
            true
          );
        }
      });
  }

  async function loadSavedSize() {
    const client = requireClient('main');
    const { data, error } = await client
      .from(TABLE_NAME)
      .select('menu_item_text_size_px')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      throw new Error(
        'The shared menu text setting is missing from the database.'
      );
    }

    savedSize = normalizeSize(data.menu_item_text_size_px);
    applySize(savedSize);
    updateSizeDisplay(savedSize);

    return savedSize;
  }

  async function verifyAuthenticatedTuxAdmin() {
    if (
      typeof isTuxAdmin !== 'function' ||
      isTuxAdmin() !== true
    ) {
      throw new Error(
        'Only TUX Admin can change the shared menu text size.'
      );
    }

    const client = requireClient('admin');
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError) {
      throw sessionError;
    }

    const user = sessionData?.session?.user;

    if (!user?.id) {
      throw new Error(
        'A valid authenticated TUX Admin session is required.'
      );
    }

    const { data: roleData, error: roleError } = await client
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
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

    return client;
  }

  window.previewMenuItemTextSize = function (value) {
    const size = normalizeSize(value);
    applySize(size);
    updateSizeDisplay(size);
  };

  window.initializeMenuItemTextSettings = async function () {
    const saveButton =
      document.getElementById('saveMenuItemTextSizeBtn');

    if (saveButton) {
      saveButton.disabled = true;
    }

    setStatus('Loading shared menu text settings...', false);

    try {
      await loadSavedSize();

      const canSave =
        typeof isTuxAdmin === 'function' &&
        isTuxAdmin() === true;

      if (saveButton) {
        saveButton.disabled = !canSave;
      }

      setStatus(
        canSave
          ? 'Loaded from the database. Changes preview here; save to share live with all computers.'
          : 'Loaded from the database. Only TUX Admin can change this shared setting.',
        false
      );

      if (
        realtimeStatus === 'CHANNEL_ERROR' ||
        realtimeStatus === 'TIMED_OUT'
      ) {
        setStatus(
          `Live updates are unavailable (${realtimeStatus}). Check the Supabase Realtime publication.`,
          true
        );
      }
    } catch (error) {
      console.error(
        'TUX POS — Could not load shared menu text settings:',
        error
      );

      setStatus(
        `Could not load shared menu text settings: ${error.message}`,
        true
      );
    }
  };

  window.saveMenuItemTextSettings = async function () {
    const input =
      document.getElementById('menuItemTextSize');

    const saveButton =
      document.getElementById('saveMenuItemTextSizeBtn');

    try {
      if (!input) {
        throw new Error('The menu text size control was not found.');
      }

      const size = normalizeSize(input.value);

      if (saveButton) {
        saveButton.disabled = true;
      }

      setStatus('Verifying TUX Admin and saving to the database...', false);

      const client = await verifyAuthenticatedTuxAdmin();
      const { data, error } = await client
        .from(TABLE_NAME)
        .update({
          menu_item_text_size_px: size,
          updated_at: new Date().toISOString()
        })
        .eq('id', 1)
        .select('menu_item_text_size_px')
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error(
          'No shared menu text setting was updated. Check the TUX Admin database policy.'
        );
      }

      savedSize = normalizeSize(data.menu_item_text_size_px);
      applySize(savedSize);
      updateSizeDisplay(savedSize);

      setStatus(
        'Saved to the database. Other open browsers will update live.',
        false
      );
    } catch (error) {
      console.error(
        'TUX POS — Could not save shared menu text settings:',
        error
      );

      applySize(savedSize);
      updateSizeDisplay(savedSize);
      setStatus(
        `Could not save shared menu text settings: ${error.message}`,
        true
      );
    } finally {
      if (saveButton) {
        saveButton.disabled =
          typeof isTuxAdmin !== 'function' ||
          isTuxAdmin() !== true;
      }
    }
  };

  window.loadMenuItemTextSettings = function () {
    return loadSavedSize();
  };

  window.loadMenuItemTextSettings().catch((error) => {
    console.error(
      'TUX POS — Could not load shared menu text settings:',
      error
    );
  });

  startRealtimeUpdates();
})();
