// ─────────────────────────────────────────────────────────
//  TRYB OG – Spotify edition (og.html)
// ─────────────────────────────────────────────────────────

const ProgressAnim = (() => {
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

const redirectUri = 'https://quizski.pl';
const scopes = 'streaming user-read-email user-read-private user-modify-playback-state';

const appWrapper          = document.getElementById('app-wrapper');
const ogGateUI            = document.getElementById('ogGateUI');
const ogGateInput         = document.getElementById('ogGateInput');
const ogGateBtn           = document.getElementById('ogGateBtn');
const ogGateError         = document.getElementById('ogGateError');
const loginBtn            = document.getElementById('loginBtn');
const setupUI             = document.getElementById('setupUI');
const playlistInput       = document.getElementById('playlistInput');
const loadPlaylistBtn     = document.getElementById('loadPlaylistBtn');
const gameUI              = document.getElementById('gameUI');
const playBtn             = document.getElementById('playBtn');
const nextRoundBtn        = document.getElementById('nextRoundBtn');
const timeDisplay         = document.getElementById('timeDisplay');
const trackCounterDisplay = document.getElementById('trackCounterDisplay');
const secretText          = document.getElementById('secretText');
const coverLever          = document.getElementById('coverLever');
const coverCanvas         = document.getElementById('coverCanvas');
const coverFallback       = document.getElementById('coverFallback');
const guessInput          = document.getElementById('guessInput');
const submitGuessBtn      = document.getElementById('submitGuessBtn');
const hideLengthToggle    = document.getElementById('hideLengthToggle');
const volumeSlider        = document.getElementById('volumeSlider');
const timeProgressFill    = document.getElementById('timeProgressFill');
const menuBtn             = document.getElementById('menuBtn');
const menuDropdown        = document.getElementById('menuDropdown');
const menuLogout          = document.getElementById('menuLogout');

let player;
let deviceId;
const playDurations = [1, 2, 3, 5, 10];
const timeProgressPercents = [10, 20, 30, 50, 100];

let currentRound = 0;
let pauseTimeout;
let expectedPlaying = false;
let playlistTracks = [];
let currentTrackIndex = 0;
let isAlbumMode = false;
let currentArtist = "";
let currentTitle = "";
let currentAlbumCover = "";
let currentAlbumName = "";
let sessionResults = [];
let isArtistGuessed = false;
let isTitleGuessed = false;
let isTransitioning = false;
let spotifyToken = null;

// ── Pixelated Album Cover ─────────────────────────────────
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
    coverLever.classList.toggle('active', coverEnabled);
    coverLever.setAttribute('aria-pressed', String(coverEnabled));
    gameUI.classList.toggle('cover-mode', coverEnabled);
    appWrapper.classList.toggle('cover-active', activeInGame);
}

if (coverLever) {
    coverLever.addEventListener('click', () => {
        coverEnabled = !coverEnabled;
        applyCoverUI();
        renderCover();
    });
}

const urlParams = new URLSearchParams(window.location.search);
const pendingCode = urlParams.get('code');
const expiry = localStorage.getItem('token_expiry');
const isExpired = !expiry || Date.now() > parseInt(expiry);
if (isExpired && !pendingCode) localStorage.clear();
let userToken = (isExpired && !pendingCode) ? null : localStorage.getItem('access_token');

async function fetchSpotifyToken() {
    try {
        const res = await fetch('/.netlify/functions/spotify-token');
        const data = await res.json();
        spotifyToken = data.access_token;
    } catch (e) { console.error(e); }
}

menuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    menuDropdown.classList.toggle('hidden');
});

document.addEventListener('click', () => menuDropdown.classList.add('hidden'));

menuLogout.addEventListener('click', () => {
    if (userToken) {
        localStorage.clear();
        location.reload();
    } else {
        authenticate();
    }
});

function recordResult(artist, title, guessed, roundIndex, secondsUsed) {
    sessionResults.push({ artist, title, guessed, roundIndex, secondsUsed });
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSuccessSound() {
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.08, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 8);
    const source = audioCtx.createBufferSource(); source.buffer = buffer;
    const filter = audioCtx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1800; filter.Q.value = 0.8;
    const gain = audioCtx.createGain(); gain.gain.value = 2.5;
    source.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    source.start();
}

function triggerEdgeGlow() {
    document.body.classList.remove('correct-flash');
    void document.body.offsetWidth;
    document.body.classList.add('correct-flash');
    document.body.addEventListener('animationend', () => document.body.classList.remove('correct-flash'), { once: true });
}

const generateRandomString = (l) => {
    const p = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const v = crypto.getRandomValues(new Uint8Array(l));
    return v.reduce((acc, x) => acc + p[x % p.length], "");
};

const sha256 = async (plain) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(plain);
    return window.crypto.subtle.digest('SHA-256', data);
};

const base64encode = (input) =>
    btoa(String.fromCharCode(...new Uint8Array(input)))
        .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

const authenticate = async () => {
    const codeVerifier = generateRandomString(64);
    localStorage.setItem('code_verifier', codeVerifier);
    const hashed = await sha256(codeVerifier);
    const codeChallenge = base64encode(hashed);
    const clientId = (await fetch('/.netlify/functions/spotify-token?clientId=true').then(r => r.json())).client_id;
    const authUrl = new URL("https://accounts.spotify.com/authorize");
    authUrl.search = new URLSearchParams({
        response_type: 'code', client_id: clientId, scope: scopes,
        code_challenge_method: 'S256', code_challenge: codeChallenge,
        redirect_uri: redirectUri, show_dialog: 'true'
    }).toString();
    window.location.href = authUrl.toString();
};

const getToken = async (code) => {
    const codeVerifier = localStorage.getItem('code_verifier');
    const clientId = (await fetch('/.netlify/functions/spotify-token?clientId=true').then(r => r.json())).client_id;
    const response = await fetch("https://accounts.spotify.com/api/token", {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: clientId, grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: codeVerifier }),
    });
    const data = await response.json();
    if (data.access_token) {
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('token_expiry', Date.now() + 3600 * 1000);
        localStorage.removeItem('code_verifier');
        userToken = data.access_token;
        window.history.replaceState({}, document.title, window.location.pathname);
        loginBtn.style.display = 'none';
        setupUI.style.display = 'flex';
        initSpotifyPlayer();
    }
};

function initSpotifyPlayer() {
    if (!userToken) return;
    if (player) player.disconnect();
    player = new Spotify.Player({
        name: 'Music Quiz Player',
        getOAuthToken: cb => { cb(userToken); },
        volume: volumeSlider.value / 100
    });
    player.addListener('ready', ({ device_id }) => {
        deviceId = device_id;
        playBtn.disabled = false;
        nextRoundBtn.disabled = false;
    });
    player.addListener('player_state_changed', state => {
        if (state && !state.paused && expectedPlaying) {
            expectedPlaying = false;
            ProgressAnim.start(playDurations[currentRound], timeProgressPercents[currentRound]);
            pauseTimeout = setTimeout(() => player.pause(), playDurations[currentRound] * 1000 + 500);
        }
    });
    player.connect();
}

window.onSpotifyWebPlaybackSDKReady = () => { if (userToken) initSpotifyPlayer(); };

function updateVolumeFill() {
    volumeSlider.style.setProperty('--vol', volumeSlider.value + '%');
}
updateVolumeFill();

volumeSlider.addEventListener('input', () => {
    updateVolumeFill();
    if (player) player.setVolume(volumeSlider.value / 100);
});

function returnToSetup() {
    clearTimeout(pauseTimeout);
    ProgressAnim.stop();
    if (player) player.pause();
    gameUI.style.display = 'none';
    setupUI.style.display = userToken ? 'flex' : 'none';
    loginBtn.style.display = userToken ? 'none' : 'block';
    applyCoverUI();
    playlistTracks = [];
    sessionResults = [];
    currentTrackIndex = 0;
}

window.addEventListener('hashchange', () => {
    if (window.location.hash !== '#gra' && gameUI.style.display !== 'none') {
        returnToSetup();
    }
});

async function startOgMode() {
    if (ogGateUI) ogGateUI.style.display = 'none';
    const code = urlParams.get('code');
    if (code) {
        await fetchSpotifyToken();
        await getToken(code);
        return;
    }
    if (userToken) {
        await fetchSpotifyToken();
        initSpotifyPlayer();
        setupUI.style.display = 'flex';
    } else {
        loginBtn.style.display = 'block';
    }
}

async function init() {
    if (window.location.hash === '#gra') {
        window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
    }
    const code = urlParams.get('code');
    let unlocked = false;
    try { unlocked = sessionStorage.getItem('qsk_og_unlocked') === '1'; } catch {}

    if (code || unlocked || !ogGateUI) {
        await startOgMode();
        return;
    }

    ogGateUI.style.display = 'flex';
    setTimeout(() => ogGateInput && ogGateInput.focus(), 50);

    const checkGate = () => {
        const expected = (ogGateUI.dataset.pass || '').trim().toLowerCase();
        const entered  = (ogGateInput.value || '').trim().toLowerCase();
        if (entered === expected) {
            try { sessionStorage.setItem('qsk_og_unlocked', '1'); } catch {}
            ogGateError.textContent = '';
            startOgMode();
        } else {
            ogGateError.textContent = 'Nieprawidłowe hasło.';
            ogGateInput.value = '';
            ogGateInput.focus();
        }
    };

    ogGateBtn.addEventListener('click', checkGate);
    ogGateInput.addEventListener('keydown', e => { if (e.key === 'Enter') checkGate(); });
}

init();

loginBtn.addEventListener('click', authenticate);
hideLengthToggle.addEventListener('change', () => updateSecretDisplay());

playlistInput.addEventListener('keydown', e => { if (e.key === 'Enter') loadPlaylistBtn.click(); });
guessInput.addEventListener('keydown',   e => { if (e.key === 'Enter') submitGuessBtn.click(); });

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

loadPlaylistBtn.addEventListener('click', async () => {
    if (!spotifyToken) await fetchSpotifyToken();
    if (!spotifyToken) { alert("Błąd połączenia z Spotify. Odśwież stronę."); return; }

    loadPlaylistBtn.disabled = true;
    loadPlaylistBtn.textContent = 'Ładowanie...';

    const url = playlistInput.value;
    let id = null;

    if (url.includes('album/')) {
        id = url.split('album/')[1].split('?')[0];
    }

    if (!id) {
        alert("Wklej poprawny link do albumu.");
        loadPlaylistBtn.disabled = false;
        loadPlaylistBtn.textContent = 'Zatwierdź album';
        return;
    }

    const endpoint = `https://api.spotify.com/v1/albums/${id}`;

    try {
        const response = await fetch(endpoint, { headers: { 'Authorization': `Bearer ${spotifyToken}` } });
        if (!response.ok) {
            if (response.status === 429) alert(`Spotify rate limit – poczekaj ${response.headers.get('Retry-After') || '30'}s.`);
            else if (response.status === 401) { await fetchSpotifyToken(); alert("Token odświeżony, spróbuj ponownie."); }
            else alert(`Błąd ${response.status}.`);
            return;
        }
        const data = await response.json();
        currentAlbumCover = (data.images && (data.images[1]?.url || data.images[0]?.url)) || '';
        currentAlbumName = data.name || 'Album Spotify';
        const items = (data.tracks && data.tracks.items) || [];
        playlistTracks = items.filter(t => t && t.uri);

        if (playlistTracks.length === 0) { alert("Nie znaleziono utworów."); return; }

        isAlbumMode = true;
        if (window.PlayedTracks) {
            const playedSet = window.PlayedTracks.getSet();
            const unplayed = playlistTracks.filter(t => !playedSet.has(window.PlayedTracks.makeKey(t.artists[0]?.name, t.name)));
            if (unplayed.length > 0) playlistTracks = unplayed;
        }
        shuffleArray(playlistTracks);
        sessionResults = [];
        setupUI.style.display = 'none';
        gameUI.style.display = 'flex';
        applyCoverUI();
        window.location.hash = 'gra';
        currentTrackIndex = 0;
        loadNextSongData();
    } catch (e) {
        console.error(e);
        alert("Błąd podczas ładowania albumu.");
    } finally {
        loadPlaylistBtn.disabled = false;
        loadPlaylistBtn.textContent = 'Zatwierdź album';
    }
});

function updateTimeProgress() {
    timeProgressFill.style.width = timeProgressPercents[currentRound] + '%';
}

function loadNextSongData() {
    ProgressAnim.stop();
    isTransitioning = false;
    if (deviceId) {
        playBtn.disabled = false;
        nextRoundBtn.disabled = false;
    }
    submitGuessBtn.disabled = false;
    currentRound = 0;
    timeDisplay.textContent = playDurations[0];
    updateTimeProgress();
    const track = playlistTracks[currentTrackIndex];
    currentTitle = track.name;
    currentArtist = track.artists[0].name;
    isArtistGuessed = isAlbumMode;
    isTitleGuessed = false;
    guessInput.value = '';
    updateSecretDisplay();
    if (window.PlayedTracks) window.PlayedTracks.mark(currentArtist, currentTitle);
    loadCover(currentAlbumCover);
    trackCounterDisplay.textContent = `${currentTrackIndex + 1} / ${playlistTracks.length}`;
}

function updateSecretDisplay() {
    const hideLength = hideLengthToggle.checked;
    const mask = t => hideLength ? '*****' : t.replace(/[\p{L}\d]/gu, '*');
    secretText.textContent = `${isArtistGuessed ? currentArtist : mask(currentArtist)} - ${isTitleGuessed ? currentTitle : mask(currentTitle)}`;
}

function clean(str) { return str.toLowerCase().replace(/[^\p{L}\d\s]/gu, ""); }

submitGuessBtn.addEventListener('click', () => {
    if (isTransitioning) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const inputWords = clean(guessInput.value).split(/\s+/).filter(w => w.length > 0);
    if (!isArtistGuessed && clean(currentArtist).split(/\s+/).some(w => inputWords.includes(w))) isArtistGuessed = true;
    if (!isTitleGuessed && clean(currentTitle).split(/\s+/).some(w => inputWords.includes(w))) isTitleGuessed = true;
    guessInput.value = '';
    updateSecretDisplay();
    if (isArtistGuessed && isTitleGuessed) {
        isTransitioning = true;
        playBtn.disabled = true;
        submitGuessBtn.disabled = true;
        nextRoundBtn.disabled = true;
        coverRevealed = true;
        renderCover();
        playSuccessSound(); triggerEdgeGlow();
        recordResult(currentArtist, currentTitle, true, currentRound, playDurations[currentRound]);
        setTimeout(() => nextSong(), 2000);
    }
});

function nextSong(failed = false) {
    if (failed) recordResult(currentArtist, currentTitle, false, null, null);
    currentTrackIndex++;
    if (currentTrackIndex >= playlistTracks.length) {
        if (window.QuizHistory) {
            window.QuizHistory.saveGame({
                mode: 'Tryb OG',
                label: currentAlbumName || 'Album Spotify',
                popularity: null,
                tracks: sessionResults,
            });
        }
        if (window.location.hash === '#gra') window.history.back();
        else returnToSetup();
        return;
    }
    loadNextSongData();
}

playBtn.addEventListener('click', () => {
    if (isTransitioning) return;
    playBtn.disabled = true;
    setTimeout(() => { if (!isTransitioning) playBtn.disabled = false; }, 200);

    if (!deviceId || !userToken) { localStorage.clear(); location.reload(); return; }
    clearTimeout(pauseTimeout);
    ProgressAnim.stop();
    expectedPlaying = true;
    fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
        method: 'PUT',
        body: JSON.stringify({ uris: [playlistTracks[currentTrackIndex].uri], position_ms: 0 }),
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userToken}` },
    });
});

nextRoundBtn.addEventListener('click', () => {
    if (isTransitioning) return;
    nextRoundBtn.disabled = true;

    clearTimeout(pauseTimeout);
    ProgressAnim.stop();
    if (player) player.pause();

    if (currentRound < playDurations.length - 1) {
        setTimeout(() => { if (!isTransitioning) nextRoundBtn.disabled = false; }, 200);
        currentRound++;
        timeDisplay.textContent = playDurations[currentRound];
        updateTimeProgress();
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
});
