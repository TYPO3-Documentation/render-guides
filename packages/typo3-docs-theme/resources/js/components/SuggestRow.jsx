import React, { forwardRef } from 'react';
import { sanitizeHighlight } from '../utils/sanitizeHtml';

const Icon = ({ type }) => {
    switch (type) {
        case 'search': return <i className="fa-solid fa-magnifying-glass" />;
        case 'file': return <i className="fa-regular fa-file-code" />;
        default: return null;
    }
};

const ScopeContent = ({ scopes, title, type, packageName, titleIsHtml }) => {
    if (scopes?.length > 0) {
        return (
            <span className="search-field-label">
                {scopes.map(({ title: scopeName, type }, index) => (
                    <React.Fragment key={index}>
                        <span className="search-field-key">{type && `${type}: `}</span>
                        {scopeName}{' '}
                    </React.Fragment>
                ))}
                <span className="suggest-row__title">{title}</span>
            </span>
        );
    }

    return (
        <span className="search-field-label" title={`${title}${packageName ? ` (${packageName})` : ''}`}>
            {type && <span className="search-field-key">{type}: </span>}
            {titleIsHtml
                ? <span className="suggest-row__title" dangerouslySetInnerHTML={{ __html: sanitizeHighlight(title) }} />
                : <span className="suggest-row__title">{title}</span>}
        </span>
    );
};

const SuggestRow = forwardRef(({
    id,
    title,
    packageName,
    scopes,
    tooltip,
    onClick,
    type,
    href,
    isActive,
    icon = 'search',
    titleIsHtml = false
}, ref) => {
    const handleOnClick = (e) => {
        if (!href) {
            e.preventDefault();
            onClick?.();
        }
    };

    return (
        <a
            id={id}
            role="option"
            aria-selected={isActive}
            onClick={handleOnClick}
            ref={ref}
            href={href}
            className={`search-field-option ${isActive ? 'is-active' : ''}`}
        >
            <span className="search-field-option-icon" aria-hidden="true">
                <Icon type={icon} />
            </span>
            <span className="search-field-option-body">
                <ScopeContent
                    scopes={scopes}
                    title={title}
                    type={type}
                    packageName={packageName}
                    titleIsHtml={titleIsHtml}
                />
                {packageName && <span className="search-field-meta">{packageName}</span>}
            </span>
            {tooltip && <span className="docs-search-tooltip">{tooltip}</span>}
        </a>
    );
});

SuggestRow.displayName = 'SuggestRow';

export default SuggestRow;
