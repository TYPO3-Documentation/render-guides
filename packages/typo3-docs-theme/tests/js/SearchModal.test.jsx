/**
 * The search dialog: where it searches, what it says, and that the keyboard
 * reaches everything. Enter on a suggestion was broken once by a stale
 * closure (#120), so it is tested through the click on the link.
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import SearchModal from '../../resources/js/components/SearchModal';

const HIT = {
    snippet_title: 'Breadcrumb <f:x>',
    manual_package: 'brotkrueml/schema',
    manual_slug: 'p/brotkrueml/schema/3.11/en-us',
    relative_url: 'Developer/BreadcrumbList/Index.html',
    fragment: 'breadcrumb',
};
const FOUND = { results: [HIT], suggest: { suggestions: { manual_package: [{ title: 'typo3/reference-tca', slug: 'm/typo3/reference-tca/main/en-us' }], option: [{ title: 'TCA' }] } } };
const NOTHING = { results: [], suggest: { suggestions: [] } };

const answer = body => ({ ok: true, json: async () => body });
const setLocation = (href) => {
    delete window.location;
    window.location = { href, pathname: new URL(href).pathname, search: new URL(href).search };
};
const setManual = (path, title) => {
    const select = document.createElement('select');
    select.id = 'searchscope';
    select.hidden = true;
    if (title) select.dataset.manual = title;
    [['', 'Search all'], ...(path ? [[path, 'Search current']] : [])].forEach(([value, text]) => select.add(new Option(text, value)));
    document.body.append(select);
};
const open = () => {
    const container = document.createElement('div');
    document.body.append(container);
    render(<SearchModal isOpen={true} onClose={() => {}} />, { container });
    return screen.getByRole('combobox', { name: 'Search documentation' });
};
const type = async (input, value) => {
    await act(async () => { fireEvent.change(input, { target: { value } }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
};
const press = (input, ...keys) => keys.forEach(key => act(() => { fireEvent.keyDown(input, { key }); }));
const askedFor = (call = globalThis.fetch.mock.calls.length - 1) => new URL(globalThis.fetch.mock.calls[call][0]).searchParams;
const place = () => screen.getAllByRole('button', { pressed: true }).map(({ textContent }) => textContent);

beforeEach(() => {
    vi.useFakeTimers();

    // HTMLDialogElement is unsupported in jsdom
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () { this.open = false; };

    globalThis.fetch = vi.fn().mockResolvedValue(answer(FOUND));
    document.body.replaceChildren();
    setLocation('https://docs.typo3.org/p/brotkrueml/schema/3.11/en-us/Developer/Breadcrumb.html');
});

afterEach(() => {
    vi.useRealTimers();
});

describe('where the search dialog searches', () => {
    it('starts in the manual of the page, in its version', async () => {
        setManual('/p/brotkrueml/schema/3.11/en-us/', 'Schema');
        await type(open(), 'xmlns');

        expect(place()).toEqual(['Schema 3.11']);
        expect(askedFor().get('scope')).toBe('/p/brotkrueml/schema/3.11/en-us/');
        expect(askedFor().get('filters[version][3]')).toBe('true');
    });

    it('searches everywhere after a click on "All documentation"', async () => {
        setManual('/p/brotkrueml/schema/3.11/en-us/', 'Schema');
        const input = open();
        await type(input, 'xmlns');
        await act(async () => { screen.getByRole('button', { name: 'All documentation' }).click(); });
        await act(async () => { await vi.advanceTimersByTimeAsync(300); });

        expect([...askedFor().keys()]).toEqual(['q']);
        expect(document.activeElement).toBe(input);
    });

    it('takes the version of the changelog from its chapter', async () => {
        setManual('/c/typo3/cms-core/main/en-us/Changelog/13.4/', 'TYPO3 Core Changelog');
        await type(open(), 'xmlns');

        expect(place()).toEqual(['TYPO3 Core Changelog 13.4']);
        expect(askedFor().get('filters[version][13]')).toBe('true');
    });

    it.each([
        ['outside a manual', undefined],
        ['on the start page of the changelog', '/c/typo3/cms-core/main/en-us/'],
    ])('offers no choice %s', async (_, path) => {
        setManual(path);
        await type(open(), 'xmlns');

        expect(screen.queryByRole('group', { name: 'Search in' })).toBeNull();
        expect([...askedFor().keys()]).toEqual(['q']);
    });

    it('searches in a manual that was picked, in its latest version', async () => {
        setManual();
        const input = open();
        await type(input, 'tca');
        await act(async () => { screen.getByRole('option', { name: 'typo3/reference-tca' }).click(); });

        expect(input.value).toBe('');
        expect(place()).toEqual(['typo3/reference-tca']);
        expect(screen.getByRole('option').getAttribute('href')).toBe('/m/typo3/reference-tca/main/en-us');

        await type(input, 'link');
        expect(askedFor().get('filters[package]')).toBe('typo3/reference-tca');

        await type(input, '');
        press(input, 'Backspace');
        expect(screen.queryByRole('button', { name: 'typo3/reference-tca' })).toBeNull();
    });
});

describe('what the search dialog says', () => {
    it('shows where a page is and marks the words of the query', async () => {
        setManual('/p/brotkrueml/schema/3.11/en-us/', 'Schema');
        await type(open(), 'bread <f');

        const page = within(screen.getByRole('group', { name: 'Pages' })).getByRole('option');
        expect(page.querySelector('.search-field-meta').textContent).toBe('Developer › Breadcrumb List');
        expect([...page.querySelectorAll('mark')].map(({ textContent }) => textContent)).toEqual(['Bread']);
    });

    it('says that nothing matches and offers to search everywhere', async () => {
        globalThis.fetch.mockResolvedValue(answer(NOTHING));
        setManual('/p/brotkrueml/schema/3.11/en-us/', 'Schema');
        await type(open(), 'xyz');

        expect(screen.getByRole('status').textContent).toBe('Nothing in Schema 3.11 matches “xyz”.');
        await act(async () => { screen.getByRole('option', { name: 'Search all documentation for “xyz”' }).click(); });
        expect(place()).toEqual(['All documentation']);
        await act(async () => { await vi.advanceTimersByTimeAsync(300); });
        expect(screen.getByRole('status').textContent).toMatch(/^Nothing matches “xyz”/);
    });

    it('says when the search does not answer', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        globalThis.fetch.mockRejectedValue(new TypeError('Failed to fetch'));
        setManual();
        await type(open(), 'xmlns');

        expect(screen.getByRole('status').textContent).toMatch(/does not answer/);
        expect(screen.getByRole('option', { name: 'Show all results for “xmlns”' })).not.toBeNull();
    });

    it('drops the suggestions with the query', async () => {
        setManual();
        const input = open();
        await type(input, 'xmlns');
        await type(input, '');

        expect(screen.queryAllByRole('option')).toHaveLength(0);
    });

    it('ignores a late answer to an earlier query', async () => {
        let answerFirst;
        globalThis.fetch
            .mockReturnValueOnce(new Promise((resolve) => { answerFirst = resolve; }))
            .mockResolvedValue(answer(NOTHING));
        setManual();
        const input = open();
        await type(input, 'xm');
        await type(input, 'xyz');
        await act(async () => { answerFirst(answer(FOUND)); });

        expect(screen.queryByRole('group', { name: 'Pages' })).toBeNull();
    });
});

describe('the keyboard in the search dialog', () => {
    it('Enter opens the suggestion the arrow keys are on (#120)', async () => {
        setManual('/p/brotkrueml/schema/3.11/en-us/', 'Schema');
        const input = open();
        await type(input, 'xmlns');
        press(input, 'ArrowUp');

        let clickedHref = null;
        document.addEventListener('click', (e) => {
            clickedHref = e.target.closest('a')?.getAttribute('href');
            e.preventDefault();
        }, { capture: true, once: true });
        press(input, 'Enter');

        expect(clickedHref).toMatch(/scope=%2Fp%2Fbrotkrueml%2Fschema%2F3.11%2Fen-us%2F.*[?&]q=xmlns/);
    });

    it('Enter without a suggestion shows all results of the place', async () => {
        setManual('/p/brotkrueml/schema/3.11/en-us/', 'Schema');
        const input = open();
        await type(input, 'xmlns');
        press(input, 'Enter');

        expect(window.location.href).toMatch(/\/search\/search\?scope=.*schema.*q=xmlns/);
    });

    it('announces the number of suggestions and the one the arrow keys reach', async () => {
        setManual();
        const input = open();
        expect(input.getAttribute('aria-expanded')).toBe('false');

        await type(input, 'xmlns');
        expect(input.getAttribute('aria-expanded')).toBe('true');
        expect(screen.getByRole('status').textContent).toBe('4 suggestions');

        press(input, 'ArrowDown');
        expect(input.getAttribute('aria-activedescendant')).toBe(screen.getByRole('option', { selected: true }).id);

        await type(input, 'xmlns:f');
        expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    });
});
