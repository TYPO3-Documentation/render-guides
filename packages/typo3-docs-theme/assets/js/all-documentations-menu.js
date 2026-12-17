import { AllDocumentationsMenuBase } from './all-documentations-menu-base.js';

class AllDocumentationsMenu extends AllDocumentationsMenuBase {

  constructor() {
    super();
    this.initializeDocumentationsData()
      .then(() => this.setupComponent());
  }

  setupComponent() {
    this.classList.add('all-documentations-menu');
    this.replaceChildren(...this.data.map(category => this.createDocumentationCategory(category)));

    // An empty panel says nothing about why it is empty, and the reason is
    // one the reader can do something about.
    if (!this.data.length && this.unavailableMessage) {
      const note = document.createElement('p');
      note.textContent = this.unavailableMessage;
      this.appendChild(note);
    }
  }

  createClassName(name) {
    return `all-documentations-menu-${name}`;
  }

  createDocumentationVersionBadge(version) {
    const element = document.createElement('a');
    element.setAttribute('href', version.href)
    element.classList.add('tag-label');
    element.innerHTML = version.name;
    return element;
  }

  createDocumentationLink(documentation) {
    const listItemElement = document.createElement('li');
    const anchorElement = document.createElement('a');
    anchorElement.setAttribute('href', documentation.href);
    anchorElement.innerHTML = documentation.name;

    listItemElement.appendChild(anchorElement);

    if (!documentation.children || !documentation.children.length) {
      return listItemElement;
    }

    const versionsElement = document.createElement('div');
    versionsElement.classList.add(this.createClassName('versions'));

    for (const version of documentation.children) {
      versionsElement.appendChild(this.createDocumentationVersionBadge(version))
    }

    // mainmenu.json names the current version first
    versionsElement.firstChild.classList.add('is-current');
    versionsElement.firstChild.title = 'Current version';

    listItemElement.appendChild(versionsElement);

    return listItemElement;
  }

  createDocumentationCategory(category) {
    const section = document.createElement('div');
    section.classList.add('category');

    const header = this.createDocumentationCategoryHeader(category.name, category.href);
    header.classList.add(this.createClassName('category-header'));
    section.appendChild(header);

    if (!category.children || !category.children.length) {
      return section;
    }

    const docsListElement = document.createElement('ul');
    docsListElement.classList.add(this.createClassName('documentations'))

    for (const child of category.children) {
      docsListElement.appendChild(this.createDocumentationLink(child));
    }

    section.appendChild(docsListElement);

    return section;
  }
}

customElements.define('all-documentations-menu', AllDocumentationsMenu)
