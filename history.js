// ─────────────────────────────────────────────────────────
//  GAME HISTORY (last 5 games in cookie) + MENU NOTIFY + 6s TOOLTIPS
// ─────────────────────────────────────────────────────────
window.QuizHistory = (() => {
    const COOKIE_NAME = 'qsk_history';
    const MAX_GAMES = 5;
    // Wagi punktowe (0-100) dla rund: 1s, 2s, 3s, 5s, 10s
    const ROUND_WEIGHTS = [100, 80, 60, 40, 20];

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

    function getGames() {
        try {
            const raw = getCookie(COOKIE_NAME) || localStorage.getItem(COOKIE_NAME);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function persistGames(games) {
        const trimmed = games.slice(0, MAX_GAMES);
        const serialized = JSON.stringify(trimmed);
        setCookie(COOKIE_NAME, serialized, 30);
        try { localStorage.setItem(COOKIE_NAME, serialized); } catch {}
    }

    // Wynik 0-100: średnia ważona z czasów odgadnięcia (niezależna od liczby piosenek)
    function computeScore(trackResults) {
        if (!trackResults || trackResults.length === 0) return 0;
        let sum = 0;
        for (const t of trackResults) {
            if (t.guessed) {
                sum += ROUND_WEIGHTS[t.roundIndex] ?? 20;
            }
        }
        return Math.round(sum / trackResults.length);
    }

    function triggerSessionMenuNotify() {
        try {
            if (sessionStorage.getItem('qsk_hist_notified') === '1') return;
            sessionStorage.setItem('qsk_hist_notified', '1');
            sessionStorage.setItem('qsk_hist_unread', '1');
        } catch {}

        const menuBtn = document.getElementById('menuBtn');
        const menuHistory = document.getElementById('menuHistory');
        if (menuHistory) menuHistory.classList.add('history-unread');
        if (menuBtn) {
            menuBtn.classList.remove('menu-notify-shake');
            void menuBtn.offsetWidth;
            menuBtn.classList.add('menu-notify-shake');
            menuBtn.addEventListener('animationend', () => {
                menuBtn.classList.remove('menu-notify-shake');
            }, { once: true });
        }
    }

    function saveGame({ mode, label, popularity = null, tracks = [] }) {
        if (!tracks || tracks.length === 0) return;
        const score = computeScore(tracks);
        const guessedCount = tracks.filter(t => t.guessed).length;
        const record = {
            id: Date.now(),
            date: new Date().toISOString(),
            mode,
            label,
            popularity,
            score,
            guessedCount,
            totalCount: tracks.length,
            tracks: tracks.map(t => ({
                a: t.artist,
                t: t.title,
                g: t.guessed ? 1 : 0,
                s: t.secondsUsed || 0,
            })),
        };
        const games = getGames();
        games.unshift(record);
        persistGames(games);
        triggerSessionMenuNotify();
    }

    function markHistoryRead() {
        try { sessionStorage.removeItem('qsk_hist_unread'); } catch {}
        const menuHistory = document.getElementById('menuHistory');
        if (menuHistory) menuHistory.classList.remove('history-unread');
    }

    function syncUnreadIndicator() {
        let unread = false;
        try { unread = sessionStorage.getItem('qsk_hist_unread') === '1'; } catch {}
        const menuHistory = document.getElementById('menuHistory');
        if (menuHistory && unread) {
            menuHistory.classList.add('history-unread');
        }
    }

    // Po pierwszym pokazaniu podpowiedzi na przyciskach gry (playBtn, submitGuessBtn, nextRoundBtn)
    // kolejne pojawienia wymagają 6s trzymania myszki.
    function initGameTooltipThrottle() {
        const ids = ['playBtn', 'submitGuessBtn', 'nextRoundBtn'];
        ids.forEach(id => {
            const btn = document.getElementById(id);
            if (!btn) return;
            let showTimer = null;
            let shownOnce = false;

            btn.addEventListener('mouseenter', () => {
                if (shownOnce || btn.disabled) return;
                showTimer = setTimeout(() => {
                    shownOnce = true;
                }, 1000);
            });

            btn.addEventListener('mouseleave', () => {
                clearTimeout(showTimer);
                if (shownOnce) {
                    btn.classList.add('tooltip-seen');
                }
            });
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        syncUnreadIndicator();
        initGameTooltipThrottle();
    });

    return {
        getGames,
        saveGame,
        computeScore,
        markHistoryRead,
        ROUND_WEIGHTS,
    };
})();

// ─────────────────────────────────────────────────────────
//  PLAYED TRACKS EXCLUSION (per browser session)
// ─────────────────────────────────────────────────────────
window.PlayedTracks = (() => {
    const STORAGE_KEY = 'qsk_played_tracks';

    function makeKey(artist, title) {
        return `${String(artist || '').trim().toLowerCase()}|${String(title || '').trim().toLowerCase()}`;
    }

    function getList() {
        try {
            const raw = sessionStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function getSet() {
        return new Set(getList());
    }

    function mark(artist, title) {
        if (!artist && !title) return;
        const set = getSet();
        set.add(makeKey(artist, title));
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
        } catch {}
    }

    function isPlayed(artist, title) {
        return getSet().has(makeKey(artist, title));
    }

    function count() {
        return getSet().size;
    }

    function clear() {
        try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
    }

    return { mark, isPlayed, getSet, count, clear, makeKey };
})();
