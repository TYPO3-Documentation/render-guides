import { codeCopy, htmlEscape } from './code-copy.js';

(() => {
  const SELECTOR_MODAL = '#generalModal';

  // Escape a value for a double-quoted HTML attribute (also encodes quotes).
  function attrEscape(text) {
    return String(text ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }

  // Only accept http(s) URLs; returns a URL object or null (blocks
  // javascript:/data:). The href is still attribute-escaped at the
  // interpolation site, because new URL() does NOT encode quotes in the host.
  function safeUrl(value) {
    try {
      const url = new URL(value, window.location.origin);
      return (url.protocol === 'http:' || url.protocol === 'https:') ? url : null;
    } catch {
      return null;
    }
  }

  const generalModal = document.querySelector(SELECTOR_MODAL);
  if (generalModal) {
    generalModal.addEventListener('show.bs.modal', function (event) {
      const item = event.relatedTarget;
      if (!item.dataset.composername) {
        return;
      }
      const generalModalLabel = generalModal.querySelector('#generalModalLabel');
      const content = generalModal.querySelector('#generalModalContent');
      generalModalLabel.innerText = item.dataset.composername;
      content.innerHTML = `
        <p>${htmlEscape(item.dataset.description)}</p>
        <p>Install the package using Composer: </p>
        <div class="mb-3">
          ${codeCopy(item.dataset.composercommand, 'Copy Composer command')}
        </div>
  `;
      var links = '';
      if (item.dataset.source) {
        const url = safeUrl(item.dataset.source);
        if (url) {
          var srcString = 'Source';
          if (url.hostname === 'github.com') {
            srcString = 'GitHub';
          }
          if (url.hostname === 'gitlab.com') {
            srcString = 'GitLab';
          }
          links += `<a class="btn btn-default" href="${attrEscape(url.href)}">${srcString}</a>`;
        }
      }
      if (item.dataset.issues) {
        const url = safeUrl(item.dataset.issues);
        if (url) {
          links += `<a class="btn btn-default" href="${attrEscape(url.href)}">Report issue</a>`;
        }
      }
      if (links) {
        content.innerHTML += `<div class="btn-group" role="group" aria-label="Links to GitHub / GitLab">${links}</div>`;
      }
      const generalModalCustomButtons = generalModal.querySelector('#generalModalCustomButtons');

      // Add more buttons to the modal footer
      const packagistHref = item.href ? safeUrl(item.href) : null;
      generalModalCustomButtons.innerHTML = `
          <a href="${packagistHref ? attrEscape(packagistHref.href) : '#'}" class="btn btn-default"><i class="fa-solid fa-arrow-right"></i>&nbsp;Packagist</a>
      `;
      if (item.dataset.documentation) {
        const url = safeUrl(item.dataset.documentation);
        if (url) {
          const isExternal = url.hostname !== 'docs.typo3.org';
          generalModalCustomButtons.innerHTML += `
            <a href="${attrEscape(url.href)}" class="btn btn-default">
                <i class="fa-solid fa-book"></i>&nbsp;Documentation ${isExternal ? '(external)' : ''}
            </a>
        `;
        }
      }
      if (item.dataset.homepage) {
        const url = safeUrl(item.dataset.homepage);
        if (url) {
          const isTER = url.hostname === 'extensions.typo3.org';
          if (isTER) {
            generalModalCustomButtons.innerHTML += `
            <a href="${attrEscape(url.href)}" class="btn btn-default">
                <i class="fa-brands fa-typo3"></i>&nbsp;TER
            </a>
        `;
          }
        }
      }
    });
  }
})();
