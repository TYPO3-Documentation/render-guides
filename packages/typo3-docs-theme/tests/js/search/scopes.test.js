/**
 * The rules of the search without the page (search/scopes.js), among them the
 * hardening against XSS and open redirects (GHSA-m5h8-v326-qjw7).
 */
import { describe, it, expect } from 'vitest';
import { sanitizeHighlight, scopesFromUrl, searchHref, suggestUrl } from '../../../assets/js/search/scopes.js';

const IMG_PAYLOAD = '<img src=x onerror="window.__xss = true">';

describe('XSS (GHSA-m5h8-v326-qjw7)', () => {
    it('keeps <em>/<mark> highlighting, drops other tags and all attributes', () => {
        const template = document.createElement('template');
        template.innerHTML = sanitizeHighlight(`<em>Route</em>${IMG_PAYLOAD}<mark class="x" onmouseover="alert(1)">Enhancer</mark>`);
        expect(template.content.querySelector('em')).not.toBeNull();
        expect(template.content.querySelector('img')).toBeNull();
        expect(template.content.querySelector('mark').attributes).toHaveLength(0);
        expect(template.content.textContent).toBe('RouteEnhancer');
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
});

describe('where a search goes', () => {
    it('opens the results page search-proxy.php named', () => {
        expect(searchHref([{ type: 'option', title: 'core' }], 'news', 'https://indexer.example/search'))
            .toBe('https://indexer.example/search?filters%5Boptionaggs%5D%5Bcore%5D=true&q=news');
    });

    it('asks the given suggest endpoint', () => {
        expect(suggestUrl([{ type: 'manual', title: 'typo3/x' }], 'route', 'https://render.example/_resources/js/search-proxy.php'))
            .toBe('https://render.example/_resources/js/search-proxy.php?filters%5Bpackage%5D=typo3%2Fx&q=route');
    });
});
