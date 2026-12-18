..  include:: /Includes.rst.txt

..  _theme-customization:

===================
Theme customization
===================

The theme provided by this package is prepared to be integrated into the TYPO3
documentation website. Templates are written in Twig_ and use components
provided by `phpDocumentor/guides`_. The theme is using Bootstrap_ as a
base framework. You can find the theme in ``packages/typo3-docs-theme``.
Templates can be found in
:file:`packages/typo3-docs-theme/resources/template/`.

To customize the components provided by `phpDocumentor/guides`_ you have to follow
the directory structure of the templates provided by this package. Every template
can be overwritten by creating a new template with the same name in the same
directory. The template engine will automatically use the new template.

In the template you always have the current ``node`` available. This
node is the element that is currently rendered. The node is an instance of
:php:`phpDocumentor\Guides\Nodes\Node`. Every template has a different specialized
node. Consult the template of the node to see which properties are available.

When you are creating a template for a node that is a container (like a chapter)
you can access the children of the node by using ``node.children``. This is an
array of nodes. You can iterate over this array to render the children using the
``render_node`` function. This function will render the node using the correct
template.

..  _theme-customization-build-sources:

Build sources
=============

To build the public assets execute the following commands:

..  code-block:: shell

    ddev ssh
    cd packages/typo3-docs-theme
    npm ci
    npm run build

Or use the custom DDEV commands:

..  code-block:: shell

    ddev npm-ci
    ddev npm-build


..  _theme-customization-debug-assets:

Debug assets
============

You can build the assets for debugging with the following commands:

..  code-block:: shell

    ddev ssh
    cd packages/typo3-docs-theme
    npm ci
    npm run debug

Or use the custom DDEV commands:

..  code-block:: shell

    ddev npm-ci
    ddev npm-debug

The generated assets are copied directly into :file:`Documentation-GENERATED-temp/_resources`
and source maps are not removed. Upon inspection in the browsers web developer
tools you can therefore see in which source SCSS file certain styles were
defined. Before committing you must run :shell:`cd packages/typo3-docs-theme && npm ci && npm run build`
and commit the rebuilt files in :file:`packages/typo3-docs-theme/resources/public/`:
the compiled CSS and JavaScript, and the fonts copied there from
:file:`packages/typo3-docs-theme/assets/fonts/` and Font Awesome.

CI enforces this via the ``check-built-assets`` workflow: every pull request
that touches :file:`packages/typo3-docs-theme/` is rebuilt and fails if the
committed assets diverge from a fresh build. For Dependabot pull requests the
``dependabot-rebuild-assets`` workflow performs the rebuild, commits the result
to the Dependabot branch if it changed anything, and then enables auto-merge for
a patch or minor bump, so no manual rebuild is required there. A rebuild that
fails leaves the pull request open without auto-merge.

The ``dependabot-rebuild-assets`` and the Dependabot auto-merge workflow use
the ``pull_request_target`` event. GitHub blocks this event in public
repositories by default since 2 December 2026, so a repository Actions policy
(Settings > Actions > Policies) allows it for these two workflow files. Without
that policy every run of the two workflows ends in a startup failure, and
Dependabot pull requests for the theme need a manual rebuild again.


..  _Bootstrap: https://getbootstrap.com/
..  _phpDocumentor/guides: https://github.com/phpDocumentor/guides
..  _Twig: https://twig.symfony.com/
