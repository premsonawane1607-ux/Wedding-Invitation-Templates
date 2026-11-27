/* ============================================================
   Card interaction layer: open the 3D invitation, tilt it with
   the pointer, and reveal the detail sections on scroll.
   Runs as a classic script so it works alongside the module
   Three.js background.
   ============================================================ */

(function () {
  "use strict";

  const body = document.body;
  const stage = document.querySelector(".stage");
  const inner = document.getElementById("cardInner");
  const openBtn = document.getElementById("openBtn");
  const label = document.getElementById("cardLabel");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- open the card --------------------------------- */

  let opened = false;

  function openInvitation() {
    if (opened) return;
    opened = true;
    body.classList.add("is-open");
    if (openBtn) openBtn.setAttribute("aria-expanded", "true");
    if (openBtn) openBtn.blur();
  }

  if (openBtn) {
    openBtn.setAttribute("aria-expanded", "false");
    openBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      openInvitation();
    });
  }

  if (label) {
    label.addEventListener("click", (event) => {
      if (event.target.closest(".open-btn")) return;
      openInvitation();
    });
  }

  const card = document.getElementById("card");
  if (card) {
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        if (event.target.closest(".open-btn")) return;
        event.preventDefault();
        openInvitation();
      }
    });
  }

  /* ---------- pointer tilt ---------------------------------- */

  if (stage && inner && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    stage.addEventListener(
      "pointermove",
      (event) => {
        const rect = stage.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        const strength = body.classList.contains("is-open") ? 7 : 12;
        inner.style.setProperty("--ry", (x * strength).toFixed(2) + "deg");
        inner.style.setProperty("--rx", (-y * strength * 0.72).toFixed(2) + "deg");
      },
      { passive: true }
    );

    stage.addEventListener("pointerleave", () => {
      inner.style.setProperty("--ry", "0deg");
      inner.style.setProperty("--rx", "0deg");
    });
  }

  /* ---------- scroll reveal --------------------------------- */

  const revealTargets = document.querySelectorAll(
    ".detail-card, .reveal, .section-head"
  );

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
  );

  revealTargets.forEach((el) => observer.observe(el));
})();
