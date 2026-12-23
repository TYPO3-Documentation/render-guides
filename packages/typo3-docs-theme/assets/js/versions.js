document.addEventListener('DOMContentLoaded', () => {
  const languageSelect = document.getElementById('languageSelect');
  const versionSelect = document.getElementById('versionSelect');

  // The version/language switcher only exists on manual pages. On pages without
  // it (e.g. the search results page) bail out early, otherwise the getAttribute/
  // addEventListener calls below dereference null and throw, aborting page scripts.
  if (!versionSelect || !languageSelect) {
    return;
  }

  const DEFAULT_URL = 'https://docs.typo3.org/services/versionsJson.php?url=';

  let currentURL = document.URL;
  const overrideUrl = versionSelect.getAttribute('data-override-url-self');
  const proxyUrl = versionSelect.getAttribute('data-override-url-proxy');

  if (overrideUrl) {
    currentURL = overrideUrl;
  }

  const fetchUrl = (proxyUrl || DEFAULT_URL) + encodeURIComponent(currentURL);

  let versionsByLanguage = {};

  fetch(fetchUrl)
    .then(response => {
      if (!response.ok) throw new Error('Failed to fetch versions');
      return response.json();
    })
    .then(data => {
      // Group by language
      data.forEach(item => {
        const lang = item.language.toLowerCase();
        if (!versionsByLanguage[lang]) versionsByLanguage[lang] = [];
        versionsByLanguage[lang].push(item);
      });

      const languageKeys = Object.keys(versionsByLanguage);
      const currentLangFromUrl = getLanguageFromUrl(currentURL);

      if (languageKeys.length <= 1 && versionsByLanguage['en-us']) {
        // ✅ English only
        renderVersionSelect(versionsByLanguage['en-us']);
      } else {
        // ✅ Multiple languages
        languageSelect.classList.remove('d-none');
        versionSelect.innerHTML = '<option disabled selected>Select a version</option>';

        languageKeys.sort().forEach(lang => {
          const option = document.createElement('option');
          option.value = lang;
          option.textContent = humanizeLanguage(lang);
          languageSelect.appendChild(option);
        });

        // ✅ Preselect based on URL or fallback to English
        const defaultLang = languageKeys.includes(currentLangFromUrl) ? currentLangFromUrl : 'en-us';
        languageSelect.value = defaultLang;

        renderVersionSelect(versionsByLanguage[defaultLang]);

        // ✅ Language switch triggers navigation immediately
        languageSelect.addEventListener('change', () => {
          const selectedLang = languageSelect.value;
          const versions = versionsByLanguage[selectedLang];

          if (versions && versions.length > 0) {
            renderVersionSelect(versions);
            const firstVersionUrl = toAbsoluteUrl(versions[0].url);
            window.location.href = firstVersionUrl;
          }
        });
      }
    })
    .catch(error => {
      if (proxyUrl) {
        // Only docs.typo3.org may ask itself for the versions of a manual, so
        // a local page asks its own server to pass the question on. That
        // proxy is PHP: a server that only serves files cannot answer it.
        console.info('Versions are listed by docs.typo3.org. A local render needs a server that runs PHP to reach them through _resources/js/versions-proxy.php.');
        versionSelect.innerHTML = '<option disabled>Versions of a local render are not available</option>';
        return;
      }
      console.error(error);
      versionSelect.innerHTML = '<option disabled>Error loading versions</option>';
    });

  // ✅ Manual version change
  versionSelect.addEventListener('change', (e) => {
    if (e.target.value) {
      window.location.href = e.target.value;
    }
  });

  function renderVersionSelect(versionData) {
    versionSelect.innerHTML = '';
    const seen = new Set();

    // The current page URL is the authoritative source of the active version
    // (e.g. ".../0.10/en-us/..."). Prefer it over the rendered
    // data-current-version attribute, which can be wrong for versions like
    // "0.10" (server-side numeric coercion turns it into "0.1").
    const currentVersion = getVersionFromUrl(currentURL)
      || versionSelect.getAttribute('data-current-version');

    const sortedData = [...versionData].sort((a, b) => compareVersionsDescending(a.version, b.version));

    renderVersionState(currentVersion, sortedData.map(item => item.version));

    sortedData.forEach(item => {
      if (!seen.has(item.version)) {
        const option = document.createElement('option');
        option.value = toAbsoluteUrl(item.url);
        option.textContent = item.version;
        if (item.version === currentVersion) {
          option.selected = true;
        }
        versionSelect.appendChild(option);
        seen.add(item.version);
      }
    });

    if (versionSelect.options.length === 0) {
      const option = document.createElement('option');
      option.textContent = 'No versions available';
      option.disabled = true;
      versionSelect.appendChild(option);
    }
  }

  // "main" and "draft" are ahead of the releases, so they have no state
  function renderVersionState(version, sortedVersions) {
    const badge = document.getElementById('versionState');
    const isRelease = version => /^\d/.test(version);
    if (!badge || !isRelease(version)) {
      return;
    }

    // Only the manuals of TYPO3 itself count their versions like TYPO3 does
    const isTypo3Manual = /\/[cm]\/typo3\//.test(currentURL);
    const ltsVersions = (versionSelect.dataset.ltsVersions ?? '').split(' ');
    const isCurrent = version === sortedVersions.find(isRelease);
    const isLts = isTypo3Manual && ltsVersions.includes(version);

    badge.textContent = isCurrent ? 'Current version' : isLts ? 'LTS version' : 'Old version';
    badge.className = `badge badge-${isCurrent || isLts ? 'success' : 'warning'}`;
    badge.hidden = false;
  }

  function humanizeLanguage(langCode) {
    const map = {
      'en-us': 'English',
      'de-de': 'German',
      'fr-fr': 'French',
      'ru-ru': 'Russian'
    };
    return map[langCode] || langCode.toUpperCase();
  }

  function getLanguageFromUrl(url) {
    const langRegex = /\/([a-z]{2}-[a-z]{2})\//i;
    const match = url.match(langRegex);
    return match ? match[1].toLowerCase() : '';
  }

  // The version is the path segment right before the language code,
  // e.g. "/p/vendor/pkg/0.10/en-us/Index.html" -> "0.10".
  function getVersionFromUrl(url) {
    const match = url.match(/\/([^/]+)\/[a-z]{2}-[a-z]{2}(?:\/|$)/i);
    return match ? match[1] : '';
  }

  // Compares two version strings for descending order ("main" first, then
  // highest version). Each dotted component is compared numerically so that
  // "0.10" correctly sorts above "0.9" (parseFloat would treat both as 0.1/0.9).
  // A missing or non-numeric component counts as 0, and equal numeric versions
  // fall back to a single string tie-break, so the comparator is a consistent
  // total order for any input.
  function compareVersionsDescending(a, b) {
    if (a === 'main' || b === 'main') {
      return a === b ? 0 : (a === 'main' ? -1 : 1);
    }

    const partsA = a.split('.');
    const partsB = b.split('.');
    const length = Math.max(partsA.length, partsB.length);

    for (let i = 0; i < length; i++) {
      const numA = parseInt(partsA[i], 10);
      const numB = parseInt(partsB[i], 10);
      const valueA = Number.isNaN(numA) ? 0 : numA;
      const valueB = Number.isNaN(numB) ? 0 : numB;

      if (valueA !== valueB) {
        return valueB - valueA;
      }
    }

    return b.localeCompare(a);
  }

  function toAbsoluteUrl(url) {
    try {
      const link = document.createElement('a');
      link.href = url;
      return link.href;
    } catch {
      return url;
    }
  }
});
