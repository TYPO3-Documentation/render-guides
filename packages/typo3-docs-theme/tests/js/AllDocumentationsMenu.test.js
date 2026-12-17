import { it, expect, vi } from 'vitest';

it('fills the flyout of the main navigation and fetches the menu once', async () => {
  const menu = [{ name: 'Guides', href: '/guides', children: [{ name: 'Core API', href: '/core-api', children: [{ name: '14.3', href: '/core-api/14.3' }, { name: '13.4', href: '/core-api/13.4' }] }] }];
  const fetch = vi.fn(async () => new Response(JSON.stringify(menu)));
  vi.stubGlobal('fetch', fetch);

  await import('../../assets/js/all-documentations-menu.js');
  // navbar.js of hottie-ui copies the item when it moves into "More"
  document.body.innerHTML = '<all-documentations-menu></all-documentations-menu>'.repeat(2);
  await vi.waitFor(() => expect(document.querySelectorAll('.all-documentations-menu li')).toHaveLength(2));

  expect(fetch).toHaveBeenCalledTimes(1);
  const texts = [...document.querySelector('all-documentations-menu').querySelectorAll('a')].map(a => a.textContent);
  expect(texts).toEqual(['Guides', 'Core API', '14.3', '13.4']);
  expect(document.querySelector('.is-current').textContent).toBe('14.3');
});
