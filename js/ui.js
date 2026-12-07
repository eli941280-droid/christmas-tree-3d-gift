/**
 * 界面交互：加载遮罩、专属祝福渲染、触控胶囊、换配色、音乐开关、祝福信、导出贺卡、快捷键。
 */
import { STATE, THEMES } from './config.js';
import { handleImageUpload, focusNextPhoto } from './photos.js';
import { saveImage } from './capture.js';
import { isDemoMode } from './demo.js';
import { setSceneThemeColors } from './scene.js';
import { applyThemeToTree } from './tree.js';
import { toggleMusic, startMusicIfEnabled, isMusicPlaying } from './audio.js';

const SEEN_KEY = 'grand-luxury-tree:onboarded:v2';
const THEME_ORDER = Object.keys(THEMES);

let statusEl = null;
let debugEl = null;
let onboardingEl = null;
let letterModalEl = null;

export function initUI() {
    statusEl = document.getElementById('status-info');
    debugEl = document.getElementById('debug-info');
    onboardingEl = document.getElementById('onboarding');
    letterModalEl = document.getElementById('letter-modal');

    renderCustomTexts();
    syncThemeUI(STATE.theme);
    syncModeUI();

    document.getElementById('file-input').addEventListener('change', handleImageUpload);
    document.getElementById('folder-input').addEventListener('change', handleImageUpload);
    document.getElementById('save-btn').addEventListener('click', onSave);
    document.getElementById('theme-btn').addEventListener('click', cycleTheme);
    document.getElementById('music-btn').addEventListener('click', onToggleMusic);
    document.getElementById('help-btn').addEventListener('click', () => toggleOnboarding(true));
    document.getElementById('onboarding-close').addEventListener('click', onStartExperience);
    document.getElementById('letter-close').addEventListener('click', () => toggleLetter(false));
    document.getElementById('restore-ui-btn').addEventListener('click', () => {
        document.body.classList.remove('ui-hidden-all');
    });

    document.getElementById('mode-dock').addEventListener('click', onDockClick);
    window.addEventListener('keydown', onKeyDown);

    syncMusicBtn();

    if (isDemoMode()) {
        document.body.classList.add('demo-mode');
        return;
    }
    if (!hasSeenOnboarding()) {
        toggleOnboarding(true);
    }
}

function renderCustomTexts() {
    const mainTitle = document.getElementById('main-title');
    const subTitle = document.getElementById('sub-title');
    const recipient = document.getElementById('letter-recipient');
    const body = document.getElementById('letter-body');
    const sig = document.getElementById('letter-signature');

    if (mainTitle) mainTitle.textContent = STATE.custom.title || 'Merry Christmas';
    if (subTitle) {
        if (STATE.custom.subtitle) {
            subTitle.textContent = STATE.custom.subtitle;
            subTitle.hidden = false;
        } else {
            subTitle.hidden = true;
        }
    }
    if (recipient) recipient.textContent = `致 ${STATE.custom.recipient || '你'}`;
    if (body) body.textContent = STATE.custom.message || '愿星光与初雪，如约落在你身边。';
    if (sig) sig.textContent = STATE.custom.signature || '';
}

export function syncThemeUI(themeKey) {
    const key = Object.prototype.hasOwnProperty.call(THEMES, themeKey) ? themeKey : 'gold';
    STATE.theme = key;
    document.body.classList.remove('theme-gold', 'theme-rose', 'theme-ice');
    document.body.classList.add(`theme-${key}`);
    const btn = document.getElementById('theme-btn');
    if (btn) btn.textContent = THEMES[key].label;
    setSceneThemeColors(key);
    applyThemeToTree(key);
}

function cycleTheme() {
    const idx = THEME_ORDER.indexOf(STATE.theme);
    const nextKey = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    syncThemeUI(nextKey);
}

async function onStartExperience() {
    toggleOnboarding(false);
    await startMusicIfEnabled(STATE.custom.music !== false);
    syncMusicBtn();
}

async function onToggleMusic() {
    await toggleMusic();
    syncMusicBtn();
}

function syncMusicBtn() {
    const btn = document.getElementById('music-btn');
    if (btn) btn.textContent = isMusicPlaying() ? '音乐：开' : '音乐：关';
}

function onDockClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'tree') {
        STATE.mode = 'TREE';
        STATE.focusTarget = null;
        syncModeUI();
    } else if (action === 'scatter') {
        STATE.mode = 'SCATTER';
        STATE.focusTarget = null;
        syncModeUI();
    } else if (action === 'focus') {
        focusNextPhoto();
        syncModeUI();
    } else if (action === 'letter') {
        toggleLetter(true);
    } else if (action === 'hide') {
        document.body.classList.add('ui-hidden-all');
    }
}

export function syncModeUI() {
    const map = { TREE: 'tree', SCATTER: 'scatter', FOCUS: 'focus' };
    const activeAction = map[STATE.mode] || 'tree';
    document.querySelectorAll('#mode-dock .dock-btn').forEach((el) => {
        el.classList.toggle('active', el.dataset.action === activeAction);
    });
}

function hasSeenOnboarding() {
    try {
        return localStorage.getItem(SEEN_KEY) === '1';
    } catch {
        return false;
    }
}

function toggleOnboarding(show) {
    if (!onboardingEl) return;
    onboardingEl.hidden = !show;
    if (show) return;
    try {
        localStorage.setItem(SEEN_KEY, '1');
    } catch {
        // ignore
    }
}

function toggleLetter(show) {
    if (!letterModalEl) return;
    letterModalEl.hidden = !show;
}

async function onSave(e) {
    const btn = e.currentTarget;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '生成中…';

    try {
        const ok = await saveImage();
        btn.textContent = ok ? '已保存' : '被拦截';
    } catch (err) {
        console.error('[tree] 保存贺卡失败', err);
        btn.textContent = '失败';
    }

    setTimeout(() => {
        btn.textContent = label;
        btn.disabled = false;
    }, 1600);
}

function onKeyDown(e) {
    if (e.target instanceof HTMLInputElement) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (isDemoMode()) return;

    if (e.key === 'Escape') {
        toggleOnboarding(false);
        toggleLetter(false);
        return;
    }

    switch (e.key.toLowerCase()) {
        case 'h':
            document.body.classList.toggle('ui-hidden-all');
            break;
        case 'd':
            document.body.classList.toggle('debug-visible');
            break;
        case 't':
            STATE.mode = 'TREE';
            STATE.focusTarget = null;
            syncModeUI();
            break;
        case 's':
            STATE.mode = 'SCATTER';
            STATE.focusTarget = null;
            syncModeUI();
            break;
    }
}

export function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
}

export function setDebug(text) {
    if (debugEl) debugEl.textContent = text;
}

export function hideLoader() {
    const loader = document.getElementById('loader');
    if (!loader) return;
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 800);
}
