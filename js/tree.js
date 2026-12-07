/**
 * 树身：装饰物（方块 / 球 / 拐杖糖）、顶端的星星、悬浮星尘。
 * 支持实时切换 gold / rose / ice 主题配色。
 */
import * as THREE from 'three';
import { CONFIG, STATE, THEMES } from './config.js';
import { mainGroup, camera, clock } from './scene.js';
import { Particle, particleSystem, registerInstancedMesh } from './particle.js';
import { createCaneTexture } from './utils.js';

let star = null;
let dustMat = null;
let treeMats = null;

export function createTree() {
    const t = THEMES[STATE.theme] || THEMES.gold;
    const caneCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.5, 0),
        new THREE.Vector3(0, 0.3, 0),
        new THREE.Vector3(0.1, 0.5, 0),
        new THREE.Vector3(0.3, 0.4, 0),
    ]);

    const geo = {
        sphere: new THREE.SphereGeometry(0.5, 32, 32),
        box: new THREE.BoxGeometry(0.55, 0.55, 0.55),
        cane: new THREE.TubeGeometry(caneCurve, 16, 0.08, 8, false),
    };

    treeMats = {
        gold: new THREE.MeshStandardMaterial({
            color: t.primary,
            metalness: 1.0, roughness: 0.1,
            envMapIntensity: 2.0,
            emissive: t.primary, emissiveIntensity: 0.25,
        }),
        green: new THREE.MeshStandardMaterial({
            color: t.secondary,
            metalness: 0.2, roughness: 0.8,
            emissive: t.secondary, emissiveIntensity: 0.25,
        }),
        red: new THREE.MeshPhysicalMaterial({
            color: t.accent,
            metalness: 0.3, roughness: 0.2, clearcoat: 1.0,
            emissive: t.accent, emissiveIntensity: 0.25,
        }),
        cane: new THREE.MeshStandardMaterial({ map: createCaneTexture(), roughness: 0.4 }),
    };

    const kinds = [
        { type: 'BOX',          geo: geo.box,    mat: treeMats.green, weight: 0.40 },
        { type: 'GOLD_BOX',     geo: geo.box,    mat: treeMats.gold,  weight: 0.30 },
        { type: 'GOLD_SPHERE',  geo: geo.sphere, mat: treeMats.gold,  weight: 0.22 },
        { type: 'RED',          geo: geo.sphere, mat: treeMats.red,   weight: 0.05 },
        { type: 'CANE',         geo: geo.cane,   mat: treeMats.cane,  weight: 0.03 },
    ];

    const assignments = rollKinds(kinds, CONFIG.particles.count);

    kinds.forEach((kind, k) => {
        const total = assignments[k];
        if (!total) return;

        const instanced = makeInstancedMesh(kind.geo, kind.mat, total);

        for (let i = 0; i < total; i++) {
            const holder = new THREE.Object3D();
            holder.scale.setScalar(0.4 + Math.random() * 0.5);
            holder.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
            particleSystem.push(new Particle(holder, kind.type, false, { mesh: instanced, index: i }));
        }
    });

    star = createStar(t);
    mainGroup.add(star);
}

export function applyThemeToTree(themeKey) {
    const t = THEMES[themeKey] || THEMES.gold;
    if (treeMats) {
        treeMats.gold.color.setHex(t.primary);
        treeMats.gold.emissive.setHex(t.primary);
        treeMats.green.color.setHex(t.secondary);
        treeMats.green.emissive.setHex(t.secondary);
        treeMats.red.color.setHex(t.accent);
        treeMats.red.emissive.setHex(t.accent);
    }
    if (star) {
        star.material.color.setHex(t.star);
        star.material.emissive.setHex(t.starEmissive);
    }
    if (dustMat) {
        dustMat.color.setHex(t.dust);
    }
}

function rollKinds(kinds, total) {
    const counts = new Array(kinds.length).fill(0);
    for (let i = 0; i < total; i++) {
        let r = Math.random();
        let k = 0;
        while (k < kinds.length - 1 && (r -= kinds[k].weight) >= 0) k++;
        counts[k]++;
    }
    return counts;
}

function makeInstancedMesh(geometry, material, count) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mainGroup.add(mesh);
    return registerInstancedMesh(mesh);
}

export function updateStar() {
    if (!star) return;
    star.lookAt(camera.position);
    star.material.emissiveIntensity = 1.0 + 0.35 * Math.sin(clock.elapsedTime * 1.6);
}

function createStar(theme) {
    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = 1.5;
    const innerRadius = 0.7;

    for (let i = 0; i < points * 2; i++) {
        const angle = (i * Math.PI) / points + Math.PI / 2;
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.4,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.1,
        bevelSegments: 2,
    });
    geometry.center();

    const material = new THREE.MeshStandardMaterial({
        color: theme.star,
        emissive: theme.starEmissive, emissiveIntensity: 1.0,
        metalness: 1.0, roughness: 0,
    });

    const starMesh = new THREE.Mesh(geometry, material);
    starMesh.position.set(0, CONFIG.particles.treeHeight / 2 + 1.2, 0);
    return starMesh;
}

export function createDust() {
    const count = CONFIG.particles.dustCount;
    if (!count) return;
    const t = THEMES[STATE.theme] || THEMES.gold;

    const geometry = new THREE.TetrahedronGeometry(0.08, 0);
    dustMat = new THREE.MeshBasicMaterial({ color: t.dust, transparent: true, opacity: 0.8 });
    const instanced = makeInstancedMesh(geometry, dustMat, count);

    for (let i = 0; i < count; i++) {
        const holder = new THREE.Object3D();
        holder.scale.setScalar(0.5 + Math.random());
        particleSystem.push(new Particle(holder, 'DUST', true, { mesh: instanced, index: i }));
    }
}
