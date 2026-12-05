/**
 * Progressive enhancements. The page is fully readable without this file.
 *  1. Theme toggle (preference stored in localStorage; initial theme is set by the inline head script)
 *  2. Mobile navigation menu
 *  3. Scroll-spy (aria-current on the active nav link)
 *  4. Skills filter
 *  5. Copy-to-clipboard with toast
 *  6. Entrance reveal
 */

const STORAGE_KEY = "theme";
const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* 1. Theme ---------------------------------------------------------------- */

function applyTheme(theme) {
  root.dataset.theme = theme;
  const next = theme === "dark" ? "light" : "dark";
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.setAttribute("aria-label", `Switch to ${next} theme`);
    btn.setAttribute("title", `Switch to ${next} theme`);
  });
}

function storedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

applyTheme(root.dataset.theme === "light" ? "light" : "dark");

document.querySelectorAll(".theme-toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable (private mode) — theme still changes for this visit */
    }
  });
});

// Follow the OS setting until the visitor picks a theme explicitly
window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", (event) => {
  if (!storedTheme()) applyTheme(event.matches ? "light" : "dark");
});

/* 2. Mobile navigation ---------------------------------------------------- */

const navToggle = document.getElementById("nav-toggle");
const navLinks = document.getElementById("nav-links");

function setMenu(open, { returnFocus = false } = {}) {
  if (!navToggle || !navLinks) return;
  navLinks.classList.toggle("is-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  if (!open && returnFocus) navToggle.focus();
}

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    setMenu(navToggle.getAttribute("aria-expanded") !== "true");
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });

  document.addEventListener("click", (event) => {
    if (!navToggle.contains(event.target) && !navLinks.contains(event.target)) setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
      setMenu(false, { returnFocus: true });
    }
  });
}

/* 3. Scroll-spy ----------------------------------------------------------- */

const spyLinks = [...document.querySelectorAll(".nav__link")];
const spySections = spyLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if (spySections.length) {
  // Active section = the last one whose top has passed the highlight line (20% down the viewport).
  // At the very bottom of the page the last section wins, because a short final section
  // (Contact) can never scroll its top up to that line.
  let frame = 0;

  const updateSpy = () => {
    frame = 0;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    let current = atBottom ? spySections[spySections.length - 1] : null;
    if (!current) {
      spySections.forEach((section) => {
        if (section.getBoundingClientRect().top <= window.innerHeight * 0.2) current = section;
      });
    }
    spyLinks.forEach((link) => {
      if (current && link.getAttribute("href") === `#${current.id}`) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const scheduleSpy = () => {
    if (!frame) frame = requestAnimationFrame(updateSpy);
  };

  window.addEventListener("scroll", scheduleSpy, { passive: true });
  window.addEventListener("resize", scheduleSpy);
  updateSpy();
}

/* 4. Skills filter -------------------------------------------------------- */

const filterButtons = [...document.querySelectorAll(".filter__btn")];
const skillGroups = [...document.querySelectorAll("[data-category]")];
const filterStatus = document.getElementById("filter-status");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const value = button.dataset.filter;
    let shown = 0;
    filterButtons.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
    skillGroups.forEach((group) => {
      const match = value === "all" || group.dataset.category === value;
      group.classList.toggle("is-hidden", !match);
      if (match) shown += 1;
    });
    if (filterStatus) {
      filterStatus.textContent = `Showing ${shown} skill group${shown === 1 ? "" : "s"}`;
    }
  });
});

/* 5. Copy to clipboard ---------------------------------------------------- */

const toast = document.getElementById("toast");
let toastTimer;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3000);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    const ok = await copyText(text);
    showToast(ok ? `Copied: ${text}` : "Couldn't copy — please copy it manually");
  });
});

/* 6. Entrance reveal ------------------------------------------------------ */

// The .reveal class is added here (not in the HTML) so content is never hidden if this script fails.
const revealItems = [...document.querySelectorAll("[data-reveal]")];

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  revealItems.forEach((item) => item.classList.add("reveal"));
  const reveal = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
  );
  revealItems.forEach((item) => reveal.observe(item));
}
