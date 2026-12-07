/**
 * 导出无水印高清专属圣诞贺卡图（读取定制标题、副标题与落款，彻底去除开源仓库水印）。
 */
import { composer, renderer } from './scene.js';
import { STATE, THEMES } from './config.js';

export async function saveImage() {
    const gl = renderer.domElement;
    composer.render();

    const canvas = document.createElement('canvas');
    canvas.width = gl.width;
    canvas.height = gl.height;
    const ctx = canvas.getContext('2d');

    ctx.drawImage(gl, 0, 0);
    drawGreetingOverlay(ctx, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return false;

    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const filename = `christmas-gift-${stamp}.png`;

    const opened = isIOS() ? window.open(url, '_blank') : clickDownload(url, filename);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return Boolean(opened);
}

function clickDownload(url, filename) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    return true;
}

function isIOS() {
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function drawGreetingOverlay(ctx, width, height) {
    const scale = Math.min(width, height) / 1080;
    const theme = THEMES[STATE.theme] || THEMES.gold;
    const title = STATE.custom.title || 'Merry Christmas';
    const subtitle = STATE.custom.subtitle || '';
    const signature = STATE.custom.signature || '';

    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(252, 238, 167, 0.5)';
    ctx.shadowBlur = 32 * scale;

    const titleSize = Math.round(52 * scale);
    ctx.font = `500 ${titleSize}px "Songti SC", "Noto Serif SC", Georgia, "Times New Roman", serif`;

    const gradient = ctx.createLinearGradient(0, 56 * scale, 0, 56 * scale + titleSize);
    gradient.addColorStop(0, theme.titleGrad[0]);
    gradient.addColorStop(1, theme.titleGrad[1]);
    ctx.fillStyle = gradient;
    ctx.fillText(title, width / 2, (56 + 48) * scale);

    if (subtitle) {
        ctx.shadowBlur = 12 * scale;
        ctx.font = `400 ${Math.round(22 * scale)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.fillStyle = theme.titleGrad[1];
        ctx.fillText(subtitle, width / 2, (56 + 48 + 38) * scale);
    }

    if (signature) {
        ctx.shadowBlur = 0;
        ctx.font = `400 ${Math.round(18 * scale)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.textAlign = 'right';
        ctx.fillText(signature, width - 36 * scale, height - 32 * scale);
    }
}
