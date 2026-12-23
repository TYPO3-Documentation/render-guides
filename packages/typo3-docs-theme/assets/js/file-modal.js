import { codeCopy, htmlEscape } from './code-copy.js';

(() => {
  const SELECTOR_MODAL = '#generalModal';

  // Escape a value for a double-quoted HTML attribute. Unlike htmlEscape(),
  // this also encodes quotes, so a value cannot break out of href="...".
  function attrEscape(text) {
    return String(text ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }

  // Only accept http(s) URLs; returns a URL object or null. This blocks
  // javascript:/data: schemes. The href is still attribute-escaped at the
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
      if (!item.dataset.filename) {
        return;
      }
      const generalModalLabel = generalModal.querySelector('#generalModalLabel');
      const content = generalModal.querySelector('#generalModalContent');
      generalModalLabel.innerText = item.dataset.filename;
      if (item.dataset.scope) {
        generalModalLabel.innerText += ' (' + item.dataset.scope + ')';
      }
      content.innerHTML = '';
      if (item.dataset.shortdescription) {
        content.innerHTML += `<p>${htmlEscape(item.dataset.shortdescription)}</p>`;
      }
      content.innerHTML += `
        <div class="mb-3">
          <div class="form-label">Path in Composer-based TYPO3 Installations:</div>
          ${codeCopy(`${item.dataset.composerpath ?? ''}${item.dataset.filename ?? ''}`, 'Copy Composer path')}
          <p class="mt-1">Example: <code class="code-inline">${htmlEscape(item.dataset.composerpathprefix)}${htmlEscape(item.dataset.composerpath)}${htmlEscape(item.dataset.filename)}</code></p>
        </div>
        <div class="mb-3">
          <div class="form-label">Path in Classic TYPO3 Installations:</div>
          ${codeCopy(`${item.dataset.classicpath ?? ''}${item.dataset.filename ?? ''}`, 'Copy classic path')}
          <p class="mt-1">Example: <code class="code-inline">${htmlEscape(item.dataset.classicpathprefix)}${htmlEscape(item.dataset.classicpath)}${htmlEscape(item.dataset.filename)}</code></p>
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
        content.innerHTML += `<div class="btn-group mt-2" role="group" aria-label="Links to GitHub / GitLab">${links}</div>`;
      }
      const generalModalCustomButtons = generalModal.querySelector('#generalModalCustomButtons');

      // Add more buttons to the modal footer
      const docHref = item.href ? safeUrl(item.href) : null;
      generalModalCustomButtons.innerHTML = `
          <a href="${docHref ? attrEscape(docHref.href) : '#'}" class="btn btn-default"><i class="fa-solid fa-arrow-right"></i>&nbsp;Documentation</a>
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
