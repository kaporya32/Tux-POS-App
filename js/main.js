/* =========================================================
   TUX POS — MAIN APPLICATION LOADER

   Loads application modules in the correct order.
   ========================================================= */


/* =========================================================
   SCRIPT LOADER
   ========================================================= */

function loadTuxScript(src) {

  return new Promise((resolve, reject) => {

    const script = document.createElement('script');

    script.src = src;

    script.onload = function () {

      console.log(
        'TUX POS — Module loaded:',
        src
      );

      resolve();

    };

    script.onerror = function () {

      reject(
        new Error(
          'Failed to load application module: ' + src
        )
      );

    };

    document.body.appendChild(script);

  });

}


/* =========================================================
   LOAD APPLICATION MODULES
   ========================================================= */

async function loadTuxApplicationModules() {

  try {

    console.log(
      'TUX POS — Loading application modules...'
    );


    /* =====================================================
       THEME
       ===================================================== */

    await loadTuxScript(
      'js/app/theme.js'
    );


    /* =====================================================
       SHIFT HISTORY
       ===================================================== */

    await loadTuxScript(
      'js/app/shiftHistory.js'
    );


    /* =====================================================
       MOBILE NAVIGATION
       ===================================================== */

    await loadTuxScript(
      'js/app/mobileNavigation.js'
    );


    /* =====================================================
       APPLICATION STARTUP
       ===================================================== */

    await loadTuxScript(
      'js/app/startup.js'
    );


    /* =====================================================
       SUCCESS
       ===================================================== */

    console.log(
      'TUX POS — All application modules loaded successfully.'
    );


  } catch (error) {

    console.error(
      'TUX POS — Application module loading failed:',
      error
    );

    if (typeof window.hideAppStartupLoader === 'function') {
      window.hideAppStartupLoader();
    }

    alert(
      'TUX POS could not start. ' +
      'Please refresh the page.'
    );

  }

}


/* =========================================================
   START APPLICATION MODULE LOADING
   ========================================================= */

loadTuxApplicationModules();