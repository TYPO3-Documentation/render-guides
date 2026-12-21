/**
 * A table wider than the page scrolls. Only then it takes the focus, so that
 * the arrow keys reach its hidden columns.
 */
const update = (wrapper) => {
    const scrolls = wrapper.scrollWidth > wrapper.clientWidth;
    if (scrolls) {
        wrapper.setAttribute('tabindex', '0');
        wrapper.setAttribute('role', 'group');
        wrapper.setAttribute('aria-label', 'Scrollable table');
    } else {
        ['tabindex', 'role', 'aria-label'].forEach(name => wrapper.removeAttribute(name));
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const wrappers = document.querySelectorAll('.table-responsive');
    if (wrappers.length === 0) {
        return;
    }

    // Also covers tables in a closed tab or accordion, which have no width yet
    const observer = new ResizeObserver(entries => entries.forEach(entry => update(entry.target)));
    wrappers.forEach(wrapper => observer.observe(wrapper));
});
