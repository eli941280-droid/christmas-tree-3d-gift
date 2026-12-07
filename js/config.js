/**
 * 全局配置、主题与运行时状态。
 */

export const THEMES = {
    gold: {
        label: '午夜香槟金',
        bg: 0x050d1a,
        fog: 0x050d1a,
        primary: 0xffd966,
        secondary: 0x03180a,
        accent: 0x990000,
        star: 0xffdd88,
        starEmissive: 0xffaa00,
        dust: 0xffeebb,
        titleGrad: ['#ffffff', '#eebb66'],
    },
    rose: {
        label: '浪漫樱粉金',
        bg: 0x160916,
        fog: 0x160916,
        primary: 0xffb6d9,
        secondary: 0x3a102a,
        accent: 0xffd1a9,
        star: 0xffe4f2,
        starEmissive: 0xff82b8,
        dust: 0xffd8ea,
        titleGrad: ['#fff7fb', '#ff9ec8'],
    },
    ice: {
        label: '极光冰雪蓝',
        bg: 0x041224,
        fog: 0x041224,
        primary: 0x8be9ff,
        secondary: 0x0b2a4a,
        accent: 0xd9f4ff,
        star: 0xe6fbff,
        starEmissive: 0x4cc9f0,
        dust: 0xcff4ff,
        titleGrad: ['#ffffff', '#7dd3fc'],
    },
};

export const CONFIG = {
    colors: {
        bg: 0x050d1a,
        fog: 0x050d1a,
        champagneGold: 0xffd966,
        deepGreen: 0x03180a,
        accentRed: 0x990000,
    },

    quality: {
        high:   { count: 1500, dustCount: 2000, snowCount: 1000, pixelRatio: 2 },
        medium: { count: 1000, dustCount: 1200, snowCount: 600,  pixelRatio: 1.5 },
        low:    { count: 700,  dustCount: 700,  snowCount: 400,  pixelRatio: 1 },
    },

    particles: {
        treeHeight: 24,
        treeRadius: 8,
    },

    render: {},

    camera: {
        z: 50,
        minDistance: 15,
        maxDistance: 120,
    },

    photos: {
        maxCount: 120,
        loops: 3,
        placeholderCount: 5,
    },

    preload: {
        manifest: './images/manifest.json',
        imageBase: './images/',
        fallbackImages: [],
    },

    gestures: {
        fistExtensionRatio: 1.5,
        openExtensionRatio: 1.7,
        pinchRatio: 0.35,
        minHandSize: 0.02,
    },
};

export const STATE = {
    mode: 'TREE',
    focusTarget: null,
    hand: { detected: false, x: 0, y: 0 },
    rotation: { x: 0, y: 0 },
    userControllingCamera: false,
    theme: 'gold',
    custom: {
        title: 'Merry Christmas',
        subtitle: '',
        recipient: '最特别的你',
        message: '愿今年的初雪与星光，都落在你眼底。\n伸出右手，轻轻一挥，点亮属于我们的专属回忆。',
        signature: '2026 · 专属圣诞记忆',
        theme: 'gold',
        music: true,
    },
};

function sanitizeOrderId(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const clean = raw.trim();
    return /^[a-zA-Z0-9_-]{1,64}$/.test(clean) ? clean : null;
}

/**
 * 加载根目录 custom.json 或订单目录 orders/<id>/custom.json，并合并 URL 安全参数。
 */
export async function loadCustomConfig() {
    const params = new URLSearchParams(location.search);
    const orderId = sanitizeOrderId(params.get('order'));

    let cfgUrl = './custom.json';
    if (orderId) {
        cfgUrl = `./orders/${orderId}/custom.json`;
        CONFIG.preload.manifest = `./orders/${orderId}/images/manifest.json`;
        CONFIG.preload.imageBase = `./orders/${orderId}/images/`;
    }

    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(cfgUrl, { cache: 'no-cache', signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
            const data = await res.json();
            if (data && typeof data === 'object') {
                Object.assign(STATE.custom, data);
            }
        }
    } catch {
        // 配置文件不存在或超时时回退默认配置
    }

    const pTitle = params.get('title');
    const pTo = params.get('to');
    const pMsg = params.get('msg');
    const pSig = params.get('sig');
    const pTheme = params.get('theme');

    if (pTitle) STATE.custom.title = pTitle.slice(0, 40);
    if (pTo) {
        STATE.custom.recipient = pTo.slice(0, 30);
        if (!pTitle) STATE.custom.subtitle = `To ${STATE.custom.recipient} · 专属圣诞星愿`;
    }
    if (pMsg) STATE.custom.message = pMsg.slice(0, 300);
    if (pSig) STATE.custom.signature = pSig.slice(0, 50);

    const chosenTheme = pTheme || STATE.custom.theme || 'gold';
    STATE.theme = Object.prototype.hasOwnProperty.call(THEMES, chosenTheme) ? chosenTheme : 'gold';

    if (STATE.custom.recipient && !STATE.custom.subtitle) {
        STATE.custom.subtitle = `To ${STATE.custom.recipient} · 专属 3D 圣诞树`;
    }
    return STATE.custom;
}

export function applyQuality() {
    const forced = new URLSearchParams(location.search).get('quality');
    const valid = forced !== null && Object.prototype.hasOwnProperty.call(CONFIG.quality, forced);
    const tier = valid ? forced : detectTier();

    const { count, dustCount, snowCount, pixelRatio } = CONFIG.quality[tier];
    Object.assign(CONFIG.particles, { count, dustCount, snowCount });
    Object.assign(CONFIG.render, { pixelRatio });
    CONFIG.activeQuality = tier;

    return tier;
}

function detectTier() {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    const narrow = Math.min(window.innerWidth, window.innerHeight) < 500;

    if (isTouch && (narrow || cores <= 4)) return 'low';
    if (isTouch || cores <= 4) return 'medium';
    return 'high';
}
