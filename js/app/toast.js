
function showToast(message, type = 'success') {

    let toast = document.getElementById('tuxToast');

    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'tuxToast';
        document.body.appendChild(toast);
    }

    toast.innerHTML = '';

    const icon = document.createElement('span');
    icon.textContent = type === 'success' ? '✓' : '!';

    const text = document.createElement('span');
    text.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(text);

    Object.assign(toast.style, {
        position: 'fixed',
        top: '25px',
        left: '50%',
        transform: 'translate(-50%, -20px)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '13px 22px',
        background: type === 'success' ? '#166534' : '#991b1b',
        color: '#fff',
        borderRadius: '10px',
        fontSize: '14px',
        fontWeight: '600',
        boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
        zIndex: '999999',
        opacity: '0',
        transition: 'all 0.3s ease',
        pointerEvents: 'none'
    });

    clearTimeout(toast.hideTimer);

    requestAnimationFrame(function () {
        toast.style.opacity = '1';
        toast.style.transform = 'translate(-50%, 0)';
    });

    toast.hideTimer = setTimeout(function () {
        toast.style.opacity = '0';
        toast.style.transform = 'translate(-50%, -20px)';
    }, 3000);
}
