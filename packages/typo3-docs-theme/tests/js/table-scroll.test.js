import { describe, it, expect, beforeEach, vi } from 'vitest';

import '../../assets/js/table-scroll.js';

let resize;

function setup(scrollWidth, clientWidth) {
  document.body.innerHTML = '<div class="table-responsive"><table></table></div>';
  const wrapper = document.querySelector('.table-responsive');
  Object.defineProperty(wrapper, 'scrollWidth', { value: scrollWidth, configurable: true });
  Object.defineProperty(wrapper, 'clientWidth', { value: clientWidth, configurable: true });
  document.dispatchEvent(new Event('DOMContentLoaded'));
  resize([{ target: wrapper }]);
  return wrapper;
}

describe('table-scroll.js', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback) { resize = callback; }
      observe() {}
    });
  });

  it('lets a table that scrolls take the focus, with a name', () => {
    const wrapper = setup(800, 400);
    expect(wrapper.getAttribute('tabindex')).toBe('0');
    expect(wrapper.getAttribute('role')).toBe('group');
    expect(wrapper.getAttribute('aria-label')).toBe('Scrollable table');
  });

  it('leaves out a table that fits, also after it scrolled before', () => {
    const wrapper = setup(800, 400);
    Object.defineProperty(wrapper, 'clientWidth', { value: 800, configurable: true });
    resize([{ target: wrapper }]);
    expect(wrapper.hasAttribute('tabindex')).toBe(false);
    expect(wrapper.hasAttribute('role')).toBe(false);
    expect(wrapper.hasAttribute('aria-label')).toBe(false);
  });
});
