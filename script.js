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
  let wavePhase = 0;

  function initBgCanvas() {
    if (!bgCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCanvas.width = w * dpr;
    bgCanvas.height = h * dpr;
    const ctx = bgCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const shapes = ['diamond', 'dash', 'spark'];
    particles = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.35 + Math.random() * 0.75),
      size: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.02,
      type: shapes[i % shapes.length],
      isRed: i % 3 === 0,
      alpha: 0.1 + Math.random() * 0.16,
      twinkle: Math.random() * Math.PI * 2,
    }));
    wavePhase = 0;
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
      wavePhase += 0.018;

      // 1. Flowing silk wave ribbons across the canvas
      const ribbons = [
        { yFrac: 0.34, amp: 28, freq: 0.0042, speed: 1, color: 'rgba(220, 38, 38, 0.075)', lw: 1.4 },
        { yFrac: 0.52, amp: 36, freq: 0.0034, speed: -0.8, color: 'rgba(9, 9, 11, 0.055)', lw: 1.2 },
        { yFrac: 0.68, amp: 24, freq: 0.0048, speed: 1.25, color: 'rgba(220, 38, 38, 0.06)', lw: 1.1 },
      ];

      for (const r of ribbons) {
        ctx.beginPath();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lw;
        const baseY = h * r.yFrac;
        for (let x = 0; x <= w; x += 18) {
          const y = baseY + Math.sin(x * r.freq + wavePhase * r.speed) * r.amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // 2. Upward-drifting crimson & ink-black geometric sparkles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(wavePhase + i) * 0.18;
        p.y += p.vy;
        p.rot += p.vRot;
        p.twinkle += 0.04;

        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;

        const a = p.alpha * (0.65 + 0.35 * Math.sin(p.twinkle));
        const col = p.isRed ? `rgba(220, 38, 38, ${a})` : `rgba(9, 9, 11, ${a})`;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 1.4;

        if (p.type === 'diamond') {
          const s = p.size * 0.75;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.7, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.7, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.type === 'dash') {
          ctx.beginPath();
          ctx.moveTo(-p.size, 0);
          ctx.lineTo(p.size, 0);
          ctx.stroke();
        } else {
          const s = p.size * 0.8;
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.lineTo(s, 0);
          ctx.moveTo(0, -s);
          ctx.lineTo(0, s);
          ctx.stroke();
        }
        ctx.restore();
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
