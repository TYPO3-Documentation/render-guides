document.addEventListener("DOMContentLoaded", function () {
  function scrollToAnchor(behavior = "smooth") {
    const hash = window.location.hash.substring(1); // Get anchor without #
    if (!hash) {
      return;
    }
    if (hash === "top") {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    const target = document.getElementById(hash);
    if (target) {
      setTimeout(() => {
        target.scrollIntoView({ behavior, block: "start" });
      }, 50); // Slight delay ensures styles apply
    }
  }

  setTimeout(() => scrollToAnchor("auto"), 100); // Slight delay for rendering

  // A bare "#" is left to the browser, which jumps to the top of the page, and
  // so are the skip links, as only the browser moves the focus along
  document.querySelectorAll('a[href^="#"]:not([href="#"], .skip-links-link)').forEach(anchor => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();
      const targetId = this.getAttribute("href").substring(1);
      history.pushState(null, null, `#${targetId}`); // Update URL without reload
      scrollToAnchor();
    });
  });

  function scrollActiveMenuItemIntoView() {
    const menuContainer = document.querySelector(".page-main-sidebar");
    const activeItem = menuContainer?.querySelector('.nav-tree-link[aria-current="page"]');
    if (menuContainer && activeItem) {
      const offset = activeItem.getBoundingClientRect().top - menuContainer.getBoundingClientRect().top;
      menuContainer.scrollTop += offset - menuContainer.clientHeight / 2;
    }
  }

  scrollActiveMenuItemIntoView();
});
