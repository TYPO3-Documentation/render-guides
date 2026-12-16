/**
 * The rules of the documentation search, without the page: which scopes a URL
 * carries, where a search or a suggestion request goes, what an answer of the
 * backend becomes, and how backend values are made safe. docs-search.js puts
 * them on the page.
 */

export const PROXY_URL = 'https://docs.typo3.org';

/** Where a search is shown when search-proxy.php has not named another page. */
export const RESULTS_PAGE = `${PROXY_URL}/search/search`;

/**
 * A filter the search is narrowed to.
 *
 * @typedef {object} Scope
 * @property {string} type  "manual", "version", "vendor", "option", …
 * @property {string} title  what the chip shows, e.g. "typo3/cms-core"
 * @property {string|null} [slug]  a manual's path without outer slashes
 */

/**
 * Build a scope slug that can never introduce a foreign origin. The slug ends
 * up in searchHref() as "/" + slug and is used for navigation. The URL parser
 * treats "\" as "/" and strips ASCII whitespace/control characters (tab, LF,
 * CR), so values like "\evil.example" or "\t//evil.example" would otherwise
 * resolve to "https://evil.example/". Drop ASCII control characters and
 * backslashes, then collapse slash runs and remove empty segments, leaving a
 * single-slash same-origin path.
 *
 * @param {string} value
 * @returns {string}
 */
export const sanitizeScopeSlug = (value) => {
    let cleaned = '';
    for (const ch of value) {
        const code = ch.codePointAt(0);
        if (code <= 0x1f || code === 0x7f || code === 0x5c) {
            continue;
        }
        cleaned += ch;
    }
    return cleaned.split('/').filter(Boolean).join('/');
};

/**
 * Sanitize backend-provided highlight markup before it is set as innerHTML.
 *
 * The /search/suggest endpoint returns snippet titles that may contain
 * highlight markup (e.g. <em>term</em>). That markup has to be preserved, but
 * everything else must be stripped: any other tag or attribute that reaches
 * innerHTML is an XSS vector (e.g. <img src=x onerror=...>).
 *
 * The input is parsed inside an inert <template> (no resource loads and no
 * script execution happen during parsing), then rebuilt from scratch keeping
 * only text nodes (re-escaped) and the allowed tags WITHOUT any attributes.
 * Because the output is reconstructed rather than filtered in place,
 * obfuscated or nested payloads cannot survive.
 */
const ALLOWED_TAGS = new Set(['EM', 'MARK']);

const escapeText = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const serialize = (node) => {
    let out = '';
    node.childNodes.forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
            out += escapeText(child.nodeValue ?? '');
        } else if (child.nodeType === Node.ELEMENT_NODE) {
            const inner = serialize(child);
            if (ALLOWED_TAGS.has(child.tagName)) {
                const tag = child.tagName.toLowerCase();
                out += `<${tag}>${inner}</${tag}>`;
            } else {
                // Drop the element and its attributes, keep its sanitized text.
                out += inner;
            }
        }
    });
    return out;
};

/**
 * @param {unknown} input  the backend's highlighted snippet
 * @returns {string}
 */
export const sanitizeHighlight = (input) => {
    if (input == null) {
        return '';
    }
    const template = document.createElement('template');
    template.innerHTML = String(input);
    return serialize(template.content);
};

/**
 * The scopes a search results URL carries in ?scope= and ?filters[…][…]=.
 *
 * @param {string} href
 * @returns {Scope[]}
 */
export const scopesFromUrl = (href) => {
    const scopes = [];
    new URL(href).searchParams.forEach((value, key) => {
        // searchParams has decoded the values already.
        if (key === 'scope' && value) {
            const slug = sanitizeScopeSlug(value);
            scopes.push({ type: 'manual', title: slug.split('/').slice(1, 3).join('/'), slug });
        } else if (key === 'vendor' && value) {
            scopes.push({ type: 'vendor', title: value });
        } else if (key.startsWith('filters[')) {
            const [, type, title] = key.match(/filters\[(.*?)]\[(.*?)]/) ?? [];
            if (type) {
                scopes.push({ type: type === 'optionaggs' ? 'option' : type, title });
            }
        }
    });
    return scopes;
};

/**
 * Where a search for `query` within `scopes` is shown.
 *
 * @param {Scope[]} scopes
 * @param {string} query
 * @param {string} [resultsPage]  the results page search-proxy.php named
 * @returns {string}
 */
export const searchHref = (scopes, query, resultsPage = RESULTS_PAGE) => {
    // A manual without a query opens the manual, on docs.typo3.org also from a local render.
    if (!query && scopes.length === 1 && scopes[0].type === 'manual') {
        return `${PROXY_URL}/${scopes[0].slug}`;
    }
    const url = new URL(resultsPage);
    scopes.forEach((scope) => {
        if (scope.type === 'manual') {
            url.searchParams.append('scope', `/${scope.slug}/`);
        } else if (scope.type === 'vendor') {
            url.searchParams.append('vendor', scope.title);
        } else if (scope.type === 'option') {
            url.searchParams.append(`filters[optionaggs][${scope.title}]`, 'true');
        } else {
            url.searchParams.append(`filters[${scope.type}][${scope.title}]`, 'true');
        }
    });
    url.searchParams.append('q', query);
    return url.href;
};

/**
 * Where suggestions for `query` within `scopes` come from.
 *
 * @param {Scope[]} scopes
 * @param {string} query
 * @param {string} [endpoint]  search-proxy.php in a render that is not deployed
 * @returns {string}
 */
export const suggestUrl = (scopes, query, endpoint = `${PROXY_URL}/search/suggest`) => {
    const url = new URL(endpoint);
    scopes.forEach((scope) => {
        if (scope.type === 'manual') {
            url.searchParams.append('filters[package]', scope.title);
        } else if (scope.type === 'vendor') {
            url.searchParams.append('filters[vendor]', scope.title);
        } else if (scope.type === 'option') {
            url.searchParams.append(`filters[optionaggs][${scope.title}]`, 'true');
        } else {
            url.searchParams.append(`filters[${scope.type}][${scope.title}]`, 'true');
        }
    });
    url.searchParams.append('q', query);
    return url.href;
};

/**
 * The pages and scopes in an answer of /search/suggest.
 *
 * @param {any} data
 * @returns {{ files: object[], scopes: Scope[] }}
 */
export const parseSuggestions = (data) => ({
    files: (data?.results ?? []).map((result) => ({
        title: result.snippet_title,
        packageName: result.manual_package,
        href: `${PROXY_URL}/${result.manual_slug}/${result.relative_url}#${result.fragment}`,
    })),
    scopes: Object.entries(data?.suggest?.suggestions ?? {}).flatMap(([key, suggestions]) => {
        const name = key.replace('manual_', '');
        const type = name === 'package' ? 'manual' : name;
        return suggestions.map((suggestion) => ({
            type,
            title: type === 'version' ? suggestion.title.split('.')[0] : suggestion.title,
            slug: suggestion.slug == null ? null : sanitizeScopeSlug(suggestion.slug),
        }));
    }),
});

/**
 * The "search for this" rows above the suggestions, broadest last.
 *
 * @param {Scope[]} scopes  the filters picked
 * @param {string} query
 * @param {Scope[]} current  the manual and version being read
 * @param {string} [resultsPage]
 * @returns {object[]}
 */
export const searchRows = (scopes, query, current, resultsPage = RESULTS_PAGE) => {
    const href = (rowScopes, rowQuery) => searchHref(rowScopes, rowQuery, resultsPage);
    const rows = [];
    for (let i = scopes.length; i > 0; i--) {
        const tail = scopes.slice(-i);
        if (tail.length === 1 && tail[0].type === 'manual') {
            const vendor = [{ type: 'vendor', title: tail[0].title.split('/')[0] }];
            rows.push({ scopes: tail, title: query, tooltip: 'Search in this manual', href: href(tail, query) });
            rows.push({ scopes: vendor, title: query, tooltip: 'Search in this vendor', href: href(vendor, query) });
        } else {
            rows.push({ scopes: tail, title: query, tooltip: 'Search in this scope', href: href(tail, query) });
        }
    }
    if (query) {
        rows.push({ scopes: [], title: query, tooltip: 'Search all', href: href([], query) });
        if (current.length > 0) {
            rows.push({ scopes: current, title: query, tooltip: 'Search in current', href: href(current, query) });
        }
    }
    return rows;
};
