import chroma from 'https://esm.sh/chroma-js@3.2.0';

/**
 * Generate a random hex color.
 */
export function randomColor() {
    return chroma.random().hex();
}

/**
 * Clamp a hue to 0–360 range.
 */
function normalizeHue(h) {
    return ((h % 360) + 360) % 360;
}

/**
 * Generate tint/shade variations of a base hex color.
 * Returns `count` colors ranging from lighter to darker.
 */
function generateVariations(hex, count) {
    if (count <= 0) return [];
    if (count === 1) return [hex];

    const base = chroma(hex);
    const colors = [];
    // Spread lightness between 0.3 and 0.8
    for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const l = 0.3 + t * 0.5;
        const s = base.get('hsl.s');
        const h = base.get('hsl.h');
        colors.push(chroma.hsl(h, s, l).hex());
    }
    return colors;
}

/**
 * Distribute `totalSlots` slots among `hueCount` main hues.
 * Returns an array of counts, e.g. [2, 2, 1] for 5 slots, 3 hues.
 */
function distributeSlots(totalSlots, hueCount) {
    const base = Math.floor(totalSlots / hueCount);
    const remainder = totalSlots % hueCount;
    const result = [];
    for (let i = 0; i < hueCount; i++) {
        result.push(base + (i < remainder ? 1 : 0));
    }
    return result;
}

// ─── Harmony Generators ──────────────────────────────────────────

function analogous(baseHex, count) {
    const base = chroma(baseHex);
    const hue = base.get('hsl.h');
    const sat = base.get('hsl.s');
    const lig = base.get('hsl.l');
    const step = 30;
    const startHue = hue - step * Math.floor(count / 2);

    const colors = [];
    for (let i = 0; i < count; i++) {
        const h = normalizeHue(startHue + i * step);
        // Vary lightness slightly for visual interest
        const lightVariation = (i - Math.floor(count / 2)) * 0.04;
        const l = Math.min(0.85, Math.max(0.2, lig + lightVariation));
        colors.push(chroma.hsl(h, sat, l).hex());
    }
    return colors;
}

function complementary(baseHex, count) {
    const base = chroma(baseHex);
    const hue = base.get('hsl.h');
    const sat = base.get('hsl.s');

    const hue1 = hue;
    const hue2 = normalizeHue(hue + 180);

    const slots = distributeSlots(count, 2);
    const colors1 = generateVariations(chroma.hsl(hue1, sat, 0.5).hex(), slots[0]);
    const colors2 = generateVariations(chroma.hsl(hue2, sat, 0.5).hex(), slots[1]);

    return [...colors1, ...colors2];
}

function triadic(baseHex, count) {
    const base = chroma(baseHex);
    const hue = base.get('hsl.h');
    const sat = base.get('hsl.s');

    const hues = [hue, normalizeHue(hue + 120), normalizeHue(hue + 240)];
    const slots = distributeSlots(count, 3);

    let colors = [];
    for (let i = 0; i < 3; i++) {
        const variations = generateVariations(chroma.hsl(hues[i], sat, 0.5).hex(), slots[i]);
        colors = colors.concat(variations);
    }
    return colors;
}

function splitComplementary(baseHex, count) {
    const base = chroma(baseHex);
    const hue = base.get('hsl.h');
    const sat = base.get('hsl.s');

    const hues = [
        hue,
        normalizeHue(hue + 150),
        normalizeHue(hue + 210),
    ];
    const slots = distributeSlots(count, 3);

    let colors = [];
    for (let i = 0; i < 3; i++) {
        const variations = generateVariations(chroma.hsl(hues[i], sat, 0.5).hex(), slots[i]);
        colors = colors.concat(variations);
    }
    return colors;
}

function tetradic(baseHex, count) {
    const base = chroma(baseHex);
    const hue = base.get('hsl.h');
    const sat = base.get('hsl.s');

    const hues = [
        hue,
        normalizeHue(hue + 90),
        normalizeHue(hue + 180),
        normalizeHue(hue + 270),
    ];
    const slots = distributeSlots(count, 4);

    let colors = [];
    for (let i = 0; i < 4; i++) {
        const variations = generateVariations(chroma.hsl(hues[i], sat, 0.5).hex(), slots[i]);
        colors = colors.concat(variations);
    }
    return colors;
}

function monochromatic(baseHex, count) {
    const base = chroma(baseHex);
    const hue = base.get('hsl.h');
    const sat = base.get('hsl.s');

    const colors = [];
    for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const l = 0.2 + t * 0.6;
        const s = Math.max(0.15, sat - (Math.abs(t - 0.5) * 0.3));
        colors.push(chroma.hsl(hue, s, l).hex());
    }
    return colors;
}

// ─── Public API ──────────────────────────────────────────────────

const HARMONY_MODES = {
    analogous,
    complementary,
    triadic,
    'split-complementary': splitComplementary,
    tetradic,
    monochromatic,
};

export const MODES = Object.keys(HARMONY_MODES);

/**
 * Generate a palette of `count` colors using the given harmony `mode`.
 * Respects locked colors: `lockedColors` is an array of length `count`,
 * where each element is either a hex string (locked) or null (unlocked).
 */
export function generatePalette(mode, count, lockedColors = []) {
    // Pick a base color: prefer the first locked color, otherwise random
    let baseHex = null;
    for (let i = 0; i < count; i++) {
        if (lockedColors[i]) {
            baseHex = lockedColors[i];
            break;
        }
    }
    if (!baseHex) {
        baseHex = randomColor();
    }

    const generator = HARMONY_MODES[mode] || HARMONY_MODES.analogous;
    const generated = generator(baseHex, count);

    // Merge: keep locked, replace unlocked
    const result = [];
    for (let i = 0; i < count; i++) {
        result.push(lockedColors[i] || generated[i] || randomColor());
    }
    return result;
}

/**
 * Shuffle: generate fully random colors for unlocked slots.
 */
export function shufflePalette(count, lockedColors = []) {
    const result = [];
    for (let i = 0; i < count; i++) {
        result.push(lockedColors[i] || randomColor());
    }
    return result;
}
