/**
 * Covers the entry points into SearchModal: the button of GlobalSearch, the
 * same one on every screen size (#1391), and the Ctrl/Cmd+K shortcut.
 */
import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import GlobalSearch from '../../resources/js/components/GlobalSearch';

beforeEach(() => {
    vi.resetModules();

    // HTMLDialogElement is unsupported in jsdom; same polyfill as SearchModal.test.jsx.
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () { this.open = false; };

    document.body.innerHTML = `
        <search><div id="global-search-root"></div></search>
    `;
});

describe('search modal trigger', () => {
    it('the GlobalSearch button opens the modal directly', () => {
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });

        act(() => {
            screen.getByRole('button', { name: 'Search' }).click();
        });

        expect(document.getElementById('search-modal')?.open).toBe(true);
    });

    it('the skip link opens the modal', () => {
        document.body.insertAdjacentHTML('afterbegin', '<a href="https://docs.typo3.org/search/" data-open-search>Search</a>');
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });

        act(() => {
            screen.getByRole('link', { name: 'Search' }).click();
        });

        expect(document.getElementById('search-modal')?.open).toBe(true);
    });

    it('every link that opens the search does, the icon next to the menu too', () => {
        document.body.insertAdjacentHTML('afterbegin', '<a href="#" data-open-search>Skip</a><a href="#" data-open-search aria-label="Search"></a>');
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });

        act(() => {
            screen.getByRole('link', { name: 'Search' }).click();
        });

        expect(document.getElementById('search-modal')?.open).toBe(true);
    });

    it('the dialog is no part of the menu, which a phone hides', () => {
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });

        act(() => {
            screen.getByRole('button', { name: 'Search' }).click();
        });

        expect(document.getElementById('search-modal').parentElement).toBe(document.body);
    });

    it('typing on the GlobalSearch button opens the modal', () => {
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });

        act(() => {
            fireEvent.keyDown(screen.getByRole('button', { name: 'Search' }), { key: 'c' });
        });

        expect(document.getElementById('search-modal')?.open).toBe(true);
    });

    it('moving on from the GlobalSearch button with Tab does not open the modal', () => {
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });

        act(() => {
            fireEvent.keyDown(screen.getByRole('button', { name: 'Search' }), { key: 'Tab' });
        });

        expect(document.getElementById('search-modal')).toBeNull();
    });

    it.each([['Ctrl', { ctrlKey: true }], ['Cmd', { metaKey: true }]])('keyboard: %s+K opens the modal', (_, modifier) => {
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });

        act(() => {
            fireEvent.keyDown(document, { key: 'k', ...modifier });
        });

        expect(document.getElementById('search-modal')?.open).toBe(true);
    });

    it('keyboard: K without a modifier does nothing', () => {
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });

        act(() => {
            fireEvent.keyDown(document, { key: 'k' });
        });

        expect(document.getElementById('search-modal')).toBeNull();
    });

    it('keyboard: the search results page opens only one modal', () => {
        render(<GlobalSearch />, { container: document.getElementById('global-search-root') });
        render(<GlobalSearch displayInput={true} />);

        act(() => {
            fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
        });

        expect(document.querySelectorAll('#search-modal')).toHaveLength(1);
    });
});
