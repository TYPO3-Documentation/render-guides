/**
 * Where a page is in its manual, in words: "ApiOverview/CachingFramework/Index.html"
 * becomes "Api Overview › Caching Framework".
 */
export const pagePath = (path) => (path ?? '')
    .replace(/(^|\/)Index\.html$|\.html$/, '')
    .split('/')
    .filter(Boolean)
    .map(part => part
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2'))
    .join(' › ');
