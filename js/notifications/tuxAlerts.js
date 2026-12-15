/* =========================================================
   TUX POS — GLOBAL NOTIFICATION SYSTEM
   ========================================================= */


/* =========================================================
   GLOBAL STATE
   ========================================================= */

let tuxAlertQueue = [];
let tuxAlertIsOpen = false;
let tuxAlertCurrentResolve = null;
let tuxAlertActiveKeyHandler = null;
let tuxAlertActiveInput = null;
let tuxAlertModalObserver = null;


/* =========================================================
   NOTIFICATION CONFIGURATION
   ========================================================= */

function getTuxAlertConfig(type) {

    const configs = {

        success: {
            title: 'Success',
            icon: '✓',
            className: 'tux-alert-success'
        },

        error: {
            title: 'Something Went Wrong',
            icon: '✕',
            className: 'tux-alert-error'
        },

        warning: {
            title: 'Warning',
            icon: '!',
            className: 'tux-alert-warning'
        },

        info: {
            title: 'Notification',
            icon: 'i',
            className: 'tux-alert-info'
        },

        confirm: {
            title: 'Confirm Action',
            icon: '?',
            className: 'tux-alert-confirm'
        },

        prompt: {
            title: 'Enter Information',
            icon: '✎',
            className: 'tux-alert-prompt'
        }

    };

    return configs[type] || configs.info;

}


/* =========================================================
   SHOW NOTIFICATION
   ========================================================= */

function tuxAlert(message, type = 'info', options = {}) {

    return new Promise(function (resolve) {

        tuxAlertQueue.push({

            message: String(message ?? ''),
            type: type,
            options: options,
            resolve: resolve

        });

        processTuxAlertQueue();

    });

}


/* =========================================================
   CONFIRMATION API
   ========================================================= */

function tuxConfirm(message, options = {}) {

    return tuxAlert(

        message,

        'confirm',

        {
            title: options.title || 'Confirm Action',
            confirmText: options.confirmText || 'Confirm',
            cancelText: options.cancelText || 'Cancel'
        }

    );

}


/* =========================================================
   PROMPT API
   ========================================================= */

function tuxPrompt(
    title,
    message,
    defaultValue = '',
    options = {}
) {

    return tuxAlert(

        message,

        'prompt',

        {
            title: title || 'Enter Information',

            confirmText: options.confirmText || 'Submit',

            cancelText: options.cancelText || 'Cancel',

            defaultValue: String(defaultValue ?? ''),

            placeholder: options.placeholder || '',

            inputType: options.inputType || 'text',

            maxLength: options.maxLength || 500,

            required: options.required === true

        }

    );

}


/* =========================================================
   PROMPT INPUT STYLES
   ========================================================= */

function injectTuxPromptStyles() {

    if (document.getElementById('tuxPromptStyles')) {
        return;
    }

    const style = document.createElement('style');

    style.id = 'tuxPromptStyles';

    style.textContent = `

        .tux-prompt-input {

            width: 100%;
            box-sizing: border-box;

            margin-top: 18px;
            padding: 13px 15px;

            background: #0b0f14;

            border: 1px solid #343b45;
            border-radius: 9px;

            color: #ffffff;

            font-size: 15px;
            font-family: inherit;

            outline: none;

            transition: border-color 0.2s ease,
                        box-shadow 0.2s ease;

        }

        .tux-prompt-input:focus {

            border-color: #dc3545;

            box-shadow: 0 0 0 3px rgba(220, 53, 69, 0.15);

        }

        .tux-prompt-input::placeholder {

            color: #7d8794;

        }

    `;

    document.head.appendChild(style);

}


/* =========================================================
   PROCESS NOTIFICATION QUEUE
   ========================================================= */

function processTuxAlertQueue() {

    if (tuxAlertIsOpen || tuxAlertQueue.length === 0) {
        return;
    }

    const modal = document.getElementById('tuxAlertModal');
    const title = document.getElementById('tuxAlertTitle');
    const message = document.getElementById('tuxAlertMessage');
    const icon = document.getElementById('tuxAlertIcon');

    const confirmButton = document.getElementById(
        'tuxAlertConfirmBtn'
    );

    const cancelButton = document.getElementById(
        'tuxAlertCancelBtn'
    );

    if (
        !modal ||
        !title ||
        !message ||
        !icon ||
        !confirmButton ||
        !cancelButton
    ) {

        if (!tuxAlertModalObserver && document.documentElement) {
            tuxAlertModalObserver = new MutationObserver(function () {
                if (
                    document.getElementById('tuxAlertModal') &&
                    document.getElementById('tuxAlertConfirmBtn') &&
                    document.getElementById('tuxAlertCancelBtn')
                ) {
                    tuxAlertModalObserver.disconnect();
                    tuxAlertModalObserver = null;
                    processTuxAlertQueue();
                }
            });

            tuxAlertModalObserver.observe(
                document.documentElement,
                {
                    childList: true,
                    subtree: true
                }
            );
        }

        return;

    }


    /* =====================================================
       GET CURRENT NOTIFICATION
       ===================================================== */

    const item = tuxAlertQueue.shift();

    const config = getTuxAlertConfig(item.type);

    tuxAlertIsOpen = true;

    tuxAlertCurrentResolve = item.resolve;


    /* =====================================================
       UPDATE MODAL CONTENT
       ===================================================== */

    title.textContent =
        item.options.title || config.title;

    message.textContent = item.message;

    icon.textContent = config.icon;

    icon.className =
        'tux-alert-icon ' + config.className;

    confirmButton.textContent =
        item.options.confirmText || 'OK';

    cancelButton.textContent =
        item.options.cancelText || 'Cancel';

    cancelButton.style.display =
        item.type === 'confirm' ||
        item.type === 'prompt'
            ? ''
            : 'none';


    /* =====================================================
       REMOVE OLD INPUT
       ===================================================== */

    if (tuxAlertActiveInput) {

        tuxAlertActiveInput.remove();

        tuxAlertActiveInput = null;

    }


    /* =====================================================
       CREATE PROMPT INPUT
       ===================================================== */

    if (item.type === 'prompt') {

        injectTuxPromptStyles();

        const input = document.createElement('input');

        input.type = item.options.inputType || 'text';

        input.className = 'tux-prompt-input';

        input.value = item.options.defaultValue || '';

        input.placeholder =
            item.options.placeholder || '';

        input.maxLength =
            item.options.maxLength || 500;

        input.autocomplete = 'off';

        input.spellcheck = true;

        message.insertAdjacentElement(
            'afterend',
            input
        );

        tuxAlertActiveInput = input;

    }


    /* =====================================================
       SHOW MODAL
       ===================================================== */

    modal.style.display = 'flex';

    requestAnimationFrame(function () {

        modal.classList.add('tux-alert-visible');

    });


    /* =====================================================
       BUTTON EVENTS
       ===================================================== */

    confirmButton.onclick = function () {

        if (item.type === 'prompt') {

            const value = tuxAlertActiveInput
                ? tuxAlertActiveInput.value
                : '';

            if (
                item.options.required &&
                !value.trim()
            ) {

                tuxAlertActiveInput.focus();

                return;

            }

            closeTuxAlert(value);

            return;

        }

        closeTuxAlert(true);

    };


    cancelButton.onclick = function () {

        closeTuxAlert(
            item.type === 'prompt' ? null : false
        );

    };


    /* =====================================================
       BACKGROUND CLICK
       ===================================================== */

    modal.onclick = function (event) {

        if (event.target === modal) {

            if (
                item.type === 'confirm' ||
                item.type === 'prompt'
            ) {

                closeTuxAlert(
                    item.type === 'prompt' ? null : false
                );

            }

        }

    };


    /* =====================================================
       KEYBOARD EVENTS
       ===================================================== */

    function handleKeydown(event) {
if (event.key === 'Escape') {

    event.preventDefault();

    closeTuxAlert(
        item.type === 'prompt'
            ? null
            : item.type === 'confirm'
                ? false
                : true
    );

}

        if (event.key === 'Enter') {

            if (
                document.activeElement !== cancelButton
            ) {

                event.preventDefault();

                confirmButton.click();

            }

        }

    }

    item.handleKeydown = handleKeydown;

    tuxAlertActiveKeyHandler = handleKeydown;

    document.addEventListener(
        'keydown',
        handleKeydown
    );


    /* =====================================================
       FOCUS INPUT OR BUTTON
       ===================================================== */

    setTimeout(function () {

        if (item.type === 'prompt' && tuxAlertActiveInput) {

            tuxAlertActiveInput.focus();

            tuxAlertActiveInput.select();

        } else {

            confirmButton.focus();

        }

    }, 50);

}


/* =========================================================
   CLOSE NOTIFICATION
   ========================================================= */

function closeTuxAlert(result) {

    if (!tuxAlertIsOpen) {
        return;
    }

    const modal = document.getElementById('tuxAlertModal');

    if (modal) {

        modal.classList.remove('tux-alert-visible');

        modal.style.display = 'none';

        modal.onclick = null;

    }


    /* =====================================================
       REMOVE INPUT
       ===================================================== */

    if (tuxAlertActiveInput) {

        tuxAlertActiveInput.remove();

        tuxAlertActiveInput = null;

    }


    /* =====================================================
       RESET STATE
       ===================================================== */

    const itemResolve = tuxAlertCurrentResolve;

    tuxAlertCurrentResolve = null;

    tuxAlertIsOpen = false;


    /* =====================================================
       REMOVE KEYBOARD LISTENER
       ===================================================== */

    if (tuxAlertActiveKeyHandler) {

        document.removeEventListener(
            'keydown',
            tuxAlertActiveKeyHandler
        );

        tuxAlertActiveKeyHandler = null;

    }


    /* =====================================================
       RESOLVE PROMISE
       ===================================================== */

    if (typeof itemResolve === 'function') {

        itemResolve(result);

    }


    /* =====================================================
       PROCESS NEXT NOTIFICATION
       ===================================================== */

    setTimeout(function () {

        processTuxAlertQueue();

    }, 180);

}


/* =========================================================
   AUTOMATIC ALERT TYPE DETECTION
   ========================================================= */

function detectTuxAlertType(message) {

    const text = String(message || '').toLowerCase();

    if (

        text.includes('error') ||
        text.includes('failed') ||
        text.includes('failure') ||
        text.includes('could not') ||
        text.includes('unable to') ||
        text.includes('invalid') ||
        text.includes('exception') ||
        text.includes('not found') ||
        text.includes('violates')

    ) {

        return 'error';

    }

    if (

        text.includes('successfully') ||
        text.includes('successful') ||
        text.includes('completed successfully') ||
        text.includes('saved successfully') ||
        text.includes('submitted successfully')

    ) {

        return 'success';

    }

    if (

        text.includes('warning') ||
        text.includes('not allowed') ||
        text.includes('cannot') ||
        text.includes('can not') ||
        text.includes('only a worker') ||
        text.includes('view-only') ||
        text.includes('please enter') ||
        text.includes('must be') ||
        text.includes('already closed')

    ) {

        return 'warning';

    }

    return 'info';

}


/* =========================================================
   CONNECT EXISTING BROWSER ALERTS
   ========================================================= */

(function enableTuxGlobalAlerts() {

    if (window.__tuxBeautifulAlertsEnabled) {
        return;
    }

    window.alert = function tuxGlobalAlert(message) {

        const notificationMessage = String(message ?? '');

        try {

            if (typeof window.tuxAlert === 'function') {
                const type = detectTuxAlertType(
                    notificationMessage
                );

                window.tuxAlert(
                    notificationMessage,
                    type
                );

                return;
            }

            console.error(
                'TUX POS — TuxAlert is not available for this notification:',
                notificationMessage
            );

        } catch (error) {

            console.error(
                'TUX POS — TuxAlert failed:',
                error
            );

        }

    };

    window.__tuxBeautifulAlertsEnabled = true;

    console.log(
        'TUX POS — Beautiful alerts enabled globally.'
    );

})();


/* =========================================================
   EXPOSE GLOBAL FUNCTIONS
   ========================================================= */

window.tuxAlert = tuxAlert;

window.tuxConfirm = tuxConfirm;

window.tuxPrompt = tuxPrompt;

window.closeTuxAlert = closeTuxAlert;


console.log(
    'TUX POS — Notification system loaded successfully.'
);