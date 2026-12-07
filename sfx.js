// ─────────────────────────────────────────────────────────
//  RETRO PIXEL UI SOUND EFFECTS (Web Audio API)
// ─────────────────────────────────────────────────────────
(() => {
    let ctx = null;

    function getCtx() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return ctx;
    }

    // Czysty, krótki klik (bez beepera) dla przycisków bazowych, kategorii i menu
    function playClick() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;

        const bufLen = Math.floor(ac.sampleRate * 0.014);
        const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 7);
        }
        const noise = ac.createBufferSource();
        noise.buffer = buf;

        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1900;
        filter.Q.value = 1.1;

        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.28, now);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ac.destination);
        noise.start(now);
    }

    // Soczysty mechaniczny klik dla przycisku Play
    function playJuicyClick() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;

        const bufLen = Math.floor(ac.sampleRate * 0.02);
        const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 6);
        }
        const noise = ac.createBufferSource();
        noise.buffer = buf;
        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2400;
        filter.Q.value = 1.2;
        const nGain = ac.createGain();
        nGain.gain.setValueAtTime(0.35, now);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ac.destination);
        noise.start(now);

        const osc = ac.createOscillator();
        const oGain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.035);
        oGain.gain.setValueAtTime(0.18, now);
        oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(oGain);
        oGain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.045);
    }

    // Głębokie "thump" dla zakładek Artysta / Gatunek
    function playThump() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(155, now);
        osc.frequency.exponentialRampToValueAtTime(46, now + 0.085);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    // 8-bitowe "tutututu" w stylu Mario dla Szukaj i graj / Zatwierdź album
    function playMarioStart() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5];
        const step = 0.068;

        notes.forEach((freq, i) => {
            const t = now + i * step;
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, t);
            const dur = i === notes.length - 1 ? 0.11 : 0.055;
            gain.gain.setValueAtTime(0.065, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(t);
            osc.stop(t + dur + 0.005);
        });
    }

    // Dźwignia okładek
    function playLever(turningOn) {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        if (turningOn) {
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.setValueAtTime(580, now + 0.025);
        } else {
            osc.frequency.setValueAtTime(500, now);
            osc.frequency.setValueAtTime(240, now + 0.025);
        }
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.065);
    }

    // Zgadnij – wznoszący dwutonowy triangle (kwinta)
    function playGuess() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(660, now + 0.028);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.07);
    }

    // Nie wiem – opadający dwutonowy triangle
    function playSkip() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.setValueAtTime(210, now + 0.032);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.08);
    }

    // Czysty, sprężysty klik przełącznika mechanicznego (switch featów)
    function playHeavySwitchClick(turningOn) {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;

        // Krótki, czysty "snap" (wysoki szybki opad)
        const snap = ac.createOscillator();
        const sGain = ac.createGain();
        snap.type = 'sine';
        snap.frequency.setValueAtTime(turningOn ? 1150 : 780, now);
        snap.frequency.exponentialRampToValueAtTime(turningOn ? 340 : 230, now + 0.018);
        sGain.gain.setValueAtTime(0.18, now);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
        snap.connect(sGain);
        sGain.connect(ac.destination);
        snap.start(now);
        snap.stop(now + 0.025);

        // Drugie mini-kliknięcie zatrzasku po 14ms
        const latch = ac.createOscillator();
        const lGain = ac.createGain();
        latch.type = 'triangle';
        const t2 = now + 0.014;
        latch.frequency.setValueAtTime(turningOn ? 1600 : 1050, t2);
        latch.frequency.exponentialRampToValueAtTime(turningOn ? 700 : 420, t2 + 0.012);
        lGain.gain.setValueAtTime(0.09, t2);
        lGain.gain.exponentialRampToValueAtTime(0.001, t2 + 0.016);
        latch.connect(lGain);
        lGain.connect(ac.destination);
        latch.start(t2);
        latch.stop(t2 + 0.02);
    }

    // Dźwięki trybów popularności (w stylu dźwigni: Normik najwyższy, Zwykły średni, Nisza najniższy)
    function playPopularityMode(mode) {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';

        if (mode === 'normik') {
            osc.frequency.setValueAtTime(620, now);
            osc.frequency.setValueAtTime(880, now + 0.026);
            gain.gain.setValueAtTime(0.095, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(now);
            osc.stop(now + 0.072);
        } else if (mode === 'nisza') {
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.setValueAtTime(130, now + 0.032);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(now);
            osc.stop(now + 0.09);
        } else {
            // zwykly
            osc.frequency.setValueAtTime(380, now);
            osc.frequency.setValueAtTime(480, now + 0.028);
            gain.gain.setValueAtTime(0.095, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(now);
            osc.stop(now + 0.075);
        }
    }

    document.addEventListener('change', (e) => {
        if (e.target && e.target.id === 'allowFeatsToggle') {
            playHeavySwitchClick(e.target.checked);
        }
    });

    document.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('button');
        if (!btn || btn.disabled) return;
        if (btn.classList.contains('popularity-opt')) {
            playPopularityMode(btn.dataset.pop);
            return;
        }
        if (btn.id === 'playBtn') {
            playJuicyClick();
            return;
        }
        if (btn.id === 'submitGuessBtn') {
            playGuess();
            return;
        }
        if (btn.id === 'nextRoundBtn') {
            playSkip();
            return;
        }
        if (btn.classList.contains('itunes-tab')) {
            playThump();
            return;
        }
        if (btn.id === 'itunesLoadBtn' || btn.id === 'loadPlaylistBtn') {
            if (btn.classList.contains('btn-blocked')) {
                playSkip();
                return;
            }
            playMarioStart();
            return;
        }
        if (btn.id === 'coverLever' || btn.id === 'coverLeverMobile') {
            const willBeOn = !btn.classList.contains('active');
            playLever(willBeOn);
            return;
        }
        playClick();
    });
})();
