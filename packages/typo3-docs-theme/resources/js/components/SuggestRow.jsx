import React, { forwardRef } from 'react';
import { markWords, sanitizeHighlight } from '../utils/sanitizeHtml';

const ICONS = {
    search: 'fa-solid fa-magnifying-glass',
    page: 'fa-regular fa-file-lines',
    manual: 'fa-solid fa-book',
    filter: 'fa-solid fa-filter',
};

const SuggestRow = forwardRef(({
    id,
    title,
    titleIsHtml = false,
    query = '',
    type,
    meta,
    href,
    onClick,
    isActive = false,
    icon = 'search'
}, ref) => {
    const handleOnClick = (e) => {
        if (!href) {
            e.preventDefault();
            onClick?.();
        }
    };

    const label = (
        <span className="search-field-label">
            {type && <span className="search-field-key">{type}: </span>}
            <span
                className="suggest-row__title"
                dangerouslySetInnerHTML={{ __html: titleIsHtml ? sanitizeHighlight(title, query) : markWords(title, query) }}
            />
        </span>
    );

    // The focus stays in the field, so Tab leads past the suggestions
    return (
        <a
            id={id}
            role="option"
            tabIndex={-1}
            aria-selected={isActive}
            onClick={handleOnClick}
            ref={ref}
            href={href}
            className={`search-field-option ${isActive ? 'is-active' : ''}`}
        >
            <span className="search-field-option-icon" aria-hidden="true"><i className={ICONS[icon]} /></span>
            {meta
                ? <span className="search-field-option-body">{label}<span className="search-field-meta"><span>{meta}</span></span></span>
                : label}
        </a>
    );
});

SuggestRow.displayName = 'SuggestRow';

export default SuggestRow;
