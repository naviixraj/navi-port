(() => {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  const SOURCE_CHARS = ['N', 'A', 'V', 'E', 'E', 'N', 'R', 'A', 'J'];
  const TARGET_CHARS = ['P', 'O', 'R', 'T', 'F', 'O', 'L', 'I', 'O'];
  const WORD_GAP_INDEX = 6; // Space before "RAJ"

  const MULTILANG_NAMES = [
    { lang: 'TAMIL', html: '<span style="font-family:\'Noto Sans Tamil\',sans-serif;font-weight:400">ந<span class="ml-red">வீன்</span> ராஜ்</span>' },
    { lang: 'HINDI', html: '<span style="font-family:\'Noto Sans Devanagari\',sans-serif;font-weight:400">न<span class="ml-red">वीन</span> राज</span>' },
    { lang: 'JAPANESE', html: '<span style="font-family:\'Noto Sans JP\',sans-serif;font-weight:400">ナ<span class="ml-red">ヴィーン</span>・ラジ</span>' },
    { lang: 'KOREAN', html: '<span style="font-family:\'Noto Sans KR\',sans-serif;font-weight:400">나<span class="ml-red">빈</span> 라즈</span>' },
    { lang: 'ARABIC', html: '<span style="font-family:\'Noto Sans Arabic\',sans-serif;font-weight:400">نا<span class="ml-red">فين</span> راج</span>' },
  ];

  const loaderEl = document.getElementById('loader');
  const bgCanvas = document.getElementById('loader-bg-canvas');
  const shadowEl = document.querySelector('.loader-shadow');
  const wordEl = document.getElementById('loader-word');
  const multilangEl = document.getElementById('loader-multilang');
  const roleEl = document.getElementById('loader-role');
  const replayBtn = document.getElementById('replay-intro');
  const appEl = document.getElementById('app');
  const copyEmailBtn = document.getElementById('copy-email');

  let activeTimers = [];
  let bgRafId = null;
  let pointerX = -9999;
  let pointerY = -9999;
  let smoothX = -9999;
  let smoothY = -9999;
  let bgPhase = 0;

  window.addEventListener('mousemove', (e) => {
    if (smoothX < -5000) {
      smoothX = e.clientX;
      smoothY = e.clientY;
    }
    pointerX = e.clientX;
    pointerY = e.clientY;
  });

  function initBgCanvas() {
    if (!bgCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCanvas.width = w * dpr;
    bgCanvas.height = h * dpr;
    const ctx = bgCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgPhase = 0;
  }

  function startBgAnimation() {
    stopBgAnimation();
    initBgCanvas();
    if (!bgCanvas) return;
    const ctx = bgCanvas.getContext('2d');

    function frame() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      bgPhase += 0.032;

      // Smooth cursor trail
      if (pointerX > -5000) {
        smoothX += (pointerX - smoothX) * 0.16;
        smoothY += (pointerY - smoothY) * 0.16;
      }

      const spacing = 30;
      const cols = Math.ceil(w / spacing) + 1;
      const rows = Math.ceil(h / spacing) + 1;
      const cx = w / 2;
      const cy = h / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * spacing;
          const y = r * spacing;

          const dx = x - smoothX;
          const dy = y - smoothY;
          const distMouse = Math.hypot(dx, dy);
          const hover = Math.max(0, 1 - distMouse / 180);

          // Show effect ONLY inside the cursor-focused area
          if (hover <= 0.01) continue;

          // Dual-wave ripple across the cursor spotlight
          const waveA = Math.sin(x * 0.012 + y * 0.012 - bgPhase);
          const waveB = Math.cos(x * 0.008 - y * 0.01 + bgPhase * 0.7);
          const wave = (waveA + waveB * 0.55) / 1.55;

          // Subtle magnetic push away from cursor
          const push = hover * hover * 7;
          const drawX = distMouse > 0.01 ? x + (dx / distMouse) * push : x;
          const drawY = distMouse > 0.01 ? y + (dy / distMouse) * push : y;

          const radius = 1.0 + (wave + 1) * 0.45 + hover * 2.2;
          const alpha = hover * (0.42 + (wave + 1) * 0.14);

          ctx.beginPath();
          ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
          ctx.fillStyle = hover > 0.35
            ? `rgba(190, 24, 93, ${alpha})`
            : `rgba(45, 22, 34, ${alpha * 0.85})`;
          ctx.fill();
        }
      }

      bgRafId = window.requestAnimationFrame(frame);
    }

    bgRafId = window.requestAnimationFrame(frame);
  }

  function stopBgAnimation() {
    if (bgRafId !== null) {
      window.cancelAnimationFrame(bgRafId);
      bgRafId = null;
    }
  }

  function schedule(fn, delay) {
    const id = window.setTimeout(fn, delay);
    activeTimers.push(id);
    return id;
  }

  function clearAllTimers() {
    activeTimers.forEach((id) => window.clearTimeout(id));
    activeTimers = [];
  }

  function buildSlots() {
    wordEl.innerHTML = '';
    wordEl.classList.remove('is-complete', 'is-name-shine');

    return SOURCE_CHARS.map((char, idx) => {
      const slot = document.createElement('span');
      slot.className = 'letter-slot is-hidden-slot';
      if (idx === WORD_GAP_INDEX) {
        slot.classList.add('word-gap');
      }
      if (idx >= 3 && idx <= 5) {
        slot.classList.add('is-red');
      }
      // Whole-word shine index
      slot.style.setProperty('--i', idx);

      const inner = document.createElement('span');
      inner.className = 'letter-char';
      inner.textContent = char;

      slot.appendChild(inner);
      wordEl.appendChild(slot);
      return { slot, inner };
    });
  }

  function finishLoader() {
    clearAllTimers();
    window.scrollTo(0, 0);
    loaderEl.classList.add('is-exiting');
    appEl.classList.add('is-visible');
    document.body.classList.remove('is-loading');

    const vid = document.getElementById('ai-presenter-video');
    const stage = document.getElementById('ai-stage');
    if (vid) {
      vid.dataset.isPriming = '1';
      vid.volume = 1;
      vid.muted = true;
      vid.currentTime = 0.04;
      if (stage) stage.classList.add('is-paused');
      const p = vid.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          vid.pause();
          vid.currentTime = 0.04;
          vid.muted = false;
          delete vid.dataset.isPriming;
        }).catch(() => {
          vid.muted = false;
          delete vid.dataset.isPriming;
        });
      } else {
        delete vid.dataset.isPriming;
      }
    }

    schedule(() => {
      loaderEl.classList.add('is-hidden');
      stopBgAnimation();
    }, 1200);
  }

  function runCinematicIntro() {
    clearAllTimers();
    startBgAnimation();

    // Reset overlay & app visibility
    document.body.classList.add('is-loading');
    appEl.classList.remove('is-visible');
    loaderEl.classList.remove('is-hidden', 'is-exiting');

    // Reset shadow, multilang overlay, and role subtitle
    shadowEl.classList.remove('is-wide');
    wordEl.classList.remove('is-rolling-out', 'is-rolling-in', 'is-name-shine', 'is-complete');
    multilangEl.className = 'loader-multilang';
    multilangEl.innerHTML = '';
    roleEl.classList.remove('is-visible');

    const slots = buildSlots();

    // BEAT 1: Clean centered entrance of "NAVEEN RAJ"
    schedule(() => {
      slots.forEach(({ slot }) => {
        slot.classList.remove('is-hidden-slot');
        slot.classList.add('drop-enter');
      });
    }, 80);

    // Single fast shine across "NAVEEN RAJ"
    const shineAt = 480;
    schedule(() => {
      wordEl.classList.add('is-name-shine');
    }, shineAt);

    // BEAT 2: Swift upward roll through languages (Tamil -> Hindi -> Japanese -> Korean -> Arabic)
    const langStart = shineAt + 560;
    const langStep = 260;

    schedule(() => {
      wordEl.classList.remove('is-name-shine');
      wordEl.classList.add('is-rolling-out');
      multilangEl.classList.add('is-active');
    }, langStart);

    MULTILANG_NAMES.forEach((item, idx) => {
      schedule(() => {
        if (idx === 0) {
          multilangEl.innerHTML = `
            <div class="cube-stage">
              <div class="cube-face cube-in">${item.html}</div>
            </div>
          `;
        } else {
          const prevHtml = MULTILANG_NAMES[idx - 1].html;
          multilangEl.innerHTML = `
            <div class="cube-stage">
              <div class="cube-face cube-out">${prevHtml}</div>
              <div class="cube-face cube-in">${item.html}</div>
            </div>
          `;
        }
      }, langStart + idx * langStep);
    });

    // BEAT 3: Roll directly into "PORTFOLIO" + "Full-Stack Developer"
    const langEnd = langStart + MULTILANG_NAMES.length * langStep;
    schedule(() => {
      slots[WORD_GAP_INDEX].slot.classList.add('gap-closed');
      slots.forEach(({ slot, inner }, idx) => {
        inner.textContent = TARGET_CHARS[idx];
        slot.classList.toggle('is-red', idx >= 3 && idx <= 5);
        slot.classList.add('is-morphed');
      });

      const lastLangHtml = MULTILANG_NAMES[MULTILANG_NAMES.length - 1].html;
      multilangEl.innerHTML = `
        <div class="cube-stage">
          <div class="cube-face cube-out">${lastLangHtml}</div>
        </div>
      `;
      wordEl.classList.remove('is-rolling-out');
      wordEl.classList.add('is-rolling-in');
    }, langEnd);

    const completeAt = langEnd + 280;
    schedule(() => {
      multilangEl.classList.remove('is-active');
      wordEl.classList.remove('is-rolling-in');
      wordEl.classList.add('is-complete');
      roleEl.classList.add('is-visible');
    }, completeAt);

    // BEAT 4: 6-column staggered curtain peel reveal
    schedule(() => {
      finishLoader();
    }, completeAt + 880);
  }

  // Event listeners
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      runCinematicIntro();
    });
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = 'naveen.raj@example.com';
      try {
        await navigator.clipboard.writeText(email);
        const original = copyEmailBtn.textContent;
        copyEmailBtn.textContent = 'Copied to clipboard ✓';
        window.setTimeout(() => {
          copyEmailBtn.textContent = original;
        }, 2000);
      } catch {
        copyEmailBtn.textContent = email;
      }
    });
  }

  // Hanging 3D ID Card: Gentle left-to-right sway at rest; single clean 180deg turn on focus
  const idPendulum = document.getElementById('id-pendulum');
  const idCardHitarea = document.getElementById('id-card-hitarea');
  const idCard3d = document.getElementById('id-card-3d');

  if (idCardHitarea && idCard3d) {
    let leaveTimer = null;

    idCardHitarea.addEventListener('mouseenter', () => {
      if (leaveTimer) {
        window.clearTimeout(leaveTimer);
        leaveTimer = null;
      }
      if (idPendulum) idPendulum.classList.add('is-focused');
      idCard3d.classList.add('is-flipped');
    });

    idCardHitarea.addEventListener('mousemove', (e) => {
      const rect = idCardHitarea.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      idCard3d.style.setProperty('--glare-x', `${(100 - nx * 100).toFixed(1)}%`);
      idCard3d.style.setProperty('--glare-y', `${(ny * 100).toFixed(1)}%`);
    });

    idCardHitarea.addEventListener('mouseleave', () => {
      if (leaveTimer) window.clearTimeout(leaveTimer);
      leaveTimer = window.setTimeout(() => {
        if (idPendulum) idPendulum.classList.remove('is-focused');
        idCard3d.classList.remove('is-flipped');
        idCard3d.style.removeProperty('--glare-x');
        idCard3d.style.removeProperty('--glare-y');
        leaveTimer = null;
      }, 60);
    });
  }

  // PAGE 1: First time shows PLAY badge and requires click; second time onward plays on hover/mousemove
  const aiStage = document.getElementById('ai-stage');
  const aiVideo = document.getElementById('ai-presenter-video');
  const aiCursorHint = document.getElementById('ai-cursor-hint');

  if (aiStage && aiVideo) {
    let isVideoPlaying = false;
    let hasPlayedOnce = false;

    function hideCursorHint() {
      if (aiCursorHint) aiCursorHint.classList.remove('is-visible');
    }

    function updateCursorHint(e) {
      if (!aiCursorHint || hasPlayedOnce || isVideoPlaying || !aiVideo.paused) {
        hideCursorHint();
        return;
      }
      aiCursorHint.style.setProperty('--hint-x', `${e.clientX}px`);
      aiCursorHint.style.setProperty('--hint-y', `${e.clientY}px`);
      aiCursorHint.classList.add('is-visible');
    }

    function playVideoToEnd() {
      aiVideo.volume = 1;
      if (isVideoPlaying && !aiVideo.paused && !aiVideo.ended) return;
      isVideoPlaying = true;
      hasPlayedOnce = true;
      hideCursorHint();
      aiStage.classList.remove('is-paused');
      aiVideo.muted = false;
      aiVideo.play().catch(() => {
        aiVideo.muted = true;
        aiVideo.play().catch(() => {});
      });
    }

    function stopAndResetVideo() {
      hideCursorHint();
      if (!isVideoPlaying && aiVideo.paused && aiVideo.currentTime <= 0.05) return;
      isVideoPlaying = false;
      aiVideo.pause();
      aiVideo.currentTime = 0.04;
      aiStage.classList.add('is-paused');
    }

    aiVideo.addEventListener('play', () => {
      if (aiVideo.dataset.isPriming === '1') return;
      isVideoPlaying = true;
      hasPlayedOnce = true;
      hideCursorHint();
      aiStage.classList.remove('is-paused');
    });

    aiVideo.addEventListener('ended', () => {
      stopAndResetVideo();
    });

    window.addEventListener(
      'scroll',
      () => {
        if (window.scrollY > 40) {
          stopAndResetVideo();
        }
      },
      { passive: true }
    );

    aiVideo.addEventListener('mouseenter', (e) => {
      if (hasPlayedOnce) {
        playVideoToEnd();
      } else {
        updateCursorHint(e);
      }
    });

    aiVideo.addEventListener('mousemove', (e) => {
      if (hasPlayedOnce) {
        if (aiVideo.paused || aiVideo.ended) {
          playVideoToEnd();
        }
      } else {
        updateCursorHint(e);
      }
    });

    aiVideo.addEventListener('mouseleave', hideCursorHint);

    aiVideo.addEventListener('click', () => {
      if (aiVideo.paused || aiVideo.ended) {
        playVideoToEnd();
      }
    });
  }

  // PAGE 1: Unified cursor-tracking 3D rig connecting the studio room and foreground presenter
  const aiHero = document.getElementById('hero');
  if (aiHero) {
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    aiHero.addEventListener('mousemove', (e) => {
      const rect = aiHero.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetX = -nx * 26;
      targetY = -ny * 14;
    });

    aiHero.addEventListener('mouseleave', () => {
      targetX = 0;
      targetY = 0;
    });

    function animateRoomDepth() {
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      const rx = (curY * 0.09).toFixed(3);
      const ry = (-curX * 0.08).toFixed(3);

      // Background room (deeper plane)
      aiHero.style.setProperty('--room-x', `${curX.toFixed(2)}px`);
      aiHero.style.setProperty('--room-y', `${curY.toFixed(2)}px`);
      aiHero.style.setProperty('--room-rx', `${rx}deg`);
      aiHero.style.setProperty('--room-ry', `${ry}deg`);

      // Foreground presenter (connected in same 3D space with natural foreground parallax)
      aiHero.style.setProperty('--char-x', `${(curX * 0.45).toFixed(2)}px`);
      aiHero.style.setProperty('--char-y', `${(curY * 0.32).toFixed(2)}px`);
      aiHero.style.setProperty('--char-rx', `${(curY * 0.05).toFixed(3)}deg`);
      aiHero.style.setProperty('--char-ry', `${(-curX * 0.05).toFixed(3)}deg`);

      window.requestAnimationFrame(animateRoomDepth);
    }

    window.requestAnimationFrame(animateRoomDepth);
  }

  // Transparent navbar over Page 1 Hero, dark glass when scrolled to light sections
  const navbarEl = document.querySelector('.navbar');
  if (navbarEl) {
    const syncNavbar = () => {
      navbarEl.classList.toggle('is-scrolled', window.scrollY > window.innerHeight * 0.72);
    };
    window.addEventListener('scroll', syncNavbar, { passive: true });
    syncNavbar();
  }

  // PAGE 2: Drop hanging ID card from top every time #identity occupies >= 3/4 of the screen
  const identitySection = document.getElementById('identity');
  const heroIdStage = document.getElementById('hero-id-stage');
  if (identitySection && heroIdStage) {
    if ('IntersectionObserver' in window) {
      const idObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.intersectionRatio >= 0.75) {
              heroIdStage.classList.add('is-inview');
            } else if (entry.intersectionRatio <= 0.15) {
              heroIdStage.classList.remove('is-inview');
            }
          });
        },
        { threshold: [0.15, 0.75] }
      );
      idObserver.observe(identitySection);
    } else {
      heroIdStage.classList.add('is-inview');
    }
  }

  // PAGE 1 <-> PAGE 2: Butter-smooth custom rAF transition with zero jerk
  const heroSectionEl = document.getElementById('hero');
  if (heroSectionEl && identitySection) {
    let isPageSnapping = false;
    let snapCooldownUntil = 0;
    let settleTimer = null;
    let snapRafId = null;

    function easeInOutQuint(x) {
      return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
    }

    function snapToY(targetY, duration = 880) {
      if (snapRafId) window.cancelAnimationFrame(snapRafId);
      if (settleTimer) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }

      const startY = window.scrollY;
      const delta = targetY - startY;
      if (Math.abs(delta) < 2) {
        window.scrollTo(0, targetY);
        isPageSnapping = false;
        return;
      }

      isPageSnapping = true;
      const htmlEl = document.documentElement;
      const prevScrollBehavior = htmlEl.style.scrollBehavior;
      htmlEl.style.scrollBehavior = 'auto';

      const startTime = performance.now();

      function step(now) {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = easeInOutQuint(progress);
        window.scrollTo(0, startY + delta * eased);

        if (progress < 1) {
          snapRafId = window.requestAnimationFrame(step);
        } else {
          snapRafId = null;
          htmlEl.style.scrollBehavior = prevScrollBehavior;
          isPageSnapping = false;
          // Absorb trailing trackpad momentum so it never bounces back
          snapCooldownUntil = performance.now() + 320;
        }
      }

      snapRafId = window.requestAnimationFrame(step);
    }

    window.addEventListener(
      'wheel',
      (e) => {
        if (document.body.classList.contains('is-loading')) return;
        const now = performance.now();
        if (isPageSnapping || now < snapCooldownUntil) {
          e.preventDefault();
          return;
        }

        const page2Top = identitySection.offsetTop;
        const y = window.scrollY;

        // Scrolling down from Page 1 -> glide smoothly to full Page 2
        if (e.deltaY > 4 && y < page2Top - 16) {
          e.preventDefault();
          snapToY(page2Top, 880);
          return;
        }

        // Scrolling up from top of Page 2 -> glide smoothly back to full Page 1
        if (e.deltaY < -4 && y > 16 && y <= page2Top + 90) {
          e.preventDefault();
          snapToY(0, 880);
        }
      },
      { passive: false }
    );

    // Fallback for scrollbar/touch/keyboard: if user stops halfway between Page 1 & Page 2, glide cleanly
    window.addEventListener(
      'scroll',
      () => {
        if (isPageSnapping || performance.now() < snapCooldownUntil || document.body.classList.contains('is-loading')) return;
        if (settleTimer) window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
          const page2Top = identitySection.offsetTop;
          const y = window.scrollY;
          if (y > 24 && y < page2Top - 24) {
            snapToY(y >= page2Top * 0.35 ? page2Top : 0, 720);
          }
        }, 160);
      },
      { passive: true }
    );
  }

  // Start on load
  runCinematicIntro();
})();
