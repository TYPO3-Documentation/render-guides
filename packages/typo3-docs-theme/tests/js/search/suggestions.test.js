/**
 * Fetching the suggestions (search/suggestions.js) without a modal: debouncing,
 * stale answers and the "unavailable" state.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createSuggestions } from '../../../assets/js/search/suggestions.js';

const answer = (results) => ({ ok: true, headers: new Headers(), json: async () => ({ results, suggest: { suggestions: {} } }) });
const page = (title) => ({ snippet_title: title, manual_slug: 'm', relative_url: 'i', fragment: 'f' });

let onChange;
let suggestions;

beforeEach(() => {
    vi.useFakeTimers();
    globalThis.fetch = vi.fn().mockResolvedValue(answer([]));
    onChange = vi.fn();
    suggestions = createSuggestions({ onChange });
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('suggestions', () => {
    it('are fetched once typing pauses, for the last query only', async () => {
        suggestions.fetchLater([], 'rou');
        await vi.advanceTimersByTimeAsync(200);
        suggestions.fetchLater([], 'route');
        await vi.advanceTimersByTimeAsync(300);
        expect(fetch).toHaveBeenCalledOnce();
        expect(new URL(fetch.mock.calls[0][0]).searchParams.get('q')).toBe('route');
    });

    it('show only the answer to the latest request', async () => {
        let slow;
        fetch.mockImplementationOnce(() => new Promise((resolve) => { slow = resolve; }))
            .mockResolvedValueOnce(answer([page('Routing')]));
        suggestions.fetchNow([], 'rou');
        await suggestions.fetchNow([], 'routing');
        slow(answer([page('Route')]));
        await vi.advanceTimersByTimeAsync(0);
        expect(suggestions.state.files.map((file) => file.title)).toEqual(['Routing']);
        expect(suggestions.state.loading).toBe(false);
    });

    it('do not log the request they abort', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        fetch.mockImplementationOnce((_url, { signal }) => new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }));
        suggestions.fetchNow([], 'rou');
        suggestions.clear();
        await vi.advanceTimersByTimeAsync(0);
        expect(error).not.toHaveBeenCalled();
    });

    it('stay unavailable while the next request loads, until an answer arrives', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        fetch.mockResolvedValueOnce({ ok: false, status: 503 });
        await suggestions.fetchNow([], 'route');
        expect(suggestions.state.unavailable).toBe(true);
        let next;
        fetch.mockImplementationOnce(() => new Promise((resolve) => { next = resolve; }));
        suggestions.fetchNow([], 'routing');
        expect(suggestions.state).toMatchObject({ loading: true, unavailable: true });
        next(answer([]));
        await vi.advanceTimersByTimeAsync(0);
        expect(suggestions.state).toMatchObject({ loading: false, unavailable: false });
    });

    it('fetch nothing without a query or filter', async () => {
        await suggestions.fetchNow([], '');
        expect(fetch).not.toHaveBeenCalled();
        expect(onChange).toHaveBeenCalledOnce();
    });
});
