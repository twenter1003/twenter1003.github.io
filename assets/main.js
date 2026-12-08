/* 김태우 포트폴리오: 실제 앱을 여는 창, 지금 보는 구역 표시 */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* 창: 누르면 그 자리에서 화면 가득 커지고, 안의 실제 앱을 바로 쓸 수 있다 */
  function initWindows() {
    const NAV_DELAY_MS = 120;
    let current = null;
    let returnFocus = null;

    const freshUrl = (href) => {
      const url = new URL(href);
      url.searchParams.set("open", String(Date.now()));
      return url.toString();
    };

    const partsOf = (win) => ({
      frame: win.querySelector("iframe"),
      tab: win.querySelector(".win-tab"),
      close: win.querySelector(".win-close"),
      traps: win.querySelectorAll(".trap"),
    });

    const flipFrom = (win, from) => {
      if (reduceMotion.matches) return;
      const to = win.getBoundingClientRect();
      if (!to.width || !to.height) return;
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      const sx = from.width / to.width;
      const sy = from.height / to.height;
      win.style.setProperty("--fx", `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`);
      win.classList.add("is-flip");
      win.getBoundingClientRect();
      requestAnimationFrame(() => win.classList.remove("is-flip"));
    };

    const open = (win, href, origin) => {
      if (current) close();
      const { frame, tab, close: closeBtn, traps } = partsOf(win);
      if (!frame || !closeBtn) return;
      const from = (origin || win).getBoundingClientRect();
      if (href && tab) tab.href = href;
      returnFocus = document.activeElement;
      win.classList.add("is-open");
      win.setAttribute("role", "dialog");
      win.setAttribute("aria-modal", "true");
      root.classList.add("is-locked");
      frame.tabIndex = 0;
      traps.forEach((trap) => { trap.tabIndex = 0; });
      current = win;
      flipFrom(win, from);
      closeBtn.focus({ preventScroll: true });
      /* 앱을 새로 불러와야 앱이 직접 # 위치로 이동한다 */
      if (href) window.setTimeout(() => { frame.src = freshUrl(href); }, NAV_DELAY_MS);
    };

    function close() {
      if (!current) return;
      const win = current;
      const { frame, traps } = partsOf(win);
      win.classList.remove("is-open", "is-flip");
      win.removeAttribute("role");
      win.removeAttribute("aria-modal");
      root.classList.remove("is-locked");
      if (frame) frame.tabIndex = -1;
      traps.forEach((trap) => { trap.tabIndex = -1; });
      current = null;
      if (returnFocus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
      returnFocus = null;
    }

    document.addEventListener("click", (event) => {
      const opener = event.target.closest("[data-open]");
      if (opener) {
        const win = document.getElementById(opener.dataset.open);
        if (!win) return;
        event.preventDefault();
        const fromInside = win.contains(opener);
        open(win, opener.dataset.href, fromInside ? null : opener);
        return;
      }
      if (event.target.closest("[data-close]")) close();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && current) close();
    });

    /* 열린 창 안에서만 탭 이동이 돌도록 양 끝에 보초를 둔다 */
    document.addEventListener("focusin", (event) => {
      const trap = event.target.closest && event.target.closest(".trap");
      if (!trap || !current || !current.contains(trap)) return;
      const { frame, tab } = partsOf(current);
      const target = trap.dataset.trap === "start" ? frame : tab;
      if (target) target.focus();
    });
  }

  /* 지금 보고 있는 구역을 위쪽 막대에 표시한다 */
  function initNav() {
    const links = Array.from(document.querySelectorAll(".bar nav a"));
    if (!links.length || !("IntersectionObserver" in window)) return;
    const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = byId.get(entry.target.id);
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach((a) => a.removeAttribute("aria-current"));
          link.setAttribute("aria-current", "true");
        } else if (link.getAttribute("aria-current")) {
          link.removeAttribute("aria-current");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    byId.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) io.observe(section);
    });

    /* 마지막 구역은 화면 가운데까지 올라오지 못하므로, 맨 아래에 닿으면 직접 표시한다 */
    const last = links[links.length - 1];
    const BOTTOM_SLACK_PX = 4;
    window.addEventListener("scroll", () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - BOTTOM_SLACK_PX;
      if (!atBottom) return;
      links.forEach((a) => a.removeAttribute("aria-current"));
      last.setAttribute("aria-current", "true");
    }, { passive: true });
  }

  initWindows();
  initNav();
})();
