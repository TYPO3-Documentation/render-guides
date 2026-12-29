..  include:: /Includes.rst.txt

..  _local-search:

===========================
Search in a local rendering
===========================

The search in the page header suggests pages and manuals as you type, and
"Search all" and the other search rows open the search results page. On
`docs.typo3.org` the suggestions come from `https://docs.typo3.org/search/suggest`.
A page rendered anywhere else may not read that answer: the browser refuses it,
because the page has a foreign origin to `docs.typo3.org`.

So a render that is not deployed (see
:ref:`ajax-versions-details-version-switcher-implemented`) writes
:file:`_resources/js/search-proxy.php` beside its assets, and the search asks
that instead. Like the proxies for the version switcher and the menu
(see :ref:`ajax-versions-proxy`), it needs a server that runs PHP, such as the
DDEV integration of this project.

..  _local-search-backend:

Choosing the backend
====================

The proxy fetches the suggestions from the backend that the environment
variable `DOCS_SEARCH_BACKEND` names, and its answer names the results page of
that backend, where "Search all" then leads. It reads the variable on every
request, so a change needs no new render. Without PHP the proxy never answers,
and "Search all" opens the results page of `docs.typo3.org`. In DDEV, set the
backend with:

..  code-block:: bash

    ddev search-backend local   # ../t3docs-search-indexer
    ddev search-backend off     # no suggestions, as when the backend is down
    ddev search-backend prod    # docs.typo3.org, the default
    ddev search-backend         # prints the current backend

`local` needs `t3docs-search-indexer <https://github.com/TYPO3-Documentation/t3docs-search-indexer>`__
running in DDEV with an index, set up as its README describes. The proxy
reaches it by its container name, which the browser does not know, so
`DOCS_SEARCH_PUBLIC_URL` gives the address of its results page. Any other
indexer can be given as a URL instead, if the web container and the browser
both reach it there.

The choice is kept in :file:`.ddev/config.search-backend.yaml`, which git
ignores, and the command restarts DDEV so it takes effect.

The suggested pages link to `docs.typo3.org` whichever backend is set, as an
index holds the pages published there.
