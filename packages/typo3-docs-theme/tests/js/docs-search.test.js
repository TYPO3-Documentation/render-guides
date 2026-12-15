/**
 * The search modal (docs-search.js): how it opens, the keyboard path into
 * "Search in current" (#120), and the hardening against XSS and open
 * redirects (GHSA-m5h8-v326-qjw7).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mountSearchResultsTrigger, openSearch, sanitizeHighlight, scopesFromUrl, searchHref } from '../../assets/js/docs-search.js';

const IMG_PAYLOAD = '<img src=x onerror="window.__xss = true">';
const EMPTY = { results: [], suggest: { suggestions: {} } };

const setLocation = (href) => {
    delete window.location;
    window.location = { href, pathname: new URL(href).pathname, search: new URL(href).search };
};

const modal = () => document.getElementById('search-modal');
const input = () => modal().querySelector('input[name="q"]');
const rows = () => [...modal().querySelectorAll('.suggest-row')];
const key = (name) => input().dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
const type = (value) => {
    input().value = value;
    input().dispatchEvent(new Event('input', { bubbles: true }));
};

beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
        this.dispatchEvent(new Event('close'));
    };
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, headers: new Headers(), json: async () => EMPTY });
    setLocation('https://docs.typo3.org/p/brotkrueml/schema/3.11/en-us/Developer/Breadcrumb.html');
    window.__xss = undefined;
    document.body.innerHTML = `
        <button id="toc-toggle"></button>
        <button id="search-toggle"></button>
        <select id="searchscope">
            <option value="">Search all</option>
            <option value="/p/brotkrueml/schema/3.11/en-us/">Search current</option>
        </select>
        <search><docs-search></docs-search></search>
    `;
});

afterEach(() => {
    modal()?.close();
    vi.useRealTimers();
});

describe('opening the search', () => {
    it('opens empty, without stray text', () => {
        openSearch();
        expect(modal().querySelector('.search-modal__body').textContent).toBe('');
    });

    it('the header button opens the modal', () => {
        document.querySelector('docs-search > button').click();
        expect(modal().open).toBe(true);
    });

    it('mobile: #search-toggle opens the modal (#1391)', async () => {
        await import('../../assets/js/menu-expandable.js');
        document.getElementById('search-toggle').click();
        expect(modal()?.open).toBe(true);
    });

    it.each([['Ctrl', { ctrlKey: true }], ['Cmd', { metaKey: true }]])('%s+K opens the modal', (_, modifier) => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true, ...modifier }));
        expect(modal()?.open).toBe(true);
    });

    it('Ctrl+K does nothing once <docs-search> is removed', () => {
        document.querySelector('docs-search').remove();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
        expect(modal()).toBeNull();
    });

    it('K without a modifier does nothing', () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }));
        expect(modal()).toBeNull();
    });

    it('the search results page still opens only one modal', () => {
        document.body.insertAdjacentHTML('beforeend', '<div id="global-search-results"></div>');
        mountSearchResultsTrigger();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
        document.querySelector('#global-search-results .input-group').click();
        expect(document.querySelectorAll('#search-modal')).toHaveLength(1);
    });

    it('opens again right after closing, before the "close" event removed the old modal', () => {
        HTMLDialogElement.prototype.close = function () { this.open = false; };
        openSearch();
        modal().close();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
        expect(document.querySelectorAll('#search-modal')).toHaveLength(1);
        expect(modal().open).toBe(true);
    });

    it('closing removes the modal, so the next search starts empty', () => {
        openSearch();
        type('xmlns');
        modal().close();
        expect(modal()).toBeNull();
        openSearch();
        expect(input().value).toBe('');
    });
});

describe('keyboard', () => {
    // #120: Enter on the highlighted "Search in current" row used to
    // search everything, because the handler saw a stale active index.
    it('Enter on "Search in current" navigates to the scoped search', () => {
        openSearch();
        type('xmlns');
        key('ArrowDown');
        key('ArrowDown');

        let clickedHref = null;
        document.addEventListener('click', (e) => {
            clickedHref = e.target.closest('a')?.getAttribute('href');
            e.preventDefault();
        }, { capture: true, once: true });
        key('Enter');

        expect(clickedHref).toMatch(/scope=/);
        expect(clickedHref).toContain('brotkrueml%2Fschema');
        expect(clickedHref).toMatch(/[?&]q=xmlns/);
    });

    it('Enter without a highlighted row searches everything', () => {
        openSearch();
        type('route');
        key('Enter');
        expect(window.location.href).toBe('https://docs.typo3.org/search/search?q=route');
    });

    it('arrow keys wrap around through the input', () => {
        openSearch();
        type('xmlns');
        const active = () => rows().findIndex((row) => row.classList.contains('suggest-row--active'));
        key('ArrowUp');
        expect(active()).toBe(1);
        key('ArrowDown');
        expect(active()).toBe(-1);
        key('ArrowDown');
        expect(active()).toBe(0);
    });
});

describe('suggestions', () => {
    it('picking or removing a filter fetches the suggestions for the filters left', async () => {
        fetch.mockResolvedValue({
            ok: true,
            headers: new Headers(),
            json: async () => ({ results: [], suggest: { suggestions: { manual_version: [{ title: '13.4' }] } } }),
        });
        openSearch();
        type('route');
        await vi.advanceTimersByTimeAsync(300);
        rows().find((row) => row.textContent.includes('Filter for this')).click();
        await vi.runAllTimersAsync();
        expect(new URL(fetch.mock.calls.at(-1)[0]).searchParams.get('filters[version][13]')).toBe('true');
        expect(rows().some((row) => row.textContent.includes('Filter for this'))).toBe(true);
        type('php');
        await vi.runAllTimersAsync();
        input().setSelectionRange(0, 0);
        key('Backspace');
        await vi.runAllTimersAsync();
        expect(modal().querySelector('.search-modal__scope')).toBeNull();
        const last = new URL(fetch.mock.calls.at(-1)[0]).searchParams;
        expect(last.get('q')).toBe('php');
        expect(last.get('filters[version][13]')).toBeNull();
    });

    it.each([
        ['the results page search-proxy.php names', 'https://t3docs-search-indexer.ddev.site/search', 'https://t3docs-search-indexer.ddev.site/search?q=news'],
        ['docs.typo3.org without a proxy answer', null, 'https://docs.typo3.org/search/search?q=news'],
        ['docs.typo3.org for a name that is no web address', 'javascript:alert(1)', 'https://docs.typo3.org/search/search?q=news'],
    ])('"Search all" opens %s', async (_name, announced, expected) => {
        fetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers(announced ? { 'X-Search-Results-Url': announced } : {}),
            json: async () => EMPTY,
        });
        openSearch();
        type('news');
        await vi.advanceTimersByTimeAsync(300);
        expect(searchHref([], 'news')).toBe(expected);
    });

    it('a render that is not deployed asks its own search-proxy.php', async () => {
        document.querySelector('docs-search').setAttribute('data-override-url', '_resources/js/search-proxy.php');
        openSearch();
        type('route');
        await vi.advanceTimersByTimeAsync(300);
        const url = new URL(fetch.mock.calls.at(-1)[0]);
        expect(url.href).toBe(new URL('_resources/js/search-proxy.php?q=route', document.baseURI).href);
    });

    it('closing while a request is pending aborts it without an error', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        fetch.mockImplementationOnce((_url, { signal }) => new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }));
        openSearch();
        type('route');
        await vi.advanceTimersByTimeAsync(300);
        modal().close();
        await vi.runAllTimersAsync();
        expect(error).not.toHaveBeenCalled();
        error.mockRestore();
    });

    it.each([
        ['an HTTP error', () => fetch.mockResolvedValueOnce({ ok: false, status: 502 })],
        ['a network error', () => fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'))],
    ])('after %s, show no suggestions and stop loading', async (_name, fail) => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        fail();
        openSearch();
        type('route');
        await vi.advanceTimersByTimeAsync(300);
        expect(modal().querySelector('.search-modal__loading')).toBeNull();
        expect(rows().filter((row) => row.textContent.includes('Open this page'))).toHaveLength(0);
        expect(modal().querySelector('.search-modal__unavailable[role="status"]').textContent)
            .toBe('Search is currently unavailable. Please try again later.');
        expect(error).toHaveBeenCalledOnce();
        error.mockRestore();
    });

    it('the next answer takes the "unavailable" message back', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        fetch.mockResolvedValueOnce({ ok: false, status: 503 });
        openSearch();
        type('route');
        await vi.advanceTimersByTimeAsync(300);
        // One live region whose text changes: screen readers miss one inserted with its text.
        const status = modal().querySelector('.search-modal__unavailable[role="status"]');
        expect(status.textContent).not.toBe('');
        let answer;
        fetch.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve; }));
        type('routing');
        await vi.advanceTimersByTimeAsync(300);
        // Still there while the next request loads, so a backend that stays down is announced once.
        expect(modal().querySelector('.search-modal__loading')).not.toBeNull();
        expect(modal().querySelector('.search-modal__unavailable')).toBe(status);
        expect(status.textContent).not.toBe('');
        answer({ ok: true, headers: new Headers(), json: async () => EMPTY });
        await vi.advanceTimersByTimeAsync(0);
        expect(modal().querySelector('.search-modal__unavailable')).toBe(status);
        expect(status.textContent).toBe('');
        vi.restoreAllMocks();
    });

    it('are fetched once typing pauses, and only the latest answer is shown', async () => {
        let resolveFirst;
        fetch.mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve; }));
        openSearch();
        type('rou');
        await vi.advanceTimersByTimeAsync(300);
        type('routing');
        await vi.advanceTimersByTimeAsync(300);
        expect(fetch).toHaveBeenCalledTimes(2);
        resolveFirst({ ok: true, headers: new Headers(), json: async () => ({ results: [{ snippet_title: 'stale' }], suggest: {} }) });
        await vi.runAllTimersAsync();
        expect(modal().textContent).not.toContain('stale');
    });

    it('?q= fills the input and fetches its suggestions', () => {
        setLocation('https://docs.typo3.org/?q=route');
        openSearch();
        expect(input().value).toBe('route');
        expect(new URL(fetch.mock.calls[0][0]).searchParams.get('q')).toBe('route');
    });

    // t3docs-search-indexer knows the option filter as "optionaggs" only.
    it('an option filter from the URL narrows the suggestions', () => {
        setLocation('https://docs.typo3.org/search/search?filters%5Boptionaggs%5D%5Bcore%5D=true&q=route');
        openSearch();
        expect(modal().querySelector('.search-modal__scope').textContent).toBe('option:core');
        expect(new URL(fetch.mock.calls[0][0]).searchParams.get('filters[optionaggs][core]')).toBe('true');
    });

    it('a click on a scope suggestion turns it into a filter', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers(),
            json: async () => ({ results: [], suggest: { suggestions: { manual_version: [{ title: '13.4' }] } } }),
        });
        openSearch();
        type('route');
        await vi.advanceTimersByTimeAsync(300);
        rows().find((row) => row.textContent.includes('Filter for this')).click();
        expect(modal().querySelector('.search-modal__scope').textContent).toBe('version:13');
        expect(input().value).toBe('');
        key('Backspace');
        expect(modal().querySelector('.search-modal__scope')).toBeNull();
    });

    it('a scope suggestion is a button, a page suggestion a link', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers(),
            json: async () => ({
                results: [{ snippet_title: 'Routing', manual_slug: 'm/typo3/x/main/en-us', relative_url: 'Routing.html', fragment: 'routing' }],
                suggest: { suggestions: { manual_version: [{ title: '13.4' }] } },
            }),
        });
        openSearch();
        type('route');
        await vi.advanceTimersByTimeAsync(300);
        const scopeRow = rows().find((row) => row.textContent.includes('Filter for this'));
        expect(scopeRow.tagName).toBe('BUTTON');
        expect(scopeRow.type).toBe('button');
        const pageRow = rows().find((row) => row.textContent.includes('Open this page'));
        expect(pageRow.tagName).toBe('A');
        expect(pageRow.getAttribute('href')).toContain('Routing.html');
    });
});

describe('XSS (GHSA-m5h8-v326-qjw7)', () => {
    it('keeps <em>/<mark> highlighting, drops other tags and all attributes', () => {
        const template = document.createElement('template');
        template.innerHTML = sanitizeHighlight(`<em>Route</em>${IMG_PAYLOAD}<mark class="x" onmouseover="alert(1)">Enhancer</mark>`);
        expect(template.content.querySelector('em')).not.toBeNull();
        expect(template.content.querySelector('img')).toBeNull();
        expect(template.content.querySelector('mark').attributes).toHaveLength(0);
        expect(template.content.textContent).toBe('RouteEnhancer');
    });

    it('shows a reflected ?q= payload as text', () => {
        setLocation('https://docs.typo3.org/?q=' + encodeURIComponent(IMG_PAYLOAD));
        openSearch();
        expect(modal().querySelector('img')).toBeNull();
        expect(modal().querySelector('.suggest-row__title').textContent).toBe(IMG_PAYLOAD);
        expect(window.__xss).toBeUndefined();
    });

    it('sanitizes the highlighting in page suggestions', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers(),
            json: async () => ({ results: [{ snippet_title: `<em>Route</em>${IMG_PAYLOAD}`, manual_slug: 'm', relative_url: 'i', fragment: 'f' }] }),
        });
        openSearch();
        type('route');
        await vi.advanceTimersByTimeAsync(300);
        expect(modal().querySelector('.suggest-row em').textContent).toBe('Route');
        expect(modal().querySelector('img')).toBeNull();
    });
});

describe('?scope= open-redirect hardening', () => {
    const BASE = 'https://docs.typo3.org/m/typo3/x/main/en-us/Index.html';

    // The URL parser strips ASCII whitespace/control chars (tab, LF, CR) and
    // treats "\" as "/", so any of these before "//host" would make the
    // "/" + slug navigation leave the site unless the slug drops them.
    it.each([
        ['backslash', '\\evil.example'],
        ['double-slash', '//evil.example'],
        ['tab + //', '\t//evil.example'],
        ['LF + //', '\n//evil.example'],
        ['CR + //', '\r//evil.example'],
        ['tab + /', '\t/evil.example'],
    ])('keeps the target same-origin for a %s payload', (_name, payload) => {
        const scopes = scopesFromUrl(`${BASE}?scope=${encodeURIComponent(payload)}`);
        expect(scopes).toHaveLength(1);
        expect(new URL(searchHref(scopes, ''), BASE).origin).toBe('https://docs.typo3.org');
    });

    it('still parses a normal scope', () => {
        const scopes = scopesFromUrl(`${BASE}?scope=${encodeURIComponent('/typo3/reference-coreapi/main/')}`);
        expect(scopes[0].slug).toBe('typo3/reference-coreapi/main');
    });

    it('a manual alone opens the manual on docs.typo3.org', () => {
        expect(searchHref([{ type: 'manual', title: 'typo3/manual', slug: 'm/typo3/manual/main/en-us' }], ''))
            .toBe('https://docs.typo3.org/m/typo3/manual/main/en-us');
    });

    it('takes a stray % in ?scope= literally instead of throwing', () => {
        expect(scopesFromUrl(`${BASE}?scope=%25`)[0].slug).toBe('%');
    });

    it('reads back the vendor filter that searchHref writes', () => {
        const scopes = [{ type: 'vendor', title: 'georgringer' }];
        expect(scopesFromUrl(searchHref(scopes, 'news'))).toEqual(scopes);
    });

    it('keeps the target same-origin for a manual slug the backend suggests', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers(),
            json: async () => ({ results: [], suggest: { suggestions: { manual_package: [{ title: 'evil/x', slug: '//evil.example' }] } } }),
        });
        openSearch();
        type('evil');
        await vi.advanceTimersByTimeAsync(300);
        rows().find((row) => row.textContent.includes('Filter for this')).click();
        key('Enter');
        expect(new URL(window.location.href, BASE).origin).toBe('https://docs.typo3.org');
    });
});
