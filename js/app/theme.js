/* =========================================================
   TUX POS — NAVBAR THEME TOGGLE
   Applies theme across the application
   Saves selection in localStorage
   ========================================================= */

const TUX_THEME_STORAGE_KEY = 'tuxPosTheme';


/* =========================================================
   APPLY THEME
   ========================================================= */

function setTuxTheme(theme) {

  const selectedTheme =
    theme === 'light' ? 'light' : 'dark';

  const navbar =
    document.querySelector('.top-nav');

  const cashier =
    document.getElementById('cashier-view');

  const root = document.documentElement;

  if (root) {
    root.setAttribute('data-theme', selectedTheme);
  }

  if (navbar) {
    navbar.setAttribute(
      'data-theme',
      selectedTheme
    );
  }

  if (cashier) {
    cashier.setAttribute(
      'data-theme',
      selectedTheme
    );
  }

  try {

    localStorage.setItem(
      TUX_THEME_STORAGE_KEY,
      selectedTheme
    );

  } catch (error) {

    console.warn(
      'Unable to save TUX POS theme:',
      error
    );

  }

  updateTuxThemeButton(selectedTheme);

}


/* =========================================================
   UPDATE NAVBAR BUTTON LABEL
   ========================================================= */

function updateTuxThemeButton(theme) {

  const button =
    document.getElementById('tuxThemeToggle');

  if (!button) {
    return;
  }

  if (theme === 'light') {

    button.textContent = '🌙 Dark Mode';

    button.title =
      'Switch to dark mode';

  } else {

    button.textContent = '☀️ Light Mode';

    button.title =
      'Switch to light mode';

  }

  button.setAttribute(
    'aria-label',
    button.title
  );

}


/* =========================================================
   TOGGLE THEME
   ========================================================= */

function toggleTuxTheme() {

  const navbar =
    document.querySelector('.top-nav');

  const cashier =
    document.getElementById('cashier-view');

  const currentTheme =
    document.documentElement?.getAttribute('data-theme') ||
    navbar?.getAttribute('data-theme') ||
    cashier?.getAttribute('data-theme') ||
    getSavedTuxTheme();

  const nextTheme =
    currentTheme === 'light'
      ? 'dark'
      : 'light';

  setTuxTheme(nextTheme);

}


/* =========================================================
   GET SAVED THEME
   ========================================================= */

function getSavedTuxTheme() {

  try {

    const savedTheme =
      localStorage.getItem(
        TUX_THEME_STORAGE_KEY
      );

    return savedTheme === 'light'
      ? 'light'
      : 'dark';

  } catch (error) {

    return 'dark';

  }

}


/* =========================================================
   INITIALIZE THEME
   ========================================================= */

function initializeTuxTheme() {

  setTuxTheme(getSavedTuxTheme());

}


/* =========================================================
   STARTUP
   ========================================================= */

if (document.readyState === 'loading') {

  document.addEventListener(
    'DOMContentLoaded',
    initializeTuxTheme,
    { once: true }
  );

} else {

  initializeTuxTheme();

}


console.log(
  'TUX POS — Theme module loaded.'
);