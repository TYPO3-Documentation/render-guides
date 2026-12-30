..  include:: /Includes.rst.txt

..  _documentation-lint:

===================
Linting the wording
===================

A manual can have the rendering warn about headings that break the writing
rules of the TYPO3 documentation:

..  code-block:: xml
    :caption: Documentation/guides.xml

    <extension class="\T3Docs\Typo3DocsTheme\DependencyInjection\Typo3DocsThemeExtension"
               interlink-shortcode="my-manual"
               lint="true"
    />

The lint is off by default. It only warns and never stops a render on its
own, but a warning fails a render with :bash:`--fail-on-log` or
:bash:`--minimal-test`, which is what the pipelines of many manuals run.

Whether a headline has an anchor is not part of the lint: the
:ref:`headline anchor check <headline-anchor-check>` covers it.

..  _documentation-lint-rules:

Rules
=====

Each rule has a name, which the setting
:ref:`lint-skip-rules <documentation-lint-skipping-rules>` refers to.

``discouraged-phrases``
    A heading contains a phrase the documentation avoids, by default
    "Non-Composer mode". The match ignores case and does not match inside a
    longer word, so "id" does not flag "Identifier".

``sentence-case``
    A heading looks like Title Case, while the documentation writes headings
    in sentence case. The rule counts capitalised words after the first one
    and warns from two such words on. It leaves out words in capitals
    (``TYPO3``, ``API``), words with a capital inside (``ViewHelper``) and
    a list of names such as Composer, Fluid and Extbase.

``skipped-heading-level``
    A heading is more than one level below the heading it stands in, for
    example a third-level heading directly in a first-level one. The page
    then shows an ``<h3>`` after an ``<h1>``.

The rules read only the words of a heading. Inline code, text roles and the
text of links stand for code, names or other pages, and are left out:

..  code-block:: rst

    Setting the ``Allow Self Signed`` option
    ========================================

..  _documentation-lint-settings:

Settings
========

All settings go on the same ``<extension>`` element as ``lint``.

``lint-discouraged-phrases``
    A comma-separated list of phrases that replaces the default list.

``lint-heading-allowed-words``
    A comma-separated list of names that the sentence-case rule accepts
    besides its own, for example the name of the extension.

..  _documentation-lint-skipping-rules:

``lint-skip-rules``
    A comma-separated list of rule names that the manual leaves out, for
    example ``sentence-case`` for a manual in German, where nouns are
    capitalised.

..  code-block:: xml
    :caption: Documentation/guides.xml

    <extension class="\T3Docs\Typo3DocsTheme\DependencyInjection\Typo3DocsThemeExtension"
               lint="true"
               lint-heading-allowed-words="Camino, Extbase"
               lint-skip-rules="sentence-case"
    />
