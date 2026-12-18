const contents = document.querySelector("#contents");
const menuToggle = document.querySelector("#menu-toggle");
const compactLayout = window.matchMedia("(max-width: 56rem)");
const sectionLinks = [...contents.querySelectorAll("a")];
const sections = sectionLinks.map(link => document.querySelector(link.hash));

function setMenuOpen(open) {
  menuToggle.setAttribute("aria-expanded", String(open));
  contents.hidden = compactLayout.matches && !open;
}

function updateLayout() {
  menuToggle.hidden = !compactLayout.matches;
  setMenuOpen(false);
  updateCurrentSection();
}

function updateCurrentSection() {
  const readingLine = compactLayout.matches ? menuToggle.closest(".rail-top").offsetHeight + 65 : 90;
  let current = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= readingLine) current = section;
  }
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3) {
    current = sections[sections.length - 1];
  }
  for (const link of sectionLinks) {
    if (link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

menuToggle.addEventListener("click", () => setMenuOpen(contents.hidden));
contents.addEventListener("click", event => {
  if (event.target.closest("a")) setMenuOpen(false);
});
document.querySelector(".monogram").addEventListener("click", () => setMenuOpen(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && compactLayout.matches && !contents.hidden) {
    setMenuOpen(false);
    menuToggle.focus();
  }
});
compactLayout.addEventListener("change", updateLayout);
let scrollPending = false;
window.addEventListener("scroll", () => {
  if (scrollPending) return;
  scrollPending = true;
  requestAnimationFrame(() => {
    updateCurrentSection();
    scrollPending = false;
  });
}, { passive: true });
window.addEventListener("load", updateCurrentSection);
document.querySelectorAll("details").forEach(detail => {
  detail.addEventListener("toggle", updateCurrentSection);
});
updateLayout();

// All panels stay visible when JavaScript is unavailable.
for (const group of document.querySelectorAll('[role="tablist"]')) {
  const tabs = [...group.querySelectorAll('[role="tab"]')];

  function select(active) {
    for (const tab of tabs) {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      const selected = tab === active;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    }
    updateCurrentSection();
  }

  for (const [index, tab] of tabs.entries()) {
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", event => {
      const destination = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      select(tabs[destination]);
      tabs[destination].focus();
    });
  }
  group.hidden = false;
  select(tabs[0]);
}

const copyButton = document.querySelector("#copy-citation");
const citation = document.querySelector("#bibtex");
const copyStatus = document.querySelector("#copy-status");
let resetCopyLabel;
copyButton.hidden = false;
copyButton.addEventListener("click", async () => {
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(citation.textContent);
      copied = true;
    } catch {
      // A local file or a browser preference may require selection-based copying.
    }
  }
  if (!copied) {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(citation);
    selection.removeAllRanges();
    selection.addRange(range);
    copied = document.execCommand("copy");
    if (copied) selection.removeAllRanges();
  }
  copyButton.textContent = copied ? "Copied" : "Text selected";
  copyStatus.textContent = copied ? "BibTeX copied to clipboard." : "Citation selected. Use the system copy command.";
  clearTimeout(resetCopyLabel);
  resetCopyLabel = setTimeout(() => {
    copyButton.textContent = "Copy";
    copyStatus.textContent = "";
  }, 2400);
});
