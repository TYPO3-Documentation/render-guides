..  include:: /Includes.rst.txt
..  index:: ! card
..  _cards:

=====
Cards
=====

The first sections show cards the way the TYPO3 manuals use them: a grid
of one column on small screens and two from `md` on, with a linked header
and a "Read more" button that makes the whole card clickable. The later
sections cover the rarer options.

..  contents:: This page
    :local:

..  _cards-overview:

Overview cards
==============

The most common pattern: every card links to a chapter, and the
`stretched-link` button makes the whole card clickable.

..  card-grid::
    :columns: 1
    :columns-md: 2
    :gap: 4
    :class: pb-4
    :card-height: 100

    ..  card:: :ref:`Header kinds <cards-headers>`

        Cards can have a linked, an external or a plain header, or none.

        ..  card-footer:: :ref:`Read more <cards-headers>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Cards with images <cards-images>`

        An image at the top or at the bottom of the card. This text is
        longer than the others, so the cards in this row have to stretch to
        the same height and keep their buttons aligned at the bottom.

        ..  card-footer:: :ref:`Read more <cards-images>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Footer buttons <cards-footer>`

        Primary, secondary and link buttons, several links in one footer,
        and version links.

        ..  card-footer:: :ref:`Read more <cards-footer>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Column counts <cards-columns>`

        Three columns, and a grid that changes its column count at `sm` and `lg`.

        ..  card-footer:: :ref:`Read more <cards-columns>`
            :button-style: btn btn-secondary stretched-link

..  _cards-headers:

Header kinds
============

..  card-grid::
    :columns: 1
    :columns-md: 2
    :gap: 4
    :class: pb-4
    :card-height: 100

    ..  card:: :ref:`Linked header <cards-overview>`

        The header is a reference to another section. Used by most cards in
        the manuals.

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

        A card without any header, only body text.

    ..  card:: :ref:`A long header that has to wrap onto a second line in a narrow column <cards-overview>`

        The header wraps, and the body starts below it.

    ..  card:: 📘 Header with an emoji

        Many extension manuals start a plain header with an emoji and link
        the whole card from the footer.

        ..  card-footer:: :ref:`Read more <cards-headers>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: 📦 Primary stretched link

        The same with a primary button, the second most common footer.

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

        The image is placed below the text with `:position: bottom`.

        ..  card-footer:: :ref:`Read more <cards-images>`
            :button-style: btn btn-secondary stretched-link

    ..  card:: :ref:`Image without footer <cards-images>`

        ..  card-image:: /images/card-dddddd.svg
            :alt: Gray placeholder image

        A card with an image and text only.

    ..  card::

        ..  card-image:: /images/card-plain.svg
            :alt: Plain blue-gray background

            ..  rubric:: Text on the image
                :class: h3

            Content inside the `card-image` directive is laid over the
            image. Use it only with images that do not have text of their
            own.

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

        `btn btn-primary`, for the one action that matters most on a page.

        ..  card-footer:: :ref:`Read more <cards-footer>`
            :button-style: btn btn-primary

    ..  card:: :ref:`Secondary buttons <cards-footer>`

        `btn btn-secondary` with several links, for example one per
        version of a manual.

        ..  card-footer:: `main <https://docs.typo3.org/m/typo3/tutorial-editors/main/en-us/>`__ `13.4 <https://docs.typo3.org/m/typo3/tutorial-editors/13.4/en-us/>`__ `12.4 <https://docs.typo3.org/m/typo3/tutorial-editors/12.4/en-us/>`__
            :button-style: btn btn-secondary

    ..  card:: :ref:`Link buttons <cards-footer>`

        `btn btn-link`: the links look like text links.

        ..  card-footer:: :ref:`Header kinds <cards-headers>` :ref:`Images <cards-images>`
            :button-style: btn btn-link

    ..  card:: :ref:`Button list <cards-footer>`

        The footer holds a list with the `horizbuttons-striking-m` class
        instead of buttons.

        ..  card-footer::

            ..  rst-class:: horizbuttons-striking-m

                *   `main <https://docs.typo3.org/m/typo3/tutorial-editors/main/en-us/>`__
                *   `13.4 <https://docs.typo3.org/m/typo3/tutorial-editors/13.4/en-us/>`__
                *   `12.4 <https://docs.typo3.org/m/typo3/tutorial-editors/12.4/en-us/>`__

    ..  card:: :ref:`Button styles per link <cards-footer>`

        The links are given in the footer's content, and `:button-styles:`
        sets their style.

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

        Three cards fill one row from `md` on.

    ..  card:: :ref:`Second <cards-columns>`

        Short text.

    ..  card:: :ref:`Third <cards-columns>`

        Short text.

Breakpoints
-----------

One column, two from `sm` on, three from `lg` on. Six cards fill every
row at each of these widths.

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

A card group joins the cards without gaps.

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

Cards built from `container` directives with Bootstrap classes, as older
manuals do. Deprecated since 0.2.40, shown here so that these manuals keep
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
