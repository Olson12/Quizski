// ─────────────────────────────────────────────────────────
//  LIVE PROGRESS BAR ANIMATION (wspólne dla obu trybów)
// ─────────────────────────────────────────────────────────
window.ProgressAnim = (() => {
    let rafId = null;
    const getEl = () => document.getElementById('timeProgressLive');

    function stop() {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        const el = getEl();
        if (el) el.style.width = '0%';
    }

    function start(durationSec, targetPct) {
        stop();
        const el = getEl();
        if (!el) return;
        const durationMs = durationSec * 1000;
        const startTime = performance.now();

        function tick(now) {
            const elapsed = now - startTime;
            const ratio = Math.min(1, elapsed / durationMs);
            el.style.width = (ratio * targetPct) + '%';
            if (ratio < 1) {
                rafId = requestAnimationFrame(tick);
            } else {
                rafId = null;
            }
        }
        rafId = requestAnimationFrame(tick);
    }

    return { start, stop };
})();

// ─────────────────────────────────────────────────────────
//  TRYB NORMALNY – Deezer edition
// ─────────────────────────────────────────────────────────

const ItunesMode = (() => { //xd teraz patrze tutaj jest itunes mode i to jest legacy bo na początku ten tryb działał z api itunes ale wiadomo jak to apple dla zwykłego chłopaka z bloków to sie nie da
                            //deezer gurom

    // ── Cookies & pamięć kategorii Custom ─────────────────
    function getCookie(name) {
        const prefix = name + '=';
        const parts = document.cookie ? document.cookie.split('; ') : [];
        for (const p of parts) {
            if (p.startsWith(prefix)) return decodeURIComponent(p.slice(prefix.length));
        }
        return null;
    }

    function setCookie(name, value, days) {
        const maxAge = days * 24 * 60 * 60;
        document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`;
    }

    function deleteCookie(name) {
        document.cookie = `${name}=; max-age=0; path=/; SameSite=Lax`;
    }

    let customRemember = (() => {
        const c = getCookie('qsk_custom_remember');
        if (c !== null) return c === '1';
        try { return localStorage.getItem('qsk_custom_remember') === '1'; } catch { return false; }
    })();

    function loadSavedCustomArtists() {
        if (!customRemember) {
            deleteCookie('qsk_custom_artists');
            try { localStorage.removeItem('qsk_custom_artists'); } catch {}
            return [];
        }
        try {
            const raw = getCookie('qsk_custom_artists') || localStorage.getItem('qsk_custom_artists');
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.filter(a => typeof a === 'string' && a.trim()) : [];
        } catch {
            return [];
        }
    }

    function saveCustomArtists(list) {
        if (customRemember) {
            setCookie('qsk_custom_remember', '1', 30);
            setCookie('qsk_custom_artists', JSON.stringify(list), 30);
            try {
                localStorage.setItem('qsk_custom_remember', '1');
                localStorage.setItem('qsk_custom_artists', JSON.stringify(list));
            } catch {}
        } else {
            deleteCookie('qsk_custom_remember');
            deleteCookie('qsk_custom_artists');
            try {
                localStorage.removeItem('qsk_custom_remember');
                localStorage.removeItem('qsk_custom_artists');
            } catch {}
        }
    }

    const GENRE_POOLS = {
        'Top Polska': {
            editable: true,
            artists: [
                'Mata', 'Young Leosia', 'Tymek', 'Otsochodzi', 'Quebonafide',
                'Ralph Kaminski', 'Sanah', 'Dawid Podsiadło', 'Bedoes',
                'SB Maffija', 'Białas', 'Taco Hemingway', 'Paluch', 'Kubi Producent'
            ]
        },
        'Polska Viral': {
            editable: true,
            artists: [
                'Mata', 'Young Leosia', 'Otsochodzi', 'Tymek', 'Kacperczyk',
                'Bedoes', 'Beteo', 'Oskar Cymerman', 'Sobel', 'Kwiat Jabłoni',
                'Daria Zawiałow', 'Smolasty', 'SB Maffija', 'Kuba Skowroński', 'Młody Dzban'
            ]
        },
        'Polski Hip-Hop': {
            editable: true,
            artists: [
                'Taco Hemingway', 'Quebonafide', 'Paluch', 'Białas', 'Hemp Gru',
                'Kędzierski', 'PRO8L3M', 'Ten Typ Mes', 'Sokół', 'Peja',
                'Kukon', 'Łona', 'Miuosh', 'O.S.T.R.', 'Bonus RPK'
            ]
        },
        'Polski Trap': {
            editable: true,
            artists: [
                'Mata', 'Bedoes', 'SB Maffija', 'Tymek', 'Otsochodzi',
                'Young Leosia', 'Kubi Producent', 'Beteo', 'ReTo', 'Kacperczyk',
                'Żabson', 'Pezet', 'Wac Toja', 'Zbuku', 'Tomasz Szubrycht'
            ]
        },
        'Global Hits': {
            editable: true,
            artists: [
                'Taylor Swift', 'Drake', 'Bad Bunny', 'The Weeknd', 'Olivia Rodrigo',
                'Doja Cat', 'Post Malone', 'Billie Eilish', 'Harry Styles', 'SZA',
                'Morgan Wallen', 'Dua Lipa', 'Ariana Grande', 'Ed Sheeran', 'Justin Bieber'
            ]
        },
        'Rap US': {
            editable: true,
            artists: [
                'Drake', 'Kendrick Lamar', 'J. Cole', 'Travis Scott', 'Lil Baby',
                'Future', 'Gunna', 'Lil Durk', 'Rod Wave', 'NBA YoungBoy',
                '21 Savage', 'Lil Uzi Vert', 'Playboi Carti', 'Polo G', 'Jack Harlow'
            ]
        },
        'Drill': {
            editable: true,
            artists: [
                'Pop Smoke', 'Kay Flock', 'Fivio Foreign', 'Sheff G', 'Sleepy Hallow',
                'Central Cee', 'Headie One', 'ArrDee', 'Dave', 'Unknown T',
                'Lil Durk', 'King Von', 'Polo G', 'Calboy', 'Stunna Gambino'
            ]
        },
        'Latino': {
            editable: true,
            artists: [
                'Bad Bunny', 'J Balvin', 'Ozuna', 'Anuel AA', 'Maluma',
                'Daddy Yankee', 'Reggaeton', 'Farruko', 'Myke Towers', 'Jhay Cortez',
                'Rauw Alejandro', 'Lunay', 'Sech', 'Zion', 'Nicky Jam'
            ]
        },
        'Pop 2000s': {
            editable: true,
            artists: [
                'Britney Spears', 'Christina Aguilera', 'Destiny\'s Child', 'Beyoncé', 'Nelly',
                'Eminem', 'Linkin Park', 'OutKast', 'Jay-Z', 'Usher',
                'Alicia Keys', 'Jennifer Lopez', '*NSYNC', 'Backstreet Boys', 'R. Kelly'
            ]
        },
        'Rock Classics': {
            editable: true,
            artists: [
                'Nirvana', 'Pearl Jam', 'Soundgarden', 'Red Hot Chili Peppers', 'Foo Fighters',
                'Green Day', 'The Smashing Pumpkins', 'Alice in Chains', 'Stone Temple Pilots', 'Bush',
                'Metallica', 'Guns N\' Roses', 'AC/DC', 'Led Zeppelin', 'Black Sabbath'
            ]
        },
        'K-Pop': {
            editable: true,
            artists: [
                'BTS', 'BLACKPINK', 'Stray Kids', 'TWICE', 'EXO',
                'NCT 127', 'aespa', 'IVE', 'NewJeans', 'LE SSERAFIM',
                'Red Velvet', 'Seventeen', 'ITZY', 'GOT7', 'MONSTA X'
            ]
        },
        'R&B': {
            editable: true,
            artists: [
                'SZA', 'Frank Ocean', 'H.E.R.', 'Daniel Caesar', 'Jhené Aiko',
                'Summer Walker', 'Giveon', 'Brent Faiyaz', 'Lucky Daye', 'Ella Mai',
                'Khalid', 'Kehlani', 'Jorja Smith', 'Bryson Tiller', 'PJ Morton'
            ]
        },
        'Binnie': {
            editable: false,
            artists: [
                'J. Cole', 'Drake', 'Kanye West', 'Maroon 5'
            ]
        },
        'Trap Klasyki': {
            editable: true,
            artists: [
                'Gucci Mane', 'Young Jeezy', 'T.I.', 'Waka Flocka Flame', 'Rae Sremmurd',
                'Migos', 'Young Thug', '2 Chainz', 'Meek Mill', 'Rick Ross',
                'Future', 'Fetty Wap', 'Trinidad James', 'Yo Gotti', 'August Alsina'
            ]
        },
        'Custom': {
            editable: true,
            isCustom: true,
            artists: loadSavedCustomArtists()
        },
    };

    // ── Stan ──────────────────────────────────────────────
    let active = false;
    let tracks = [];
    let currentIndex = 0;
    let currentRound = 0;
    let isArtistGuessed = false;
    let isTitleGuessed = false;
    let isTransitioning = false;
    let audioEl = null;
    let pauseTimer = null;
    let searchMode = 'artist';
    let selectedGenreKey = null;
    let popularityMode = 'zwykly'; // 'normik' | 'zwykly' | 'nisza'
    let sessionResults = [];
    let currentGameLabel = '';
    const selectedArtistsByGenre = {};
    let openPopoverKey = null;

    const playDurations = [1, 2, 3, 5, 10];
    const timeProgressPercents = [10, 20, 30, 50, 100];

    // ── DOM ───────────────────────────────────────────────
    const appWrapper          = document.getElementById('app-wrapper');
    const itunesSetupUI       = document.getElementById('itunesSetupUI');
    const gameUI              = document.getElementById('gameUI');
    const itunesArtistQuery   = document.getElementById('itunesArtistQuery');
    const itunesCount         = document.getElementById('itunesCount');
    const itunesLoadBtn       = document.getElementById('itunesLoadBtn');
    const loadErrorBubble     = document.getElementById('loadErrorBubble');
    const customEditBtn       = document.getElementById('customEditBtn');
    const customModal         = document.getElementById('customModal');
    const customModalClose    = document.getElementById('customModalClose');
    const customArtistInput   = document.getElementById('customArtistInput');
    const customAddBtn        = document.getElementById('customAddBtn');
    const customStatus        = document.getElementById('customStatus');
    const customArtistList    = document.getElementById('customArtistList');
    const customCountLabel    = document.getElementById('customCountLabel');
    const customDoneBtn       = document.getElementById('customDoneBtn');
    const customRememberToggle = document.getElementById('customRememberToggle');
    const popularityWrap      = document.getElementById('popularityWrap');
    const popularityBtn       = document.getElementById('popularityBtn');
    const popularityLabel     = document.getElementById('popularityLabel');
    const popularityMenu      = document.getElementById('popularityMenu');
    const allowFeatsToggle    = document.getElementById('allowFeatsToggle');
    const secretText          = document.getElementById('secretText');
    const coverLever          = document.getElementById('coverLever');
    const coverLeverMobile    = document.getElementById('coverLeverMobile');
    const hideLengthEyeBtn    = document.getElementById('hideLengthEyeBtn');
    const coverCanvas         = document.getElementById('coverCanvas');
    const coverFallback       = document.getElementById('coverFallback');
    const guessInput          = document.getElementById('guessInput');
    const submitGuessBtn      = document.getElementById('submitGuessBtn');
    const playBtn             = document.getElementById('playBtn');
    const nextRoundBtn        = document.getElementById('nextRoundBtn');
    const timeDisplay         = document.getElementById('timeDisplay');
    const timeDisplayMobile   = document.getElementById('timeDisplayMobile');
    const timeProgressFill    = document.getElementById('timeProgressFill');
    const trackCounterDisplay = document.getElementById('trackCounterDisplay');
    const hideLengthToggle    = document.getElementById('hideLengthToggle');
    const volumeSlider        = document.getElementById('volumeSlider');
    const tabArtist           = document.getElementById('tabArtist');
    const tabGenre            = document.getElementById('tabGenre');
    const artistPanel         = document.getElementById('artistPanel');
    const genrePanel          = document.getElementById('genrePanel');
    const genreChips          = document.getElementById('genreChips');
    const menuBtn             = document.getElementById('menuBtn');
    const menuDropdown        = document.getElementById('menuDropdown');

    // ── Pixelated Album Cover ─────────────────────────────
    const PIXEL_STEPS = [7, 11, 17, 26, 40];
    const BLUR_STEPS  = [10, 7, 5, 3, 1.5];
    let coverEnabled  = false;
    let coverImg      = null;
    let coverUseFallback = false;
    let coverRevealed = false;
    let coverUrlNow   = '';

    function renderCover() {
        if (!coverCanvas) return;
        const ctx = coverCanvas.getContext('2d');
        const w = coverCanvas.width;
        const h = coverCanvas.height;

        if (coverUseFallback) {
            coverCanvas.style.display = 'none';
            coverFallback.style.display = 'block';
            const blur = coverRevealed ? 0 : (BLUR_STEPS[currentRound] ?? 3);
            coverFallback.style.filter = blur > 0 ? `blur(${blur}px)` : 'none';
            return;
        }

        coverFallback.style.display = 'none';
        coverCanvas.style.display = 'block';
        ctx.clearRect(0, 0, w, h);

        if (!coverImg) {
            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);
            return;
        }

        if (coverRevealed) {
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(coverImg, 0, 0, w, h);
            return;
        }

        const grid = PIXEL_STEPS[currentRound] ?? 10;
        const off = document.createElement('canvas');
        off.width = grid;
        off.height = grid;
        const offCtx = off.getContext('2d');
        offCtx.imageSmoothingEnabled = true;
        offCtx.drawImage(coverImg, 0, 0, grid, grid);

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, grid, grid, 0, 0, w, h);
    }

    function loadCover(url) {
        coverUrlNow = url || '';
        coverImg = null;
        coverUseFallback = false;
        coverRevealed = false;
        renderCover();
        if (!url) return;

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            if (coverUrlNow !== url) return;
            coverImg = img;
            renderCover();
        };
        img.onerror = () => {
            if (coverUrlNow !== url) return;
            coverUseFallback = true;
            coverFallback.src = url;
            renderCover();
        };
        img.src = url;
    }

    function applyCoverUI() {
        const activeInGame = coverEnabled && gameUI.style.display !== 'none';
        if (coverLever) {
            coverLever.classList.toggle('active', coverEnabled);
            coverLever.setAttribute('aria-pressed', String(coverEnabled));
        }
        if (coverLeverMobile) {
            coverLeverMobile.classList.toggle('active', coverEnabled);
            coverLeverMobile.setAttribute('aria-pressed', String(coverEnabled));
        }
        gameUI.classList.toggle('cover-mode', coverEnabled);
        appWrapper.classList.toggle('cover-active', activeInGame);
    }

    // ── Badge ─────────────────────────────────────────────
    function showBadge() {
        if (document.getElementById('itunesBadge')) return;
        const badge = document.createElement('div');
        badge.id = 'itunesBadge';
        badge.textContent = 'Normalny';
        badge.style.cssText = `
            position:fixed; top:1rem; left:50%; transform:translateX(-50%);
            font-family:'Pixelify Sans',sans-serif; font-size:0.7rem; font-weight:600;
            letter-spacing:0.12em; text-transform:uppercase; color:var(--muted);
            border:1px solid var(--border); padding:0.2rem 0.65rem; border-radius:8px;
            background:var(--surface); opacity:0.45; z-index:200; pointer-events:none;
        `;
        document.body.appendChild(badge);
    }

    function hideBadge() {
        const b = document.getElementById('itunesBadge');
        if (b) b.remove();
    }

    // ── Tabs ──────────────────────────────────────────────
    function setupTabs() {
        tabArtist.addEventListener('click', () => setMode('artist'));
        tabGenre.addEventListener('click', () => setMode('genre'));
        tabGenre.textContent = 'Gatunek';
    }

    function setMode(mode) {
        searchMode = mode;
        clearError();
        if (mode === 'artist') {
            tabArtist.classList.add('active');
            tabGenre.classList.remove('active');
            artistPanel.style.display = 'block';
            genrePanel.style.display = 'none';
            if (customEditBtn) customEditBtn.classList.add('gear-hidden');
        } else {
            tabGenre.classList.add('active');
            tabArtist.classList.remove('active');
            genrePanel.style.display = 'block';
            artistPanel.style.display = 'none';
            if (customEditBtn) customEditBtn.classList.remove('gear-hidden');
        }
        updateLoadBtnState();
    }

    function updateLoadBtnState() {
        const isZeroArtists = searchMode === 'genre' && selectedGenreKey && getActivePool(selectedGenreKey).length === 0;
        itunesLoadBtn.classList.toggle('btn-blocked', Boolean(isZeroArtists));
        if (!isZeroArtists && loadErrorBubble && loadErrorBubble.dataset.reason === 'zero') {
            clearError();
        }
    }

    // ── Genre chips & Artist Popover ──────────────────────
    function getActivePool(genreKey) {
        const entry = GENRE_POOLS[genreKey];
        if (!entry) return [];
        if (!entry.editable) return entry.artists;
        const set = selectedArtistsByGenre[genreKey];
        return set ? Array.from(set) : [...entry.artists];
    }

    function closeArtistPopovers() {
        openPopoverKey = null;
        document.querySelectorAll('.artist-popover').forEach(p => p.classList.add('hidden'));
        document.querySelectorAll('.genre-chip-wrap').forEach(w => w.classList.remove('popover-open'));
    }

    function selectGenre(key, wrap) {
        document.querySelectorAll('.genre-chip-wrap').forEach(w => w.classList.remove('active'));
        document.querySelectorAll('.genre-chip').forEach(c => c.classList.remove('active'));
        wrap.classList.add('active');
        const chipBtn = wrap.querySelector('.genre-chip');
        if (chipBtn) chipBtn.classList.add('active');
        selectedGenreKey = key;
        clearError();
        updateLoadBtnState();
    }

    function buildGenreChips() {
        genreChips.innerHTML = '';

        Object.entries(GENRE_POOLS).forEach(([key, cfg]) => {
            if (cfg.editable && !selectedArtistsByGenre[key]) {
                selectedArtistsByGenre[key] = new Set(cfg.artists);
            }

            const wrap = document.createElement('div');
            wrap.classList.add('genre-chip-wrap');
            if (cfg.editable) wrap.classList.add('has-dots');
            if (cfg.isCustom) wrap.classList.add('is-custom');
            if (selectedGenreKey === key) wrap.classList.add('active');

            const chip = document.createElement('button');
            chip.type = 'button';
            chip.classList.add('genre-chip');
            if (selectedGenreKey === key) chip.classList.add('active');
            chip.textContent = key;
            chip.addEventListener('click', () => {
                selectGenre(key, wrap);
                if (openPopoverKey && openPopoverKey !== key) closeArtistPopovers();
            });
            wrap.appendChild(chip);

            if (cfg.editable) {
                const dotsBtn = document.createElement('button');
                dotsBtn.type = 'button';
                dotsBtn.classList.add('genre-dots-btn');
                dotsBtn.setAttribute('aria-label', `Wybierz artystów w kategorii ${key}`);
                dotsBtn.textContent = '•••';

                const popover = document.createElement('div');
                popover.classList.add('artist-popover', 'hidden');

                const header = document.createElement('div');
                header.classList.add('artist-popover-header');

                const countBadge = document.createElement('span');
                countBadge.classList.add('artist-popover-count');

                const toggleAllBtn = document.createElement('button');
                toggleAllBtn.type = 'button';
                toggleAllBtn.classList.add('artist-toggle-all');

                const list = document.createElement('div');
                list.classList.add('artist-popover-list');

                const updateHeaderState = () => {
                    const sel = selectedArtistsByGenre[key];
                    const total = cfg.artists.length;
                    countBadge.textContent = `${sel.size}/${total}`;
                    toggleAllBtn.textContent = sel.size === total ? 'Odznacz' : 'Wszyscy';
                    dotsBtn.classList.toggle('customized', sel.size < total);
                    updateLoadBtnState();
                };

                if (cfg.artists.length === 0) {
                    const emptyNote = document.createElement('div');
                    emptyNote.className = 'custom-empty';
                    emptyNote.textContent = 'Brak artystów. Kliknij zębatkę, aby dodać.';
                    list.appendChild(emptyNote);
                }

                cfg.artists.forEach(artistName => {
                    const row = document.createElement('label');
                    row.classList.add('artist-check-item');

                    const cb = document.createElement('input');
                    cb.type = 'checkbox';
                    cb.checked = selectedArtistsByGenre[key].has(artistName);
                    cb.addEventListener('change', () => {
                        if (cb.checked) selectedArtistsByGenre[key].add(artistName);
                        else selectedArtistsByGenre[key].delete(artistName);
                        updateHeaderState();
                    });

                    const nameSpan = document.createElement('span');
                    nameSpan.textContent = artistName;

                    row.appendChild(cb);
                    row.appendChild(nameSpan);
                    list.appendChild(row);
                });

                toggleAllBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const sel = selectedArtistsByGenre[key];
                    const selectAll = sel.size < cfg.artists.length;
                    sel.clear();
                    if (selectAll) cfg.artists.forEach(a => sel.add(a));
                    list.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = selectAll; });
                    updateHeaderState();
                });

                updateHeaderState();

                header.appendChild(countBadge);
                header.appendChild(toggleAllBtn);
                popover.appendChild(header);
                popover.appendChild(list);

                popover.addEventListener('click', (e) => e.stopPropagation());

                dotsBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const isOpening = openPopoverKey !== key;
                    closeArtistPopovers();
                    selectGenre(key, wrap);
                    if (isOpening) {
                        openPopoverKey = key;
                        popover.classList.remove('hidden');
                        wrap.classList.add('popover-open');
                    }
                });

                wrap.appendChild(dotsBtn);
                wrap.appendChild(popover);
            }

            genreChips.appendChild(wrap);
        });
    }

    // ── JSONP helper ──────────────────────────────────────
    function jsonp(url) {
        return new Promise((resolve, reject) => {
            const cbName = 'dzcb_' + Date.now() + Math.round(Math.random() * 99999);
            const script = document.createElement('script');
            const fullUrl = url + (url.includes('?') ? '&' : '?') + 'output=jsonp&callback=' + cbName;
            const timeout = setTimeout(() => {
                cleanup();
                reject(new Error('JSONP timeout'));
            }, 8000);

            window[cbName] = (data) => {
                clearTimeout(timeout);
                cleanup();
                if (data.error) reject(new Error('Deezer: ' + JSON.stringify(data.error)));
                else resolve(data);
            };

            function cleanup() {
                delete window[cbName];
                if (script.parentNode) script.remove();
            }

            script.onerror = () => { clearTimeout(timeout); cleanup(); reject(new Error('JSONP fail')); };
            script.src = fullUrl;
            document.body.appendChild(script);
        });
    }

    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }

    function pickByPopularityRaw(list, count, mode) {
        const copy = [...list];
        if (copy.length === 0 || count <= 0) return [];
        if (mode === 'zwykly') {
            shuffle(copy);
            return copy.slice(0, count);
        }
        if (mode === 'normik') {
            copy.sort((a, b) => (b.rank - a.rank) || (a.pos - b.pos));
            const sliceSize = Math.min(copy.length, Math.max(count, Math.ceil(count * 1.35)));
            const topSlice = copy.slice(0, sliceSize);
            shuffle(topSlice);
            return topSlice.slice(0, count);
        }
        // 'nisza' – najtrudniejsze / najmniej popularne
        copy.sort((a, b) => (a.rank - b.rank) || (b.pos - a.pos));
        const sliceSize = Math.min(copy.length, Math.max(count, Math.ceil(count * 1.35)));
        const deepSlice = copy.slice(0, sliceSize);
        shuffle(deepSlice);
        return deepSlice.slice(0, count);
    }

    function selectByPopularity(list, count, mode) {
        if (!window.PlayedTracks) {
            return pickByPopularityRaw(list, count, mode);
        }
        const playedSet = window.PlayedTracks.getSet();
        const unplayed = [];
        const played = [];
        for (const t of list) {
            const key = window.PlayedTracks.makeKey(t.artist, t.name);
            if (playedSet.has(key)) played.push(t);
            else unplayed.push(t);
        }
        if (unplayed.length >= count) {
            return pickByPopularityRaw(unplayed, count, mode);
        }
        const first = pickByPopularityRaw(unplayed, unplayed.length, mode);
        const need = count - first.length;
        const fallback = pickByPopularityRaw(played, need, mode);
        const combined = [...first, ...fallback];
        shuffle(combined);
        return combined;
    }

    // ─────────────────────────────────────────────────────
    //  FILTR FEATÓW (tylko solo vs z featami)
    // ─────────────────────────────────────────────────────
    const FEAT_TITLE_REGEX = /(\(|\[|\s)(feat\.?|ft\.?|featuring)\b/i;

    function isTrackAllowedForArtist(t, artistId, allowFeats) {
        if (!t.preview || !t.title) return false;

        if (allowFeats) {
            if (t.artist && t.artist.id === artistId) return true;
            if (Array.isArray(t.contributors)) {
                return t.contributors.some(c => c.id === artistId);
            }
            return false;
        }

        // Tryb BEZ FEATÓW: wyłącznie solowe kawałki wybranego artysty
        if (!t.artist || t.artist.id !== artistId) return false;
        if (FEAT_TITLE_REGEX.test(t.title)) return false;
        if (Array.isArray(t.contributors) && t.contributors.length > 0) {
            const hasOtherContributor = t.contributors.some(c => c.id !== artistId);
            if (hasOtherContributor) return false;
        }
        return true;
    }

    // ─────────────────────────────────────────────────────
    //  WALIDACJA ARTYSTY NA DEEZERZE (wspólna: Artysta + Custom)
    // ─────────────────────────────────────────────────────
    async function validateArtistOnDeezer(artistName, allowFeats = true) {
        const cleanName = artistName.trim();

        // 1. Znajdź artystę
        const searchData = await jsonp(
            `https://api.deezer.com/search/artist?q=${encodeURIComponent(cleanName)}&limit=5`
        );

        if (!searchData.data || searchData.data.length === 0) {
            throw new Error('NO_ARTIST');
        }

        // 2. Dopasuj artystę – szukaj dokładnego lub bliskiego trafienia
        const normalize = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
        const nameNorm  = normalize(cleanName);

        let artist = searchData.data.find(a => normalize(a.name) === nameNorm)
                  || searchData.data.find(a => normalize(a.name).includes(nameNorm) || nameNorm.includes(normalize(a.name)))
                  || searchData.data[0];

        const artistId    = artist.id;
        const artistName_ = artist.name;

        // 3. Pobierz top tracki
        const topData = await jsonp(
            `https://api.deezer.com/artist/${artistId}/top?limit=100`
        );

        if (!topData.data || topData.data.length === 0) {
            throw new Error('NO_TRACKS');
        }

        // 4. Filtruj według ustawienia featów
        const valid = topData.data
            .filter(t => isTrackAllowedForArtist(t, artistId, allowFeats))
            .map((t, idx) => ({
                name:       t.title,
                artist:     artistName_,
                previewUrl: t.preview,
                coverUrl:   (t.album && (t.album.cover_medium || t.album.cover_big || t.album.cover)) || '',
                rank:       typeof t.rank === 'number' ? t.rank : 0,
                pos:        idx,
            }));

        // 5. Minimum check
        if (valid.length < 3) {
            throw new Error(allowFeats ? 'TOO_FEW' : 'TOO_FEW_SOLO');
        }

        return { artistId, artistName: artistName_, tracks: valid };
    }

    // ─────────────────────────────────────────────────────
    //  FETCH: ARTYSTA – ze ścisłą walidacją
    // ─────────────────────────────────────────────────────
    async function fetchArtistTracks(artistName, limit) {
        const allowFeats = Boolean(allowFeatsToggle && allowFeatsToggle.checked);
        const { tracks: valid } = await validateArtistOnDeezer(artistName, allowFeats);
        return selectByPopularity(valid, limit, popularityMode);
    }

    // ─────────────────────────────────────────────────────
    //  FETCH: GATUNEK – losuje z puli artystów
    // ─────────────────────────────────────────────────────
    async function fetchGenreTracks(genreKey, limit) {
        const pool = getActivePool(genreKey);
        if (!pool || pool.length === 0) return [];

        // ── Ile artystów pobieramy? ───────────────────────
        // Duże pule: bierz więcej artystów niż potrzeba żeby mieć z czego wybierać
        // Małe pule (np. Binnie, 10 artystów): bierz wszystkich
        const isSmallPool = pool.length <= 6;
        const fetchCount  = isSmallPool
            ? pool.length                              // małe pule – wszyscy
            : Math.min(pool.length, Math.max(8, limit)); // duże – co najmniej 8

        const shuffledPool = [...pool];
        shuffle(shuffledPool);
        const toFetch = shuffledPool.slice(0, fetchCount);

        // ── Limit piosenek PER ARTYSTA ───────────────────
        // Cel: żaden artysta nie może stanowić więcej niż ~20-25% quizu
        // Dla małych pul podnosimy limit żeby nie brickowało
        const perArtistCap = isSmallPool
            ? Math.max(3, Math.ceil(limit / pool.length * 2))  // małe: elastycznie
            : Math.max(2, Math.ceil(limit * 0.25));             // duże: max 25%

        const allTracks = [];

        await Promise.allSettled(toFetch.map(async (artistName) => {
            try {
                const searchData = await jsonp(
                    `https://api.deezer.com/search/artist?q=${encodeURIComponent(artistName)}&limit=1`
                );
                if (!searchData.data || !searchData.data[0]) return;

                const artistId = searchData.data[0].id;
                const realName = searchData.data[0].name;

                const topData = await jsonp(
                    `https://api.deezer.com/artist/${artistId}/top?limit=50`
                );
                if (!topData.data) return;

                const allowFeats = Boolean(allowFeatsToggle && allowFeatsToggle.checked);
                const valid = topData.data
                    .filter(t => isTrackAllowedForArtist(t, artistId, allowFeats))
                    .map((t, idx) => ({
                        name:       t.title,
                        artist:     realName,
                        previewUrl: t.preview,
                        coverUrl:   (t.album && (t.album.cover_medium || t.album.cover_big || t.album.cover)) || '',
                        rank:       typeof t.rank === 'number' ? t.rank : 0,
                        pos:        idx,
                    }));

                // Dobierz tracki artysty według wybranego trybu popularności
                allTracks.push(...selectByPopularity(valid, perArtistCap, popularityMode));
            } catch {
                // Cichy fail – jeden artysta nie działa, reszta działa
            }
        }));

        if (allTracks.length === 0) return [];

        // ── Usuń duplikaty po tytule+artyście ───────────
        const seen = new Set();
        const unique = allTracks.filter(t => {
            const key = t.artist.toLowerCase() + '|' + t.name.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        // ── Finalny wybór według trybu popularności ─────
        return selectByPopularity(unique, limit, popularityMode);
    }

    // ─────────────────────────────────────────────────────
    //  LOAD AND START
    // ─────────────────────────────────────────────────────
    async function loadAndStart() {
        const count = parseInt(itunesCount.value) || 10;

        if (searchMode === 'genre' && !selectedGenreKey) {
            showError('Wybierz gatunek z listy.'); return;
        }
        if (searchMode === 'genre' && getActivePool(selectedGenreKey).length === 0) {
            showError('Nie można zacząć gry bez żadnych artystów.', 'zero'); return;
        }
        if (searchMode === 'artist' && !itunesArtistQuery.value.trim()) {
            showError('Wpisz nazwę artysty.'); return;
        }
        closeArtistPopovers();

        itunesLoadBtn.disabled = true;
        itunesLoadBtn.textContent = 'Pobieranie...';
        clearError();

        try {
            let found = [];

            if (searchMode === 'genre') {
                found = await fetchGenreTracks(selectedGenreKey, count);
                if (found.length < count) {
                    showError('Dostępny repertuar zaznaczonych artystów jest za mały do gry.');
                    return;
                }
            } else {
                try {
                    found = await fetchArtistTracks(itunesArtistQuery.value.trim(), count);
                } catch (e) {
                    const msg = e.message;
                    if (msg === 'NO_ARTIST')         showError('Nie znaleziono takiego artysty. Sprawdź pisownię.');
                    else if (msg === 'NO_TRACKS')    showError('Ten artysta nie ma dostępnych piosenek na Deezerze.');
                    else if (msg === 'TOO_FEW_SOLO') showError('Za mało solowych piosenek tego artysty — spróbuj włączyć featy.');
                    else if (msg === 'TOO_FEW')      showError('Za mało piosenek tego artysty z podglądem audio (min. 3).');
                    else showError('Błąd pobierania: ' + msg);
                    return;
                }
            }

            tracks = found;
            currentIndex = 0;
            sessionResults = [];
            currentGameLabel = searchMode === 'genre'
                ? selectedGenreKey
                : (found[0]?.artist || itunesArtistQuery.value.trim());

            itunesSetupUI.style.display = 'none';
            gameUI.style.display = 'flex';
            appWrapper.classList.add('in-game');
            document.body.classList.toggle('theme-nisza', popularityMode === 'nisza');
            applyCoverUI();
            window.location.hash = 'gra';
            playBtn.disabled = false;
            nextRoundBtn.disabled = false;
            loadNextTrack();

        } catch (e) {
            showError('Błąd połączenia. Spróbuj ponownie.');
            console.error(e);
        } finally {
            itunesLoadBtn.disabled = false;
            itunesLoadBtn.textContent = 'Szukaj i graj';
        }
    }

    // ── Error display (dymek pod przyciskiem) ────────────
    let errorHideTimer = null;

    function showError(msg, reason = '') {
        if (!loadErrorBubble) return;
        clearTimeout(errorHideTimer);
        loadErrorBubble.textContent = msg;
        loadErrorBubble.dataset.reason = reason;
        loadErrorBubble.classList.remove('hidden');
        // Restart animacji odbicia
        loadErrorBubble.style.animation = 'none';
        void loadErrorBubble.offsetWidth;
        loadErrorBubble.style.animation = '';
        errorHideTimer = setTimeout(() => {
            clearError();
        }, 3500);
    }

    function clearError() {
        clearTimeout(errorHideTimer);
        if (!loadErrorBubble) return;
        loadErrorBubble.classList.add('hidden');
        loadErrorBubble.textContent = '';
        loadErrorBubble.dataset.reason = '';
    }

    // ── Audio ─────────────────────────────────────────────
    function stopAudio() {
        clearTimeout(pauseTimer);
        window.ProgressAnim.stop();
        if (audioEl) {
            audioEl.pause();
            audioEl.currentTime = 0;
            audioEl = null;
        }
    }

    function playFragment() {
        stopAudio();
        const track = tracks[currentIndex];
        if (!track?.previewUrl) return;
        const duration = playDurations[currentRound];
        const targetPct = timeProgressPercents[currentRound];
        const currentAudio = new Audio(track.previewUrl);
        audioEl = currentAudio;
        currentAudio.volume = volumeSlider.value / 100;
        currentAudio.addEventListener('playing', () => {
            if (audioEl !== currentAudio) return;
            window.ProgressAnim.start(duration, targetPct);
            pauseTimer = setTimeout(() => {
                if (audioEl === currentAudio) currentAudio.pause();
            }, duration * 1000 + 150);
        }, { once: true });
        currentAudio.play().catch(() => {});
    }

    // ── Game ──────────────────────────────────────────────
    function loadNextTrack() {
        window.ProgressAnim.stop();
        isTransitioning = false;
        playBtn.disabled = false;
        submitGuessBtn.disabled = false;
        nextRoundBtn.disabled = false;
        currentRound = 0;
        isArtistGuessed = (searchMode === 'artist');
        isTitleGuessed = false;
        guessInput.value = '';
        timeDisplay.textContent = playDurations[0];
        if (timeDisplayMobile) timeDisplayMobile.textContent = playDurations[0];
        timeProgressFill.style.width = timeProgressPercents[0] + '%';
        trackCounterDisplay.textContent = `${currentIndex + 1} / ${tracks.length}`;
        updateSecretDisplay();
        const currentTrack = tracks[currentIndex];
        if (window.PlayedTracks && currentTrack) {
            window.PlayedTracks.mark(currentTrack.artist, currentTrack.name);
        }
        loadCover(currentTrack?.coverUrl);
    }

    function updateSecretDisplay() {
        if (!active) return;
        const hideLength = hideLengthToggle.checked;
        const mask = t => hideLength ? '*****' : t.replace(/[\p{L}\d]/gu, '*');
        const track = tracks[currentIndex];
        if (!track) return;
        secretText.textContent = `${isArtistGuessed ? track.artist : mask(track.artist)} - ${isTitleGuessed ? track.name : mask(track.name)}`;
    }

    function clean(str) { return str.toLowerCase().replace(/[^\p{L}\d\s]/gu, ""); }

    function recordResult(artist, title, guessed, roundIndex, secondsUsed) {
        sessionResults.push({ artist, title, guessed, roundIndex, secondsUsed });
    }

    function triggerEdgeGlow() {
        document.body.classList.remove('correct-flash');
        void document.body.offsetWidth;
        document.body.classList.add('correct-flash');
        document.body.addEventListener('animationend', () => document.body.classList.remove('correct-flash'), { once: true });
    }

    function playSuccessSound() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const buf = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 8);
            const src = ctx.createBufferSource(); src.buffer = buf;
            const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 1800; flt.Q.value = 0.8;
            const g = ctx.createGain(); g.gain.value = 2.5;
            src.connect(flt); flt.connect(g); g.connect(ctx.destination);
            src.start();
        } catch {}
    }

    function nextSong(failed = false) {
        stopAudio();
        const track = tracks[currentIndex];
        if (failed && track) recordResult(track.artist, track.name, false, null, null);
        currentIndex++;
        if (currentIndex >= tracks.length) {
            if (window.QuizHistory) {
                window.QuizHistory.saveGame({
                    mode: 'Normalny',
                    label: currentGameLabel || 'Normalny',
                    popularity: popularityMode,
                    tracks: sessionResults,
                });
            }
            if (window.location.hash === '#gra') window.history.back();
            else goToSetup();
            return;
        }
        loadNextTrack();
    }

    function goToSetup() {
        stopAudio();
        appWrapper.classList.remove('in-game');
        document.body.classList.remove('theme-nisza');
        gameUI.style.display = 'none';
        itunesSetupUI.style.display = 'flex';
        applyCoverUI();
        tracks = [];
        sessionResults = [];
        currentIndex = 0;
    }

    // ── Listenery gry ─────────────────────────────────────
    function onPlay() {
        if (isTransitioning) return;
        playBtn.disabled = true;
        setTimeout(() => { if (!isTransitioning) playBtn.disabled = false; }, 200);
        playFragment();
    }

    function onNextRound() {
        if (isTransitioning) return;
        nextRoundBtn.disabled = true;
        stopAudio();
        if (currentRound < playDurations.length - 1) {
            setTimeout(() => { if (!isTransitioning) nextRoundBtn.disabled = false; }, 200);
            currentRound++;
            timeDisplay.textContent = playDurations[currentRound];
            if (timeDisplayMobile) timeDisplayMobile.textContent = playDurations[currentRound];
            timeProgressFill.style.width = timeProgressPercents[currentRound] + '%';
            renderCover();
        } else {
            isTransitioning = true;
            playBtn.disabled = true;
            submitGuessBtn.disabled = true;
            nextRoundBtn.disabled = true;
            isArtistGuessed = true; isTitleGuessed = true;
            coverRevealed = true;
            renderCover();
            updateSecretDisplay();
            setTimeout(() => {
                nextSong(true);
            }, 1800);
        }
    }

    function onSubmit() {
        if (isTransitioning) return;
        const track = tracks[currentIndex];
        if (!track) return;
        const inputWords = clean(guessInput.value).split(/\s+/).filter(w => w.length > 0);
        if (!isArtistGuessed && clean(track.artist).split(/\s+/).some(w => inputWords.includes(w))) isArtistGuessed = true;
        if (!isTitleGuessed && clean(track.name).split(/\s+/).some(w => inputWords.includes(w))) isTitleGuessed = true;
        guessInput.value = '';
        updateSecretDisplay();
        if (isArtistGuessed && isTitleGuessed) {
            isTransitioning = true;
            playBtn.disabled = true;
            submitGuessBtn.disabled = true;
            nextRoundBtn.disabled = true;
            coverRevealed = true;
            renderCover();
            playSuccessSound(); triggerEdgeGlow(); stopAudio();
            recordResult(track.artist, track.name, true, currentRound, playDurations[currentRound]);
            setTimeout(() => nextSong(), 2000);
        }
    }

    function updateVolumeFill() {
        volumeSlider.style.setProperty('--vol', volumeSlider.value + '%');
    }

    function onVolume() {
        updateVolumeFill();
        if (audioEl) audioEl.volume = volumeSlider.value / 100;
    }

    function onToggleLength() {
        if (hideLengthEyeBtn) {
            hideLengthEyeBtn.classList.toggle('is-hidden', hideLengthToggle.checked);
            hideLengthEyeBtn.setAttribute('aria-pressed', String(hideLengthToggle.checked));
        }
        updateSecretDisplay();
    }

    // ── Custom Category Editor Modal ──────────────────────
    function setCustomStatus(msg, type = '') {
        if (!customStatus) return;
        customStatus.textContent = msg;
        customStatus.className = 'custom-status' + (type ? ' ' + type : '');
    }

    function updateGearIndicator() {
        if (!customEditBtn) return;
        customEditBtn.classList.toggle('has-custom', GENRE_POOLS['Custom'].artists.length > 0);
    }

    function renderCustomArtistList() {
        if (!customArtistList) return;
        const list = GENRE_POOLS['Custom'].artists;
        customCountLabel.textContent = `Artystów: ${list.length}`;
        updateGearIndicator();
        updateLoadBtnState();

        customArtistList.innerHTML = '';
        if (list.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'custom-empty';
            empty.textContent = 'Lista pusta. Dodaj artystów przyciskiem + powyżej.';
            customArtistList.appendChild(empty);
            return;
        }

        list.forEach((name, idx) => {
            const item = document.createElement('div');
            item.className = 'custom-artist-item';

            const label = document.createElement('span');
            label.textContent = name;

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'custom-remove-btn';
            delBtn.textContent = '✕';
            delBtn.setAttribute('aria-label', `Usuń ${name}`);
            delBtn.addEventListener('click', () => {
                const removed = GENRE_POOLS['Custom'].artists.splice(idx, 1)[0];
                if (selectedArtistsByGenre['Custom']) selectedArtistsByGenre['Custom'].delete(removed);
                saveCustomArtists(GENRE_POOLS['Custom'].artists);
                buildGenreChips();
                renderCustomArtistList();
                setCustomStatus('');
            });

            item.appendChild(label);
            item.appendChild(delBtn);
            customArtistList.appendChild(item);
        });
    }

    function openCustomModal() {
        closeArtistPopovers();
        clearError();
        setCustomStatus('');
        customArtistInput.value = '';
        renderCustomArtistList();
        customModal.classList.remove('hidden');
        setTimeout(() => customArtistInput.focus(), 40);
    }

    function closeCustomModal() {
        customModal.classList.add('hidden');
        updateLoadBtnState();
    }

    async function addCustomArtist() {
        const query = customArtistInput.value.trim();
        if (!query) {
            setCustomStatus('Wpisz nazwę artysty.', 'error');
            return;
        }

        customAddBtn.disabled = true;
        customArtistInput.disabled = true;
        setCustomStatus('Sprawdzanie artysty...');

        try {
            const { artistName } = await validateArtistOnDeezer(query);
            const existing = GENRE_POOLS['Custom'].artists.some(
                a => a.toLowerCase() === artistName.toLowerCase()
            );
            if (existing) {
                setCustomStatus(`${artistName} już jest na liście.`, 'error');
                return;
            }
            GENRE_POOLS['Custom'].artists.push(artistName);
            if (!selectedArtistsByGenre['Custom']) selectedArtistsByGenre['Custom'] = new Set();
            selectedArtistsByGenre['Custom'].add(artistName);
            saveCustomArtists(GENRE_POOLS['Custom'].artists);
            customArtistInput.value = '';
            buildGenreChips();
            renderCustomArtistList();
            setCustomStatus(`Dodano: ${artistName}`, 'ok');
        } catch (e) {
            const msg = e.message;
            if (msg === 'NO_ARTIST')       setCustomStatus('Nie znaleziono takiego artysty. Sprawdź pisownię.', 'error');
            else if (msg === 'NO_TRACKS')  setCustomStatus('Ten artysta nie ma dostępnych piosenek na Deezerze.', 'error');
            else if (msg === 'TOO_FEW')    setCustomStatus('Za mało piosenek tego artysty z podglądem audio (min. 3).', 'error');
            else                           setCustomStatus('Błąd połączenia. Spróbuj ponownie.', 'error');
        } finally {
            customAddBtn.disabled = false;
            customArtistInput.disabled = false;
            customArtistInput.focus();
        }
    }

    // ── Init ──────────────────────────────────────────────
    function init() {
        active = true;
        showBadge();
        buildGenreChips();
        setupTabs();
        updateVolumeFill();
        updateGearIndicator();

        if (customRememberToggle) {
            customRememberToggle.checked = customRemember;
            customRememberToggle.addEventListener('change', () => {
                customRemember = customRememberToggle.checked;
                saveCustomArtists(GENRE_POOLS['Custom'].artists);
            });
        }

        if (customEditBtn && customModal) {
            customEditBtn.addEventListener('click', openCustomModal);
            customModalClose.addEventListener('click', closeCustomModal);
            customDoneBtn.addEventListener('click', closeCustomModal);
            customModal.addEventListener('click', (e) => {
                if (e.target === customModal) closeCustomModal();
            });
            customAddBtn.addEventListener('click', addCustomArtist);
            customArtistInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') addCustomArtist();
            });
        }

        if (window.location.hash === '#gra') {
            window.history.replaceState({}, document.title, window.location.pathname);
        }

        menuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            menuDropdown.classList.toggle('hidden');
        });
        function closePopularityMenu() {
            if (!popularityMenu || !popularityWrap) return;
            popularityMenu.classList.add('hidden');
            popularityWrap.classList.remove('open');
            popularityBtn.setAttribute('aria-expanded', 'false');
        }

        if (popularityBtn && popularityMenu) {
            const POP_LABELS = { normik: 'Normik', zwykly: 'Zwykły', nisza: 'Nisza' };
            popularityBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const opening = popularityMenu.classList.contains('hidden');
                closeArtistPopovers();
                if (opening) {
                    popularityMenu.classList.remove('hidden');
                    popularityWrap.classList.add('open');
                    popularityBtn.setAttribute('aria-expanded', 'true');
                } else {
                    closePopularityMenu();
                }
            });

            popularityMenu.querySelectorAll('.popularity-opt').forEach(opt => {
                opt.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const mode = opt.dataset.pop;
                    popularityMode = mode;
                    popularityLabel.textContent = POP_LABELS[mode] || 'Zwykły';
                    popularityMenu.querySelectorAll('.popularity-opt').forEach(o => o.classList.toggle('active', o === opt));
                    popularityBtn.classList.toggle('is-nisza', mode === 'nisza');
                    closePopularityMenu();
                });
            });
        }

        document.addEventListener('click', () => {
            menuDropdown.classList.add('hidden');
            closeArtistPopovers();
            closePopularityMenu();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeArtistPopovers();
                closePopularityMenu();
                if (customModal && !customModal.classList.contains('hidden')) closeCustomModal();
            }
        });

        itunesLoadBtn.addEventListener('click', () => loadAndStart());
        itunesLoadBtn.addEventListener('mouseenter', () => {
            if (itunesLoadBtn.classList.contains('btn-blocked')) {
                showError('Nie można zacząć gry bez żadnych artystów.', 'zero');
            }
        });
        itunesArtistQuery.addEventListener('keydown', e => { if (e.key === 'Enter') loadAndStart(); });
        guessInput.addEventListener('keydown', e => { if (e.key === 'Enter') onSubmit(); });

        playBtn.addEventListener('click', onPlay);
        nextRoundBtn.addEventListener('click', onNextRound);
        submitGuessBtn.addEventListener('click', onSubmit);
        volumeSlider.addEventListener('input', onVolume);
        hideLengthToggle.addEventListener('change', onToggleLength);

        const toggleCover = () => {
            coverEnabled = !coverEnabled;
            applyCoverUI();
            renderCover();
        };

        if (coverLever) coverLever.addEventListener('click', toggleCover);
        if (coverLeverMobile) coverLeverMobile.addEventListener('click', toggleCover);

        if (hideLengthEyeBtn) {
            hideLengthEyeBtn.addEventListener('click', () => {
                hideLengthToggle.checked = !hideLengthToggle.checked;
                onToggleLength();
            });
        }

        window.addEventListener('hashchange', () => {
            if (window.location.hash !== '#gra' && gameUI.style.display !== 'none') {
                goToSetup();
            }
        });

        const decBtn = document.getElementById('itunesCountDec');
        const incBtn = document.getElementById('itunesCountInc');
        if (decBtn && incBtn) {
            decBtn.addEventListener('click', () => {
                const v = parseInt(itunesCount.value) || 10;
                itunesCount.value = Math.max(1, v - 1);
            });
            incBtn.addEventListener('click', () => {
                const v = parseInt(itunesCount.value) || 10;
                itunesCount.value = Math.min(50, v + 1);
            });
        }
    }

    init();

    return { goToSetup, stopAudio };

})();
