(() => {
  const SOURCE_CHARS = ['N', 'A', 'V', 'E', 'E', 'N', 'R', 'A', 'J'];
  const TARGET_CHARS = ['P', 'O', 'R', 'T', 'F', 'O', 'L', 'I', 'O'];
  const WORD_GAP_INDEX = 6; // Space before "RAJ"

  const MULTILANG_NAMES = [
    { lang: 'TAMIL', html: '<span style="font-family:\'Kavivanar\',cursive">ந<span class="ml-red">வீன்</span> ராஜ்</span>' },
    { lang: 'HINDI', html: '<span style="font-family:\'Modak\',cursive;font-weight:400">न<span class="ml-red">वीन</span> राज</span>' },
    { lang: 'JAPANESE', html: '<span style="font-family:\'Yusei Magic\',sans-serif">ナ<span class="ml-red">ヴィーン</span>・ラジ</span>' },
    { lang: 'KOREAN', html: '<span style="font-family:\'Black Han Sans\',sans-serif;font-weight:400">나<span class="ml-red">빈</span> 라즈</span>' },
    { lang: 'ARABIC', html: '<span style="font-family:\'Lemonada\',cursive">نا<span class="ml-red">فين</span> راج</span>' },
  ];

  const loaderEl = document.getElementById('loader');
  const bgCanvas = document.getElementById('loader-bg-canvas');
  const sparksEl = document.getElementById('loader-sparks');
  const shadowEl = document.querySelector('.loader-shadow');
  const wordEl = document.getElementById('loader-word');
  const multilangEl = document.getElementById('loader-multilang');
  const roleEl = document.getElementById('loader-role');
  const skipBtn = document.getElementById('skip-loader');
  const replayBtn = document.getElementById('replay-intro');
  const appEl = document.getElementById('app');
  const copyEmailBtn = document.getElementById('copy-email');

  let activeTimers = [];
  let bgRafId = null;
  let particles = [];
  let orbs = [];
  let bgPhase = 0;
  let pointerX = 0;
  let pointerY = 0;

  window.addEventListener('mousemove', (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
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

    // Soft glass bokeh orbs
    orbs = Array.from({ length: 10 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 32 + Math.random() * 68,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.12 + Math.random() * 0.28),
      depth: 0.4 + Math.random() * 0.8,
      isRose: i % 2 === 0,
      alpha: 0.14 + Math.random() * 0.14,
    }));

    // Crisp rising micro-pills & tilted light flecks
    particles = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 8 + Math.random() * 16,
      vy: -(0.55 + Math.random() * 0.95),
      depth: 0.5 + Math.random(),
      isRed: i % 4 === 0,
      alpha: 0.1 + Math.random() * 0.16,
      twinkle: Math.random() * Math.PI * 2,
    }));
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
      bgPhase += 0.015;

      // 1. Soft sweeping diagonal light beams
      for (let b = 0; b < 2; b++) {
        const offset = Math.sin(bgPhase * 0.5 + b * 2.1) * (w * 0.12);
        const bx = w * (0.28 + b * 0.42) + offset + pointerX * 14;
        const grad = ctx.createLinearGradient(bx - 120, 0, bx + 180, h);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
        grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.07)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.beginPath();
        ctx.moveTo(bx - 110, 0);
        ctx.lineTo(bx + 70, 0);
        ctx.lineTo(bx + 260, h);
        ctx.lineTo(bx + 80, h);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // 2. Soft drifting glass bokeh orbs
      for (const orb of orbs) {
        orb.x += orb.vx;
        orb.y += orb.vy;
        if (orb.y < -orb.r * 2) orb.y = h + orb.r * 2;
        if (orb.x < -orb.r * 2) orb.x = w + orb.r * 2;
        if (orb.x > w + orb.r * 2) orb.x = -orb.r * 2;

        const ox = orb.x + pointerX * 18 * orb.depth;
        const oy = orb.y + pointerY * 14 * orb.depth;
        const rg = ctx.createRadialGradient(ox - orb.r * 0.25, oy - orb.r * 0.25, 2, ox, oy, orb.r);
        if (orb.isRose) {
          rg.addColorStop(0, `rgba(255, 255, 255, ${orb.alpha + 0.15})`);
          rg.addColorStop(0.7, `rgba(220, 38, 38, ${orb.alpha * 0.28})`);
          rg.addColorStop(1, 'rgba(220, 38, 38, 0)');
        } else {
          rg.addColorStop(0, `rgba(255, 255, 255, ${orb.alpha + 0.12})`);
          rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }

        ctx.beginPath();
        ctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
        ctx.fillStyle = rg;
        ctx.fill();
      }

      // 3. Rising micro-pill light streaks
      for (const p of particles) {
        p.y += p.vy;
        p.twinkle += 0.04;
        if (p.y < -30) p.y = h + 30;

        const px = p.x + pointerX * 12 * p.depth;
        const py = p.y + pointerY * 10 * p.depth;
        const a = p.alpha * (0.6 + 0.4 * Math.sin(p.twinkle));

        ctx.beginPath();
        ctx.strokeStyle = p.isRed ? `rgba(220, 38, 38, ${a})` : `rgba(9, 9, 11, ${a * 0.8})`;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + p.len);
        ctx.stroke();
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
    wordEl.classList.remove('is-complete');

    return SOURCE_CHARS.map((char, idx) => {
      const slot = document.createElement('span');
      slot.className = 'letter-slot is-hidden-slot';
      if (idx === WORD_GAP_INDEX) {
        slot.classList.add('word-gap');
      }
      if (idx >= 3 && idx <= 5) {
        slot.classList.add('is-red');
      }
      // Alternate cartoon tilt angle for falling letters
      slot.style.setProperty('--tilt', idx % 2 === 0 ? '-12deg' : '11deg');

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
    loaderEl.classList.add('is-exiting');
    appEl.classList.add('is-visible');
    document.body.classList.remove('is-loading');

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

    // Reset sparks, shadow, multilang overlay, and role subtitle
    sparksEl.className = 'loader-sparks';
    shadowEl.classList.remove('is-wide');
    wordEl.classList.remove('is-dimmed', 'is-entering');
    multilangEl.className = 'loader-multilang';
    multilangEl.innerHTML = '';
    roleEl.classList.remove('is-visible');
    void sparksEl.offsetWidth; // Force reflow for replay

    const slots = buildSlots();
    const leader = slots[0].slot;
    leader.style.transform = 'translateX(4.25ch)';

    // BEAT 1 (0.0s): "N" pops in and looks around (comedic double-take)
    schedule(() => {
      leader.classList.remove('is-hidden-slot');
      leader.classList.add('leader-enter');
    }, 120);

    // BEAT 2: Sparks burst, "N" boings upright & glides left
    schedule(() => {
      sparksEl.classList.add('is-bursting');
      leader.classList.add('leader-snap');
      leader.style.transform = 'translateX(0)';
      shadowEl.classList.add('is-wide');
    }, 980);

    // Letters A-V-E-E-N R-A fall from top
    const dropStart = 1120;
    const dropStagger = 70;

    for (let i = 1; i < slots.length - 1; i++) {
      schedule(() => {
        const { slot } = slots[i];
        slot.classList.remove('is-hidden-slot');
        slot.classList.add('drop-enter');
      }, dropStart + (i - 1) * dropStagger);
    }

    // BEAT 3: Clumsy "J" drops LATE and lands crooked, then fixes itself!
    const clumsyAt = dropStart + (slots.length - 2) * dropStagger + 340;
    const lastSlot = slots[slots.length - 1].slot;

    schedule(() => {
      lastSlot.classList.remove('is-hidden-slot');
      lastSlot.classList.add('drop-clumsy');
    }, clumsyAt);

    schedule(() => {
      lastSlot.classList.add('clumsy-fix');
    }, clumsyAt + 660);

    // BEAT 4: Smooth upward roll through languages (Tamil -> Hindi -> Japanese -> Korean -> Arabic)
    const langStart = clumsyAt + 980;
    const langStep = 250;

    schedule(() => {
      wordEl.classList.add('is-dimmed');
      multilangEl.classList.add('is-active');
    }, langStart);

    MULTILANG_NAMES.forEach((item, idx) => {
      schedule(() => {
        if (idx === 0) {
          // #loader-word itself rolls out, so only roll in Tamil here (zero font/width jump)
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
      // Arabic rolls out while #loader-word itself rolls smoothly back in
      multilangEl.innerHTML = `
        <div class="cube-stage">
          <div class="cube-face cube-out">${lastLangHtml}</div>
        </div>
      `;
      wordEl.classList.remove('is-dimmed');
      wordEl.classList.add('is-entering');
    }, langEnd);

    schedule(() => {
      multilangEl.classList.remove('is-active');
      wordEl.classList.remove('is-entering');
    }, langEnd + 280);

    // BEAT 5: Close gap & popcorn leap-and-slam morph into "PORTFOLIO"
    const morphStart = langEnd + 360;
    const morphStagger = 95;

    schedule(() => {
      slots[WORD_GAP_INDEX].slot.classList.add('gap-closed');
    }, morphStart - 130);

    slots.forEach(({ slot, inner }, idx) => {
      schedule(() => {
        slot.classList.add('is-morphing');

        schedule(() => {
          inner.textContent = TARGET_CHARS[idx];
          slot.classList.toggle('is-red', idx >= 3 && idx <= 5);
          slot.classList.add('is-morphed');
        }, 240);
      }, morphStart + idx * morphStagger);
    });

    // Cheeky extra hop on the last "O" + Shimmer, Ripple & "Full-Stack Developer"
    const completeAt = morphStart + slots.length * morphStagger + 260;
    schedule(() => {
      lastSlot.classList.add('cheeky-hop');
    }, completeAt - 100);

    schedule(() => {
      wordEl.classList.add('is-complete');
      roleEl.classList.add('is-visible');
    }, completeAt + 180);

    // Reveal main portfolio
    schedule(() => {
      finishLoader();
    }, completeAt + 1150);
  }

  // Event listeners
  skipBtn.addEventListener('click', finishLoader);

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
