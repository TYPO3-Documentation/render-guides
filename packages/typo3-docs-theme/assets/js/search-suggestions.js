/**
 * The suggestions for a search, without the page: fetched once typing
 * pauses, with only the answer to the latest request shown, and a note
 * when the backend fails. docs-search.js renders them.
 */

import { parseSuggestions, suggestUrl } from './search-scopes.js';

const DEBOUNCE_MILLISECONDS = 300;

/**
 * @typedef {object} SuggestionState
 * @property {object[]} files  pages to open
 * @property {import('./search-scopes.js').Scope[]} scopeSuggestions  filters to pick
 * @property {boolean} loading
 * @property {boolean} unavailable  the last answer was an error or never came:
 *     the backend is down, or "off" in a local render
 */

/**
 * @param {object} options
 * @param {() => void} options.onChange  called whenever the state changed
 * @param {() => (string|undefined)} [options.endpoint]  search-proxy.php in a render that is not deployed
 * @param {(url: string|null) => void} [options.onResultsPage]  gets the X-Search-Results-Url of an answer
 */
export const createSuggestions = ({ onChange, endpoint = () => undefined, onResultsPage = () => {} }) => {
    /** @type {SuggestionState} */
    const state = { files: [], scopeSuggestions: [], loading: false, unavailable: false };
    let timer;
    let request;

    const stop = () => {
        clearTimeout(timer);
        request?.abort();
        request = undefined;
    };

    /** Drops the suggestions and any pending request; does not call onChange. */
    const clear = () => {
        stop();
        Object.assign(state, { files: [], scopeSuggestions: [], loading: false, unavailable: false });
    };

    /**
     * Only the answer to the latest request may replace the suggestions.
     *
     * @param {import('./search-scopes.js').Scope[]} scopes
     * @param {string} query
     */
    const fetchNow = async (scopes, query) => {
        // "unavailable" is kept while the next request loads, so a backend that stays down is announced once.
        const { unavailable } = state;
        clear();
        if (scopes.length === 0 && !query) {
            onChange();
            return;
        }
        const controller = request = new AbortController();
        Object.assign(state, { loading: true, unavailable });
        onChange();
        let suggestions = null;
        try {
            const response = await fetch(suggestUrl(scopes, query, endpoint()), { signal: controller.signal });
            if (response.ok) {
                onResultsPage(response.headers.get('X-Search-Results-Url'));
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
        Object.assign(state, {
            files: suggestions?.files ?? [],
            scopeSuggestions: suggestions?.scopes ?? [],
            loading: false,
            unavailable: suggestions === null,
        });
        onChange();
    };

    /** Like fetchNow(), once typing has paused. */
    const fetchLater = (scopes, query) => {
        clearTimeout(timer);
        timer = setTimeout(() => fetchNow(scopes, query), DEBOUNCE_MILLISECONDS);
    };

    return { state, fetchNow, fetchLater, clear };
};
