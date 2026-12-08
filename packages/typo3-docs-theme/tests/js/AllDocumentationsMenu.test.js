/**
 * Every page holds two menus of all documentation -- the header's popover and
 * the sidebar's list for small screens -- and each used to fetch
 * mainmenu.json (or menu-proxy.php) for itself.
 */
import { it, expect, vi } from 'vitest';

it('fetches the menu once for both menus on a page', async () => {
  const menu = [{ name: 'Guides', href: '/guides', children: [{ name: 'Core API', href: '/core-api' }] }];
  const fetch = vi.fn(async () => new Response(JSON.stringify(menu)));
  vi.stubGlobal('fetch', fetch);
  const loaded = new Promise(resolve => window.addEventListener('all-documentation-menu-loaded', resolve, { once: true }));

  await import('../../assets/js/all-documentations-menu.js');
  await import('../../assets/js/all-documentations-menu-mobile.js');
  document.body.innerHTML = '<all-documentations-menu></all-documentations-menu>'
    + '<all-documentations-menu-mobile></all-documentations-menu-mobile>';
  await loaded;
  await vi.waitFor(() => expect(document.querySelector('#all-docs-panel')).not.toBeNull());

  expect(fetch).toHaveBeenCalledTimes(1);
  expect(document.querySelector('#all-docs-panel').textContent).toContain('Core API');
  expect(document.querySelector('all-documentations-menu-mobile').textContent).toContain('Core API');
});
