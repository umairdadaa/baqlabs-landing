/* scripts.js — patched: accurate canvas sizing + particles, modal, reveals, etc. */

document.addEventListener("DOMContentLoaded", () => {
  // Elements
  const openWait = document.getElementById("open-waitlist");
  const exploreBtn = document.getElementById("explore-features");
  const navJoin = document.getElementById("nav-join");
  const modal = document.getElementById("modal");
  const openModal = document.getElementById("open-modal");
  const closeModal = document.getElementById("close-modal");
  const waitForm = document.getElementById("waitlist-form");
  const waitConfirm = document.getElementById("waitlist-confirm");
  const modalForm = document.getElementById("modal-form");
  const modalConfirm = document.getElementById("modal-confirm");

  // Smooth scroll helpers
  function smoothTo(selector) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  exploreBtn &&
    exploreBtn.addEventListener("click", () => smoothTo("#features"));
  navJoin &&
    navJoin.addEventListener("click", (e) => {
      e.preventDefault();
      showModal(true);
    });
  openWait && openWait.addEventListener("click", () => showModal(true));
  openModal && openModal.addEventListener("click", () => showModal(true));

  // Modal show/hide
  function showModal(show) {
    if (show) {
      modal.style.display = "grid";
      modal.setAttribute("aria-hidden", "false");
      setTimeout(() => modal.querySelector("input")?.focus(), 80);
    } else {
      modal.style.display = "none";
      modal.setAttribute("aria-hidden", "true");
      if (modalConfirm) modalConfirm.hidden = true;
      if (modalForm) modalForm.reset();
    }
  }

  closeModal && closeModal.addEventListener("click", () => showModal(false));
  modal &&
    modal.addEventListener("click", (e) => {
      if (e.target === modal) showModal(false);
    });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") showModal(false);
  });

  // Fake submit handlers (no backend)
  waitForm &&
    waitForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("wl-name").value.trim();
      const email = document.getElementById("wl-email").value.trim();
      if (!name || !email) {
        alert("Please enter your name and email.");
        return;
      }
      waitConfirm.hidden = false;
      waitForm.reset();
      setTimeout(() => waitConfirm.classList.add("visible"), 20);
    });

  modalForm &&
    modalForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("modal-name").value.trim();
      const email = document.getElementById("modal-email").value.trim();
      if (!name || !email) {
        alert("Please enter name & email");
        return;
      }
      if (modalConfirm) modalConfirm.hidden = false;
      modalForm.reset();
    });

  // IntersectionObserver for reveal animations
  const revealTargets = document.querySelectorAll(".reveal-up");
  const obsOptions = { root: null, rootMargin: "0px", threshold: 0.12 };
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        obs.unobserve(entry.target);
      }
    });
  }, obsOptions);
  revealTargets.forEach((el) => revealObserver.observe(el));

  /* PARTICLES: accurate canvas sizing using getBoundingClientRect() */
  (function initParticles() {
    const canvas = document.getElementById("particles-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let DPR = window.devicePixelRatio || 1;
    let drawW = 0,
      drawH = 0;
    let particles = [];
    const PARTICLE_COUNT = 40;

    function rand(min, max) {
      return Math.random() * (max - min) + min;
    }

    // Resize canvas to match computed CSS size precisely (getBoundingClientRect)
    function resize() {
      DPR = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      // guard for zero sizes
      const cssW = Math.max(1, Math.round(rect.width));
      const cssH = Math.max(1, Math.round(rect.height));
      // device pixel sizing
      canvas.width = Math.round(cssW * DPR);
      canvas.height = Math.round(cssH * DPR);
      canvas.style.width = cssW + "px";
      canvas.style.height = cssH + "px";
      // use display size in drawing calculations
      drawW = cssW;
      drawH = cssH;
      // scale context for DPR; keep drawing coords in CSS pixels
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      // re-create particles to fit new area (keeps density)
      createParticles();
    }

    function createParticles() {
      particles = [];
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: rand(0, drawW),
          y: rand(0, drawH),
          r: rand(1.2, 3.4),
          vx: rand(-0.22, 0.22),
          vy: rand(-0.12, 0.12),
          alpha: rand(0.06, 0.18),
          phase: rand(0, Math.PI * 2),
        });
      }
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, drawW, drawH);

      // faint overlay for depth
      const grad = ctx.createLinearGradient(0, 0, drawW, drawH);
      grad.addColorStop(0, "rgba(255,255,255,0.02)");
      grad.addColorStop(1, "rgba(255,255,255,0.02)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, drawW, drawH);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy + Math.sin(p.phase) * 0.05;
        p.phase += 0.01;

        // wrapping using drawW/drawH
        if (p.x < -12) p.x = drawW + 12;
        if (p.x > drawW + 12) p.x = -12;
        if (p.y < -12) p.y = drawH + 12;
        if (p.y > drawH + 12) p.y = -12;

        ctx.beginPath();
        ctx.fillStyle = `rgba(124,58,237, ${p.alpha})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // connect close particles very faintly
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i],
            b = particles[j];
          const dx = a.x - b.x,
            dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 90) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(124,58,237, ${
              0.02 + 0.08 * (1 - dist / 90)
            })`;
            ctx.lineWidth = 1;
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(draw);
    }

    function start() {
      resize();
      createParticles();
      draw();
    }

    // responsive: debounce resize for smoother UX
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
      }, 120);
    });

    // initial start after a tick so CSS has applied
    setTimeout(start, 80);
  })();

  /* Optional: tweak lottie speed if loaded */
  const lottiePlayer = document.getElementById("hero-lottie");
  if (lottiePlayer && typeof lottiePlayer.setDirection === "function") {
    // slightly slower playback
    lottiePlayer.setSpeed(0.9);
  }
});
