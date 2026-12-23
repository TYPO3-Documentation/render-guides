import { useEffect, useState } from 'react';
import { PROXY_URL } from '../search';

const DEBOUNCE_MS = 200;
const NOTHING = { pages: [], filters: [] };

const buildRequestUrl = (scopes, query) => {
    const url = new URL('/search/suggest', PROXY_URL);
    scopes.forEach(({ type, title, slug, isAnyVersion }) => {
        if (type === 'manual' && isAnyVersion) {
            url.searchParams.append('filters[package]', title);
        } else if (type === 'manual') {
            url.searchParams.append('scope', `/${slug}/`);
        } else if (type === 'vendor') {
            url.searchParams.append('filters[vendor]', title);
        } else if (type === 'option') {
            url.searchParams.append(`filters[optionaggs][${title}]`, true);
        } else {
            url.searchParams.append(`filters[${type}][${title}]`, true);
        }
    });
    url.searchParams.append('q', query);
    return url.href;
};

const readPages = data => data?.results?.map(result => ({
    title: result.snippet_title,
    packageName: result.manual_package,
    path: result.relative_url,
    href: `${PROXY_URL}/${result.manual_slug}/${result.relative_url}#${result.fragment}`,
})) ?? [];

const readFilters = data => Object.entries(data?.suggest?.suggestions ?? {}).flatMap(([scope, suggestions]) => {
    const name = scope.replace('manual_', '');
    const type = name === 'package' ? 'manual' : name;

    return suggestions.map(({ title, slug }) => ({
        type,
        title: type === 'version' ? title.split('.')[0] : title,
        slug: slug ?? null,
    }));
});

/**
 * Asks the search for suggestions while the query or the scopes change. An
 * answer that arrives after the next question is dropped, so the suggestions
 * always belong to what the field says.
 */
export const useSearchSuggestions = (scopes, query) => {
    const [state, setState] = useState({ status: 'idle', ...NOTHING });

    useEffect(() => {
        if (!query) {
            setState({ status: 'idle', ...NOTHING });
            return;
        }

        const controller = new AbortController();
        setState(previous => ({ ...previous, status: 'loading' }));

        const timer = setTimeout(async () => {
            try {
                const response = await fetch(buildRequestUrl(scopes, query), { signal: controller.signal });
                if (!response.ok) throw new Error('Network response error');
                const data = await response.json();
                if (controller.signal.aborted) return;
                setState({ status: 'done', pages: readPages(data), filters: readFilters(data) });
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error(error);
                setState({ status: 'error', ...NOTHING });
            }
        }, DEBOUNCE_MS);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [scopes, query]);

    return state;
};
