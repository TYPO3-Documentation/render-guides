(() => {
  const SELECTOR_BUTTON = '.headerlink';
  const SELECTOR_MODAL = '#linkReferenceModal';
  const SELECTOR_ALERT_RST_NO_ANCHOR = '.alert-permalink-rst';
  const SELECTOR_PERMALINK_SHORT_WRAPPER = '.permalink-short-wrapper';
  const SELECTOR_PERMALINK_URI = '#permalink-uri';
  const SELECTOR_PERMALINK_SHORT = '#permalink-short';
  const SELECTOR_PERMALINK_RST = '#permalink-rst';
  const SELECTOR_PERMALINK_MD = '#permalink-md';
  const SELECTOR_PERMALINK_HTML = '#permalink-html';

  function generateUri(section, rstAnchor) {
    // Firefox returns the string "null", whereas Chromium returns "file://"
    if (window.location.origin === 'null' || window.location.origin === 'file://') {
      return null;
    }
    return rstAnchor ? `${window.location.origin}${window.location.pathname}#${rstAnchor}` : `${window.location.origin}${window.location.pathname}#${section?.id || ''}`;
  }

  // The "/permalink/" route on docs.typo3.org resolves anchors only. A file
  // path in its place, such as "manual:Path/Index#section", answers 404.
  function generateShortUri(linkReferenceModal, rstAnchor) {
    if (!rstAnchor) {
      return '';
    }
    const urlPrefix = 'https://docs.typo3.org/permalink/';
    // The shortcode keeps its slash, such as "web-vision/deepltranslate-core".
    // With a hyphen in its place, the resolver cannot tell where the vendor ends.
    const interlinkTarget = linkReferenceModal.dataset.interlinkShortcode || 'somemanual';

    return urlPrefix + `${interlinkTarget}:${rstAnchor}`;
  }

  function generateRstLink(headerText, url) {
    if (!url) return '';
    return `\`${headerText} <${url}>\`_`;
  }

  function showHideRstAnchorAlert(linkReferenceModal, rstAnchor) {
    const alertPermalinkRstNoAnchor = linkReferenceModal.querySelector(SELECTOR_ALERT_RST_NO_ANCHOR);
    const permalinkShortWrapper = linkReferenceModal.querySelector(SELECTOR_PERMALINK_SHORT_WRAPPER);
    if (!rstAnchor) {
      alertPermalinkRstNoAnchor.classList.remove('d-none');
      permalinkShortWrapper.classList.add('d-none');
    } else {
      alertPermalinkRstNoAnchor.classList.add('d-none');
      permalinkShortWrapper.classList.remove('d-none');
    }
  }

  function updateLinks(linkReferenceModal, header, headerText, uri, rstLink, shortUri) {
    if (header) {
      // `header` is the headerlink's title attribute (a heading label); render
      // it as text so doc-author content cannot inject markup.
      linkReferenceModal.querySelector('h5').textContent = header;
    }
    if (uri === null) {
      // this can happen when opening a local file
      linkReferenceModal.querySelector(SELECTOR_PERMALINK_URI).textContent = '';
      linkReferenceModal.querySelector(SELECTOR_PERMALINK_HTML).textContent = '';
      linkReferenceModal.querySelector(SELECTOR_PERMALINK_MD).textContent = '';
      linkReferenceModal.querySelector(SELECTOR_PERMALINK_SHORT).textContent = '';
    } else {
      linkReferenceModal.querySelector(SELECTOR_PERMALINK_URI).textContent = uri;
      linkReferenceModal.querySelector(SELECTOR_PERMALINK_SHORT).textContent = shortUri;
      linkReferenceModal.querySelector(SELECTOR_PERMALINK_MD).textContent = `[${headerText}](${shortUri})`;
      linkReferenceModal.querySelector(SELECTOR_PERMALINK_HTML).textContent = `<a href="${uri}">${headerText}</a>`;
    }
    const rstCode = linkReferenceModal.querySelector(SELECTOR_PERMALINK_RST);
    const rstSection = rstCode.closest('div');
    if (rstLink === '') {
      // this happens in the single html file for links that have no anchor
      rstSection.classList.add('d-none')
    } else {
      rstSection.classList.remove('d-none')
      rstCode.textContent = rstLink;
    }
  }

  const linkReferenceModal = document.querySelector(SELECTOR_MODAL);
  if (linkReferenceModal) {
    linkReferenceModal.addEventListener('show.bs.modal', function (event) {
      const item = event.relatedTarget;
      const section = item.closest('section');
      const rstAnchor = item.dataset.id ? item.dataset.id : (section ? section.dataset.rstAnchor : null);
      const headerElement = item.closest('h1, h2, h3, h4, h5, h6, .reference-card-head');
      const headerText = headerElement ? (headerElement.querySelector('.reference-card-name') ?? headerElement).innerText.replace(/^\s+|\s+$/ug, '') : '';
      const rstLinkData = item.dataset.rstcode;
      const header = item.title;

      showHideRstAnchorAlert(linkReferenceModal, rstAnchor || rstLinkData);

      const uri = generateUri(section, rstAnchor);
      const filename = linkReferenceModal.dataset.currentFilename;
      const shortUri = generateShortUri(linkReferenceModal, rstAnchor);
      // Without an anchor there is no permalink, so the reST link is the page
      // URL, which the alert above it warns about. The single HTML file has no
      // page of its own to link to, so it offers no reST link then.
      const rstUri = shortUri || (filename === '' ? '' : uri);
      const rstLink = rstLinkData ? rstLinkData : generateRstLink(headerText, rstUri);

      updateLinks(linkReferenceModal, header, headerText, uri, rstLink, shortUri || uri);

    });
  }
})();
