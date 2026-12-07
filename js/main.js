/**
 * 入口：加载定制配置 → 初始化场景 → 启动渲染循环 → 后台加载照片与手势模型。
 */
import { CONFIG, STATE, applyQuality, loadCustomConfig } from './config.js';
import { initScene, composer, controls, mainGroup, clock } from './scene.js';
import { createTree, createDust, updateStar } from './tree.js';
import { createSnow, updateSnow } from './snow.js';
import { initPhotos, loadInitialPhotos, photoCount, focusNextPhoto } from './photos.js';
import { updateParticles, particleSystem } from './particle.js';
import { initGestures } from './gestures.js';
import { initUI, hideLoader, setStatus, syncThemeUI, syncModeUI } from './ui.js';
import { initDemo, isDemoMode, updateDemo } from './demo.js';

let manualStepping = false;

async function boot() {
    await loadCustomConfig();
    const tier = applyQuality();
    console.info(
        `[tree] 画质档位：${tier} · 主题：${STATE.theme}`
    );

    initDemo(pickRandomPhoto);

    initScene();
    createTree();
    createDust();
    createSnow();
    initPhotos();
    initUI();

    exposeTestHook();

    animate();
    hideLoader();

    await loadInitialPhotos();

    if (isDemoMode()) return;

    setStatus('正在加载本地手势模型…');
    initGestures().then((ok) => {
        if (ok) return;
        console.info('[tree] 手势未启用，可使用底部按钮或鼠标拖拽交互');
    });
}

function pickRandomPhoto() {
    const photos = particleSystem.filter((p) => p.type === 'PHOTO');
    return photos.length ? photos[Math.floor(Math.random() * photos.length)].mesh : null;
}

function tickFrame(dt) {
    updateDemo(dt, pickRandomPhoto);
    updateRotation(dt);

    mainGroup.updateMatrixWorld(true);
    updateParticles(dt, STATE.mode, STATE.focusTarget);
    updateSnow(dt);
    updateStar();

    controls.update();
    composer.render();
}

function animate() {
    if (!manualStepping) {
        requestAnimationFrame(animate);
    }
    const dt = Math.min(clock.getDelta(), 0.1);
    tickFrame(dt);
}

function updateRotation(dt) {
    if (STATE.mode === 'SCATTER' && STATE.hand.detected) {
        const targetY = STATE.hand.x * Math.PI * 0.9;
        const targetX = STATE.hand.y * Math.PI * 0.25;
        STATE.rotation.y += (targetY - STATE.rotation.y) * 3.0 * dt;
        STATE.rotation.x += (targetX - STATE.rotation.x) * 3.0 * dt;
    } else if (!STATE.userControllingCamera) {
        const spin = STATE.mode === 'TREE' ? 0.3 : 0.1;
        STATE.rotation.y += spin * dt;
        if (STATE.mode === 'TREE') {
            STATE.rotation.x += (0 - STATE.rotation.x) * 2.0 * dt;
        }
    }

    mainGroup.rotation.y = STATE.rotation.y;
    mainGroup.rotation.x = STATE.rotation.x;
}

function exposeTestHook() {
    window.__TREE_APP__ = {
        setMode(mode) {
            if (mode === 'FOCUS') {
                focusNextPhoto();
            } else {
                STATE.mode = mode;
                STATE.focusTarget = null;
            }
            syncModeUI();
        },
        setTheme(key) {
            syncThemeUI(key);
        },
        focusNext() {
            focusNextPhoto();
            syncModeUI();
        },
        hideUI(hide = true) {
            document.body.classList.toggle('ui-hidden-all', hide);
        },
        dismissOnboarding() {
            const ob = document.getElementById('onboarding');
            if (ob) ob.hidden = true;
        },
        getPhotoCount() {
            return photoCount();
        },
        enableManualStep() {
            manualStepping = true;
        },
        step(dt = 1 / 30) {
            tickFrame(dt);
        },
        getState() {
            return { mode: STATE.mode, theme: STATE.theme, photos: photoCount(), custom: STATE.custom };
        },
    };
}

boot();
