/**
 * CASA NÓRDICA — Motion foundation (Etapa A).
 *
 * This module wires the reveal machinery. It never hides anything itself:
 * hiding belongs to CSS scoped to `html[data-motion]`, and that attribute is
 * written by the inline gate in the document head *before first paint*. With
 * no gate there is no attribute, no CSS consumer, and every element stays
 * visible — so a JavaScript failure, a reduced-motion preference, or a missing
 * IntersectionObserver can never leave content permanently hidden.
 *
 * Etapa B tags the closed list of reveal targets (`data-reveal` on the
 * catalog rows of `/` and `/modelos`); the family choreography — stagger
 * delays and image masks — lives in `global.css` and in each page's own
 * styles, keyed on the `is-in` class this module writes.
 *
 * Motion vocabulary lives in `src/styles/global.css` (`--t-*`, `--ease-*`,
 * `--rise`, `--stagger*`, `--zoom-max`) and is mirrored in
 * `.impeccable/design.json` → `extensions.motion`.
 */

/** Attribute written by the head gate; also the hook any reveal CSS keys on. */
export const MOTION_ATTR = "data-motion";

/** Selector for elements the reveal system is allowed to own. */
export const REVEAL_SELECTOR = "[data-reveal]";

/** Class that puts an element in its final, visible state. */
export const REVEALED_CLASS = "is-in";

/** Value of `data-reveal` for titles split into masked lines. */
export const LINES_VALUE = "lines";

/** Class written once the line split is done (or has been ruled out). */
export const LINES_READY_CLASS = "lines-ready";

/** Per-element flag: this target was already wired by a previous call. */
const INIT_FLAG = "data-reveal-init";

/**
 * Safety net: after this long, anything the reader can already see must be
 * in its final state, observer or not. Content further down the page keeps
 * waiting for the observer — force-revealing it here would spend every
 * scroll reveal before the reader ever reached it.
 * The value is recorded as `safety-timeout` (pending approval) in
 * `.impeccable/design.json`; the mechanism itself is required by the spec.
 */
export const SAFETY_TIMEOUT_MS = 1600;

/** True only when the head gate opened the system for this document. */
export function isMotionEnabled(): boolean {
  return document.documentElement.hasAttribute(MOTION_ATTR);
}

/**
 * Open the gate if the environment allows it — same conditions the inline
 * head script checks before first paint.
 *
 * Needed again after every View Transitions swap: the router rebuilds the
 * `<html>` attributes from the incoming document (whose inline gate never
 * runs), so without this re-check the reveal system would stay dead after
 * the first client-side navigation. Returns whether the gate is open.
 */
export function openGate(): boolean {
  if (isMotionEnabled()) return true;
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    if (!("IntersectionObserver" in window)) return false;
    document.documentElement.setAttribute(MOTION_ATTR, "on");
    return true;
  } catch (_) {
    /* Any failure leaves the gate closed, which means everything visible. */
    return false;
  }
}

/** Force every matching element into its final state. */
export function revealAll(scope: Document | Element = document): void {
  scope.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
    el.classList.add(REVEALED_CLASS);
    el.classList.add(LINES_READY_CLASS);
  });
}

/**
 * Split an element's text into masked line boxes (`.ln > .ln__i`).
 *
 * The split is measured, not authored: words are wrapped in inline spans,
 * grouped by their `offsetTop`, and rebuilt as one block per visual line,
 * so the breaks always match the real layout (and are re-measured after
 * `fonts.ready` and on resize while a title is still pending).
 *
 * Only plain text, `<br>` and italic emphasis (`<em>`/`<i>`) can be split.
 * Emphasis words are rebuilt as their own tag (`<em class="ln__w">`), so
 * both the italic face and the stress semantics survive the split. Any
 * other markup is refused and the caller falls back to the block reveal.
 * The original markup is kept in `data-lines-src` so the split can be redone.
 *
 * Returns `true` when the split was applied.
 */
export function splitIntoLines(el: HTMLElement): boolean {
  const src = el.dataset.linesSrc ?? el.innerHTML;
  el.dataset.linesSrc = src;

  // Nothing but text, <br> and <em>/<i> may live inside a splittable title.
  const probe = document.createElement("div");
  probe.innerHTML = src;
  const splittable = (node: Node): boolean => {
    if (node.nodeType === Node.TEXT_NODE) return true;
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = (node as Element).tagName;
    if (tag === "BR") return true;
    if (tag === "EM" || tag === "I") {
      return Array.from(node.childNodes).every((child) => child.nodeType === Node.TEXT_NODE);
    }
    return false;
  };
  if (!Array.from(probe.childNodes).every(splittable)) return false;

  // 1. Wrap every word in an inline element, keeping spaces as text nodes.
  //    Words inside <em>/<i> are rebuilt as the same tag so the italic
  //    face and the emphasis semantics survive the split. Each word
  //    records whether a space preceded it in the source, so punctuation
  //    glued to an emphasis word ("«tuya».") never gains a phantom space.
  el.innerHTML = "";
  const words: { el: HTMLElement; sp: boolean }[] = [];
  let nextSp = false;
  const emitText = (text: string, wordTag: "span" | "em") => {
    for (const token of text.match(/\S+|\s+/g) ?? []) {
      if (/^\s+$/.test(token)) {
        el.append(document.createTextNode(token));
        nextSp = true;
      } else {
        const word = document.createElement(wordTag);
        word.className = "ln__w";
        word.textContent = token;
        el.append(word);
        words.push({ el: word, sp: nextSp });
        nextSp = false;
      }
    }
  };
  for (const node of Array.from(probe.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      emitText(node.textContent ?? "", "span");
    } else if ((node as Element).tagName === "BR") {
      el.append(document.createElement("br"));
    } else {
      emitText(node.textContent ?? "", "em");
    }
  }
  if (words.length === 0) return false;

  // 2. Group words into visual lines by their vertical position.
  const lines: { el: HTMLElement; sp: boolean }[][] = [];
  let top: number | null = null;
  for (const word of words) {
    const y = word.el.offsetTop;
    if (top === null || Math.abs(y - top) > 2) {
      lines.push([]);
      top = y;
    }
    lines[lines.length - 1]!.push(word);
  }

  // 3. Rebuild as one masked box per line, restoring a space only where
  //    the source had one. A line-initial word keeps none: the break
  //    itself is the separator.
  el.innerHTML = "";
  lines.forEach((lineWords, i) => {
    const line = document.createElement("span");
    line.className = "ln";
    const inner = document.createElement("span");
    inner.className = "ln__i";
    inner.style.setProperty("--ln-i", String(i));
    lineWords.forEach((word, j) => {
      if (j > 0 && word.sp) inner.append(document.createTextNode(" "));
      inner.append(word.el);
    });
    line.append(inner);
    el.append(line);
  });
  return true;
}

/**
 * Start observing the reveal targets in `scope`.
 *
 * Returns a disposer, or `null` when there is nothing to do (gate closed, no
 * *new* targets — already-wired targets are skipped so the function is safe
 * to call again after a View Transitions swap —, or no IntersectionObserver,
 * in which case everything is revealed immediately rather than left waiting).
 *
 * Each target is revealed **once** and then unobserved, so nothing ever
 * re-animates when the user scrolls back; the observer disconnects itself as
 * soon as the last target is in, and the safety timeout is cleared with it.
 */
export function initMotion(scope: Document | Element = document): (() => void) | null {
  if (!isMotionEnabled()) return null;

  const targets = Array.from(scope.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)).filter(
    (el) => !el.hasAttribute(INIT_FLAG),
  );
  if (targets.length === 0) return null;
  targets.forEach((el) => el.setAttribute(INIT_FLAG, ""));

  if (!("IntersectionObserver" in window)) {
    revealAll(scope);
    return null;
  }

  // Titles opt into the line-mask reveal. The split is pure layout work,
  // gated away from reduced motion and no-JS by the head gate: without it
  // no rule consumes these elements and they render as authored.
  // If a title cannot be split (markup inside), it falls back to the
  // plain block reveal so it never settles without motion or visibility.
  const linesTargets = targets.filter((el) => el.getAttribute("data-reveal") === LINES_VALUE);
  const pendingLines = new Set(linesTargets);
  for (const el of linesTargets) {
    try {
      if (!splitIntoLines(el)) el.setAttribute("data-reveal", "");
    } catch (_) {
      el.setAttribute("data-reveal", "");
    } finally {
      el.classList.add(LINES_READY_CLASS);
    }
  }

  // Re-measure while a title is still pending: web fonts and resizes both
  // change where the lines break. Revealed titles are left untouched.
  const resplit = () => {
    for (const el of Array.from(pendingLines)) {
      if (el.classList.contains(REVEALED_CLASS)) {
        pendingLines.delete(el);
        continue;
      }
      try {
        splitIntoLines(el);
      } catch (_) {
        /* keep the previous split */
      }
    }
  };
  if ("fonts" in document) {
    document.fonts.ready.then(resplit, () => {});
  }
  let resizeTimer = 0;
  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resplit, 150);
  };
  window.addEventListener("resize", onResize);

  let pending = targets.length;
  // Declared before the observer so its callback never reads a binding that
  // has not been initialised yet, whatever order they fire in.
  let safety = 0;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.classList.add(REVEALED_CLASS);
        pendingLines.delete(el);
        observer.unobserve(el);
        pending -= 1;
      }

      // Observers are disconnected as soon as they have nothing left to watch.
      if (pending === 0) {
        observer.disconnect();
        window.clearTimeout(safety);
      }
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
  );

  safety = window.setTimeout(() => {
    /* The net only sweeps what is on screen (or already scrolled past):
       those are visible but stuck, so they are forced in. Targets below
       the fold stay observed — the head gate has already guaranteed the
       observer exists, and it releases them the moment they enter. */
    const viewportBottom = window.innerHeight;
    for (const el of targets) {
      if (el.classList.contains(REVEALED_CLASS)) continue;
      if (el.getBoundingClientRect().top >= viewportBottom) continue;
      el.classList.add(REVEALED_CLASS);
      pendingLines.delete(el);
      observer.unobserve(el);
      pending -= 1;
    }
    if (pending === 0) observer.disconnect();
  }, SAFETY_TIMEOUT_MS);

  targets.forEach((el) => observer.observe(el));

  return () => {
    observer.disconnect();
    window.clearTimeout(safety);
    window.clearTimeout(resizeTimer);
    window.removeEventListener("resize", onResize);
  };
}

export default initMotion;
