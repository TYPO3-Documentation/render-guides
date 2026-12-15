/**
 * The documentation search.
 *
 * <docs-search> in the page header renders a "Search" button, and an
 * input-like trigger goes into #global-search-results on the search results
 * page. Either one, and Ctrl/Cmd+K, opens a modal <dialog> that suggests manuals,
 * versions and pages from docs.typo3.org as you type, and narrows the search
 * to the filters ("scopes") you pick.
 *
 * The dialog is built when it opens and removed when it closes, so every
 * search starts empty.
 */

export const PROXY_URL = 'https://docs.typo3.org';

const DEBOUNCE_MILLISECONDS = 300;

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
 * The results page that search-proxy.php announced with its last answer, or
 * docs.typo3.org's. A render not served by PHP never hears from the proxy,
 * and its links keep working.
 *
 * @returns {URL}
 */
const resultsPageUrl = () => {
    const announced = document.querySelector('docs-search')?.getAttribute('data-results-url');
    return new URL(announced ?? '/search/search', PROXY_URL);
};

/**
 * Where a search for `query` within `scopes` is shown.
 *
 * @param {Scope[]} scopes
 * @param {string} query
 * @returns {string}
 */
export const searchHref = (scopes, query) => {
    // A manual without a query opens the manual, on docs.typo3.org also from a local render.
    if (!query && scopes.length === 1 && scopes[0].type === 'manual') {
        return `${PROXY_URL}/${scopes[0].slug}`;
    }
    const url = resultsPageUrl();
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

/** Keeps the results page search-proxy.php names, if it is a web address. */
const announceResultsPage = (value) => {
    const element = document.querySelector('docs-search');
    if (!element || !value || !/^https?:\/\//.test(value)) {
        return;
    }
    element.setAttribute('data-results-url', value);
};

const suggestUrl = (scopes, query) => {
    // A render that is not deployed asks search-proxy.php beside its assets.
    const proxyUrl = document.querySelector('docs-search')?.getAttribute('data-override-url');
    const url = proxyUrl ? new URL(proxyUrl, document.baseURI) : new URL('/search/suggest', PROXY_URL);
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

const parseSuggestions = (data) => ({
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

/** The manual and version of the page being read, as search-form.js put it into #searchscope. */
const currentManualScopes = () => {
    const value = document.getElementById('searchscope')?.children?.[1]?.value;
    if (!value) {
        return [];
    }
    const segments = value.split('/').filter(Boolean);
    return [
        { type: 'manual', title: segments.slice(1, 3).join('/'), slug: segments.join('/') },
        { type: 'version', title: segments[3]?.split('.')[0] },
    ];
};

/** The "search for this" rows above the suggestions, broadest last. */
const searchRows = (scopes, query, current) => {
    const rows = [];
    for (let i = scopes.length; i > 0; i--) {
        const tail = scopes.slice(-i);
        if (tail.length === 1 && tail[0].type === 'manual') {
            const vendor = [{ type: 'vendor', title: tail[0].title.split('/')[0] }];
            rows.push({ scopes: tail, title: query, tooltip: 'Search in this manual', href: searchHref(tail, query) });
            rows.push({ scopes: vendor, title: query, tooltip: 'Search in this vendor', href: searchHref(vendor, query) });
        } else {
            rows.push({ scopes: tail, title: query, tooltip: 'Search in this scope', href: searchHref(tail, query) });
        }
    }
    if (query) {
        rows.push({ scopes: [], title: query, tooltip: 'Search all', href: searchHref([], query) });
        if (current.length > 0) {
            rows.push({ scopes: current, title: query, tooltip: 'Search in current', href: searchHref(current, query) });
        }
    }
    return rows;
};

/**
 * Creates an element; strings among the children become text, never markup.
 *
 * @param {string} tag
 * @param {Record<string, any>} attributes  "on…" adds a listener, true an empty attribute, null/false none
 * @param {...any} children  nodes, strings or nested arrays of them; null/false are skipped
 * @returns {HTMLElement}
 */
const h = (tag, attributes = {}, ...children) => {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
        if (name.startsWith('on')) {
            element.addEventListener(name.slice(2), value);
        } else if (value != null && value !== false) {
            element.setAttribute(name, value === true ? '' : value);
        }
    }
    element.append(...children.flat(Infinity).filter((child) => child != null && child !== false));
    return element;
};

const icon = (classes) => h('i', { class: classes, 'aria-hidden': 'true' });

// Rows and chips hold only <span>s, which a <button> row may contain; the CSS lays them out.
const scopeLabel = (type, title, titleClass) => [
    h('span', { class: 'suggest-row__scope-type' }, type ? `${type}:` : ''),
    title ? h('span', { class: titleClass }, title) : null,
];

const suggestRow = ({ scopes = [], title, type, packageName, tooltip, href, html = false, rowIcon = 'search', onclick }) => {
    let content;
    if (scopes.length > 0) {
        content = h('span', { class: 'suggest-row__scope' },
            scopes.map((scope) => scopeLabel(scope.type, scope.title, 'suggest-row__scope-name')),
            h('span', { class: 'suggest-row__title' }, title));
    } else {
        const titleElement = h('span', { class: 'suggest-row__title' });
        if (html) {
            titleElement.innerHTML = sanitizeHighlight(title);
        } else {
            titleElement.textContent = title;
        }
        content = h('span', { class: 'suggest-row__scope', title: `${titleElement.textContent}${packageName ? ` (${packageName})` : ''}` },
            h('span', { class: 'suggest-row__scope-type' }, type ? `${type}:` : ''),
            titleElement,
            packageName ? h('span', { class: 'suggest-row__description' }, `(${packageName})`) : null);
    }
    // A row with an href goes to a page; one without picks a filter.
    return h(href ? 'a' : 'button', href ? { class: 'suggest-row', href } : { class: 'suggest-row', type: 'button', onclick },
        h('span', { class: 'suggest-row__icon' }, icon(rowIcon === 'file' ? 'fa-regular fa-file-code' : 'fa-solid fa-magnifying-glass')),
        h('span', { class: 'suggest-row__content' }, content),
        tooltip ? h('span', { class: 'suggest-row__tooltip' }, tooltip) : null);
};

const section = (label, rows) => h('li', { class: 'search-modal__section' },
    h('div', { class: 'search-modal__items', role: 'group', 'aria-label': label }, rows));

/** Opens the search modal, unless it is open already. */
export const openSearch = () => {
    const previous = document.getElementById('search-modal');
    if (previous?.open) {
        return;
    }
    // A dialog that was just closed waits for its "close" event to be removed.
    previous?.remove();

    const current = currentManualScopes();
    let query = new URL(window.location.href).searchParams.get('q') ?? '';
    let scopes = scopesFromUrl(window.location.href);
    let files = [];
    let scopeSuggestions = [];
    let loading = false;
    // The last answer was an error or never came: the backend is down, or "off" in a local render.
    let unavailable = false;
    let activeIndex = -1;
    let timer;
    let request;

    const input = h('input', {
        autocomplete: 'off',
        name: 'q',
        autofocus: true,
        type: 'text',
        class: 'search-modal__input',
        'aria-label': 'Search documentation',
    });
    input.value = query;
    const wrapper = h('div', { class: 'search-modal__input-wrapper', onclick: () => setActive(-1) },
        icon('fa-solid fa-magnifying-glass search-modal__icon'), input);
    const body = h('ul', { class: 'search-modal__body' });
    // Stays in the dialog while only its text changes: screen readers announce a change to a
    // live region already on the page, not reliably one inserted with its text.
    const status = h('p', { class: 'search-modal__unavailable', role: 'status' });
    const dialog = h('dialog', { id: 'search-modal', class: 'search-modal', closedby: 'any' },
        h('div', { class: 'search-modal__content' }, h('div', { class: 'search-modal__header' }, wrapper), body, status));

    const rows = () => body.querySelectorAll('.suggest-row');

    const setActive = (index) => {
        activeIndex = index;
        rows().forEach((row, i) => row.classList.toggle('suggest-row--active', i === index));
        rows()[index]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    };

    const clearSuggestions = () => {
        clearTimeout(timer);
        request?.abort();
        request = undefined;
        loading = false;
        unavailable = false;
        files = [];
        scopeSuggestions = [];
    };

    // Only the answer to the latest request may replace the suggestions.
    const fetchSuggestions = async () => {
        const wasUnavailable = unavailable;
        clearSuggestions();
        if (scopes.length === 0 && !query) {
            render();
            return;
        }
        // Kept while the next request loads, so a backend that stays down is announced once.
        unavailable = wasUnavailable;
        const controller = request = new AbortController();
        loading = true;
        render();
        let suggestions = null;
        try {
            const response = await fetch(suggestUrl(scopes, query), { signal: controller.signal });
            if (response.ok) {
                announceResultsPage(response.headers.get('X-Search-Results-Url'));
                suggestions = parseSuggestions(await response.json());
            } else {
                console.error(`Search suggestions failed with HTTP ${response.status}`);
            }
        } catch (error) {
            // Aborting a superseded request lands here too; that is not an error.
            if (request === controller) {
                console.error(error);
            }
        }
        if (request !== controller) {
            return;
        }
        unavailable = suggestions === null;
        ({ files, scopes: scopeSuggestions } = suggestions ?? { files: [], scopes: [] });
        loading = false;
        render();
    };

    const selectScope = ({ type, title, slug }) => {
        const index = scopes.findIndex((scope) => scope.type === type);
        // A second filter of the same type replaces the first.
        scopes = index === -1
            ? [...scopes, { type, title, slug }]
            : scopes.map((scope, i) => (i === index ? { type, title, slug } : scope));
        query = input.value = '';
        activeIndex = -1;
        // The suggestions were for the filters before; fetch those for the new ones.
        fetchSuggestions();
        input.focus();
    };

    const clear = () => {
        query = input.value = '';
        scopes = [];
        clearSuggestions();
        activeIndex = -1;
        render();
        input.focus();
    };

    const render = () => {
        // The input itself stays put: moving it in the DOM would drop its focus.
        wrapper.querySelectorAll(':scope > .search-modal__scope, .search-modal__shortcut, .search-modal__clear')
            .forEach((element) => element.remove());
        input.before(...scopes.map((scope) => h('div', { class: 'search-modal__scope' },
            scopeLabel(scope.type, scope.title, 'search-modal__scope-title'))));
        input.placeholder = scopes.length > 0 ? 'search in this scope...' : 'Search documentation...';
        if (query || scopes.length > 0) {
            input.after(h('button', { type: 'button', class: 'search-modal__clear', 'aria-label': 'Clear search', onclick: clear },
                icon('fa-solid fa-circle-xmark')));
        } else {
            input.after(h('kbd', { class: 'search-modal__shortcut d-none d-md-block', 'aria-hidden': 'true' },
                `${/mac/i.test(navigator.platform) ? '⌘' : 'Ctrl'} K`));
        }

        const queryRows = searchRows(scopes, query, current);
        const divider = () => (queryRows.length > 0 ? h('li', { class: 'search-modal__divider' }) : null);
        // replaceChildren() would add a null as the text "null".
        body.replaceChildren(...[
            queryRows.length > 0 ? section('Decomposed scopes', queryRows.map(suggestRow)) : null,
            ...(loading
                ? [h('div', { class: 'search-modal__loading' },
                    h('div', { class: 'search-modal__spinner' }, icon('fa-solid fa-spinner fa-spin')),
                    h('p', {}, 'Searching...'))]
                : [
                    scopeSuggestions.length > 0 ? divider() : null,
                    scopeSuggestions.length > 0 ? section('Scope suggestions', scopeSuggestions.map((suggestion) =>
                        suggestRow({ ...suggestion, tooltip: 'Filter for this', onclick: () => selectScope(suggestion) }))) : null,
                    files.length > 0 ? divider() : null,
                    files.length > 0 ? section('File suggestions', files.map((file) =>
                        suggestRow({ ...file, html: true, tooltip: 'Open this page', rowIcon: 'file' }))) : null,
                ]),
        ].filter(Boolean));
        const message = unavailable ? 'Search is currently unavailable. Please try again later.' : '';
        if (status.textContent !== message) {
            status.textContent = message;
        }
        setActive(Math.min(activeIndex, rows().length - 1));
    };

    input.addEventListener('input', () => {
        query = input.value;
        clearTimeout(timer);
        timer = setTimeout(fetchSuggestions, DEBOUNCE_MILLISECONDS);
        render();
    });

    input.addEventListener('keydown', (event) => {
        const count = rows().length;
        switch (event.key) {
            case 'Backspace':
                if (input.selectionEnd === 0 && scopes.length > 0) {
                    scopes = scopes.slice(0, -1);
                    fetchSuggestions();
                }
                break;
            case 'ArrowDown':
                event.preventDefault();
                setActive(activeIndex < count - 1 ? activeIndex + 1 : -1);
                break;
            case 'ArrowUp':
                event.preventDefault();
                setActive(activeIndex > -1 ? activeIndex - 1 : count - 1);
                break;
            case 'Enter':
                event.preventDefault();
                if (activeIndex >= 0) {
                    rows()[activeIndex].click();
                } else {
                    window.location.href = searchHref(scopes, query);
                }
                break;
        }
    });

    // closedby="any" is not supported by Safari: a click on the ::backdrop
    // arrives as a click on the <dialog> itself.
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
    dialog.addEventListener('close', () => {
        clearSuggestions();
        dialog.remove();
    });

    render();
    document.body.append(dialog);
    // Focus moves to the autofocus input here, and back to the trigger on close.
    dialog.showModal();
    if (query) {
        fetchSuggestions();
    }
};

const searchButton = (attributes) => h('button', { type: 'button', class: 'btn btn-light', ...attributes, onclick: openSearch },
    icon('fa-solid fa-magnifying-glass'), h('span', { class: 'visually-hidden-below-md' }, '\u00a0Search'));

/**
 * <docs-search>: the header's Search button, and Ctrl/Cmd+K while it is on
 * the page. menu-expandable.js forwards the mobile #search-toggle to it.
 */
class DocsSearch extends HTMLElement {
    connectedCallback() {
        this.replaceChildren(searchButton({ class: 'btn btn-light d-none d-lg-inline-flex', 'aria-keyshortcuts': 'Control+K Meta+K' }));
        document.addEventListener('keydown', this.#onKeyDown);
    }

    disconnectedCallback() {
        document.removeEventListener('keydown', this.#onKeyDown);
    }

    #onKeyDown = (event) => {
        // Browsers use Ctrl+K to focus the address bar.
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            openSearch();
        }
    };
}

customElements.define('docs-search', DocsSearch);

/**
 * The search results page on docs.typo3.org is rendered by
 * t3docs-search-indexer from its own templates, with the theme's assets. It
 * offers #global-search-results for an input-like trigger showing the
 * current query.
 */
export const mountSearchResultsTrigger = () => {
    const results = document.getElementById('global-search-results');
    if (!results) {
        return;
    }
    const resultsInput = h('input', {
        autocomplete: 'off',
        class: 'form-control shadow-none',
        id: 'globalsearchinput',
        name: 'q',
        placeholder: 'TYPO3 documentation...',
        type: 'text',
        readonly: true,
    });
    resultsInput.value = new URL(window.location.href).searchParams.get('q') ?? '';
    results.replaceChildren(h('div', { class: 'input-group mb-3 mt-sm-3', onclick: openSearch },
        resultsInput, searchButton({})));
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountSearchResultsTrigger);
} else {
    mountSearchResultsTrigger();
}
