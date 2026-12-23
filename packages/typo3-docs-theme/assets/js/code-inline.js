import { codeCopy, htmlEscape } from './code-copy.js';

(() => {
  const SELECTOR_MODAL = '#generalModal';

  // A class name has no spaces to break at, and would run off a narrow
  // screen: let it break after a namespace separator and before a member.
  // The title stays text -- each break is an element of its own.
  function appendBreakable(element, text) {
    text.split(/(?<=\\)|(?=::|->)/).forEach((part, index) => {
      if (index > 0) {
        element.appendChild(document.createElement('wbr'));
      }
      element.appendChild(document.createTextNode(part));
    });
  }

  // On a small screen the title drops the namespace of a class name: the
  // fully qualified name is right below it, in the code snippet.
  function setTitle(element, code) {
    element.replaceChildren();
    const match = code.match(/^\\?(?:[A-Za-z_][A-Za-z0-9_]*\\)+([A-Za-z_][A-Za-z0-9_]*[^]*)$/);
    if (!match) {
      appendBreakable(element, code);
      return;
    }
    const full = document.createElement('span');
    full.className = 'd-none d-sm-inline';
    appendBreakable(full, code);
    const short = document.createElement('span');
    short.className = 'd-sm-none';
    appendBreakable(short, match[1]);
    element.append(full, short);
  }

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
      if (!item.dataset.code) {
        return;
      }
      const generalModalLabel = generalModal.querySelector('#generalModalLabel');
      const content = generalModal.querySelector('#generalModalContent');
      setTitle(generalModalLabel, item.dataset.code);

      content.innerHTML = '';
      if (item.dataset.shortdescription) {
        content.innerHTML += `<p><strong>Language info:</strong> ${htmlEscape(item.dataset.shortdescription)}</p>`;
      }
      // Every markup fragment below is written here, never taken from a data-*
      // value: the values are plain text and are escaped exactly once.
      const detailParts = [];
      if (item.dataset.signature) {
        detailParts.push(`<code class="code-inline">${htmlEscape(item.dataset.signature)}</code>`);
      }
      if (item.dataset.flags) {
        detailParts.push(htmlEscape(item.dataset.flags));
      }
      if (item.dataset.summary) {
        detailParts.push(`<em>${htmlEscape(item.dataset.summary)}</em>`);
      }
      if (item.dataset.details) {
        detailParts.push(htmlEscape(item.dataset.details));
      }
      if (detailParts.length) {
        content.innerHTML += `<p>${detailParts.join('<br>')}</p>`;
      }
      content.innerHTML += `
        <div class="mb-3">
          <div class="form-label">Code Snippet:</div>
          ${codeCopy(item.dataset.code, 'Copy code snippet')}
        </div>
      `;

      if (item.dataset.fqn) {
        if (item.dataset.fqn !== item.dataset.code) {
          content.innerHTML += `
          <div class="mb-3">
            <div class="form-label">Fully Qualified Name (FQN):</div>
            ${codeCopy(item.dataset.fqn, 'Copy fully qualified name')}
          </div>
        `;
        }

        content.innerHTML += `
          <div class="mb-3">
            <div class="form-label">PHP Use Statement:</div>
            ${codeCopy(`use ${item.dataset.fqn};`, 'Copy use statement')}
          </div>
        `;
      }

      let links = '';
      if (item.dataset.morelink) {
        const url = safeUrl(item.dataset.morelink);
        if (url) {
          links += `<a class="btn btn-default" href="${attrEscape(url.href)}" target="_blank">More Info</a>`;
        }
      }
      if (links) {
        content.innerHTML += `<div class="btn-group mt-2" role="group">${links}</div>`;
      }
    });
  }
})();
