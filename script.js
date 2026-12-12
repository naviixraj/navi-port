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

  // Hanging 3D ID Card + Seamless SVG Cubic-Bezier Rope: Real X, Y, Z shake & spring physics
  const heroIdStage = document.getElementById('hero-id-stage');
  const idPendulum = document.getElementById('id-pendulum');
  const idRopeSvg = document.getElementById('id-rope-svg');
  const idRopePaths = [
    document.getElementById('id-rope-shadow'),
    document.getElementById('id-rope-border'),
    document.getElementById('id-rope-body'),
    document.getElementById('id-rope-weave'),
    document.getElementById('id-rope-stitch-l'),
    document.getElementById('id-rope-stitch-r'),
  ].filter(Boolean);
  const idRopeEnd = document.getElementById('id-rope-end');
  const idCardHitarea = document.getElementById('id-card-hitarea');
  const idCard3d = document.getElementById('id-card-3d');
  const idHoloSeal = document.querySelector('.id-holo-seal');
  const idWallShadow = document.getElementById('id-wall-shadow');
  const idClasp = document.getElementById('id-clasp');
  const heroSection = document.getElementById('identity');

  if (idPendulum && idCardHitarea && idCard3d) {
    let isCardFocused = false;
    let isDragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastPtrX = null;
    let lastPtrY = null;
    let targetMouseX = 0; // -1..1
    let targetMouseY = 0; // -1..1

    // Spring state for X, Y, Z axes + lagged curve control points
    const state = {
      rx: 0, vrx: 0,
      ry: 0, vry: 0,
      rz: 0, vrz: 0,
      r2x: 0, vr2x: 0,
      r2z: 0, vr2z: 0,
      r3x: 0, vr3x: 0,
      r3z: 0, vr3z: 0,
      tx: 0, vtx: 0,
      ty: 0, vty: 0,
      tz: 0, vtz: 0,
      flip: 0, vflip: 0,
    };

    let t = 0;

    function injectShakeImpulse(vx, vy, strength = 1) {
      const clampVx = Math.max(-20, Math.min(20, vx));
      const clampVy = Math.max(-20, Math.min(20, vy));
      state.vrz += clampVx * 0.065 * strength;
      state.vr2z += clampVx * 0.095 * strength;
      state.vr3z += clampVx * 0.13 * strength;
      state.vrx += -clampVy * 0.055 * strength;
      state.vr2x += -clampVy * 0.08 * strength;
      state.vr3x += -clampVy * 0.11 * strength;
      state.vry += clampVx * 0.09 * strength;
      state.vtx += clampVx * 0.055 * strength;
      state.vty += clampVy * 0.03 * strength;
      state.vtz += (Math.abs(clampVx) + Math.abs(clampVy)) * 0.025 * strength;
    }

    if (heroSection) {
      heroSection.addEventListener('mousemove', (e) => {
        const rect = heroSection.getBoundingClientRect();
        targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      });

      heroSection.addEventListener('mouseleave', () => {
        targetMouseX = 0;
        targetMouseY = 0;
        lastPtrX = null;
        lastPtrY = null;
      });
    }

    // Moving/whipping cursor over the rope or unfocused card shakes both gently
    if (heroIdStage) {
      heroIdStage.addEventListener('mousemove', (e) => {
        if (lastPtrX !== null && lastPtrY !== null && !isDragging && !isCardFocused) {
          const vx = e.clientX - lastPtrX;
          const vy = e.clientY - lastPtrY;
          const speed = Math.hypot(vx, vy);
          if (speed > 3) {
            const onRope = Boolean(e.target.closest('.id-rope-svg, .id-clasp'));
            injectShakeImpulse(vx, vy, onRope ? 0.9 : 0.35);
          }
        }
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
      });

      heroIdStage.addEventListener('mouseleave', () => {
        lastPtrX = null;
        lastPtrY = null;
      });
    }

    // Grab & drag the rope or card to shake manually
    const grabTargets = [idRopeSvg, idCardHitarea].filter(Boolean);
    grabTargets.forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragOffsetX = 0;
        dragOffsetY = 0;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
      });
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const vx = lastPtrX !== null ? e.clientX - lastPtrX : 0;
      const vy = lastPtrY !== null ? e.clientY - lastPtrY : 0;
      dragOffsetX = Math.max(-65, Math.min(65, e.clientX - dragStartX));
      dragOffsetY = Math.max(-35, Math.min(45, e.clientY - dragStartY));
      injectShakeImpulse(vx, vy, 0.95);
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    });

    window.addEventListener('pointerup', () => {
      if (!isDragging) return;
      isDragging = false;
      dragOffsetX = 0;
      dragOffsetY = 0;
    });

    let leaveTimer = null;

    idCardHitarea.addEventListener('mouseenter', () => {
      if (leaveTimer) {
        window.clearTimeout(leaveTimer);
        leaveTimer = null;
      }
      isCardFocused = true;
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
        isCardFocused = false;
        targetMouseX = 0;
        targetMouseY = 0;
        idCard3d.style.removeProperty('--glare-x');
        idCard3d.style.removeProperty('--glare-y');
        leaveTimer = null;
      }, 75);
    });

    function stepSpring(pos, vel, target, stiffness, damping) {
      const force = (target - pos) * stiffness;
      const nextVel = (vel + force) * damping;
      const nextPos = pos + nextVel;
      return [nextPos, nextVel];
    }

    function animateIdCard() {
      t += 0.018;

      // Minimal, realistic pendulum micro-sway when hanging
      const idleZ = Math.sin(t) * 0.45;
      const idleY = Math.cos(t * 0.7) * 0.55;
      const idleX = Math.sin(t * 1.3) * 0.35;
      const idleTx = Math.sin(t) * 0.6;
      const idleTy = Math.sin(t * 1.4) * 0.4;
      const idleTz = Math.sin(t * 0.85) * 1.0;

      const dragRz = isDragging ? dragOffsetX * 0.16 : 0;
      const dragRx = isDragging ? -dragOffsetY * 0.12 : 0;

      // While focused, hold card steady (0 extra tilt/drift) and turn cleanly once to 180deg
      const targetRx = (isCardFocused ? 0 : idleX - targetMouseY * 1.0) + dragRx;
      const targetRy = isCardFocused ? 0 : idleY + targetMouseX * 1.2;
      const targetRz = (isCardFocused ? 0 : idleZ + targetMouseX * 0.4) + dragRz;
      const targetTx = (isCardFocused ? 0 : idleTx + targetMouseX * 0.8) + dragOffsetX * 0.25;
      const targetTy = (isCardFocused ? 0 : idleTy + targetMouseY * 0.5) + dragOffsetY * 0.2;
      const targetTz = isCardFocused ? 0 : (isDragging ? 6 : idleTz);
      const targetFlip = isCardFocused ? 180 : 0;

      [state.rx, state.vrx] = stepSpring(state.rx, state.vrx, targetRx, 0.08, 0.86);
      [state.ry, state.vry] = stepSpring(state.ry, state.vry, targetRy, 0.08, 0.86);
      [state.rz, state.vrz] = stepSpring(state.rz, state.vrz, targetRz, 0.07, 0.87);
      [state.r2x, state.vr2x] = stepSpring(state.r2x, state.vr2x, state.rx, 0.065, 0.86);
      [state.r2z, state.vr2z] = stepSpring(state.r2z, state.vr2z, state.rz, 0.065, 0.87);
      [state.r3x, state.vr3x] = stepSpring(state.r3x, state.vr3x, state.r2x, 0.055, 0.86);
      [state.r3z, state.vr3z] = stepSpring(state.r3z, state.vr3z, state.r2z, 0.055, 0.87);

      [state.tx, state.vtx] = stepSpring(state.tx, state.vtx, targetTx, 0.075, 0.86);
      [state.ty, state.vty] = stepSpring(state.ty, state.vty, targetTy, 0.075, 0.86);
      [state.tz, state.vtz] = stepSpring(state.tz, state.vtz, targetTz, 0.08, 0.86);
      [state.flip, state.vflip] = stepSpring(state.flip, state.vflip, targetFlip, 0.085, 0.88);

      // Entire rope + clasp + card rig moves in X, Y, Z in one shared 3D plane
      idPendulum.style.transform =
        `translate3d(0px, 0px, ${state.tz.toFixed(2)}px) ` +
        `rotateX(${(state.rx * 0.5).toFixed(2)}deg) ` +
        `rotateZ(${(state.rz * 0.55).toFixed(2)}deg)`;

      // Update shortened single dense SVG cubic-bezier rope curve across X and Y
      const cx1 = 90 + state.rz * 1.1;
      const cx2 = 90 + state.r2z * 1.9;
      const endX = Math.max(62, Math.min(118, 90 + state.r3z * 2.5 + state.tx * 0.75));
      const endY = Math.max(78, Math.min(92, 84 + state.ty * 0.75));
      const d = `M 90 0 C ${cx1.toFixed(2)} 28, ${cx2.toFixed(2)} 56, ${endX.toFixed(2)} ${endY.toFixed(2)}`;

      idRopePaths.forEach((p) => p.setAttribute('d', d));

      if (idRopeSvg) {
        idRopeSvg.style.transform = '';
      }

      // Lock clasp + card directly to the rope's bottom endpoint (endX, endY) and hinge X/Z as one unit
      if (idRopeEnd) {
        idRopeEnd.style.transform =
          `translate3d(${(endX - 90).toFixed(2)}px, ${(endY - 84).toFixed(2)}px, 0px) ` +
          `rotateX(${(state.rx * 0.45).toFixed(2)}deg) ` +
          `rotateZ(${((state.r3z - state.rz) * 0.5).toFixed(2)}deg)`;
      }

      // Clasp stays permanently centered over the card eyelet
      if (idClasp) {
        idClasp.style.transform = '';
      }

      // Dynamic wall cast shadow shifts opposite to X/Y tilt and expands with +Z lift
      if (idWallShadow) {
        const shX = 12 - state.ry * 0.7 + (endX - 90) * 0.75;
        const shY = 18 + state.rx * 0.7;
        const shScale = 1 + state.tz * 0.003;
        idWallShadow.style.transform = `translate3d(${shX.toFixed(2)}px, ${shY.toFixed(2)}px, -40px) scale(${shScale.toFixed(3)})`;
      }

      // Live 4D (X/Y/Z + Time) specular light reflection & holographic shimmer
      if (!isCardFocused) {
        const glareX = 50 - state.ry * 2.4 + Math.sin(t * 0.9) * 8;
        const glareY = 30 + state.rx * 2.2 + Math.cos(t * 0.7) * 6;
        idCard3d.style.setProperty('--glare-x', `${glareX.toFixed(1)}%`);
        idCard3d.style.setProperty('--glare-y', `${glareY.toFixed(1)}%`);
      }
      if (idHoloSeal) {
        idHoloSeal.style.filter = `hue-rotate(${(t * 28 + state.ry * 8 + state.rz * 6).toFixed(1)}deg)`;
      }

      // Card rotates strictly around its vertical Y axis through the eyelet so the connection never shifts
      idCard3d.style.transform = `rotateY(${(state.flip + state.ry).toFixed(2)}deg)`;

      window.requestAnimationFrame(animateIdCard);
    }

    window.requestAnimationFrame(animateIdCard);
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

  // Start on load
  runCinematicIntro();
})();
