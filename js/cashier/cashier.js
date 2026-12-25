
/* =========================================================
   TUX POS — CASHIER
   Menu grid, extras, cart, payments, send order, Gam3ya,
   WhatsApp, menu management, and low-stock blocking.
   ========================================================= */

/* =========================================================
ADMIN CASHIER PERMISSIONS
Admin and TUX Admin can process orders.
========================================================= */

function isTuxPosCashierAdminReadOnly() {
  // Admin and TUX Admin are allowed to process orders.
  // Keep this function for compatibility with existing code.
  return false;
}

function blockTuxPosCashierMutation(action) {
  // Cashier actions are allowed for Admin and TUX Admin.
  // Other existing permission checks remain in place.
  return false;
}


/* =========================================================
   LOGIN GUARD
   ========================================================= */

function requireStaffLogin() {

  const activeRole =
    typeof getActiveRole === 'function'
      ? getActiveRole()
      : null;

  // Admin and Tux Admin do not need a worker login.
  if (
    activeRole === 'admin' ||
    activeRole === 'tuxadmin' ||
    tuxAdminActive === true
  ) {
    return true;
  }

  // Preserve the existing worker login requirement.
  if (getActiveWorkers().length === 0) {

    tuxAlert('Please login as staff first.');

    openStaffLogin();

    return false;
  }

  return true;
}


/* =========================================================
   CATEGORY CLASS
   ========================================================= */



function getMenuCategoryClass(category) {
  const normalizedCategory = String(category || '')
    .trim()
    .toLowerCase();

  const categoryMap = {
    sandwiches: 'category-sandwiches',
    combos: 'category-combos',
    fries: 'category-fries',
    hawawshi: 'category-hawawshi',
    drinks: 'category-drinks',
    dessert: 'category-zalabya',
    zalabya: 'category-zalabya',
    extras: 'category-extras'
  };

  if (categoryMap[normalizedCategory]) {
    return categoryMap[normalizedCategory];
  }

  const safeCategory = normalizedCategory
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return safeCategory
    ? `category-custom-${safeCategory}`
    : 'category-default';
}




/* =========================================================
   MENU CARD
   ========================================================= */

function menuCardHtml(category, item, idx, extraStyle) {
  const categoryClass =
    getMenuCategoryClass(category);

  const safeName =
    escapeHtmlPw(item.name);

  const safePrice =
    Number(item.price || 0);

  return `
    <div
      class="item-card ${categoryClass}"
      data-category="${escapeHtmlPw(category)}"
      style="${extraStyle || ''}"
      data-name="${safeName}"
      onclick="addItem(this.dataset.name, ${safePrice}, this.dataset.category)"
    >
      <span class="item-name">${safeName}</span>
      <span class="item-price">${safePrice.toFixed(2)} LE</span>
    </div>
  `;
}

/* =========================================================
   MENU
   ========================================================= */


function renderMenu() {
  const container = document.getElementById('menuPanelContainer');

  if (!container) return;

  let html = '';

  // Existing categories and their current layout.
  const existingCategories = new Set([
    'sandwiches',
    'combos',
    'fries',
    'hawawshi',
    'drinks',
    'dessert',
    'zalabya',
    'extras'
  ]);

  // Render a category heading and its products.
  function renderCategory(category, title, columns) {
    const categoryClass = String(category || '')
      .trim()
      .toLowerCase();

    const safeCategoryClass = categoryClass
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const headerClass =
      categoryClass === 'dessert' || categoryClass === 'zalabya'
        ? 'zalabya'
        : safeCategoryClass || 'default';

    const items = Array.isArray(menuItems[category])
      ? menuItems[category]
      : [];

    html += `
      <div class="section-title category-title-${headerClass}">
        ${escapeHtmlPw(title)}
      </div>

      <div
        class="menu-grid"
        data-category="${escapeHtmlPw(category)}"
        style="grid-template-columns: repeat(${columns}, 1fr);"
      >
    `;

    items.forEach(function (item, idx) {
      html += menuCardHtml(category, item, idx);
    });

    html += '</div>';
  }

  // 1. Sandwiches & Burgers.
  renderCategory('sandwiches', 'SANDWICHES & BURGERS', 4);

  // 2. Combos.
  renderCategory('combos', 'COMBOS (MEALS)', 5);

  // 3. Fries & Loaded.
  renderCategory('fries', 'FRIES & LOADED', 3);

  // 4. Hawawshi and Drinks retain their side-by-side layout.
  html += '<div class="hawawshi-drinks-row">';

  html += '<div class="hawawshi-column">';

  html += `
    <div class="section-title category-title-hawawshi">
      HAWAWSHI
    </div>

    <div
      class="menu-grid"
      data-category="hawawshi"
      style="grid-template-columns: repeat(2, 1fr);"
    >
  `;

  (menuItems.hawawshi || []).forEach(function (item, idx) {
    html += menuCardHtml('hawawshi', item, idx);
  });

  html += '</div></div>';

  html += '<div class="drinks-column">';

  html += `
    <div class="section-title category-title-drinks">
      DRINKS
    </div>

    <div
      class="menu-grid"
      data-category="drinks"
      style="grid-template-columns: repeat(2, 1fr);"
    >
  `;

  (menuItems.drinks || []).forEach(function (item, idx) {
    html += menuCardHtml('drinks', item, idx);
  });

  html += '</div></div></div>';

  // 5. Zalabya.
  renderCategory('dessert', 'ZALABYA (DESSERT)', 4);



  // 7. Any new categories appear after the existing categories.
  Object.keys(menuItems || {}).forEach(function (category) {
    const normalizedCategory = String(category || '')
      .trim()
      .toLowerCase();

    if (existingCategories.has(normalizedCategory)) {
      return;
    }

    const items = menuItems[category];

    if (!Array.isArray(items) || items.length === 0) {
      return;
    }

    const title = normalizedCategory
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, function (character) {
        return character.toUpperCase();
      });

    renderCategory(category, title, 4);
  });

  container.innerHTML = html;

  // Apply saved category colors after rebuilding the menu.
  if (typeof applyCategoryColorsToMenu === 'function') {
    applyCategoryColorsToMenu();
  }
}



/* =========================================================
   EXTRAS
   ========================================================= */

function renderExtras() {
  const container =
    document.getElementById('extrasGridContainer');

  if (!container) return;

  let html = '';

  (extrasItems || []).forEach(function (item) {
    const safeName =
      escapeHtmlPw(item.name);

    const safePrice =
      Number(item.price || 0);

    html += `
      <div
        class="item-card category-extras"
        data-category="extras"
        data-name="${safeName}"
        onclick="addItem(this.dataset.name, ${safePrice}, this.dataset.category)"
      >
        <span class="item-name">${safeName}</span>
        <span class="item-price">${safePrice.toFixed(2)} LE</span>
      </div>
    `;
  });

  container.innerHTML = html;
}

/* =========================================================
   MENU MANAGEMENT — DELETE SELECT
   ========================================================= */

function populateDeleteMenuSelect() {
  const select =
    document.getElementById('deleteMenuItemSelect');

  if (!select) return;

  select.innerHTML = '';

  Object.keys(menuItems).forEach(function (cat) {
    const arr = menuItems[cat];

    if (!Array.isArray(arr)) return;

    arr.forEach(function (item) {
      const opt = document.createElement('option');

      opt.value = 'menu:' + item.id;

      opt.textContent =
        (MENU_CATEGORY_LABELS[cat] || cat) +
        ' - ' +
        item.name +
        ' (' +
        Number(item.price).toFixed(2) +
        ' LE)';

      select.appendChild(opt);
    });
  });

  (extrasItems || []).forEach(function (item) {
    const opt = document.createElement('option');

    opt.value = 'extra:' + item.id;

    opt.textContent =
      (MENU_CATEGORY_LABELS.extras || 'Extras') +
      ' - ' +
      item.name +
      ' (' +
      Number(item.price).toFixed(2) +
      ' LE)';

    select.appendChild(opt);
  });

  populateMenuItemEditSelect();
}

function populateMenuItemEditSelect() {
  const select =
    document.getElementById('editMenuItemSelect');

  if (!select) return;

  const previousSelection = select.value;
  select.innerHTML = '';

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Select a menu item';
  select.appendChild(placeholder);

  Object.keys(menuItems).forEach(function (category) {
    const items = menuItems[category];

    if (!Array.isArray(items)) return;

    items.forEach(function (item) {
      const option = document.createElement('option');
      option.value = String(item.id);
      option.textContent =
        (MENU_CATEGORY_LABELS[category] || category) +
        ' - ' +
        item.name;
      select.appendChild(option);
    });
  });

  if (previousSelection) {
    select.value = previousSelection;
  }

  loadMenuItemForEdit();
}

function loadMenuItemForEdit() {
  const select =
    document.getElementById('editMenuItemSelect');

  const nameInput =
    document.getElementById('editMenuItemName');

  const priceInput =
    document.getElementById('editMenuItemPrice');

  const positionSelect =
    document.getElementById('editMenuItemPosition');

  if (!select || !nameInput || !priceInput || !positionSelect) {
    return;
  }

  let selectedItem = null;
  let selectedCategory = null;

  Object.keys(menuItems).some(function (category) {
    const items = menuItems[category];

    if (!Array.isArray(items)) return false;

    const item = items.find(function (entry) {
      return String(entry.id) === select.value;
    });

    if (!item) return false;

    selectedItem = item;
    selectedCategory = category;
    return true;
  });

  positionSelect.innerHTML = '';

  if (!selectedItem) {
    nameInput.value = '';
    priceInput.value = '';
    return;
  }

  nameInput.value = selectedItem.name;
  priceInput.value = String(selectedItem.price);

  const categoryItems = menuItems[selectedCategory];
  const currentIndex = categoryItems.findIndex(function (item) {
    return String(item.id) === String(selectedItem.id);
  });

  categoryItems.forEach(function (item, index) {
    const option = document.createElement('option');
    option.value = String(index + 1);
    option.textContent = `${index + 1}. ${item.name}`;
    option.selected = index === currentIndex;
    positionSelect.appendChild(option);
  });
}

async function saveMenuItemEdit() {
  if (
    typeof blockTuxPosMenuMutation === 'function' &&
    blockTuxPosMenuMutation('edit menu items')
  ) {
    return;
  }

  const select =
    document.getElementById('editMenuItemSelect');

  const nameInput =
    document.getElementById('editMenuItemName');

  const priceInput =
    document.getElementById('editMenuItemPrice');

  const positionSelect =
    document.getElementById('editMenuItemPosition');

  const saveButton =
    document.getElementById('saveMenuItemEditBtn');

  if (!select || !select.value || !nameInput || !priceInput || !positionSelect) {
    alert('Choose a menu item to edit.');
    return;
  }

  const name = nameInput.value.trim();
  const priceValue = priceInput.value.trim();
  const price = Number(priceValue);
  const newPosition = Number(positionSelect.value);

  if (
    !name ||
    !priceValue ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    alert('Enter a valid item name and price.');
    return;
  }

  let category = null;
  let item = null;

  Object.keys(menuItems).some(function (menuCategory) {
    const items = menuItems[menuCategory];

    if (!Array.isArray(items)) return false;

    const foundItem = items.find(function (entry) {
      return String(entry.id) === select.value;
    });

    if (!foundItem) return false;

    category = menuCategory;
    item = foundItem;
    return true;
  });

  if (!item || !category) {
    alert('The selected menu item could not be found.');
    populateMenuItemEditSelect();
    return;
  }

  const categoryItems = menuItems[category];

  if (
    !Number.isInteger(newPosition) ||
    newPosition < 1 ||
    newPosition > categoryItems.length
  ) {
    alert('Choose a valid position within this category.');
    return;
  }

  const reorderedItems = categoryItems.slice();
  const currentIndex = reorderedItems.findIndex(function (entry) {
    return String(entry.id) === String(item.id);
  });

  reorderedItems.splice(currentIndex, 1);
  reorderedItems.splice(newPosition - 1, 0, item);

  if (saveButton) {
    saveButton.disabled = true;
  }

  try {
    const updatedItem = await updateMenuItemInSupabase(
      item.id,
      name,
      price
    );

    if (!updatedItem) {
      throw new Error('The menu item update was not confirmed.');
    }

    item.name = updatedItem.name;
    item.price = Number(updatedItem.price);
    menuItems[category] = reorderedItems;

    const sortOrderSaved = await saveMenuSortOrder(category);

    if (sortOrderSaved === false) {
      throw new Error('The menu item position could not be saved.');
    }

    renderMenu();
    populateDeleteMenuSelect();
    alert('Menu item changes saved.');
  } catch (error) {
    console.error(
      'TUX POS — Failed to save menu item changes:',
      error
    );

    try {
      await loadMenuFromSupabase();
      renderMenu();
      populateDeleteMenuSelect();
    } catch (refreshError) {
      console.error(
        'TUX POS — Could not refresh menu after an edit failure:',
        refreshError
      );
    }

    alert(
      'Could not save the menu item changes. ' +
      String(error.message || 'Check the console for details.')
    );
  } finally {
    if (saveButton) {
      saveButton.disabled = false;
    }
  }
}

/* =========================================================
   DELETE MENU ITEM
   ========================================================= */


/* =========================================================
   DELETE MENU ITEM
   Deletes menu items and extras through Supabase.
   Removes a recipe only when no remaining menu item
   uses the same name.
   ========================================================= */

async function deleteMenuItem() {

  if (
    typeof blockTuxPosMenuMutation === 'function' &&
    blockTuxPosMenuMutation('delete menu items')
  ) {
    return;
  }

  const select =
    document.getElementById('deleteMenuItemSelect');

  if (!select || !select.value) {
    return;
  }

  const parts = select.value.split(':');
  const type = parts[0];
  const itemId = parts.slice(1).join(':');

  if (!itemId) {
    return;
  }

  /* =====================================================
     DELETE MENU ITEM
     ===================================================== */

  if (type === 'menu') {
    let foundItem = null;
    let foundCategory = null;

    Object.keys(menuItems).some(function (category) {
      const items = menuItems[category];

      if (!Array.isArray(items)) {
        return false;
      }

      const item = items.find(function (entry) {
        return String(entry.id) === String(itemId);
      });

      if (item) {
        foundItem = item;
        foundCategory = category;
        return true;
      }

      return false;
    });

    if (!foundItem) {
      alert('Menu item could not be found.');
      return;
    }

   if (
  !(await tuxConfirm(
    'Delete "' + foundItem.name + '" from the menu?'
  ))
) {
  return;
}

    try {
      // Step 1: Update the item in Supabase.
      const deletedItem =
        await deleteMenuItemFromSupabase(foundItem.id);

      if (!deletedItem) {
        throw new Error(
          'Supabase did not confirm the menu item deletion.'
        );
      }

      // Step 2: Remove the item from the local menu.
      menuItems[foundCategory] =
        menuItems[foundCategory].filter(function (item) {
          return String(item.id) !== String(foundItem.id);
        });

      // Step 3: Check whether another menu item still
      // uses the same name.
      const remainingMenuItemUsesName =
        Object.keys(menuItems).some(function (category) {
          const items = menuItems[category];

          if (!Array.isArray(items)) {
            return false;
          }

          return items.some(function (item) {
            return (
              String(item.name || '').trim().toLowerCase() ===
              String(foundItem.name || '').trim().toLowerCase()
            );
          });
        });

      // Step 4: Remove the recipe only when no remaining
      // menu item uses this name.
      if (!remainingMenuItemUsesName) {
        if (
          typeof recipes !== 'undefined' &&
          recipes &&
          Object.prototype.hasOwnProperty.call(
            recipes,
            foundItem.name
          )
        ) {
          delete recipes[foundItem.name];

          if (typeof saveRecipesToStorage === 'function') {
            saveRecipesToStorage();
          }
        }
      }

      // Step 5: Refresh the interface.
      renderMenu();
      renderExtras();
      populateRecipeItemSelect();
      populateDeleteMenuSelect();

      alert('Item deleted from the menu.');
    } catch (error) {
      console.error(
        'TUX POS — Failed to delete menu item:',
        error
      );

      alert(
        'Failed to delete the menu item. Please check the console.'
      );
    }

    return;
  }

  /* =====================================================
     DELETE EXTRA
     ===================================================== */

  if (type === 'extra') {
    const item = (extrasItems || []).find(function (entry) {
      return String(entry.id) === String(itemId);
    });

    if (!item) {
      alert('Extra could not be found.');
      return;
    }

    if (
      !confirm(
        'Delete "' + item.name + '" from the extras?'
      )
    ) {
      return;
    }

    try {
      // Step 1: Delete the extra through Supabase.
      const deletedExtra =
        await deleteExtraFromSupabase(item.id);

      if (!deletedExtra) {
        throw new Error(
          'Supabase did not confirm the extra deletion.'
        );
      }

      // Step 2: Remove the extra from local state.
      extrasItems = extrasItems.filter(function (extra) {
        return String(extra.id) !== String(item.id);
      });

      // Step 3: Refresh the interface.
      renderMenu();
      renderExtras();
      populateRecipeItemSelect();
      populateDeleteMenuSelect();

      alert('Extra deleted from the menu.');
    } catch (error) {
      console.error(
        'TUX POS — Failed to delete extra:',
        error
      );

      alert(
        'Failed to delete the extra. Please check the console.'
      );
    }
  }
}



/* =========================================================
   ADD NEW MENU ITEM
   ========================================================= */
/* =========================================================
   ADD NEW MENU ITEM
   Admin is view-only for menu management.
   ========================================================= */

async function addNewMenuItem() {

  // Check menu-management permissions first.
  if (
    typeof blockTuxPosMenuMutation === 'function' &&
    blockTuxPosMenuMutation('add menu items')
  ) {
    return;
  }

  const nameInput =
    document.getElementById('newMenuItemName');

  const priceInput =
    document.getElementById('newMenuItemPrice');

  const categoryInput =
    document.getElementById('newMenuItemCategory');

  if (!nameInput || !priceInput || !categoryInput) {
    alert('Menu item form could not be found.');
    return;
  }

  const name = nameInput.value.trim();
  const price = parseFloat(priceInput.value);
  const cat = categoryInput.value;

  if (!name || isNaN(price) || price < 0) {
    alert('Please enter a valid item name and price!');
    return;
  }

  try {

    let result;

    if (cat === 'extras') {

      result = await addExtraToSupabase(name, price);

      if (!result) {
        return;
      }

      renderExtras();

    } else {

      result = await addMenuItemToSupabase(
        name,
        price,
        cat
      );

      if (!result) {
        return;
      }

      renderMenu();
    }

    nameInput.value = '';
    priceInput.value = '';

    populateRecipeItemSelect();
    populateDeleteMenuSelect();

    alert('Item added successfully!');

  } catch (error) {

    console.error(
      'TUX POS — Failed to add menu item:',
      error
    );

    alert('Failed to add the item. Please check the console.');

  }
}

/* =========================================================
   CURRENT ORDER
   ========================================================= */

function addItem(name, price, category) {
  if (blockTuxPosCashierMutation('add items to the order')) {
    return;
  }

  if (!requireStaffLogin()) return;
  if (!requireActiveShift()) return;

  const existing = currentOrder.find(function (item) {
    return item.name === name;
  });

  if (existing) {
    existing.qty += 1;
    existing.category = existing.category || category;
  } else {
    currentOrder.push({
      name: name,
      price: price,
      qty: 1,
      category: category
    });
  }

  updateOrderUI();
}

async function addItemNote(index) {
  if (blockTuxPosCashierMutation('add notes to order items')) {
    return;
  }

  if (!requireStaffLogin()) return;

  const item = currentOrder[index];
  if (!item) return;

  const note = await tuxPrompt(
    'Add item note',
    'Enter a note for ' + item.name + ':',
    '',
    {
      placeholder: 'e.g. no tomato',
      confirmText: 'Add note'
    }
  );

  if (note === null || !note.trim()) return;

  if (!Array.isArray(item.notes)) {
    item.notes = [];
  }

  item.notes.push(note.trim());
  updateOrderUI();
}

function removeItemNote(itemIndex, noteIndex) {
  if (blockTuxPosCashierMutation('remove notes from order items')) {
    return;
  }

  if (!requireStaffLogin()) return;

  const item = currentOrder[itemIndex];

  if (!item || !Array.isArray(item.notes)) return;
  if (noteIndex < 0 || noteIndex >= item.notes.length) return;

  item.notes.splice(noteIndex, 1);

  if (item.notes.length === 0) {
    delete item.notes;
  }

  updateOrderUI();
}

function changeQty(index, delta) {
  if (blockTuxPosCashierMutation('change order quantities')) {
    return;
  }

  if (!requireStaffLogin()) return;
  if (!currentOrder[index]) return;

  currentOrder[index].qty += delta;

  if (currentOrder[index].qty <= 0) {
    currentOrder.splice(index, 1);
  }

  updateOrderUI();
}

function removeItem(index) {
  if (blockTuxPosCashierMutation('remove items from the order')) {
    return;
  }

  if (!requireStaffLogin()) return;
  if (!currentOrder[index]) return;

  currentOrder.splice(index, 1);
  updateOrderUI();
}

function cancelLastItem() {
  if (blockTuxPosCashierMutation('cancel order items')) {
    return;
  }

  if (!requireStaffLogin()) return;

  if (currentOrder.length > 0) {
    currentOrder.pop();
    updateOrderUI();
  } else {
    alert('Order is already empty!');
  }
}

/* =========================================================
   ORDER UI
   ========================================================= */

function updateOrderUI() {
  const container =
    document.getElementById('cartContent');

  const totalEl =
    document.getElementById('grandTotal');

  if (!container || !totalEl) return;

  if (currentOrder.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>No items yet</strong>
        Add products from the menu
      </div>
    `;

    totalEl.innerText = '0.00';
    calcRemaining();
    return;
  }

  let html = '';
  let total = 0;

  currentOrder.forEach(function (item, index) {
    const itemTotal = item.price * item.qty;
    total += itemTotal;

    const itemNotes = Array.isArray(item.notes)
      ? item.notes
          .map(function (note, noteIndex) {
            return {
              text: String(note).trim(),
              index: noteIndex
            };
          })
          .filter(function (note) {
            return note.text !== '';
          })
      : [];

    html += `
      <div class="cart-item">
        <div
          class="cart-item-name"
          style="width:40%;min-width:0;overflow:visible;white-space:normal;"
        >
          <div title="${escapeHtmlPw(item.name)}" style="overflow-wrap:anywhere;">
            ${escapeHtmlPw(item.name)}
          </div>
          ${itemNotes.length > 0
            ? `
                <div style="display:flex;flex-direction:column;gap:2px;margin-top:3px;color:#f1c40f;font-size:10px;font-weight:600;overflow-wrap:anywhere;">
                  ${itemNotes.map(function (note) {
                    return `
                      <div style="display:flex;align-items:flex-start;gap:4px;">
                        <span style="flex:1;">${escapeHtmlPw(note.text)}</span>
                        <button
                          type="button"
                          title="Delete note"
                          aria-label="Delete note: ${escapeHtmlPw(note.text)}"
                          onclick="removeItemNote(${index}, ${note.index})"
                          style="padding:0 3px;border:0;background:transparent;color:#e74c3c;font-size:12px;line-height:1;cursor:pointer;"
                        >🗑️</button>
                      </div>
                    `;
                  }).join('')}
              </div>
            `
            : ''}
          <button
            type="button"
            onclick="addItemNote(${index})"
            style="margin-top:4px;padding:2px 5px;background:#34495e;border:1px solid #526a82;border-radius:4px;color:#fff;font-size:9px;cursor:pointer;"
          >+ Add note</button>
        </div>

        <div class="cart-item-qty">
          <div class="qty-controls">
            <button
              class="qty-btn"
              onclick="changeQty(${index}, -1)"
            >-</button>

            <span class="cart-qty-value">${item.qty}</span>

            <button
              class="qty-btn"
              onclick="changeQty(${index}, 1)"
            >+</button>
          </div>
        </div>

        <span class="cart-item-total">
          ${itemTotal.toFixed(2)}

          <span
            class="cart-item-delete"
            onclick="removeItem(${index})"
            title="Delete"
          >🗑️</span>
        </span>
      </div>
    `;
  });

  container.innerHTML = html;
  totalEl.innerText = total.toFixed(2);

  calcRemaining();
}

/* =========================================================
   PAYMENT CALCULATION
   ========================================================= */



function calcRemaining() {
  const subtotal =
    parseFloat(
      document.getElementById('grandTotal')?.innerText
    ) || 0;

  const cash =
    parseFloat(
      document.getElementById('cashPaid')?.value
    ) || 0;

  const insta =
    parseFloat(
      document.getElementById('instaPaid')?.value
    ) || 0;

  const visa =
    parseFloat(
      document.getElementById('visaPaid')?.value
    ) || 0;

  const discount =
    Math.max(
      0,
      parseFloat(
        document.getElementById('discount')?.value
      ) || 0
    );

  // Delivery is excluded from Diff.
  const diff =
    subtotal - discount - cash - insta - visa;

  const diffText =
    document.getElementById('diffText');

  if (!diffText) return;

  diffText.innerText =
    'Diff: ' + diff.toFixed(2) + ' EGP';

  diffText.style.color =
    Math.abs(diff) < 0.01
      ? 'green'
      : '#ff4757';
}

function rejectCashierScientificNotation(input) {
  if (/[eE]/.test(input.value)) {
    input.value = '';
    calcRemaining();
  }
}

function preventCashierScientificNotationPaste(event) {
  const pastedText =
    event.clipboardData
      ? event.clipboardData.getData('text')
      : '';

  if (/[eE]/.test(pastedText)) {
    event.preventDefault();
  }
}

let cashierCustomerSuggestionsPromise = null;
let cashierCustomerSuggestions = [];

async function loadCashierCustomerSuggestions() {
    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
        throw new Error('Supabase client is unavailable.');
    }

    const [customersResult, ordersResult] = await Promise.all([
        supabaseClient
            .from('customers')
            .select('name, phone, address')
            .order('created_at', { ascending: false })
            .limit(500),
        supabaseClient
            .from('orders')
            .select('customer_name, customer_phone, customer_address')
            .order('created_at', { ascending: false })
            .limit(500)
    ]);

    if (customersResult.error) {
        console.warn(
            'TUX POS — Saved customer suggestions unavailable:',
            customersResult.error
        );
    }

    if (ordersResult.error) {
        console.warn(
            'TUX POS — Order customer suggestions unavailable:',
            ordersResult.error
        );
    }

    if (customersResult.error && ordersResult.error) {
        throw new Error('Customer suggestions could not be loaded.');
    }

    const suggestionsByKey = new Map();
    const records = [
        ...(Array.isArray(customersResult.data) ? customersResult.data : [])
            .map(customer => ({
                name: customer.name,
                phone: customer.phone,
                address: customer.address
            })),
        ...(Array.isArray(ordersResult.data) ? ordersResult.data : [])
            .map(order => ({
                name: order.customer_name,
                phone: order.customer_phone,
                address: order.customer_address
            }))
    ];

    records.forEach(customer => {
        const name = String(customer.name || '').trim();
        const phone = String(customer.phone || '').trim();
        const address = String(customer.address || '').trim();

        if (!name) return;

        const normalizedPhone = phone.replace(/\D/g, '');
        const key = normalizedPhone
            ? `phone:${normalizedPhone}`
            : `name:${name.toLowerCase()}`;
        const existing = suggestionsByKey.get(key);

        if (existing) {
            if (!existing.phone) existing.phone = phone;
            if (!existing.address) existing.address = address;
            return;
        }

        suggestionsByKey.set(key, { name, phone, address });
    });

    return Array.from(suggestionsByKey.values());
}

function setupOrderCustomerAutocomplete() {
    const nameInput = document.getElementById('orderCustomerName');
    const phoneInput = document.getElementById('orderCustomerPhone');
    const addressInput = document.getElementById('orderCustomerAddress');
    const datalist = document.getElementById('orderCustomerSuggestions');

    if (!nameInput || !phoneInput || !addressInput || !datalist) return;

    if (phoneInput.dataset.customerSuggestionsBound !== 'true') {
        phoneInput.addEventListener('input', () => {
            const enteredPhone = phoneInput.value.replace(/\D/g, '');
            if (!enteredPhone) return;

            const selectedCustomer = cashierCustomerSuggestions.find(customer =>
                customer.phone.replace(/\D/g, '') === enteredPhone
            );

            if (!selectedCustomer) return;

            nameInput.value = selectedCustomer.name;
            addressInput.value = selectedCustomer.address;
        });

        phoneInput.dataset.customerSuggestionsBound = 'true';
    }

    if (!cashierCustomerSuggestionsPromise) {
        cashierCustomerSuggestionsPromise =
            loadCashierCustomerSuggestions();
    }

    cashierCustomerSuggestionsPromise
        .then(suggestions => {
            cashierCustomerSuggestions = suggestions;
            datalist.innerHTML = '';
            suggestions.forEach(customer => {
                if (!customer.phone) return;

                const option = document.createElement('option');
                option.value = customer.phone;
                option.label = customer.address
                    ? `${customer.name} | ${customer.address}`
                    : customer.name;
                datalist.appendChild(option);
            });
        })
        .catch(error => {
            cashierCustomerSuggestionsPromise = null;
            console.warn(
                'TUX POS — Customer autocomplete is unavailable:',
                error
            );
        });
}

function refreshCashierCustomerSuggestions() {
    cashierCustomerSuggestionsPromise = null;

    const deliveryCheckbox =
        document.getElementById('isDeliveryOrder');

    if (deliveryCheckbox?.checked) {
        setupOrderCustomerAutocomplete();
    }
}

window.refreshCashierCustomerSuggestions =
    refreshCashierCustomerSuggestions;

function toggleDeliveryCustomerFields() {

    const checkbox = document.getElementById('isDeliveryOrder');
    const fields = document.getElementById('deliveryCustomerFields');

    if (!checkbox || !fields) return;

    setupOrderCustomerAutocomplete();

    fields.style.display = checkbox.checked
        ? 'flex'
        : 'none';

}






/* =========================================================
   CLEAR ORDER
   ========================================================= */



function clearOrder() {

  if (blockTuxPosCashierMutation('clear the current order')) {
    return;
  }

  // Clear current order items
  currentOrder = [];

  // Reset payment fields
  const cash = document.getElementById('cashPaid');
  const insta = document.getElementById('instaPaid');
  const visa = document.getElementById('visaPaid');
  const discount = document.getElementById('discount');

  if (cash) cash.value = 0;
  if (insta) insta.value = 0;
  if (visa) visa.value = 0;
  if (discount) discount.value = 0;

  [
    'orderCustomerName',
    'orderCustomerPhone',
    'orderCustomerAddress',
    'sendOrderWhatsApp'
  ].forEach(id => {
    const input = document.getElementById(id);

    if (input) {
      if (input.type === 'checkbox') {
        input.checked = false;
      } else {
        input.value = '';
      }
    }
  });

  // Refresh cashier UI
  updateOrderUI();

}




/* =========================================================
   SEND ORDER TO KITCHEN
   Blocks the order when any active stock item is low.
   ========================================================= */


/* =========================================================
   SEND ORDER TO KITCHEN
   1. Validate order and payment.
   2. Validate extra quantities.
   3. Validate ingredient availability.
   4. Save and send the order.
   ========================================================= */







function isMobileOrTabletDevice() {
    const userAgent = String(navigator.userAgent || '');

    return (
        /Android|iPhone|iPad|iPod|Mobile|Tablet|Windows Phone/i.test(
            userAgent
        ) ||
        (
            navigator.platform === 'MacIntel' &&
            Number(navigator.maxTouchPoints) > 1
        )
    );
}


let isSendingOrder = false;

async function sendOrder() {
    if (isSendingOrder) {
        return;
    }

    isSendingOrder = true;

    let sendButton = null;
    let wasDisabled = false;

    try {
        sendButton = document.querySelector(
            'button[onclick="sendOrder()"]'
        );
        wasDisabled = sendButton
            ? sendButton.disabled
            : false;

        if (sendButton) {
            sendButton.disabled = true;
        }

        await sendOrderOnce();
    } finally {
        isSendingOrder = false;

        if (sendButton) {
            sendButton.disabled = wasDisabled;
        }
    }
}



async function sendOrderOnce() {

    // Admin and Tux Admin are allowed to send orders.
    if (!requireActiveShift()) return;

    /* =====================================================
       AUTHORIZATION
       ===================================================== */

    const activeWorkers = getActiveWorkers();

    const activeRole =
        typeof getActiveRole === 'function'
            ? getActiveRole()
            : null;

    const isAdmin =
        activeRole === 'admin' ||
        activeRole === 'tuxadmin';

    if (!isAdmin && activeWorkers.length === 0) {
        alert('Please login as staff first.');
        openStaffLogin();
        return;
    }

    if (
        !Array.isArray(currentOrder) ||
        currentOrder.length === 0
    ) {
        alert('Order is empty!');
        return;
    }

    /* =====================================================
       STEP 1 — CALCULATE AND VALIDATE PAYMENT
       ===================================================== */

    const subtotal =
        parseFloat(
            document.getElementById('grandTotal')?.innerText
        ) || 0;

    const cash =
        parseFloat(
            document.getElementById('cashPaid')?.value
        ) || 0;

    const insta =
        parseFloat(
            document.getElementById('instaPaid')?.value
        ) || 0;

    const visa =
        parseFloat(
            document.getElementById('visaPaid')?.value
        ) || 0;

    const disc =
        parseFloat(
            document.getElementById('discount')?.value
        ) || 0;

    const deliveryFee =
        Math.max(
            0,
            parseFloat(
                document.getElementById('deliveryFee')?.value
            ) || 0
        );

    const isDeliveryOrder =
        document.getElementById('isDeliveryOrder')?.checked || false;

    const sendOrderWhatsApp =
        document.getElementById('sendOrderWhatsApp')?.checked || false;

    const customerName =
        document.getElementById('orderCustomerName')?.value.trim() || '';

    const customerPhone =
        document.getElementById('orderCustomerPhone')?.value.trim() || '';

    const customerAddress =
        document.getElementById('orderCustomerAddress')?.value.trim() || '';

    if (isDeliveryOrder) {

        if (!customerName || !customerPhone || !customerAddress) {
            alert('Please enter the customer name, phone number, and address.');
            return;
        }

    }

    if (sendOrderWhatsApp) {
        const whatsappDigits = customerPhone.replace(/\D/g, '');

        if (!isDeliveryOrder || !customerName || !customerAddress) {
            alert(
                'Please enter the delivery customer name, phone number, and address before sending on WhatsApp.'
            );
            return;
        }

        if (whatsappDigits.length < 7 || whatsappDigits.length > 15) {
            alert(
                'Please enter a valid WhatsApp number with country code.'
            );
            return;
        }
    }

    if (
        !Number.isFinite(subtotal) ||
        !Number.isFinite(cash) ||
        !Number.isFinite(insta) ||
        !Number.isFinite(visa) ||
        !Number.isFinite(disc) ||
        !Number.isFinite(deliveryFee)
    ) {
        alert('Please enter valid payment amounts.');
        return;
    }

    if (
        subtotal < 0 ||
        cash < 0 ||
        insta < 0 ||
        visa < 0 ||
        disc < 0 ||
        deliveryFee < 0
    ) {
        alert(
            'Food subtotal, payments, discount, and delivery cannot be negative.'
        );
        return;
    }

    if (disc > subtotal) {
        alert('Discount cannot exceed the food subtotal.');
        return;
    }

    const total =
        subtotal - disc + deliveryFee;

    const paid =
        cash + insta + visa;

    const expectedFoodPayment =
        subtotal - disc;

    const diff =
        expectedFoodPayment - paid;

    if (Math.abs(diff) > 0.01) {

        alert(
            'Payment does not match the food subtotal!\n\n' +
            'Food Subtotal: ' + subtotal.toFixed(2) + ' EGP\n' +
            'Discount: ' + disc.toFixed(2) + ' EGP\n' +
            'Delivery: ' + deliveryFee.toFixed(2) + ' EGP\n' +
            'Food Payment Required: ' +
            expectedFoodPayment.toFixed(2) + ' EGP\n' +
            'Paid: ' + paid.toFixed(2) + ' EGP\n' +
            'Diff: ' + diff.toFixed(2) + ' EGP'
        );

        return;
    }

    let totalSandwichesCount = 0;
    let totalFriesExtrasCount = 0;

    currentOrder.forEach(function (item) {
        const itemName =
            String(item.name || '').trim().toLowerCase();

        if (
            itemName.includes('smashed') ||
            itemName.includes('tuxify') ||
            itemName.includes('hawawshi') ||
            itemName.includes('double double') ||
            itemName.includes('single double') ||
            itemName.includes('quad') ||
            itemName.includes('johnny') ||
            itemName.includes('twowawshi')
        ) {
            totalSandwichesCount += Number(item.qty || 0);
        }

        if (
            String(item.category || '').trim().toLowerCase() === 'fries' &&
            itemName.startsWith('extra')
        ) {
            totalFriesExtrasCount += Number(item.qty || 0);
        }
    });

    if (totalFriesExtrasCount > totalSandwichesCount) {
        alert(
            'Warning: Extra items (Wedges, Tux Fries, Doppy Fries) cannot exceed the number of sandwiches in the order!'
        );
        return;
    }

    let whatsappWindow = null;

    if (sendOrderWhatsApp) {
        whatsappWindow = window.open('about:blank', '_blank');

        if (!whatsappWindow) {
            alert(
                'Please allow pop-ups for this site to open WhatsApp, then try sending the order again.'
            );
            return;
        }
    }

    /* =====================================================
       STEP 2 — PREPARE ORDER
       ===================================================== */

    const currentWorker =
        activeWorkers[0] || null;

    const orderStaffId =
        currentWorker
            ? currentWorker.id
            : (
                typeof activeAdminId !== 'undefined'
                    ? activeAdminId
                    : null
            );

    const orderStaffName =
        currentWorker
            ? currentWorker.name
            : (
                activeRole === 'tuxadmin'
                    ? 'Tux Admin'
                    : 'Admin'
            );

    const orderData = {

        items: [...currentOrder],

        subtotal: subtotal,
        total: total,

        cashPaid: cash,
        instaPaid: insta,
        visaPaid: visa,

        discount: disc,
        deliveryFee: deliveryFee,
        isDeliveryOrder: isDeliveryOrder,
        customerName: customerName,
        customerPhone: customerPhone,
        customerAddress: isDeliveryOrder ? customerAddress : '',

        time: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        }),

        status: 'preparing',

        staffId: orderStaffId,
        staffName: orderStaffName,

        activeStaff: activeWorkers.map(function (worker) {
            return {
                id: worker.id,
                name: worker.name
            };
        })

    };

    /* =====================================================
       STEP 3 — SAVE TO SUPABASE
       ===================================================== */

    let savedOrder;

    try {

        savedOrder =
            await saveOrderToSupabase(orderData);

    } catch (error) {

        console.error(
            'TUX POS — Failed to save order:',
            error
        );

        if (whatsappWindow && !whatsappWindow.closed) {
            whatsappWindow.close();
        }

        alert(
            'Failed to send the order to the kitchen. Please try again.'
        );

        return;

    }

    if (!savedOrder) {

        if (whatsappWindow && !whatsappWindow.closed) {
            whatsappWindow.close();
        }

        return;

    }

    /* =====================================================
       STEP 5 — UPDATE LOCAL ORDER LISTS
       ===================================================== */

    orderData.supabaseId = savedOrder.id;
    orderData.orderNum = Number(savedOrder.order_number);

    let whatsappOpened = false;

    if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.location.href =
            buildWhatsAppOrderUrl(orderData);
        whatsappOpened = true;
    }

    kitchenOrders.unshift(orderData);
    completedSales.unshift(orderData);

    renderSalesReport();
    saveCurrentShiftData();

    if (!isMobileOrTabletDevice()) {
        if (typeof printKitchenOrder === 'function') {
            printKitchenOrder(0, 2, true).catch(function (error) {
                console.error(
                    'Kitchen order printing failed:',
                    error
                );
            });
        } else {
            console.error(
                'Kitchen order printing is unavailable.'
            );
        }
    }

    // SUCCESS TOAST
    showToast(
        'Order #' + orderData.orderNum + ' sent to kitchen successfully!',
        'success'
    );

    /* =====================================================
       STEP 6 — CLEAR CURRENT ORDER AND NOTE
       ===================================================== */

    clearOrder();

    [
        'cashPaid',
        'instaPaid',
        'visaPaid',
        'discount',
        'deliveryFee'
    ].forEach(function (id) {

        const input =
            document.getElementById(id);

        if (input) {

            input.value = '';

            input.dispatchEvent(
                new Event('input', {
                    bubbles: true
                })
            );

            input.dispatchEvent(
                new Event('change', {
                    bubbles: true
                })
            );

        }

    });

}











/* =========================================================
   GAM3YA
   ========================================================= */

/* =========================================================
   GAM3YA
   1. Validate worker and shift.
   2. Confirm worker password.
   3. Check required ingredient stock.
   4. Save Gam3ya to Supabase.
   5. Deduct stock after successful save.
   ========================================================= */


/* =========================================================
   SEND TO GAMIYA
   1. Validate worker and shift.
   2. Confirm worker password.
   3. Allow insufficient stock for Gam3ya meals.
   4. Save Gam3ya to Supabase.
   5. Deduct stock after successful save.
   ========================================================= */



async function sendToGamiya() {

  if (
    blockTuxPosCashierMutation(
      'register Gam3ya meals'
    )
  ) {
    return;
  }

  if (!requireStaffLogin()) return;
  if (!requireActiveShift()) return;

  if (
    !Array.isArray(currentOrder) ||
    currentOrder.length === 0
  ) {
    alert('Order is empty!');
    return;
  }

  /* =====================================================
     STEP 1 — CONFIRM WORKER PASSWORD
     ===================================================== */

  let password = prompt(
    "Enter the worker's password to confirm this is his Gam3ya meal:"
  );

  if (password === null) return;

  password = password.trim();

  if (!password) {
    alert('Please enter a password.');
    return;
  }

  const worker = workersList.find(function (w) {
    return String(w.password) === String(password);
  });

  let workerIdForRecord = null;
  let workerNameForRecord = '';

  if (worker) {

    workerIdForRecord = worker.id;
    workerNameForRecord = worker.name;

  } else if (
    typeof adminAccount !== 'undefined' &&
    adminAccount &&
    String(password) === String(adminAccount.password)
  ) {

    workerIdForRecord = 'admin_account';
    workerNameForRecord = adminAccount.name;

  } else {

    alert('Incorrect password!');
    return;

  }

  /* =====================================================
     STEP 2 — CALCULATE MEAL TOTAL
     ===================================================== */

  let total = 0;

  currentOrder.forEach(function (item) {

    total +=
      Number(item.price || 0) *
      Number(item.qty || 0);

  });

  /* =====================================================
     STEP 3 — CHECK STOCK

     Insufficient stock is informational only.
     It must not prevent a Gam3ya order.
     ===================================================== */

  try {

    if (
      typeof getCashierLowStockItems === 'function'
    ) {

      const lowStockItems =
        getCashierLowStockItems(currentOrder);

      if (
        Array.isArray(lowStockItems) &&
        lowStockItems.length > 0
      ) {

        console.warn(
          'TUX POS — Gam3ya meal has insufficient stock. Proceeding with registration:',
          lowStockItems
        );

      }

    }

  } catch (error) {

    console.warn(
      'TUX POS — Gam3ya stock warning check failed. Continuing:',
      error
    );

  }

  /* =====================================================
     STEP 4 — RESOLVE PRODUCT IDS

     Use existing IDs when available.
     Otherwise, match against the loaded Supabase menu.
     ===================================================== */

  const recordItems = currentOrder.map(function (item) {

    let productId = String(
      item.product_id ??
      item.productId ??
      item.menu_item_id ??
      item.menuItemId ??
      item.id ??
      ''
    ).trim();

    if (!productId) {

      Object.keys(menuItems || {}).some(function (category) {

        const categoryItems = menuItems[category];

        if (!Array.isArray(categoryItems)) {
          return false;
        }

        const found = categoryItems.find(function (menuItem) {

          return (
            String(menuItem.name).trim().toLowerCase() ===
            String(item.name).trim().toLowerCase()
          );

        });

        if (found && found.id) {

          productId = String(found.id).trim();

          return true;

        }

        return false;

      });

      if (!productId) {
        const foundExtra = (extrasItems || []).find(function (extra) {
          return (
            String(extra.name).trim().toLowerCase() ===
            String(item.name).trim().toLowerCase()
          );
        });

        if (foundExtra && foundExtra.id) {
          productId = String(foundExtra.id).trim();
        }
      }

    }

    return {

      product_id:
        productId || null,

      productId:
        productId || null,

      menu_item_id:
        productId || null,

      name:
        item.name,

      price:
        Number(item.price || 0),

      qty:
        Number(item.qty || 0)

    };

  });

  /* =====================================================
     STEP 5 — VALIDATE PRODUCT IDS
     ===================================================== */

  const missingProductIds = recordItems.filter(function (item) {
    return !item.product_id;
  });

  if (missingProductIds.length > 0) {

    console.error(
      'TUX POS — Gam3ya items could not be matched to menu products:',
      {
        missingProductIds: missingProductIds,
        currentOrder: currentOrder,
        menuItems: menuItems
      }
    );

    alert(
      'Cannot register Gam3ya stock deduction yet.\n\n' +
      'Some cart items could not be matched to Supabase menu products.\n\n' +
      'Check the browser console for the affected products.'
    );

    return;

  }

  /* =====================================================
     STEP 6 — PREPARE GAM3YA RECORD
     ===================================================== */

  const record = {

    shiftId:
      currentShift ? currentShift.id : null,

    workerId:
      workerIdForRecord,

    workerName:
      workerNameForRecord,

    items:
      recordItems,

    total:
      total,

    time:
      new Date().toLocaleTimeString(
        [],
        {
          hour: '2-digit',
          minute: '2-digit'
        }
      ),

    date:
      new Date().toLocaleDateString()

  };

  /* =====================================================
     STEP 7 — SAVE GAM3YA TO SUPABASE
     ===================================================== */

  let savedGamiya;

  try {

    savedGamiya =
      await saveGamiyaToSupabase(record);

  } catch (error) {

    console.error(
      'TUX POS — Failed to save Gam3ya:',
      error
    );

    alert(
      'Failed to register the Gam3ya meal.\n\n' +
      (error.message || String(error))
    );

    return;

  }

  if (!savedGamiya) {
    return;
  }

  /* =====================================================
     STEP 8 — DEDUCT STOCK

     The deduction service uses product IDs to find
     recipes and deduct the required ingredients.
     ===================================================== */

  let deductionSucceeded = false;

  try {

    deductionSucceeded = await deductStockForOrder({

      supabaseId:
        savedGamiya.id,

      type:
        'gamiya',

      isGamiya:
        true,

      workerName:
        workerNameForRecord,

      items:
        recordItems

    });

  } catch (error) {

    console.error(
      'TUX POS — Gam3ya stock deduction failed:',
      error
    );

    alert(
      'Gam3ya was registered, but stock deduction failed.\n\n' +
      (error.message || String(error))
    );

    return;

  }

  if (deductionSucceeded !== true) {

    console.error(
      'TUX POS — Gam3ya was saved, but stock deduction did not complete.',
      {
        gamiyaId: savedGamiya.id,
        items: recordItems
      }
    );

    alert(
      'Gam3ya was registered, but stock deduction failed.\n\n' +
      'Check the browser console for the exact error.'
    );

    return;

  }

  /* =====================================================
     STEP 9 — CONFIRM SUCCESS
     ===================================================== */

  alert(
    workerNameForRecord +
    "'s meal has been registered in Gam3ya and deducted from stock."
  );

  clearOrder();

}




/* =========================================================
   GAM3YA VIEW
   ADMIN / TUX ADMIN ONLY
   ========================================================= */

function renderGamiyaView() {
  if (typeof getActiveRole === 'function') {
    const role = getActiveRole();

    if (role !== 'admin' && role !== 'tuxadmin') {
      return;
    }
  }

  const tbody =
    document.getElementById('gamiyaTableBody');

  const totalOrdersEl =
    document.getElementById('gamiyaTotalOrders');

  const totalItemsEl =
    document.getElementById('gamiyaTotalItems');

  const totalValueEl =
    document.getElementById('gamiyaTotalValue');

  const workerFilter =
    document.getElementById('gamiyaWorkerFilter');

  if (!tbody) return;

  if (workerFilter) {
    const oldValue = workerFilter.value || 'all';

    workerFilter.innerHTML =
      '<option value="all">All Workers</option>';

    (workersList || []).forEach(function (worker) {
      const option = document.createElement('option');

      option.value = worker.id;
      option.textContent = worker.name;

      workerFilter.appendChild(option);
    });

    if (
      typeof adminAccount !== 'undefined' &&
      adminAccount
    ) {
      const adminOption = document.createElement('option');

      adminOption.value = 'admin_account';
      adminOption.textContent = adminAccount.name + ' (Admin)';

      workerFilter.appendChild(adminOption);
    }

    if (
      [...workerFilter.options].some(function (option) {
        return String(option.value) === String(oldValue);
      })
    ) {
      workerFilter.value = oldValue;
    }
  }

  const selectedWorker =
    workerFilter ? workerFilter.value : 'all';

  const safeGamiyaOrders =
    Array.isArray(gamiyaOrders) ? gamiyaOrders : [];

  const orders =
    selectedWorker === 'all'
      ? safeGamiyaOrders
      : safeGamiyaOrders.filter(function (rec) {
        return String(rec.workerId) === String(selectedWorker);
      });

  if (orders.length === 0) {
    tbody.innerHTML =
      '<tr>' +
      '<td colspan="4" style="text-align:center; color:#666;">' +
      (
        selectedWorker === 'all'
          ? 'No staff meals recorded yet'
          : 'No Gam3ya meals recorded for this worker'
      ) +
      '</td>' +
      '</tr>';

    if (totalOrdersEl) totalOrdersEl.innerText = '0';
    if (totalItemsEl) totalItemsEl.innerText = '0';
    if (totalValueEl) totalValueEl.innerText = '0.00 LE';

    return;
  }

  let html = '';
  let totalItemsCount = 0;
  let totalValue = 0;

  orders.forEach(function (rec) {
    const safeItems =
      Array.isArray(rec.items) ? rec.items : [];

    const itemsText = safeItems.map(function (item) {
      return (
        escapeHtmlPw(item.name) +
        ' (x' +
        Number(item.qty || 0) +
        ')'
      );
    }).join(', ');

    safeItems.forEach(function (item) {
      totalItemsCount += Number(item.qty || 0);
    });

    totalValue += Number(rec.total || 0);

    html +=
      '<tr>' +
      '<td>' +
      escapeHtmlPw(rec.date) +
      ' - ' +
      escapeHtmlPw(rec.time) +
      '</td>' +
      '<td><strong>' +
      escapeHtmlPw(rec.workerName) +
      '</strong></td>' +
      '<td>' +
      itemsText +
      '</td>' +
      '<td style="color:#16a085; font-weight:bold;">' +
      Number(rec.total || 0).toFixed(2) +
      ' LE</td>' +
      '</tr>';
  });

  tbody.innerHTML = html;

  if (totalOrdersEl) {
    totalOrdersEl.innerText = orders.length;
  }

  if (totalItemsEl) {
    totalItemsEl.innerText = totalItemsCount;
  }

  if (totalValueEl) {
    totalValueEl.innerText =
      totalValue.toFixed(2) + ' LE';
  }
}

/* =========================================================
   WHATSAPP ORDER MESSAGE
   ========================================================= */

function buildWhatsAppOrderUrl(order) {
  const phone = String(order.customerPhone || '').replace(/\D/g, '');
  const messageLines = [
    'TUX Restaurant',
    'Tel: 01151960048',
    '',
    'Thank you for choosing TUX! Your order is currently being prepared.',
    '',
    `Order No.: ${order.orderNum}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Delivery address: ${order.customerAddress}`,
    '',
    'Order Details:'
  ];

  (Array.isArray(order.items) ? order.items : []).forEach(function (item) {
    const itemTotal =
      Number(item.price || 0) * Number(item.qty || 0);

    messageLines.push(
      `- ${item.qty}x ${item.name} = ${itemTotal.toFixed(2)} EGP`
    );

    if (Array.isArray(item.notes)) {
      item.notes
        .filter(note => String(note).trim() !== '')
        .forEach(note => messageLines.push(`  Note: ${note}`));
    }

    if (Array.isArray(item.extras)) {
      item.extras.forEach(function (extra) {
        const extraName =
          extra.name || extra.title || 'Extra';
        const extraPrice = Number(extra.price || 0);

        messageLines.push(
          `  + ${extraName} = ${extraPrice.toFixed(2)} EGP`
        );
      });
    }
  });

  messageLines.push(
    '',
    `Delivery fee: ${Number(order.deliveryFee || 0).toFixed(2)} EGP`,
    `Total: ${Number(order.total || 0).toFixed(2)} EGP`,
    '',
    'We appreciate your order and hope you enjoy your meal!'
  );

  return `https://wa.me/${phone}?text=${encodeURIComponent(messageLines.join('\n'))}`;
}