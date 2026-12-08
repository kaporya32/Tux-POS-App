/* =========================================================
   TUX POS — MOBILE NAVIGATION
   ========================================================= */


/* =========================================================
   TOGGLE MOBILE NAVIGATION
   ========================================================= */

function toggleMobileNav() {

  const navTabs =
    document.getElementById('mainNavTabs');

  const toggleButton =
    document.getElementById('mobileNavToggle');

  if (!navTabs || !toggleButton) {
    return;
  }

  const isOpen =
    navTabs.classList.toggle('mobile-nav-open');

  toggleButton.classList.toggle(
    'open',
    isOpen
  );

  toggleButton.setAttribute(
    'aria-expanded',
    String(isOpen)
  );

}


/* =========================================================
   CLOSE MENU AFTER SELECTING AN ITEM
   ========================================================= */

document.addEventListener('click', function(event) {

  const navTabs =
    document.getElementById('mainNavTabs');

  const toggleButton =
    document.getElementById('mobileNavToggle');

  if (!navTabs || !toggleButton) {
    return;
  }

  if (window.innerWidth > 900) {
    return;
  }

  if (
    event.target.closest('#mainNavTabs') &&
    event.target.closest('button')
  ) {

    navTabs.classList.remove(
      'mobile-nav-open'
    );

    toggleButton.classList.remove('open');

    toggleButton.setAttribute(
      'aria-expanded',
      'false'
    );

    return;

  }


  /* =====================================================
     CLOSE WHEN CLICKING OUTSIDE
     ===================================================== */

  if (
    !event.target.closest('#mainNavTabs') &&
    !event.target.closest('#mobileNavToggle')
  ) {

    navTabs.classList.remove(
      'mobile-nav-open'
    );

    toggleButton.classList.remove('open');

    toggleButton.setAttribute(
      'aria-expanded',
      'false'
    );

  }

});


/* =========================================================
   CLOSE MENU WHEN RESIZING TO DESKTOP
   ========================================================= */

window.addEventListener('resize', function() {

  if (window.innerWidth > 900) {

    const navTabs =
      document.getElementById('mainNavTabs');

    const toggleButton =
      document.getElementById('mobileNavToggle');


    if (navTabs) {

      navTabs.classList.remove(
        'mobile-nav-open'
      );

    }


    if (toggleButton) {

      toggleButton.classList.remove('open');

      toggleButton.setAttribute(
        'aria-expanded',
        'false'
      );

    }

  }

});


console.log(
  'TUX POS — Mobile Navigation module loaded.'
);