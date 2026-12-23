import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchScopes } from '../hooks/useSearchScopes';
import { useSearchSuggestions } from '../hooks/useSearchSuggestions';
import { readCurrentManual } from '../utils/currentManual';
import { pagePath } from '../utils/pagePath';
import { PROXY_URL } from '../search';
import SuggestRow from './SuggestRow';

const EVERYWHERE = [];
const optionId = index => `search-modal-option-${index}`;

const buildHref = (scopes, query) => {
    const url = new URL('/search/search', PROXY_URL);
    scopes.forEach(scope => {
        if (scope.type === 'manual' && scope.isAnyVersion) {
            url.searchParams.append('filters[package]', scope.title);
        } else if (scope.type === 'manual') {
            url.searchParams.append('scope', `/${scope.slug}/`);
        } else if (scope.type === 'vendor') {
            url.searchParams.append('vendor', scope.title);
        } else if (scope.type === 'option') {
            url.searchParams.append(`filters[optionaggs][${scope.title}]`, true);
        } else {
            url.searchParams.append(`filters[${scope.type}][${scope.title}]`, true);
        }
    });
    url.searchParams.append('q', query);
    return url.href;
};

const scopeLabel = scopes => scopes
    .map(({ type, title }) => (type === 'manual' ? title : `${type}: ${title}`))
    .join(', ');

const SearchModal = ({ isOpen, onClose }) => {
    const [searchQuery, setSearchQuery] = useState(() => new URL(window.location.href).searchParams.get('q') ?? '');
    const [pickedScopes, setPickedScopes] = useSearchScopes();
    const [currentManual] = useState(readCurrentManual);
    const [place, setPlace] = useState(currentManual ? 'current' : 'all');
    const [activeIndex, setActiveIndex] = useState(-1);
    const optionsRef = useRef([]);
    const inputRef = useRef();
    const dialogRef = useRef();

    // The scopes of the address arrive after the first render
    useEffect(() => {
        if (pickedScopes.length > 0) {
            setPlace('picked');
        }
    }, [pickedScopes]);

    const places = useMemo(() => [
        currentManual && { id: 'current', ...currentManual },
        pickedScopes.length > 0 && { id: 'picked', label: scopeLabel(pickedScopes), scopes: pickedScopes },
        { id: 'all', label: 'All documentation', scopes: EVERYWHERE },
    ].filter(Boolean), [currentManual, pickedScopes]);
    const { label: placeLabel, scopes } = places.find(({ id }) => id === place) ?? places[places.length - 1];

    const query = searchQuery.trim();
    const { status, pages, filters } = useSearchSuggestions(scopes, query);

    const searchIn = useCallback((id) => {
        setPlace(id);
        setActiveIndex(-1);
        inputRef.current?.focus();
    }, []);

    const pickScope = useCallback(({ type, title, slug }) => {
        setPickedScopes([...scopes.filter(scope => scope.type !== type), { type, title, slug, isAnyVersion: true }]);
        setSearchQuery('');
        searchIn('picked');
    }, [scopes, setPickedScopes, searchIn]);

    const groups = useMemo(() => {
        const manual = scopes.find(({ type }) => type === 'manual');
        const isNew = ({ type }) => !scopes.some(scope => scope.type === type) && !(manual && type === 'vendor');
        const scopeRow = icon => ({ type, title, slug }) => ({
            title,
            query,
            icon,
            type: icon === 'filter' ? type : undefined,
            onClick: () => pickScope({ type, title, slug }),
        });
        const newFilters = filters.filter(isNew);
        const found = [
            { title: 'Manuals', rows: newFilters.filter(({ type }) => type === 'manual').map(scopeRow('manual')) },
            { title: 'Filters', rows: newFilters.filter(({ type }) => type !== 'manual').map(scopeRow('filter')) },
            {
                title: 'Pages',
                rows: pages.map(({ title, packageName, path, href }) => ({
                    title,
                    query,
                    href,
                    titleIsHtml: true,
                    icon: 'page',
                    meta: [!manual && packageName, pagePath(path)].filter(Boolean).join(' · '),
                })),
            },
        ].filter(({ rows }) => rows.length > 0);

        const last = [];
        if (query && status === 'done' && found.length === 0) {
            if (scopes.length > 0) {
                last.push({ title: `Search all documentation for “${query}”`, onClick: () => searchIn('all') });
            }
        } else if (query) {
            last.push({ title: `Show all results for “${query}”`, href: buildHref(scopes, query) });
        } else if (manual?.isAnyVersion) {
            last.push({ title: `Open ${manual.title}`, icon: 'manual', href: `/${manual.slug}` });
        }

        return last.length > 0 ? [...found, { rows: last }] : found;
    }, [scopes, query, filters, pages, status, pickScope, searchIn]);

    const totalItems = groups.reduce((sum, { rows }) => sum + rows.length, 0);
    const active = activeIndex < totalItems ? activeIndex : -1;

    let message = '';
    if (query && status === 'loading') {
        message = 'Searching...';
    } else if (query && status === 'error') {
        message = 'The search does not answer right now. Please try again in a moment.';
    } else if (query && status === 'done' && pages.length + filters.length === 0) {
        message = scopes.length > 0
            ? `Nothing in ${placeLabel} matches “${query}”.`
            : `Nothing matches “${query}”. Check the spelling or try fewer words.`;
    }

    const handleKeyDown = (e) => {
        switch (e.key) {
            case 'Backspace':
                if (searchQuery === '' && place === 'picked') {
                    const rest = pickedScopes.slice(0, -1);
                    setPickedScopes(rest);
                    if (rest.length === 0) {
                        searchIn('all');
                    }
                }
                break;
            case 'ArrowDown':
                e.preventDefault();
                setActiveIndex(active < totalItems - 1 ? active + 1 : -1);
                break;
            case 'ArrowUp':
                e.preventDefault();
                setActiveIndex(active > -1 ? active - 1 : totalItems - 1);
                break;
            case 'Enter':
                e.preventDefault();
                if (active >= 0) {
                    optionsRef.current[active]?.click();
                } else if (query) {
                    window.location.href = buildHref(scopes, query);
                }
                break;
        }
    };

    useEffect(() => {
        if (active >= 0) {
            optionsRef.current[active]?.scrollIntoView?.({ block: 'nearest' });
        }
    }, [active]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (isOpen && !dialog.open) {
            dialog.showModal();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const handleClose = () => onClose();
        dialog.addEventListener('close', handleClose);

        // Polyfill closedby="any" for Safari: clicking the ::backdrop
        // fires a click on the <dialog> itself, not on any child element.
        const handleBackdropClick = (e) => {
            if (e.target === dialog) {
                dialog.close();
            }
        };
        dialog.addEventListener('click', handleBackdropClick);

        return () => {
            dialog.removeEventListener('close', handleClose);
            dialog.removeEventListener('click', handleBackdropClick);
        };
    }, [onClose]);

    let index = -1;

    return (
        <dialog ref={dialogRef} id="search-modal" className="search-dialog" closedby="any" aria-label="Search documentation">
            <div className="search-dialog-form">
                <span className="search-dialog-icon" aria-hidden="true"><i className="fa-solid fa-magnifying-glass"></i></span>
                <input
                    ref={inputRef}
                    autoComplete="off"
                    name="q"
                    autoFocus
                    type="text"
                    enterKeyHint="search"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={totalItems > 0}
                    aria-controls="search-modal-options"
                    aria-activedescendant={active >= 0 ? optionId(active) : undefined}
                    className="search-dialog-input"
                    aria-label="Search documentation"
                    placeholder="Search documentation..."
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setActiveIndex(-1);
                    }}
                    onKeyDown={handleKeyDown}
                />
                {searchQuery && (
                    <button
                        type="button"
                        tabIndex={-1}
                        className="code-block-action"
                        aria-label="Clear search"
                        onClick={() => {
                            setSearchQuery('');
                            setActiveIndex(-1);
                            inputRef.current?.focus();
                        }}
                    >
                        <i className="fa-solid fa-circle-xmark" aria-hidden="true"></i>
                    </button>
                )}
                {/* The keys do the same as these two buttons, so Tab leads straight to the places */}
                <button type="button" tabIndex={-1} className="search-dialog-hint" aria-label="Esc, close search" onClick={() => dialogRef.current?.close()}>Esc</button>
            </div>
            {places.length > 1 && (
                <div className="search-dialog-scope" role="group" aria-label="Search in">
                    {places.map(({ id, label }) => (
                        <button
                            key={id}
                            type="button"
                            className={`chip ${id === place ? 'is-active' : ''}`}
                            aria-pressed={id === place}
                            onClick={() => searchIn(id)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            )}
            <p className="visually-hidden" role="status">
                {message || (query && `${totalItems} ${totalItems === 1 ? 'suggestion' : 'suggestions'}`)}
            </p>
            {message && (status !== 'loading' || pages.length + filters.length === 0) && <p className="search-dialog-message" aria-hidden="true">{message}</p>}
            {totalItems > 0 && (
                <div className="search-dialog-results" id="search-modal-options" role="listbox" aria-label="Suggestions">
                    {groups.map(({ title: groupTitle, rows }) => {
                        const options = rows.map((row) => {
                            index += 1;
                            const at = index;
                            return (
                                <SuggestRow
                                    key={optionId(at)}
                                    {...row}
                                    id={optionId(at)}
                                    isActive={active === at}
                                    ref={(el) => { optionsRef.current[at] = el; }}
                                />
                            );
                        });
                        return groupTitle
                            ? (
                                <div key={groupTitle} role="group" aria-label={groupTitle}>
                                    <p className="search-field-group-title" aria-hidden="true">{groupTitle}</p>
                                    {options}
                                </div>
                            )
                            : <React.Fragment key="last">{options}</React.Fragment>;
                    })}
                </div>
            )}
            <p className="search-dialog-help search-dialog-keys">
                <span><kbd className="search-dialog-hint">↑</kbd> <kbd className="search-dialog-hint">↓</kbd> Move</span>
                <span><kbd className="search-dialog-hint">Enter</kbd> Open</span>
                {places.length > 1 && <span><kbd className="search-dialog-hint">Tab</kbd> Change where to search</span>}
            </p>
        </dialog>
    );
};

export default SearchModal;
