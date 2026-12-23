/**
 * The manual of the page, from the #searchscope select of the page header.
 * search-form.js adds the path of the manual to it as the second option.
 */
export const readCurrentManual = () => {
    const select = document.getElementById('searchscope');
    const slug = select?.children?.[1]?.value?.split('/').filter(Boolean).join('/');
    if (!slug) {
        return null;
    }

    const [kind, vendor, name, manualVersion, , , changelogVersion] = slug.split('/');
    const packageName = `${vendor}/${name}`;
    // The search knows the changelog only by its chapters, one for each version
    const version = kind === 'c' ? changelogVersion : manualVersion;
    if (!version) {
        return null;
    }

    return {
        label: `${select.dataset.manual || packageName} ${version}`,
        scopes: [
            { type: 'manual', title: packageName, slug },
            { type: 'version', title: version.split('.')[0] },
        ],
    };
};
