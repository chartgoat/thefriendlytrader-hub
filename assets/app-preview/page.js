// The garden film plays only while it can be seen. Reduced motion and Data Saver keep the still.
(() => {
  const loop = document.querySelector('#g-loop'), hero = document.querySelector('.g-hero');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  let seen = true;

  function sync() {
    if (still || loop.ended) return;
    if (seen && !document.body.classList.contains('preview-open')) {
      if (!loop.getAttribute('src')) loop.src = 'assets/home/garden.mp4';
      loop.play().catch(() => {});
    } else loop.pause();
  }

  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(hero);
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  sync();
})();

// Close the invitation menu on Escape or when focus leaves it.
function handleMenu(stores) {
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && stores.open) {
      stores.open = false;
      stores.querySelector("summary").focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!stores.contains(event.target)) stores.open = false;
  });
  stores.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !stores.contains(event.relatedTarget)) stores.open = false;
  });
}

// A generic QR would lose the referral on a second device.
const scan = document.querySelector(".g-scan");
if (scan && !new URLSearchParams(location.search).has("ref")) scan.hidden = false;

const download = document.querySelector(".g-download");

// Preserve the coach's provider-mapped invitation without requiring an email.
const compare = document.querySelector(".g-links a.g-primary");
if (compare && download && new URLSearchParams(location.search).get("ref")?.startsWith("ct-")) {
  import("../../app/signup-next.mjs").then(({ invitedNextSteps }) => {
    const [app, ...plans] = invitedNextSteps(location.search);
    if (!app) return;
    download.querySelector("a").href = app.url;
    if (!plans.length) return;
    const choices = document.createElement("details");
    choices.className = "g-invited";
    const heading = document.createElement("summary");
    heading.className = "g-primary";
    heading.textContent = compare.textContent;
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Membership invitation");
    for (const { title, url } of plans) {
      const link = document.createElement("a");
      link.textContent = title;
      link.href = url;
      nav.append(link);
    }
    compare.replaceWith(choices);
    compare.textContent = "Compare all plans";
    compare.removeAttribute("class");
    compare.removeAttribute("aria-label");
    nav.append(compare);
    choices.append(heading, nav);
    handleMenu(choices);
  }).catch(() => { /* The direct comparison and store links still work. */ });
}
