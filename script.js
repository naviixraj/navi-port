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

  // Smooth inertial scrolling across the entire page (desktop wheel + navbar anchor links)
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion) {
    let targetScrollY = window.scrollY;
    let currentScrollY = window.scrollY;
    let scrollRaf = null;
    const htmlEl = document.documentElement;

    function getMaxScroll() {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function stepSmoothScroll() {
      const diff = targetScrollY - currentScrollY;
      if (Math.abs(diff) < 0.45) {
        currentScrollY = targetScrollY;
        window.scrollTo(0, currentScrollY);
        htmlEl.style.scrollBehavior = '';
        scrollRaf = null;
        return;
      }
      currentScrollY += diff * 0.11;
      window.scrollTo(0, currentScrollY);
      scrollRaf = window.requestAnimationFrame(stepSmoothScroll);
    }

    function startSmoothScrollTo(nextY) {
      targetScrollY = Math.max(0, Math.min(getMaxScroll(), nextY));
      if (!scrollRaf) {
        currentScrollY = window.scrollY;
        htmlEl.style.scrollBehavior = 'auto';
        scrollRaf = window.requestAnimationFrame(stepSmoothScroll);
      }
    }

    window.addEventListener(
      'wheel',
      (e) => {
        if (document.body.classList.contains('is-loading') || e.ctrlKey) return;
        e.preventDefault();
        const delta = e.deltaMode === 1 ? e.deltaY * 36 : e.deltaY;
        if (!scrollRaf) {
          targetScrollY = window.scrollY;
          currentScrollY = window.scrollY;
        }
        startSmoothScrollTo(targetScrollY + delta * 0.95);
      },
      { passive: false }
    );

    // Keep state synced if user drags scrollbar or uses keyboard
    window.addEventListener(
      'scroll',
      () => {
        if (!scrollRaf) {
          currentScrollY = window.scrollY;
          targetScrollY = window.scrollY;
        }
      },
      { passive: true }
    );

    // Smoothly glide to section when clicking navbar/anchor links
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        startSmoothScrollTo(target.getBoundingClientRect().top + window.scrollY);
      });
    });
  }

  // GITHUB ACTIVITY: Interactive Contribution Snake + 30-Day Commit Graph + Live @naviixraj Feed
  (function initGitActivity() {
    const snakeCanvas = document.getElementById('git-snake-canvas');
    const commitCanvas = document.getElementById('git-commit-canvas');
    const snakeTooltip = document.getElementById('git-snake-tooltip');
    const commitTooltip = document.getElementById('git-commit-tooltip');
    const reposEl = document.getElementById('git-stat-repos');
    const totalEl = document.getElementById('git-stat-total');
    const streakEl = document.getElementById('git-stat-streak');
    const eatenEl = document.getElementById('git-stat-eaten');
    const feedEl = document.getElementById('git-recent-feed');
    const feedStatusEl = document.getElementById('git-feed-status');
    const toggleBtn = document.getElementById('snake-toggle-btn');
    const speedBtn = document.getElementById('snake-speed-btn');
    const resetBtn = document.getElementById('snake-reset-btn');

    if (!snakeCanvas || !commitCanvas) return;

    const COLS = 52;
    const ROWS = 7;
    // Exact colors from naviixraj README github-contribution-grid-snake-dark.svg
    const LEVEL_COLORS = ['#161b22', '#01311f', '#034525', '#0f6d31', '#00c647'];
    const EATEN_COLOR = '#161b22';
    const CELL_BORDER = 'rgba(255, 255, 255, 0.04)';
    const SNAKE_COLOR = '#a78bfa';
    const SNAKE_HEAD_HIGHLIGHT = '#ddd6fe';

    // Build deterministic 52-week contribution matrix
    const baseGrid = [];
    const gridDates = [];
    const gridIsoDates = [];
    const colMonths = [];
    const today = new Date();
    const totalCells = COLS * ROWS;

    function seededNoise(i) {
      const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    }

    function toLocalIsoDate(d) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    for (let c = 0; c < COLS; c++) {
      baseGrid[c] = [];
      gridDates[c] = [];
      gridIsoDates[c] = [];
      for (let r = 0; r < ROWS; r++) {
        const idx = c * ROWS + r;
        const daysAgo = totalCells - 1 - idx;
        const d = new Date(today);
        d.setDate(today.getDate() - daysAgo);
        gridDates[c][r] = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        gridIsoDates[c][r] = toLocalIsoDate(d);
        if (r === 0) {
          colMonths[c] = d.toLocaleDateString('en-US', { month: 'short' });
        }

        const n = seededNoise(idx + 17);
        const wave = Math.sin(c * 0.28) * 0.18 + (c > 36 ? 0.18 : 0);
        const val = n + wave;
        let commits = 0;
        if (val > 0.88) commits = 7 + Math.floor(n * 5);
        else if (val > 0.72) commits = 4 + Math.floor(n * 3);
        else if (val > 0.54) commits = 2 + Math.floor(n * 2);
        else if (val > 0.36) commits = 1;
        baseGrid[c][r] = commits;
      }
    }

    let grid = baseGrid.map((col) => col.slice());
    let eatenCount = 0;
    let snakeRunning = true;
    let speedMultiplier = 1;
    let targetOverride = null;

    let yearlyTotalOverride = null;
    let activeStreakOverride = null;
    let targetRepos = null;
    let targetTotal = 0;
    let targetStreak = 0;
    let activityVisited = false;
    let statsAnimatedOnce = false;
    let initialSyncSettled = false;

    let snake = [
      { c: 4, r: 3 },
      { c: 3, r: 3 },
      { c: 2, r: 3 },
      { c: 1, r: 3 },
    ];

    function commitsToLevel(n) {
      if (n <= 0) return 0;
      if (n === 1) return 1;
      if (n <= 3) return 2;
      if (n <= 6) return 3;
      return 4;
    }

    function computeGridStats() {
      let yearlyTotal = 0;
      let curStreak = 0;
      let maxStreak = 0;
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          const v = baseGrid[c][r];
          yearlyTotal += v;
          if (v > 0) {
            curStreak++;
            if (curStreak > maxStreak) maxStreak = curStreak;
          } else {
            curStreak = 0;
          }
        }
      }
      targetTotal = yearlyTotalOverride !== null ? yearlyTotalOverride : yearlyTotal;
      targetStreak = activeStreakOverride !== null ? activeStreakOverride : maxStreak;
    }

    function renderStatValues() {
      if (reposEl) reposEl.textContent = targetRepos !== null ? `${targetRepos}` : '12+';
      if (totalEl) totalEl.textContent = `${targetTotal.toLocaleString()}`;
      if (streakEl) streakEl.textContent = `${targetStreak}d`;
      if (eatenEl) eatenEl.textContent = `${eatenCount}`;
    }

    function animateStatCounter(el, toVal, suffix, useLocale, duration) {
      if (!el) return;
      const startTime = performance.now();
      function tick(now) {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(toVal * eased);
        el.textContent = `${useLocale ? current.toLocaleString() : current}${suffix}`;
        if (progress < 1) {
          window.requestAnimationFrame(tick);
        }
      }
      window.requestAnimationFrame(tick);
    }

    function maybeRunFirstVisitCountUp() {
      if (statsAnimatedOnce) {
        renderStatValues();
        return;
      }
      if (!activityVisited || !initialSyncSettled) {
        if (reposEl) reposEl.textContent = '0';
        if (totalEl) totalEl.textContent = '0';
        if (streakEl) streakEl.textContent = '0d';
        return;
      }
      statsAnimatedOnce = true;
      if (targetRepos !== null) {
        animateStatCounter(reposEl, targetRepos, '', false, 2200);
      } else if (reposEl) {
        reposEl.textContent = '12+';
      }
      animateStatCounter(totalEl, targetTotal, '', true, 2800);
      animateStatCounter(streakEl, targetStreak, 'd', false, 2200);
    }

    function updateSummaryStats() {
      computeGridStats();
      if (eatenEl) eatenEl.textContent = `${eatenCount}`;
      maybeRunFirstVisitCountUp();
    }

    let autoTarget = null;

    function pickCommitTarget(head) {
      if (targetOverride && grid[targetOverride.c]?.[targetOverride.r] > 0) {
        return targetOverride;
      }
      if (autoTarget && grid[autoTarget.c]?.[autoTarget.r] > 0) {
        return autoTarget;
      }

      const available = [];
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          if (grid[c][r] > 0) {
            available.push({ c, r, dist: Math.abs(c - head.c) + Math.abs(r - head.r) });
          }
        }
      }
      if (available.length === 0) return null;

      // 30% chance to roam to any random commit on the board; otherwise pick randomly from top 6 nearest
      if (Math.random() < 0.3) {
        autoTarget = available[Math.floor(Math.random() * available.length)];
      } else {
        available.sort((a, b) => a.dist - b.dist);
        const poolSize = Math.min(6, available.length);
        autoTarget = available[Math.floor(Math.random() * poolSize)];
      }
      return autoTarget;
    }

    function createRandomSnake() {
      const startC = 3 + Math.floor(Math.random() * (COLS - 6));
      const startR = Math.floor(Math.random() * ROWS);
      return [
        { c: startC, r: startR },
        { c: startC - 1, r: startR },
        { c: startC - 2, r: startR },
        { c: startC - 3, r: startR },
      ];
    }

    function resetSnakeGrid() {
      grid = baseGrid.map((col) => col.slice());
      eatenCount = 0;
      targetOverride = null;
      autoTarget = null;
      snake = createRandomSnake();
      if (eatenEl) eatenEl.textContent = '0';
      drawSnakeScene();
    }

    function stepSnake() {
      const head = snake[0];
      const target = pickCommitTarget(head);
      if (!target) {
        resetSnakeGrid();
        return;
      }

      const candidates = [
        { c: head.c + 1, r: head.r },
        { c: head.c - 1, r: head.r },
        { c: head.c, r: head.r + 1 },
        { c: head.c, r: head.r - 1 },
      ].filter((p) => p.c >= 0 && p.c < COLS && p.r >= 0 && p.r < ROWS);

      const safeCandidates = candidates.filter(
        (p) => !snake.some((s, idx) => idx < snake.length - 1 && s.c === p.c && s.r === p.r)
      );
      const pool = safeCandidates.length > 0 ? safeCandidates : candidates;

      // Add random tie-break & slight organic wander when not manually steered
      let next;
      if (!targetOverride && pool.length > 1 && Math.random() < 0.22) {
        next = pool[Math.floor(Math.random() * pool.length)];
      } else {
        pool.sort((a, b) => {
          const da = Math.abs(a.c - target.c) + Math.abs(a.r - target.r) + Math.random() * 0.9;
          const db = Math.abs(b.c - target.c) + Math.abs(b.r - target.r) + Math.random() * 0.9;
          return da - db;
        });
        next = pool[0] || head;
      }

      snake.unshift(next);

      if (grid[next.c][next.r] > 0) {
        grid[next.c][next.r] = -1; // eaten
        eatenCount++;
        if (eatenEl) eatenEl.textContent = `${eatenCount}`;
        // Grow slowly: +1 segment every 3 commits eaten up to 36
        if (eatenCount % 3 === 0 && snake.length < 36) {
          // keep tail to grow by 1
        } else {
          snake.pop();
        }
        if (autoTarget && next.c === autoTarget.c && next.r === autoTarget.r) {
          autoTarget = null;
        }
      } else {
        snake.pop();
      }

      if (targetOverride && next.c === targetOverride.c && next.r === targetOverride.r) {
        targetOverride = null;
      }
    }

    const sCtx = snakeCanvas.getContext('2d');
    const CELL = 14;
    const GAP = 4;
    const PAD_X = 34;
    const PAD_Y = 26;

    function drawRoundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    }

    function drawSnakeScene() {
      sCtx.clearRect(0, 0, snakeCanvas.width, snakeCanvas.height);

      // Month labels along top
      sCtx.font = '500 10.5px "JetBrains Mono", monospace';
      sCtx.fillStyle = '#8b949e';
      sCtx.textAlign = 'left';
      let lastMonth = '';
      for (let c = 0; c < COLS; c++) {
        const m = colMonths[c];
        if (m && m !== lastMonth) {
          if (c === 0 || c > 2) {
            sCtx.fillText(m, PAD_X + c * (CELL + GAP), 14);
          }
          lastMonth = m;
        }
      }

      // Day-of-week labels on left
      sCtx.textAlign = 'right';
      const dayLabels = { 1: 'Mon', 3: 'Wed', 5: 'Fri' };
      Object.entries(dayLabels).forEach(([rowIdx, label]) => {
        const y = PAD_Y + Number(rowIdx) * (CELL + GAP) + 10.5;
        sCtx.fillText(label, PAD_X - 8, y);
      });

      // Contribution grid cells
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          const val = grid[c][r];
          const x = PAD_X + c * (CELL + GAP);
          const y = PAD_Y + r * (CELL + GAP);
          const isSelected = targetOverride && targetOverride.c === c && targetOverride.r === r;

          if (isSelected) {
            sCtx.save();
            sCtx.shadowColor = 'rgba(245, 158, 11, 0.7)';
            sCtx.shadowBlur = 8;
            sCtx.fillStyle = '#f59e0b';
            drawRoundRect(sCtx, x, y, CELL, CELL, 3);
            sCtx.restore();
            sCtx.strokeStyle = '#fde68a';
            sCtx.lineWidth = 1.5;
            sCtx.stroke();
          } else {
            sCtx.fillStyle = val === -1 ? EATEN_COLOR : LEVEL_COLORS[commitsToLevel(val)];
            drawRoundRect(sCtx, x, y, CELL, CELL, 3);
            sCtx.strokeStyle = CELL_BORDER;
            sCtx.lineWidth = 1;
            sCtx.stroke();
          }
        }
      }

      // Draw purple README snake (#a78bfa) from tail to head
      for (let i = snake.length - 1; i >= 0; i--) {
        const seg = snake[i];
        const x = PAD_X + seg.c * (CELL + GAP);
        const y = PAD_Y + seg.r * (CELL + GAP);
        const ratio = 1 - i / Math.max(snake.length, 1);
        if (i === 0) {
          sCtx.save();
          sCtx.shadowColor = 'rgba(167, 139, 250, 0.55)';
          sCtx.shadowBlur = 8;
          sCtx.fillStyle = SNAKE_COLOR;
          drawRoundRect(sCtx, x - 1, y - 1, CELL + 2, CELL + 2, 4);
          sCtx.restore();
          sCtx.fillStyle = SNAKE_HEAD_HIGHLIGHT;
          drawRoundRect(sCtx, x + 4, y + 4, 6, 6, 3);
        } else {
          const inset = Math.round((1 - ratio) * 2.5);
          sCtx.save();
          sCtx.globalAlpha = 0.45 + ratio * 0.55;
          sCtx.fillStyle = SNAKE_COLOR;
          drawRoundRect(sCtx, x + inset, y + inset, CELL - inset * 2, CELL - inset * 2, 3);
          sCtx.restore();
        }
      }
    }

    // Hover & click interaction on Snake Grid
    function getGridCellFromEvent(e) {
      const rect = snakeCanvas.getBoundingClientRect();
      const scaleX = snakeCanvas.width / rect.width;
      const scaleY = snakeCanvas.height / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      const col = Math.floor((cx - PAD_X) / (CELL + GAP));
      const row = Math.floor((cy - PAD_Y) / (CELL + GAP));
      if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
        return { col, row, rect };
      }
      return null;
    }

    snakeCanvas.addEventListener('mousemove', (e) => {
      const hit = getGridCellFromEvent(e);
      if (!hit) {
        snakeCanvas.style.cursor = 'default';
        if (snakeTooltip) snakeTooltip.classList.remove('is-visible');
        return;
      }
      snakeCanvas.style.cursor = grid[hit.col][hit.row] > 0 ? 'pointer' : 'default';
      if (!snakeTooltip) return;
      const commits = baseGrid[hit.col][hit.row];
      const status = grid[hit.col][hit.row] === -1 ? ' (eaten)' : '';
      snakeTooltip.textContent = `${commits} commit${commits === 1 ? '' : 's'} · ${gridDates[hit.col][hit.row]}${status}`;
      snakeTooltip.style.left = `${e.clientX - hit.rect.left}px`;
      snakeTooltip.style.top = `${e.clientY - hit.rect.top}px`;
      snakeTooltip.classList.add('is-visible');
    });

    snakeCanvas.addEventListener('mouseleave', () => {
      snakeCanvas.style.cursor = 'default';
      if (snakeTooltip) snakeTooltip.classList.remove('is-visible');
    });

    snakeCanvas.addEventListener('click', (e) => {
      const hit = getGridCellFromEvent(e);
      if (!hit || grid[hit.col][hit.row] <= 0) return;
      targetOverride = { c: hit.col, r: hit.row };
      drawSnakeScene();
    });

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        snakeRunning = !snakeRunning;
        toggleBtn.textContent = snakeRunning ? 'Pause' : 'Play';
        toggleBtn.classList.toggle('is-active', snakeRunning);
      });
    }

    if (speedBtn) {
      speedBtn.addEventListener('click', () => {
        speedMultiplier = speedMultiplier === 1 ? 2 : 1;
        speedBtn.textContent = `${speedMultiplier}×`;
        speedBtn.classList.toggle('is-active', speedMultiplier === 2);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', resetSnakeGrid);
    }

    let lastStep = 0;
    function snakeLoop(ts) {
      window.requestAnimationFrame(snakeLoop);
      if (!snakeRunning) return;
      const interval = speedMultiplier === 2 ? 70 : 135;
      if (ts - lastStep >= interval) {
        lastStep = ts;
        stepSnake();
        drawSnakeScene();
      }
    }

    // 30-Day Commit Velocity Spline Chart
    const cCtx = commitCanvas.getContext('2d');
    const graphSummaryEl = document.getElementById('git-graph-summary');
    let dailyData = [];
    let thirtyDayTotal = 0;
    let thirtyDayPeak = 0;
    let thirtyDayAvg = '0.0';

    function rebuildDailyData() {
      const now = new Date();
      dailyData = [];
      for (let i = 29; i >= 0; i--) {
        const cellIdx = totalCells - 1 - i;
        const c = Math.floor(cellIdx / ROWS);
        const r = cellIdx % ROWS;
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        dailyData.push({
          label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          shortDay: d.getDate() === 1 ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : `${d.getDate()}`,
          count: baseGrid[c][r],
        });
      }

      thirtyDayTotal = dailyData.reduce((acc, d) => acc + d.count, 0);
      thirtyDayPeak = Math.max(0, ...dailyData.map((d) => d.count));
      thirtyDayAvg = (thirtyDayTotal / Math.max(dailyData.length, 1)).toFixed(1);
      if (graphSummaryEl) {
        graphSummaryEl.textContent = `${thirtyDayTotal} commits · avg ${thirtyDayAvg}/day · Peak ${thirtyDayPeak}`;
      }
    }

    rebuildDailyData();

    let hoveredDayIdx = -1;

    function drawCommitGraph() {
      const w = commitCanvas.width;
      const h = commitCanvas.height;
      const padL = 36;
      const padR = 20;
      const padT = 30;
      const padB = 32;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxVal = Math.max(6, Math.ceil(thirtyDayPeak / 3) * 3);

      cCtx.clearRect(0, 0, w, h);

      // Horizontal dashed gridlines + Y-axis labels (0, mid, max)
      cCtx.font = '500 10.5px "JetBrains Mono", monospace';
      cCtx.textAlign = 'right';
      cCtx.textBaseline = 'middle';
      for (let g = 0; g <= 3; g++) {
        const gy = padT + (plotH * g) / 3;
        const val = Math.round(maxVal - (maxVal * g) / 3);
        cCtx.strokeStyle = g === 3 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.08)';
        cCtx.lineWidth = 1;
        cCtx.setLineDash(g === 3 ? [] : [3, 4]);
        cCtx.beginPath();
        cCtx.moveTo(padL, gy);
        cCtx.lineTo(w - padR, gy);
        cCtx.stroke();
        cCtx.setLineDash([]);

        cCtx.fillStyle = '#a8a29e';
        cCtx.fillText(`${val}`, padL - 8, gy);
      }

      const pts = dailyData.map((d, i) => ({
        x: padL + (plotW * i) / (dailyData.length - 1),
        y: padT + plotH - (d.count / maxVal) * plotH,
      }));

      // Vertical day guides & X-axis date labels
      cCtx.textAlign = 'center';
      cCtx.textBaseline = 'top';
      pts.forEach((p, idx) => {
        const isEdge = idx === 0 || idx === pts.length - 1;
        const isTick = idx % 6 === 0 || dailyData[idx].shortDay.includes(' ');
        if (isEdge || isTick) {
          cCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          cCtx.lineWidth = 1;
          cCtx.beginPath();
          cCtx.moveTo(p.x, padT);
          cCtx.lineTo(p.x, padT + plotH);
          cCtx.stroke();

          cCtx.fillStyle = isEdge ? '#f5f2ef' : '#a8a29e';
          const text = isEdge ? dailyData[idx].label : dailyData[idx].shortDay;
          cCtx.fillText(text, p.x, padT + plotH + 10);
        }
      });

      // Area gradient
      const areaGrad = cCtx.createLinearGradient(0, padT, 0, padT + plotH);
      areaGrad.addColorStop(0, 'rgba(232, 197, 158, 0.34)');
      areaGrad.addColorStop(1, 'rgba(232, 197, 158, 0.02)');

      cCtx.beginPath();
      cCtx.moveTo(pts[0].x, padT + plotH);
      pts.forEach((p, idx) => {
        if (idx === 0) {
          cCtx.lineTo(p.x, p.y);
        } else {
          const prev = pts[idx - 1];
          const cx = (prev.x + p.x) / 2;
          cCtx.bezierCurveTo(cx, prev.y, cx, p.y, p.x, p.y);
        }
      });
      cCtx.lineTo(pts[pts.length - 1].x, padT + plotH);
      cCtx.closePath();
      cCtx.fillStyle = areaGrad;
      cCtx.fill();

      // Spline stroke
      cCtx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) cCtx.moveTo(p.x, p.y);
        else {
          const prev = pts[idx - 1];
          const cx = (prev.x + p.x) / 2;
          cCtx.bezierCurveTo(cx, prev.y, cx, p.y, p.x, p.y);
        }
      });
      cCtx.strokeStyle = '#e8c59e';
      cCtx.lineWidth = 2.4;
      cCtx.stroke();

      // Data point dots
      let peakIdx = 0;
      dailyData.forEach((d, idx) => {
        if (d.count > dailyData[peakIdx].count) peakIdx = idx;
      });

      pts.forEach((p, idx) => {
        const isPeak = idx === peakIdx;
        cCtx.fillStyle = isPeak ? '#e8c59e' : '#14100e';
        cCtx.beginPath();
        cCtx.arc(p.x, p.y, isPeak ? 4 : 2.6, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.strokeStyle = '#e8c59e';
        cCtx.lineWidth = 1.5;
        cCtx.stroke();
      });

      // Peak callout pill
      const peakPt = pts[peakIdx];
      if (peakPt) {
        const peakText = `Peak: ${dailyData[peakIdx].count}`;
        cCtx.font = '600 10px "JetBrains Mono", monospace';
        const pillW = cCtx.measureText(peakText).width + 14;
        const pillH = 18;
        const pillX = Math.max(padL, Math.min(w - padR - pillW, peakPt.x - pillW / 2));
        const pillY = Math.max(4, peakPt.y - 24);

        cCtx.fillStyle = '#e8c59e';
        drawRoundRect(cCtx, pillX, pillY, pillW, pillH, 9);
        cCtx.fillStyle = '#0b0807';
        cCtx.textAlign = 'center';
        cCtx.textBaseline = 'middle';
        cCtx.fillText(peakText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
      }

      // Hover crosshair + active dot
      if (hoveredDayIdx >= 0 && pts[hoveredDayIdx]) {
        const hp = pts[hoveredDayIdx];
        cCtx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        cCtx.setLineDash([3, 3]);
        cCtx.beginPath();
        cCtx.moveTo(hp.x, padT);
        cCtx.lineTo(hp.x, padT + plotH);
        cCtx.stroke();
        cCtx.setLineDash([]);

        cCtx.fillStyle = '#e8c59e';
        cCtx.beginPath();
        cCtx.arc(hp.x, hp.y, 4.8, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.strokeStyle = '#0b0807';
        cCtx.lineWidth = 2;
        cCtx.stroke();
      }
    }

    commitCanvas.addEventListener('mousemove', (e) => {
      const rect = commitCanvas.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const idx = Math.round(nx * (dailyData.length - 1));
      hoveredDayIdx = idx;
      drawCommitGraph();

      if (commitTooltip && dailyData[idx]) {
        const item = dailyData[idx];
        commitTooltip.textContent = `${item.count} commit${item.count === 1 ? '' : 's'} · ${item.label}`;
        commitTooltip.style.left = `${e.clientX - rect.left}px`;
        commitTooltip.style.top = `${e.clientY - rect.top}px`;
        commitTooltip.classList.add('is-visible');
      }
    });

    commitCanvas.addEventListener('mouseleave', () => {
      hoveredDayIdx = -1;
      drawCommitGraph();
      if (commitTooltip) commitTooltip.classList.remove('is-visible');
    });

    function renderCommitFeed(items, statusText) {
      if (feedStatusEl) feedStatusEl.textContent = statusText;
      if (!feedEl) return;
      feedEl.innerHTML = items
        .slice(0, 4)
        .map(
          (item) => `
          <li class="git-feed-item">
            <span class="git-feed-repo">${item.repo}</span>
            <span class="git-feed-msg">${item.msg}</span>
            <span class="git-feed-time">${item.time}</span>
          </li>`
        )
        .join('');
    }

    const fallbackFeed = [
      { repo: 'naviixraj/navi-port', msg: 'feat: add 3D ID card with portrait and real details', time: 'Today' },
      { repo: 'naviixraj/navi-port', msg: 'style: update studio workspace & presenter lighting', time: 'Yesterday' },
      { repo: 'naviixraj/ai-api-engine', msg: 'perf: optimize WebSocket streaming latency', time: '3d ago' },
      { repo: 'naviixraj/ds-notebooks', msg: 'docs: add neural pipeline experiments', time: '5d ago' },
    ];

    updateSummaryStats();
    drawSnakeScene();
    drawCommitGraph();
    window.requestAnimationFrame(snakeLoop);

    let lastSyncAt = 0;

    function computeActiveStreak(contributions) {
      if (!Array.isArray(contributions) || contributions.length === 0) return 0;
      let streak = 0;
      // Start from today, or yesterday if today has 0 commits so far
      let idx = contributions.length - 1;
      if (contributions[idx]?.count === 0 && idx > 0) {
        idx--;
      }
      while (idx >= 0 && contributions[idx]?.count > 0) {
        streak++;
        idx--;
      }
      return streak;
    }

    function formatFeedEvents(events) {
      const items = [];
      for (const ev of events) {
        const repo = ev.repo?.name || 'naviixraj/repo';
        const time = new Date(ev.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (ev.type === 'PushEvent') {
          const commitCount = ev.payload?.commits?.length || ev.payload?.size || 1;
          const branch = (ev.payload?.ref || 'refs/heads/main').replace('refs/heads/', '');
          const msg = ev.payload?.commits?.[0]?.message
            ? ev.payload.commits[0].message.split('\n')[0]
            : `Pushed ${commitCount} commit${commitCount === 1 ? '' : 's'} to ${branch}`;
          items.push({ repo, msg, time });
        } else if (ev.type === 'CreateEvent') {
          items.push({
            repo,
            msg: `Created ${ev.payload?.ref_type || 'branch'}${ev.payload?.ref ? ` ${ev.payload.ref}` : ''}`,
            time,
          });
        } else if (ev.type === 'PullRequestEvent') {
          items.push({
            repo,
            msg: `${ev.payload?.action || 'Updated'} PR #${ev.payload?.number || ''}`.trim(),
            time,
          });
        }
        if (items.length >= 4) break;
      }
      return items;
    }

    async function syncGitHubActivity() {
      const nowMs = Date.now();
      lastSyncAt = nowMs;

      const [userRes, contribRes, eventsRes] = await Promise.allSettled([
        fetch('https://api.github.com/users/naviixraj', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
        fetch('https://github-contributions-api.jogruber.de/v4/naviixraj?y=last', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
        fetch('https://api.github.com/users/naviixraj/events/public?per_page=30', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      ]);

      const user = userRes.status === 'fulfilled' ? userRes.value : null;
      const contrib = contribRes.status === 'fulfilled' ? contribRes.value : null;
      const events = eventsRes.status === 'fulfilled' ? eventsRes.value : null;

      if (user && typeof user.public_repos === 'number') {
        targetRepos = user.public_repos;
      }

      // Build map of live PushEvent counts by local YYYY-MM-DD for instant updates
      const eventCommitsByDate = {};
      if (Array.isArray(events)) {
        for (const ev of events) {
          if (ev.type === 'PushEvent' && ev.created_at) {
            const iso = toLocalIsoDate(new Date(ev.created_at));
            const count = ev.payload?.commits?.length || ev.payload?.size || 1;
            eventCommitsByDate[iso] = (eventCommitsByDate[iso] || 0) + count;
          }
        }
      }

      // Hydrate 52x7 grid & yearly stats from GitHub contributions calendar
      if (contrib && Array.isArray(contrib.contributions) && contrib.contributions.length > 0) {
        const contribByDate = new Map();
        contrib.contributions.forEach((entry) => {
          contribByDate.set(entry.date, entry.count);
        });

        let extraTodayCommits = 0;
        const todayIso = toLocalIsoDate(new Date());
        const calToday = contribByDate.get(todayIso) || 0;
        const evtToday = eventCommitsByDate[todayIso] || 0;
        if (evtToday > calToday) {
          extraTodayCommits = evtToday - calToday;
        }

        // Align last 364 days onto the 52x7 snake grid and preserve any eaten cells
        for (let c = 0; c < COLS; c++) {
          for (let r = 0; r < ROWS; r++) {
            const iso = gridIsoDates[c][r];
            const calVal = contribByDate.get(iso) ?? 0;
            const evtVal = eventCommitsByDate[iso] ?? 0;
            const merged = Math.max(calVal, evtVal);
            baseGrid[c][r] = merged;
            if (grid[c][r] !== -1) {
              grid[c][r] = merged;
            }
          }
        }

        const baseYearTotal = typeof contrib.total?.lastYear === 'number'
          ? contrib.total.lastYear
          : contrib.contributions.reduce((s, e) => s + (e.count || 0), 0);
        yearlyTotalOverride = baseYearTotal + extraTodayCommits;

        // If today has live events, ensure streak includes today
        const mergedList = contrib.contributions.map((e) => ({
          date: e.date,
          count: Math.max(e.count || 0, eventCommitsByDate[e.date] || 0),
        }));
        activeStreakOverride = computeActiveStreak(mergedList);

        rebuildDailyData();
        drawSnakeScene();
        drawCommitGraph();
      }

      initialSyncSettled = true;
      updateSummaryStats();

      const syncTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      if (Array.isArray(events) && events.length > 0) {
        const items = formatFeedEvents(events);
        if (items.length > 0) {
          renderCommitFeed(items, `Live @naviixraj · Synced ${syncTime}`);
          return;
        }
      }
      renderCommitFeed(fallbackFeed, 'Recent repository highlights');
    }

    syncGitHubActivity();

    // Animate Repositories, Yearly Contributions, and Active Streak from 0 on first visit only
    const activitySection = document.getElementById('activity');
    if (activitySection && 'IntersectionObserver' in window) {
      const statsObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            activityVisited = true;
            maybeRunFirstVisitCountUp();
            statsObserver.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      statsObserver.observe(activitySection);
    } else {
      activityVisited = true;
      maybeRunFirstVisitCountUp();
    }

    // Auto-sync every 60s and when returning to the browser tab
    window.setInterval(syncGitHubActivity, 60000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSyncAt > 15000) {
        syncGitHubActivity();
      }
    });
  })();

  // PROJECTS ACCORDION: Expand clicked box in-place and close previously opened one
  (function initProjectsAccordion() {
    const accordion = document.getElementById('projects-accordion');
    if (!accordion) return;
    const panels = Array.from(accordion.querySelectorAll('.project-panel'));
    if (!panels.length) return;

    function activatePanel(target) {
      if (target.classList.contains('is-open')) return;
      panels.forEach((panel) => {
        const isTarget = panel === target;
        panel.classList.toggle('is-open', isTarget);
        panel.setAttribute('aria-expanded', isTarget ? 'true' : 'false');
      });
    }

    panels.forEach((panel) => {
      panel.addEventListener('mouseenter', () => {
        activatePanel(panel);
      });

      panel.addEventListener('focus', () => {
        activatePanel(panel);
      });

      panel.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        activatePanel(panel);
      });

      panel.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activatePanel(panel);
        }
      });
    });
  })();

  // CLASSIC SIDE-MARGIN SCROLL MOTION (Active from Page 2 #identity onwards)
  (function initClassicSideMotion() {
    const container = document.getElementById('classic-side-ornaments');
    const identitySection = document.getElementById('identity');
    const orbLeft = document.getElementById('side-orb-left');
    const orbRight = document.getElementById('side-orb-right');
    const nodeLeft = document.getElementById('side-node-left');
    const nodeRight = document.getElementById('side-node-right');
    const bgGrid = document.getElementById('bg-architect-grid');
    const glowLeft = document.getElementById('bg-glow-left');
    const glowRight = document.getElementById('bg-glow-right');
    const bgVideo = document.getElementById('bgSpaceVideo');

    let bgVideoDuration = 30;
    let bgSmoothTime = 0;
    let lastSeekDispatch = 0;

    if (bgVideo) {
      bgVideo.pause();
      bgVideo.addEventListener('loadedmetadata', () => {
        if (bgVideo.duration && Number.isFinite(bgVideo.duration)) {
          bgVideoDuration = bgVideo.duration;
        }
        bgVideo.pause();
      });
    }

    if (!container || !identitySection) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let currentProgress = 0;
    let targetProgress = 0;
    let rafActive = false;

    function computeScrollTargets() {
      const triggerY = Math.max(120, identitySection.offsetTop - window.innerHeight * 0.45);
      const maxScroll = Math.max(triggerY + 1, document.documentElement.scrollHeight - window.innerHeight);
      const y = window.scrollY;

      if (y >= triggerY) {
        container.classList.add('is-active');
      } else {
        container.classList.remove('is-active');
      }

      targetProgress = Math.max(0, Math.min(1, (y - triggerY) / (maxScroll - triggerY)));
      if (!rafActive) {
        rafActive = true;
        window.requestAnimationFrame(render);
      }
    }

    function render() {
      currentProgress += (targetProgress - currentProgress) * 0.12;

      const railTravel = Math.max(160, window.innerHeight - 200);
      const yLeft = 24 + currentProgress * railTravel;
      const yRight = 24 + (1 - currentProgress) * railTravel;

      if (nodeLeft) {
        nodeLeft.style.transform = `translate3d(0, ${yLeft.toFixed(1)}px, 0) rotate(45deg)`;
      }
      if (nodeRight) {
        nodeRight.style.transform = `translate3d(0, ${yRight.toFixed(1)}px, 0) rotate(45deg)`;
      }

      const rotDeg = currentProgress * 110;
      const driftY = (currentProgress - 0.5) * 90;
      if (orbLeft) {
        orbLeft.style.transform = `translate3d(0, ${driftY.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(2)}deg)`;
      }
      if (orbRight) {
        orbRight.style.transform = `translate3d(0, ${(-driftY).toFixed(1)}px, 0) rotate(${(-rotDeg * 1.15).toFixed(2)}deg)`;
      }

      if (bgGrid) {
        bgGrid.style.transform = `translate3d(0, ${(-currentProgress * 72).toFixed(1)}px, 0)`;
      }
      if (glowLeft) {
        glowLeft.style.transform = `translate3d(${(currentProgress * 45).toFixed(1)}px, ${(currentProgress * 120).toFixed(1)}px, 0)`;
      }
      if (glowRight) {
        glowRight.style.transform = `translate3d(${(-currentProgress * 45).toFixed(1)}px, ${(-currentProgress * 120).toFixed(1)}px, 0)`;
      }

      // Sync 30s background video forward & backward with scroll speed
      if (bgVideo && bgVideo.readyState >= 1) {
        const targetVideoTime = currentProgress * bgVideoDuration;
        bgSmoothTime += (targetVideoTime - bgSmoothTime) * 0.25;
        const nowMs = performance.now();
        if ((!bgVideo.seeking || nowMs - lastSeekDispatch > 140) && Math.abs(bgVideo.currentTime - bgSmoothTime) > 0.02) {
          bgVideo.currentTime = Math.max(0, Math.min(bgVideoDuration, bgSmoothTime));
          lastSeekDispatch = nowMs;
        }
      }

      if (Math.abs(targetProgress - currentProgress) > 0.0005) {
        window.requestAnimationFrame(render);
      } else {
        rafActive = false;
      }
    }

    window.addEventListener('scroll', computeScrollTargets, { passive: true });
    window.addEventListener('resize', computeScrollTargets, { passive: true });
    computeScrollTargets();
  })();

  // UNIVERSE SCROLL ZOOM: Scales 75vw -> full screen while scrubbing video / 3D starfield warp
  (function initUniverseScrollZoom() {
    const track = document.getElementById('track');
    const frame = document.getElementById('universeFrame');
    const video = document.getElementById('spaceVideo');
    const heroText = document.getElementById('heroText');
    const starCanvas = document.getElementById('universeStarfield');

    if (!track || !frame || !heroText) return;

    let hasVideo = false;
    if (video) {
      video.addEventListener('loadeddata', () => {
        if (video.duration && video.readyState >= 2) {
          hasVideo = true;
          video.classList.add('is-ready');
        }
      });
    }

    // 3D Starfield Warp Canvas (renders when universe-flight.mp4 is absent/loading)
    const ctx = starCanvas ? starCanvas.getContext('2d') : null;
    const stars = [];
    const STAR_COUNT = 260;
    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push({
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: Math.random(),
        hue: Math.random() < 0.25 ? 235 : 35,
      });
    }

    function drawStarfield(progress) {
      if (!ctx || !starCanvas || hasVideo) return;
      const w = starCanvas.width;
      const h = starCanvas.height;
      const cx = w / 2;
      const cy = h / 2;

      ctx.fillStyle = '#03040b';
      ctx.fillRect(0, 0, w, h);

      // Deep space nebula glow
      const neb = ctx.createRadialGradient(cx, cy, 20, cx, cy, w * 0.58);
      neb.addColorStop(0, `rgba(88, 101, 242, ${(0.18 + progress * 0.14).toFixed(2)})`);
      neb.addColorStop(0.45, 'rgba(30, 38, 88, 0.14)');
      neb.addColorStop(1, 'rgba(3, 4, 11, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, w, h);

      const warp = progress * 3.4;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        let z = (s.z - warp) % 1;
        if (z <= 0.01) z += 1;

        const px = cx + (s.x / z) * (w * 0.36);
        const py = cy + (s.y / z) * (h * 0.36);
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue;

        const prevZ = Math.min(1, z + 0.03 + progress * 0.06);
        const tx = cx + (s.x / prevZ) * (w * 0.36);
        const ty = cy + (s.y / prevZ) * (h * 0.36);

        const alpha = Math.min(1, (1 - z) * 1.15);
        const size = Math.max(0.8, (1 - z) * 2.4);

        ctx.strokeStyle = s.hue === 235
          ? `rgba(165, 180, 252, ${alpha.toFixed(2)})`
          : `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    }

    function onUniverseScroll() {
      const rect = track.getBoundingClientRect();
      const scrollableDistance = Math.max(1, track.offsetHeight - window.innerHeight);
      const progress = Math.min(Math.max(-rect.top / scrollableDistance, 0), 1);

      // 1. Scale from 1x to 1.35x (fills 100vw/100vh seamlessly)
      const scale = 1 + progress * 0.35;
      const radius = Math.max(24 - progress * 48, 0);
      frame.style.transform = `scale(${scale.toFixed(4)})`;
      frame.style.borderRadius = `${radius.toFixed(1)}px`;

      // 2. Fade out title as user zooms in
      heroText.style.opacity = `${Math.max(1 - progress * 2.5, 0).toFixed(3)}`;

      // 3. Scrub video playback (or starfield warp fallback) to match scroll position
      if (hasVideo && video && video.duration) {
        const nextTime = progress * video.duration;
        if (!video.seeking && Math.abs(video.currentTime - nextTime) > 0.02) {
          video.currentTime = nextTime;
        }
      } else {
        drawStarfield(progress);
      }
    }

    window.addEventListener('scroll', onUniverseScroll, { passive: true });
    window.addEventListener('resize', onUniverseScroll, { passive: true });
    onUniverseScroll();
  })();

  // Start on load
  runCinematicIntro();
})();
