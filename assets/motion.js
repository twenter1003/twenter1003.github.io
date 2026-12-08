/* 모션: 제목 맞추기, 숫자 올리기.
   움직임을 줄이도록 설정한 기기에서는 아무것도 바꾸지 않고, 완성된 정적 화면을 그대로 둔다. */
(() => {
  "use strict";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  /** 요소가 화면에 들어오면 한 번만 fn을 부른다. */
  const whenVisible = (el, threshold, fn) => {
    if (!("IntersectionObserver" in window)) { fn(); return; }
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      io.disconnect();
      fn();
    }, { threshold });
    io.observe(el);
  };

  /* ------------------------------------------------------------ 제목: 뒤섞인 글자가 한 자씩 제자리를 찾는다 */
  const SCRAMBLE_POOL = Array.from("가각간갈감강개거건검결경계고공과관구국군기길나남내너노누다단달대더도동두라람량러로료루리마만말매머면명모무문미바반발방배버번변보본부분비사산상서선성세소수순시식아안양어언여역연열오온요우운원위으은을의이인일자작잔장재저전정조종주준중지진차찬참처천체초추축치타터토통파판편표하한할합해행허현형호화확회후");
  const SCRAMBLE = { start: 260, step: 80, tick: 55 };

  const randomGlyph = () => SCRAMBLE_POOL[Math.floor(Math.random() * SCRAMBLE_POOL.length)];

  function initScramble() {
    const lines = document.querySelectorAll(".display > span");
    if (!lines.length) return;
    const cells = [];
    lines.forEach((line) => {
      const text = line.textContent;
      const real = document.createElement("span");
      real.className = "vh";
      real.textContent = text;
      const shown = document.createElement("span");
      shown.className = "sc";
      shown.setAttribute("aria-hidden", "true");
      Array.from(text).forEach((ch) => {
        const cell = document.createElement("span");
        const isHangul = /[가-힣]/.test(ch);
        cell.textContent = isHangul ? randomGlyph() : ch;
        if (isHangul) {
          cell.className = "is-raw";
          cells.push({ el: cell, ch, done: false });
        }
        shown.appendChild(cell);
      });
      line.replaceChildren(real, shown);
    });

    let startedAt = null;
    let lastTick = 0;
    const frame = (now) => {
      if (startedAt === null) startedAt = now;
      const t = now - startedAt;
      const tick = t - lastTick >= SCRAMBLE.tick;
      if (tick) lastTick = t;
      let pending = 0;
      cells.forEach((cell, k) => {
        if (cell.done) return;
        if (t >= SCRAMBLE.start + k * SCRAMBLE.step) {
          cell.el.textContent = cell.ch;
          cell.el.className = "";
          cell.done = true;
          return;
        }
        pending += 1;
        if (tick) cell.el.textContent = randomGlyph();
      });
      if (pending) requestAnimationFrame(frame);
    };
    /* 화면이 그려지지 않는 상태(가려진 탭 등)에서도 제목이 뒤섞인 채 남지 않도록, 시간이 지나면 모두 제자리에 둔다 */
    const settle = () => cells.forEach((cell) => {
      if (cell.done) return;
      cell.el.textContent = cell.ch;
      cell.el.className = "";
      cell.done = true;
    });
    const SETTLE_MARGIN_MS = 800;
    const start = () => {
      requestAnimationFrame(frame);
      setTimeout(settle, SCRAMBLE.start + cells.length * SCRAMBLE.step + SETTLE_MARGIN_MS);
    };
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(start, start);
  }

  /* ------------------------------------------------------------ 숫자: 화면에 들어오면 0부터 올라간다 */
  const COUNT_MS = { long: 1400, short: 900 };

  function initCounters() {
    document.querySelectorAll(".stat b").forEach((b) => {
      const nums = Array.from(b.querySelectorAll("[data-count]"));
      if (!nums.length) return;
      const real = document.createElement("span");
      real.className = "vh";
      real.textContent = b.textContent;
      const shown = document.createElement("span");
      shown.setAttribute("aria-hidden", "true");
      shown.append(...Array.from(b.childNodes));
      b.replaceChildren(real, shown);

      const targets = nums.map((el) => Number(el.dataset.count));
      if (targets.some((v) => !Number.isFinite(v))) return;
      nums.forEach((el) => { el.textContent = "0"; });
      whenVisible(b, 0.6, () => {
        let startedAt = null;
        const frame = (now) => {
          if (startedAt === null) startedAt = now;
          let running = false;
          nums.forEach((el, k) => {
            const dur = targets[k] > 20 ? COUNT_MS.long : COUNT_MS.short;
            const t = clamp01((now - startedAt) / dur);
            el.textContent = String(Math.round(targets[k] * easeOut(t)));
            running = running || t < 1;
          });
          if (running) requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
    });
  }

  initScramble();
  initCounters();
})();
