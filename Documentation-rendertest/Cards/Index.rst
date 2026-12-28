..  include:: /Includes.rst.txt
..  index:: ! card
..  _cards:

=====
Cards
=====

The top sections show cards as used in the TYPO3 Documentation: a
one-column grid on small screens and two columns from `md` upwards (medium-sized
screens), with linked headers and "Read more" buttons that make the whole card clickable.
The bottom sections show examples that are less used.

..  contents:: This page
    :local:

..  _cards-overview:

Overview cards
==============

This is the most common format for overview cards: every card links to a chapter,
and the `stretched-link` button makes the whole card clickable.

..  card-grid::
    :columns: 1
    :columns-md: 2
    :gap: 4
    :class: pb-4
    :card-height: 100

    ..  card:: :ref:`Types of header <cards-headers>`

        Cards can have a header that is linked, external, plain text, or none at all.

        ..  card-footer:: :ref:`Read more <cards-headers>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Cards with images <cards-images>`

        The card has an image at the top or at the bottom. The text is
        longer on this card than on the other cards, so the cards in this row have to
        stretch to the same height and keep their buttons aligned at the bottom.

        ..  card-footer:: :ref:`Read more <cards-images>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Footer buttons <cards-footer>`

        Footer buttons can be primary, secondary, links, can have
        several links in one footer, and version links.

        ..  card-footer:: :ref:`Read more <cards-footer>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Column counts <cards-columns>`

        A grid with three columns, that changes its column count at `sm` and `lg`.

        ..  card-footer:: :ref:`Read more <cards-columns>`
            :button-style: btn btn-secondary stretched-link

..  _cards-headers:

Types of header
===============

..  card-grid::
    :columns: 1
    :columns-md: 2
    :gap: 4
    :class: pb-4
    :card-height: 100

    ..  card:: :ref:`Linked header <cards-overview>`

        The header is a reference to another section. Used by most cards in
        the Documentation.

    ..  card:: `External header <https://docs.typo3.org/>`__

        The header links to another website.

    ..  card:: Plain header

        A header without a link. The footer carries the link instead.

        ..  card-footer:: :ref:`How the footer links <cards-footer>`

    ..  card::
        :name: card-with-header-directive

        ..  card-header:: :ref:`Header from the card-header directive <cards-overview>`

        The header is set with the `card-header` directive instead of the
        card's argument. `:name:` gives the card the HTML id
        `card-card-with-header-directive`.

    ..  card::

        A card with no header, only body text.

    ..  card:: :ref:`A long header that has to wrap onto a second line in a narrow column <cards-overview>`

        The header wraps, and the body starts below it.

    ..  card:: 📘 Header with an emoji

        Many extension manuals have a plain header with an emoji and link
        the whole card from the footer.

        ..  card-footer:: :ref:`Read more <cards-headers>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: 📦 Primary stretched link

        This card has a plain header with an emoji, and a primary button
        that makes the whole card clickable. This is the second most common
        footer style in the Documentation, after the secondary button.

        ..  card-footer:: :ref:`Read more <cards-headers>`
            :button-style: btn btn-primary stretched-link

..  _cards-images:

Cards with images
=================

..  card-grid::
    :columns: 1
    :columns-md: 2
    :gap: 4
    :class: pb-4
    :card-height: 100

    ..  card:: :ref:`Image at the top <cards-images>`

        ..  card-image:: /images/card-cccccc.svg
            :alt: Gray placeholder image

        The default position of a card image.

        ..  card-footer:: :ref:`Read more <cards-images>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Image at the bottom <cards-images>`

        ..  card-image:: /images/card-eeeeee.svg
            :alt: Light gray placeholder image
            :position: bottom

        The image is placed below the text using `:position: bottom`.

        ..  card-footer:: :ref:`Read more <cards-images>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Image without footer <cards-images>`

        ..  card-image:: /images/card-dddddd.svg
            :alt: Gray placeholder image

        A card with an image and text only.

    ..  card::

        ..  card-image:: /images/card-plain.svg
            :alt: Plain blue-gray background

            ..  rubric:: Text on an image
                :class: h3

            To put text on top of an image, indent it below the
            `card-image` directive. Choose an image without any text in it,
            so that your text stays readable.

        ..  card-footer:: :ref:`Read more <cards-images>`
            :button-style: btn btn-secondary stretched-link

..  _cards-footer:

Footer buttons
==============

..  card-grid::
    :columns: 1
    :columns-md: 2
    :gap: 4
    :class: pb-4
    :card-height: 100

    ..  card:: :ref:`Primary button <cards-footer>`

        `btn btn-primary`: use for the most important action on a page.

        ..  card-footer:: :ref:`Read more <cards-footer>`
            :button-style: btn btn-primary

    ..  card:: :ref:`Secondary buttons <cards-footer>`

        `btn btn-secondary`: use for several links, for example different
        versions of a manual.

        ..  card-footer:: `main <https://docs.typo3.org/m/typo3/tutorial-editors/main/en-us/>`__ `13.4 <https://docs.typo3.org/m/typo3/tutorial-editors/13.4/en-us/>`__ `12.4 <https://docs.typo3.org/m/typo3/tutorial-editors/12.4/en-us/>`__
            :button-style: btn btn-secondary

    ..  card:: :ref:`Link buttons <cards-footer>`

        `btn btn-link`: the links look like text links.

        ..  card-footer:: :ref:`Header kinds <cards-headers>` :ref:`Images <cards-images>`
            :button-style: btn btn-link

    ..  card:: :ref:`Button list <cards-footer>`

        A list in the footer with the `horizbuttons-striking-m` class
        instead of buttons.

        ..  card-footer::

            ..  rst-class:: horizbuttons-striking-m

                *   `main <https://docs.typo3.org/m/typo3/tutorial-editors/main/en-us/>`__
                *   `13.4 <https://docs.typo3.org/m/typo3/tutorial-editors/13.4/en-us/>`__
                *   `12.4 <https://docs.typo3.org/m/typo3/tutorial-editors/12.4/en-us/>`__

    ..  card:: :ref:`Links on separate lines <cards-footer>`

        The links are indented below `card-footer`, one per line. The
        `:button-styles:` option (with an "s") turns all of them into
        buttons with the same style.

        ..  card-footer::
            :button-styles: secondary

            `main <https://docs.typo3.org/m/typo3/tutorial-editors/main/en-us/>`__
            `13.4 <https://docs.typo3.org/m/typo3/tutorial-editors/13.4/en-us/>`__
            `12.4 <https://docs.typo3.org/m/typo3/tutorial-editors/12.4/en-us/>`__

    ..  card:: Stretched link

        The whole card is clickable if it has exactly one link with
        `stretched-link`.

        ..  card-footer:: :ref:`Read more <cards-footer>`
            :button-style: btn btn-secondary stretched-link

..  _cards-single:

Single card
===========

A card outside a grid, used as a frame around other content.

..  card::
    :class: mb-4

    ..  directory-tree::
        :level: 2

        *   :path:`my_extension`

            *   :path:`Classes`
            *   :path:`Configuration`
            *   :path:`Resources`

..  _cards-columns:

Column counts
=============

Three columns
-------------

..  card-grid::
    :columns: 1
    :columns-md: 3
    :gap: 4
    :class: pb-4
    :card-height: 100

    ..  card:: :ref:`First <cards-columns>`

        Three cards fill one row from `md` upwards.

    ..  card:: :ref:`Second <cards-columns>`

        Short text.

    ..  card:: :ref:`Third <cards-columns>`

        Short text.

Breakpoints
-----------

The number of columns depends on the width of the browser window: one
column on small screens, two from `sm` upwards, and three from
`lg` upwards. This example has six cards, so every row is full
at each width.

..  card-grid::
    :columns: 1
    :columns-sm: 2
    :columns-lg: 3
    :gap: 4
    :class: pb-4
    :card-height: 100

    ..  card:: One

        Short text.

    ..  card:: Two

        Short text.

    ..  card:: Three

        Short text.

    ..  card:: Four

        Short text.

    ..  card:: Five

        Short text.

    ..  card:: Six

        Short text.

..  _cards-group:

Card group
==========

A card group joins the cards together with no gaps.

..  card-group::

    ..  card:: :ref:`First <cards-group>`

        ..  card-image:: /images/card-cccccc.svg
            :alt: Gray placeholder image

        The cards in a group share their borders.

        ..  card-footer:: :ref:`Read more <cards-group>`

    ..  card:: :ref:`Second <cards-group>`

        ..  card-image:: /images/card-dddddd.svg
            :alt: Gray placeholder image

        All cards have the same height.

        ..  card-footer:: :ref:`Read more <cards-group>`

    ..  card:: :ref:`Third <cards-group>`

        ..  card-image:: /images/card-eeeeee.svg
            :alt: Light gray placeholder image

        Short text.

        ..  card-footer:: :ref:`Read more <cards-group>`

Cards with containers (deprecated)
==================================

Cards built from `container` directives with Bootstrap classes, as in older
manuals. Deprecated since 0.2.40, shown here so that these manuals keep
rendering.

..  container:: row m-0 p-0

    ..  container:: col-md-6 pl-0 pr-3 py-3 m-0

        ..  container:: card px-0 h-100

            ..  rst-class:: card-header h3

                ..  rubric:: :ref:`Migration <cards>`

            ..  container:: card-body

                Migrate your documentation to the new, PHP-based reST rendering.

    ..  container:: col-md-6 pl-0 pr-3 py-3 m-0

        ..  container:: card px-0 h-100

            ..  rst-class:: card-header h3

                ..  rubric:: `TYPO3 Documentation <https://docs.typo3.org/>`__

            ..  container:: card-body

                Explains how you can contribute and help improve TYPO3's documentation.
