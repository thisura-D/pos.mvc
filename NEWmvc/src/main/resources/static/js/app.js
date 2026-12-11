// Any form with data-confirm asks before submitting (used for deletes).
document.addEventListener('submit', (event) => {
    const message = event.target.dataset.confirm;
    if (message && !window.confirm(message)) {
        event.preventDefault();
    }
});

// Clickable table rows.
document.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-href]');
    if (row && !event.target.closest('a, button, form')) {
        window.location = row.dataset.href;
    }
});
