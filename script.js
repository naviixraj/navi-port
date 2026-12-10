(() => {
  const SOURCE_CHARS = ['N', 'A', 'V', 'E', 'E', 'N', 'R', 'A', 'J'];
  const TARGET_CHARS = ['P', 'O', 'R', 'T', 'F', 'O', 'L', 'I', 'O'];
  const WORD_GAP_INDEX = 6; // Space before "RAJ"

  const MULTILANG_NAMES = [
    { lang: 'TAMIL', html: '<span style="font-family:\'Noto Sans Tamil\',sans-serif;font-weight:600">ந<span class="ml-red">வீன்</span> ராஜ்</span>' },
    { lang: 'HINDI', html: '<span style="font-family:\'Noto Sans Devanagari\',sans-serif;font-weight:600">न<span class="ml-red">वीन</span> राज</span>' },
    { lang: 'JAPANESE', html: '<span style="font-family:\'Noto Sans JP\',sans-serif;font-weight:600">ナ<span class="ml-red">ヴィーン</span>・ラジ</span>' },
    { lang: 'KOREAN', html: '<span style="font-family:\'Noto Sans KR\',sans-serif;font-weight:600">나<span class="ml-red">빈</span> 라즈</span>' },
    { lang: 'ARABIC', html: '<span style="font-family:\'Noto Sans Arabic\',sans-serif;font-weight:600">نا<span class="ml-red">فين</span> راج</span>' },
  ];

  const loaderEl = document.getElementById('loader');
  const bgCanvas = document.getElementById('loader-bg-canvas');
  const appBgCanvas = document.getElementById('app-bg-canvas');
  const shadowEl = document.querySelector('.loader-shadow');
  const wordEl = document.getElementById('loader-word');
  const multilangEl = document.getElementById('loader-multilang');
  const roleEl = document.getElementById('loader-role');
  const replayBtn = document.getElementById('replay-intro');
  const appEl = document.getElementById('app');
  const copyEmailBtn = document.getElementById('copy-email');

  let activeTimers = [];
  let pointerX = -9999;
  let pointerY = -9999;
  let smoothX = -9999;
  let smoothY = -9999;

  window.addEventListener('mousemove', (e) => {
    if (smoothX < -5000) {
      smoothX = e.clientX;
      smoothY = e.clientY;
    }
    pointerX = e.clientX;
    pointerY = e.clientY;
  });

  function createDotMatrixEffect(canvas) {
    let rafId = null;
    let phase = 0;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function start() {
      stop();
      resize();
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      function frame() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);
        phase += 0.032;

        // Smooth cursor trail
        if (pointerX > -5000) {
          smoothX += (pointerX - smoothX) * 0.16;
          smoothY += (pointerY - smoothY) * 0.16;
        }

        const spacing = 30;
        const cols = Math.ceil(w / spacing) + 1;
        const rows = Math.ceil(h / spacing) + 1;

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
            const waveA = Math.sin(x * 0.012 + y * 0.012 - phase);
            const waveB = Math.cos(x * 0.008 - y * 0.01 + phase * 0.7);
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

        rafId = window.requestAnimationFrame(frame);
      }

      rafId = window.requestAnimationFrame(frame);
    }

    return { start, stop, resize };
  }

  const loaderBgEffect = createDotMatrixEffect(bgCanvas);
  const appBgEffect = createDotMatrixEffect(appBgCanvas);

  window.addEventListener('resize', () => {
    loaderBgEffect.resize();
    appBgEffect.resize();
  });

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
    appBgEffect.start();
    loaderEl.classList.add('is-exiting');
    appEl.classList.add('is-visible');
    document.body.classList.remove('is-loading');

    schedule(() => {
      loaderEl.classList.add('is-hidden');
      loaderBgEffect.stop();
    }, 1200);
  }

  function runCinematicIntro() {
    clearAllTimers();
    appBgEffect.stop();
    loaderBgEffect.start();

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
    const leader = slots[0].slot;
    leader.style.transform = 'translateX(3.35ch)';

    // BEAT 1 (0.0s): "N" enters cleanly from above at center
    schedule(() => {
      leader.classList.remove('is-hidden-slot');
      leader.classList.add('leader-enter');
    }, 100);

    // BEAT 2: "N" glides smoothly left as remaining letters cascade in
    schedule(() => {
      leader.style.transform = 'translateX(0)';
      shadowEl.classList.add('is-wide');
    }, 520);

    // Letters A-V-E-E-N R-A-J cascade cleanly from above
    const dropStart = 580;
    const dropStagger = 42;

    for (let i = 1; i < slots.length; i++) {
      schedule(() => {
        const { slot } = slots[i];
        slot.classList.remove('is-hidden-slot');
        slot.classList.add('drop-enter');
      }, dropStart + (i - 1) * dropStagger);
    }

    // Single fast shine across the full English name "NAVEEN RAJ"
    const assembledAt = dropStart + (slots.length - 1) * dropStagger + 420;
    schedule(() => {
      wordEl.classList.add('is-name-shine');
    }, assembledAt);

    // BEAT 3: Smooth upward roll through languages (Tamil -> Hindi -> Japanese -> Korean -> Arabic)
    const langStart = assembledAt + 740;
    const langStep = 310;

    schedule(() => {
      wordEl.classList.remove('is-name-shine');
      wordEl.classList.add('is-rolling-out');
      multilangEl.classList.add('is-active');
    }, langStart);

    MULTILANG_NAMES.forEach((item, idx) => {
      schedule(() => {
        if (idx === 0) {
          // #loader-word itself runs cubeRollOut, so only roll in Tamil here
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

    const langEnd = langStart + MULTILANG_NAMES.length * langStep;
    schedule(() => {
      const lastLangHtml = MULTILANG_NAMES[MULTILANG_NAMES.length - 1].html;
      // Arabic runs cubeRollOut while #loader-word itself runs cubeRollIn
      multilangEl.innerHTML = `
        <div class="cube-stage">
          <div class="cube-face cube-out">${lastLangHtml}</div>
        </div>
      `;
      wordEl.classList.remove('is-rolling-out');
      wordEl.classList.add('is-rolling-in');
    }, langEnd);

    schedule(() => {
      multilangEl.classList.remove('is-active');
      wordEl.classList.remove('is-rolling-in');
    }, langEnd + 380);

    // BEAT 4: Close gap & sleek 3D vertical flip morph into "PORTFOLIO"
    const morphStart = langEnd + 420;
    const morphStagger = 75;

    schedule(() => {
      slots[WORD_GAP_INDEX].slot.classList.add('gap-closed');
    }, morphStart - 100);

    slots.forEach(({ slot, inner }, idx) => {
      schedule(() => {
        slot.classList.add('is-morphing');

        schedule(() => {
          inner.textContent = TARGET_CHARS[idx];
          slot.classList.toggle('is-red', idx >= 3 && idx <= 5);
          slot.classList.add('is-morphed');
        }, 210);
      }, morphStart + idx * morphStagger);
    });

    // Shimmer & "Full-Stack Developer" editorial reveal
    const completeAt = morphStart + slots.length * morphStagger + 320;

    schedule(() => {
      wordEl.classList.add('is-complete');
      roleEl.classList.add('is-visible');
    }, completeAt);

    // Reveal main portfolio
    schedule(() => {
      finishLoader();
    }, completeAt + 1050);
  }

  // Event listeners
  replayBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    runCinematicIntro();
  });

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

  // Start on load
  runCinematicIntro();
})();
