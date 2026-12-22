// jsdom does not implement this, but docs-search.js calls it.
HTMLElement.prototype.scrollIntoView = function () {};

// jsdom has no clipboard either; without one every modal script logs that it is missing.
Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: () => Promise.resolve() },
});
