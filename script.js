(() => {
  const SOURCE_CHARS = ['N', 'A', 'V', 'E', 'E', 'N', 'R', 'A', 'J'];
  const TARGET_CHARS = ['P', 'O', 'R', 'T', 'F', 'O', 'L', 'I', 'O'];
  const WORD_GAP_INDEX = 6; // Space before "RAJ"

  const loaderEl = document.getElementById('loader');
  const sparksEl = document.getElementById('loader-sparks');
  const shadowEl = document.querySelector('.loader-shadow');
  const wordEl = document.getElementById('loader-word');
  const roleEl = document.getElementById('loader-role');
  const skipBtn = document.getElementById('skip-loader');
  const replayBtn = document.getElementById('replay-intro');
  const appEl = document.getElementById('app');
  const copyEmailBtn = document.getElementById('copy-email');

  let activeTimers = [];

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
    }, 900);
  }

  function runCinematicIntro() {
    clearAllTimers();

    // Reset overlay & app visibility
    document.body.classList.add('is-loading');
    appEl.classList.remove('is-visible');
    loaderEl.classList.remove('is-hidden', 'is-exiting');

    // Reset sparks, shadow, and role subtitle
    sparksEl.className = 'loader-sparks';
    shadowEl.classList.remove('is-wide');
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
    }, 1300);

    // Letters A-V-E-E-N R-A fall from top
    const dropStart = 1480;
    const dropStagger = 95;

    for (let i = 1; i < slots.length - 1; i++) {
      schedule(() => {
        const { slot } = slots[i];
        slot.classList.remove('is-hidden-slot');
        slot.classList.add('drop-enter');
      }, dropStart + (i - 1) * dropStagger);
    }

    // BEAT 3: Clumsy "J" drops LATE and lands crooked, then fixes itself!
    const clumsyAt = dropStart + (slots.length - 2) * dropStagger + 460;
    const lastSlot = slots[slots.length - 1].slot;

    schedule(() => {
      lastSlot.classList.remove('is-hidden-slot');
      lastSlot.classList.add('drop-clumsy');
    }, clumsyAt);

    schedule(() => {
      lastSlot.classList.add('clumsy-fix');
    }, clumsyAt + 880);

    // BEAT 4: Close gap & popcorn leap-and-slam morph into "PORTFOLIO"
    const morphStart = clumsyAt + 1620;
    const morphStagger = 135;

    schedule(() => {
      slots[WORD_GAP_INDEX].slot.classList.add('gap-closed');
    }, morphStart - 180);

    slots.forEach(({ slot, inner }, idx) => {
      schedule(() => {
        slot.classList.add('is-morphing');

        schedule(() => {
          inner.textContent = TARGET_CHARS[idx];
          slot.classList.add('is-morphed');
        }, 330);
      }, morphStart + idx * morphStagger);
    });

    // Cheeky extra hop on the last "O" + Shimmer & "Full-Stack Developer"
    const completeAt = morphStart + slots.length * morphStagger + 340;
    schedule(() => {
      lastSlot.classList.add('cheeky-hop');
    }, completeAt - 140);

    schedule(() => {
      wordEl.classList.add('is-complete');
      roleEl.classList.add('is-visible');
    }, completeAt + 240);

    // Reveal main portfolio
    schedule(() => {
      finishLoader();
    }, completeAt + 1500);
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
