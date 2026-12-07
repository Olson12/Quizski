// ─────────────────────────────────────────────────────────
//  THEME SYSTEM (Dark = Ink & Terracotta, Light = Warm Paper, Legacy)
//  + Top-to-bottom View Transitions curtain animation
// ─────────────────────────────────────────────────────────
(() => {
    const STORAGE_KEY = 'qsk_theme';
    const VALID = ['dark', 'light', 'legacy'];
    const LABELS = [
        { id: 'dark',   label: 'Dark' },
        { id: 'light',  label: 'Light' },
        { id: 'legacy', label: 'Legacy' },
    ];

    function getSavedTheme() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved && VALID.includes(saved)) return saved;
        } catch {}
        return 'dark'; // Domyślnie Dark (Ink & Terracotta)
    }

    function saveTheme(theme) {
        try { localStorage.setItem(STORAGE_KEY, theme); } catch {}
        document.cookie = `${STORAGE_KEY}=${encodeURIComponent(theme)}; max-age=${30 * 86400}; path=/; SameSite=Lax`;
    }

    function syncCheckboxes(theme) {
        document.querySelectorAll('.theme-menu-cb').forEach(cb => {
            cb.checked = (cb.dataset.themeOpt === theme);
        });
    }

    function setTheme(theme, animate = true) {
        if (!VALID.includes(theme)) return;
        const current = document.documentElement.dataset.theme || 'dark';
        if (current === theme) {
            syncCheckboxes(theme);
            return;
        }

        const apply = () => {
            document.documentElement.dataset.theme = theme;
            saveTheme(theme);
            syncCheckboxes(theme);
        };

        if (animate && typeof document.startViewTransition === 'function') {
            document.startViewTransition(apply);
        } else {
            apply();
        }
    }

    // Ustaw motyw natychmiast przed pierwszym renderem (zero migotania)
    const initialTheme = getSavedTheme();
    document.documentElement.dataset.theme = initialTheme;

    function mountMenuThemeTile() {
        const dropdown = document.getElementById('menuDropdown');
        if (!dropdown || dropdown.querySelector('.menu-theme-tile')) return;

        const tile = document.createElement('div');
        tile.className = 'menu-theme-tile';
        tile.addEventListener('click', (e) => e.stopPropagation());

        const title = document.createElement('div');
        title.className = 'menu-theme-title';
        title.textContent = 'Motyw';
        tile.appendChild(title);

        const list = document.createElement('div');
        list.className = 'menu-theme-options';

        LABELS.forEach(({ id, label }) => {
            const row = document.createElement('label');
            row.className = 'menu-theme-opt';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 'theme-menu-cb';
            cb.dataset.themeOpt = id;
            cb.checked = (document.documentElement.dataset.theme === id);

            cb.addEventListener('change', () => {
                setTheme(id, true);
            });

            const span = document.createElement('span');
            span.textContent = label;

            row.appendChild(span);
            row.appendChild(cb);
            list.appendChild(row);
        });

        tile.appendChild(list);
        dropdown.appendChild(tile);
    }

    document.addEventListener('DOMContentLoaded', () => {
        mountMenuThemeTile();
        syncCheckboxes(document.documentElement.dataset.theme || initialTheme);
    });

    window.QuizTheme = {
        get: () => document.documentElement.dataset.theme || 'dark',
        set: setTheme,
    };
})();
