import '@testing-library/jest-dom/vitest';

// jsdom does not implement these but the SearchModal calls them.
HTMLElement.prototype.scrollIntoView = function () {};

// jsdom has no clipboard either; without one every modal script logs that it is missing.
Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: () => Promise.resolve() },
});
