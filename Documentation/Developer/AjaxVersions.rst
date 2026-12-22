..  include:: /Includes.rst.txt

..  _ajax-versions:
..  _AjaxVersions:

=====================
AJAX version switcher
=====================

Rendered documentation provides a version switcher on top of the
navigation.

For documentation deployed on `docs.typo3.org` the version switcher
will perform an AJAX API request on page load that lists all available
versions and languages for the current documentation.

For local rendering however, there are two issues that will lead to
the version switcher not working properly:

*   Rendered HTML files viewed via the `file:///` notation may not
    execute any JavaScript due to security considerations/configuration
    of your browser.
*   When viewing HTML files via `localhost` or a `.ddev.site` webserver,
    the AJAX call will fail due to `CORS <https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS>`__
    (Cross-Origin Resource Sharing) security restrictions.

Developers of the `render-guides` project may need to simulate menu rendering though.

For them, navigation can be proxied and simulated.

..  _ajax-versions-proxy:
..  _AjaxVersions-proxy:

Making the proxy available
==========================

A render that does not go to docs.typo3.org writes two proxies beside its
assets, :file:`_resources/js/versions-proxy.php` and
:file:`_resources/js/menu-proxy.php`, and points the version switcher and the
"All documentation" menu at them. They are the same files that live in
:file:`packages/typo3-docs-theme/assets/js/` in the repository of this project
(`<https://github.com/TYPO3-Documentation/render-guides>`).

The proxy passes the URL parameter `url` on to the actual `docs.typo3.org` API
endpoint, and returns its output locally, so that a page may read it: the
browser refuses to fetch it from the page itself, which is a foreign origin to
`docs.typo3.org`.

It is PHP, so the server showing the documentation has to run PHP — the DDEV
integration of this project does, a server that only hands out files does not.
Without it the version switcher and the menu stay empty, and the browser console
says so.

See :ref:`ajax-versions-data-attributes` on how to fine-tune this.

..  _ajax-versions-details-version-switcher-implemented:

Details on how the version switcher is implemented
==================================================

Local rendering is automatically detected via the absence of an environment variable
`TYPO3AZUREEDGEURIVERSION` (see :ref:`deploy-azure-assets`).

This allows a Twig function `isRenderedForDeployment` (defined in
:file:`packages/typo3-docs-theme/src/Twig/TwigExtension.php` of this repository) to
conditionally generate output. The Twig template file
`packages/typo3-docs-theme/resources/template/structure/navigation/navigationHeader.html.twig`
makes use of that function to define some default HTML data-attributes for
out-of-the-box version switcher simulation, once the PHP proxy URL can be
called without a 404 error.

The JavaScript is contained in :file:`packages/typo3-docs-theme/assets/js/versions.js` and
contains the code for parsing the JSON response of the API, and sorting the keys appropriately.
More details can be found inside the code comments of that file.

When changing this JavaScript, the assets must be rebuilt (:bash:`ddev npm-build`) and
documentation must be rendered with the built assets (:bash:`make docs`).

The JavaScript file also contains some logic to set names for known published translations.
If a static name is not available, it is resolved to the ISO-code (like "de-de"). The
TYPO3 Documentation Team can not easily access active server-side code to get an automatic
list of languages.

..  _ajax-versions-data-attributes:
..  _AjaxVersions-data-attributes:

Configuring HTML data-attributes
================================

A render that does not go to `docs.typo3.org` sets the following data-attributes
on the HTML element :html:`<select id="versionSelect">`:

*   `data-override-url-self` - This is a full URL starting with `https://docs.typo3.org` which
    is used as the simulated page from which the version switching information is retrieved for.
    For example, `https://docs.typo3.org/m/typo3/tutorial-getting-started/12.4/en-us/Concepts/Index.html`.

*   `data-override-url-proxy` - Points to the :ref:`ajax-versions-proxy` PHP proxy, which is
    needed for CORS reasons: `_resources/js/versions-proxy.php?url=`, relative to the page.
    If the server cannot run it, the version switcher says that the versions of a local
    render are not available.

..  _ajax-versions-seeing-the-simulated-output:

Seeing the simulated output
===========================

Open the rendered documentation HTML file in
your DDEV/webserver environment (not using a `file:///` syntax, because then
JavaScript may be unavailable), for example

..  code::

    https://render-guides.ddev.site/Developer/AjaxVersions.html

The request runs once, when the page loads. To simulate another page, change
`data-override-url-self` in the rendered HTML file, for example to
`https://docs.typo3.org/other/t3docs/render-guides/main/en-us/Developer/InterlinkInventories.html`,
and reload the page. Changing the attribute in the browser's developer tools
has no effect: the switcher reads it once, when the page loads.
