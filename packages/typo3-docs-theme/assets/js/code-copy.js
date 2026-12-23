export function htmlEscape(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

// The code box of hottie-ui, whose script copies the code.
export function codeCopy(value, buttonLabel) {
  return `
    <div class="code-copy">
      <pre class="code-box">${htmlEscape(value)}</pre>
      <button type="button" class="code-copy-button" data-copy-code aria-label="${buttonLabel}"><i class="fa-regular fa-clone" aria-hidden="true"></i><span>Copy</span></button>
    </div>`;
}
