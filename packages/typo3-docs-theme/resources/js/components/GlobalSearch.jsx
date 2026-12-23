import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import SearchModal from './SearchModal';

const isApple = /Mac|iPhone|iPad/.test(navigator.platform);

const GlobalSearch = ({ displayInput = false }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const url = new URL(window.location.href);
        const queryParam = url.searchParams.get('q');
        if (queryParam) {
            setSearchQuery(queryParam);
        }
    }, []);

    useEffect(() => {
        if (displayInput) return; // only the header instance listens, or the search page opens two modals
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault(); // browsers use Ctrl+K to focus the address bar
                setIsModalOpen(true);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [displayInput]);

    const handleButtonClick = (e) => {
        e.preventDefault();
        setIsModalOpen(true);
    };

    useEffect(() => {
        if (displayInput) return;
        // The skip link, and the icon next to the menu of a phone
        const links = document.querySelectorAll('[data-open-search]');
        links.forEach((link) => link.addEventListener('click', handleButtonClick));
        return () => links.forEach((link) => link.removeEventListener('click', handleButtonClick));
    }, [displayInput]);

    // It looks like a field, so typing has to work: the dialog takes the focus
    // before the browser inserts the character, which then lands in its input
    const handleButtonKeyDown = (e) => {
        if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            setIsModalOpen(true);
        }
    };

    return (
        <>
            {/* In the body: the closed menu of a phone would hide the dialog with itself */}
            {isModalOpen && createPortal(<SearchModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />, document.body)}
            {displayInput ? <div class="input-group mb-3 mt-sm-3" onClick={handleButtonClick}>
                <input autoComplete="off" readOnly className="form-control" id="globalsearchinput" name="q" placeholder="TYPO3 documentation..." type="text" value={searchQuery}></input>
                <button className="btn btn-default"><i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>Search</button>
            </div> :
                <button type="button" onClick={handleButtonClick} onKeyDown={handleButtonKeyDown} aria-keyshortcuts="Control+K Meta+K" aria-haspopup="dialog" className="nav-link">
                    <span className="icon icon-size-auto icon-state-default"><span className="icon-markup">
                        <svg className="icon-color" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><g fill="currentColor"><path d="M13.92 15c-.29 0-.56-.12-.76-.32l-2.89-2.88c-.98.68-2.16 1.04-3.36 1.04C3.65 12.85 1 10.2 1 6.92 1 3.65 3.65 1 6.92 1s5.92 2.65 5.92 5.92c0 1.19-.36 2.37-1.04 3.36l2.89 2.89c.19.19.31.47.31.76 0 .58-.49 1.07-1.08 1.07m-7-12.58c-2.48 0-4.5 2.02-4.5 4.5s2.02 4.5 4.5 4.5 4.5-2.02 4.5-4.5-2.02-4.5-4.5-4.5"/></g></svg>
                    </span></span>
                    <span className="nav-item-label">Search</span>
                    <kbd className="search-dialog-hint" aria-hidden="true">{isApple ? '⌘ K' : 'Ctrl K'}</kbd>
                </button>}
        </>
    );
};

export default GlobalSearch;
