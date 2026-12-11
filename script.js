(() => {
  const floatingNav = document.getElementById("floatingNav");
  const backToTop = document.getElementById("backToTop");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = Array.from(document.querySelectorAll(".portfolio-section"));

  // Reveal sections smoothly as they enter the viewport
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
  );

  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  // Highlight the active section in the floating navbar
  const setActiveNav = (id) => {
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.section === id);
    });
  };

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveNav(entry.target.id);
        }
      });
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
  );

  sections.forEach((section) => sectionObserver.observe(section));

  // Show floating navbar & back-to-top button after scrolling down
  const onScroll = () => {
    const y = window.scrollY;
    const showFloating = y > 120;
    floatingNav.classList.toggle("is-shown", showFloating);
    backToTop.classList.toggle("is-shown", y > 400);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Disable zoom in/out via Ctrl+Scroll, Ctrl+Plus/Minus/0, and pinch gestures
  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && ["+", "-", "=", "_", "0"].includes(e.key)) {
      e.preventDefault();
    }
  });

  ["gesturestart", "gesturechange", "gestureend"].forEach((evt) => {
    document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
  });

  // Cursor-spotlight vanish effect on PORTOFOLIO text in Home section
  const homeFrame = document.querySelector("#home .section-frame");
  const portoZone = document.querySelector(".porto-hover-zone");
  const portoSolid = document.querySelector(".porto-solid");
  if (homeFrame && portoZone && portoSolid) {
    const updateMaskPosition = (e) => {
      const rect = homeFrame.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      portoSolid.style.setProperty("--mx", `${x.toFixed(2)}%`);
      portoSolid.style.setProperty("--my", `${y.toFixed(2)}%`);
    };

    portoZone.addEventListener("mouseenter", (e) => {
      updateMaskPosition(e);
      homeFrame.classList.add("is-porto-hovered");
    });
    portoZone.addEventListener("mousemove", updateMaskPosition);
    portoZone.addEventListener("mouseleave", () => {
      homeFrame.classList.remove("is-porto-hovered");
    });
  }

  // Subtle thin lightning background across the entire page (0% CPU when idle)
  const canvas = document.getElementById("lightningBg");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let rafId = null;
    const bolts = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    window.addEventListener("resize", resize);

    const buildSegments = (x1, y1, x2, y2, depth, out) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const steps = Math.max(5, Math.floor(len / 28));
      const pts = [{ x: x1, y: y1 }];

      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const jitter = (1 - Math.abs(t - 0.5) * 1.4) * 24;
        const nx = x1 + dx * t + (Math.random() - 0.5) * jitter;
        const ny = y1 + dy * t + (Math.random() - 0.5) * jitter;
        pts.push({ x: nx, y: ny });

        if (depth < 1 && Math.random() < 0.2) {
          const angle = Math.atan2(dy, dx) + (Math.random() < 0.5 ? 0.55 : -0.55);
          const branchLen = len * (0.25 + Math.random() * 0.2);
          buildSegments(
            nx,
            ny,
            nx + Math.cos(angle) * branchLen,
            ny + Math.sin(angle) * branchLen,
            depth + 1,
            out
          );
        }
      }
      pts.push({ x: x2, y: y2 });
      out.push({ pts, isBranch: depth > 0 });
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        const alpha = Math.max(0, b.life) * 0.25;

        for (const seg of b.segments) {
          ctx.beginPath();
          ctx.moveTo(seg.pts[0].x, seg.pts[0].y);
          for (let j = 1; j < seg.pts.length; j++) {
            ctx.lineTo(seg.pts[j].x, seg.pts[j].y);
          }
          ctx.strokeStyle = `rgba(${b.color}, ${seg.isBranch ? alpha * 0.6 : alpha})`;
          ctx.lineWidth = seg.isBranch ? 0.65 : 1.05;
          ctx.stroke();

          if (!seg.isBranch) {
            ctx.strokeStyle = `rgba(220, 240, 255, ${alpha * 0.6})`;
            ctx.lineWidth = 0.45;
            ctx.stroke();
          }
        }

        b.life -= b.decay;
        if (b.life <= 0) {
          bolts.splice(i, 1);
        }
      }

      if (bolts.length > 0) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        ctx.clearRect(0, 0, width, height);
        rafId = null;
      }
    };

    const spawnBolt = () => {
      if (document.hidden) return;
      const startX = Math.random() * width;
      const startY = Math.random() * height * 0.65;
      const angle = Math.PI * 0.25 + Math.random() * Math.PI * 0.5;
      const length = 140 + Math.random() * 220;
      const segments = [];
      buildSegments(
        startX,
        startY,
        startX + Math.cos(angle) * length,
        startY + Math.sin(angle) * length,
        0,
        segments
      );
      bolts.push({
        segments,
        life: 1,
        decay: 0.025 + Math.random() * 0.015,
        color: Math.random() < 0.7 ? "45, 133, 212" : "45, 226, 193",
      });
      if (!rafId) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const scheduleNext = () => {
      setTimeout(() => {
        spawnBolt();
        scheduleNext();
      }, 1200 + Math.random() * 2000);
    };
    setTimeout(() => {
      spawnBolt();
      scheduleNext();
    }, 600);
  }
})();
