/**
 * 責務: 書き出した一式（`CharacterExporter.exportCharacterSet`）を実ファイルに置き、`import` と `draw(ctx)` だけでエディタの描画と同じ絵を描けること、
 * `bounds` がエンジンの焼き付けの条件を満たし描く点を全部含むこと、外の変換で位置関係が変わらないこと、パーツのJS1枚の差し替えで絵と `bounds` が変わることを、
 * 記録する偽の `ctx` で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CharacterExporter } from '../../../js/character/edit/CharacterExporter.js';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';
import { DocumentFileIO, toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { createPart } from '../../../js/character/io/CharacterSerializer.js';
import { buildCanvasArt } from '../../../js/character/core/CanvasArtRules.js';
import { drawCharacterParts } from '../../../js/character/core/CharacterPartRenderer.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/** 偽の `ctx` の記録を比べるときの座標の誤差（`drawImage` の整数の値は誤差なしで比べる）。 */
const TOLERANCE = 1e-9;

/** `ellipse` の命令を比べるための標本の点の数（始まりの角から終わりの角までを等分する）。 */
const ELLIPSE_SAMPLES = 16;

/** 線の外形の点を求めるときの、ベジェ曲線の標本の区間の数。 */
const CURVE_SAMPLES = 16;

/** 丸い角・丸い端の外形の点を求めるときの、円の標本の点の数。 */
const CIRCLE_SAMPLES = 16;

/** 単位の行列（Canvas の初めの変換）。 */
const IDENTITY = Object.freeze({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

/** 線・塗りの設定のうち、`save`・`restore` で戻る物の名前（値の初期値は Canvas と同じ）。 */
const SETTING_DEFAULTS = Object.freeze({
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    strokeStyle: '#000000',
    fillStyle: '#000000',
    globalAlpha: 1,
});

/** エディタの描画に渡す、印の色（このテストの絵には印が出ない）。 */
const MARK_COLORS = Object.freeze({ missing: '#ff0000', empty: '#888888' });

/** 一式のキャラクターの名前。 */
const CHARACTER_NAME = 'fighter';

/**
 * 行列 `m` に変換 `t` を右から掛けた行列を求める（Canvas の `transform` と同じ）。
 * @param {{a: number, b: number, c: number, d: number, e: number, f: number}} m - 今の行列
 * @param {{a: number, b: number, c: number, d: number, e: number, f: number}} t - 掛ける変換
 * @returns {{a: number, b: number, c: number, d: number, e: number, f: number}} 新しい行列
 */
function multiplyMatrix(m, t) {
    return {
        a: m.a * t.a + m.c * t.b,
        b: m.b * t.a + m.d * t.b,
        c: m.a * t.c + m.c * t.d,
        d: m.b * t.c + m.d * t.d,
        e: m.a * t.e + m.c * t.f + m.e,
        f: m.b * t.e + m.d * t.f + m.f,
    };
}

/**
 * 点を行列で写す。
 * @param {{a: number, b: number, c: number, d: number, e: number, f: number}} m - 行列
 * @param {number} x - 写す点の x
 * @param {number} y - 写す点の y
 * @returns {number[]} 写した点 `[x, y]`
 */
function applyMatrix(m, x, y) {
    return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
}

/**
 * 描く命令の記録を、移動 `(dx, dy)` だけずらした写しにする（画面外のキャンバスの記録を、描き先の画素の座標へ移すため）。
 * 記録に残る行列（記録自体の行列とパスの命令ごとの行列）の移動の成分だけに足す。
 * @param {Object} record - 描く命令の記録
 * @param {number} dx - x の移動
 * @param {number} dy - y の移動
 * @returns {Object} ずらした新しい記録
 */
function translateRecord(record, dx, dy) {
    const shift = (m) => ({ ...m, e: m.e + dx, f: m.f + dy });
    const copy = { ...record };
    if (record.matrix !== undefined) {
        copy.matrix = shift(record.matrix);
    }
    if (record.path !== undefined) {
        copy.path = record.path.map((command) => ({ ...command, matrix: shift(command.matrix) }));
    }
    return copy;
}

/**
 * 塗り・線の値の控えを作る（グラデーションは作った引数と色の並びの控え、色の文字列はそのまま）。
 * @param {*} paint - `fillStyle`・`strokeStyle` の値
 * @returns {*} 控え
 */
function snapshotPaint(paint) {
    if (typeof paint === 'object' && paint !== null && paint.isGradient === true) {
        return { gradient: paint.type, args: paint.args.slice(), stops: paint.stops.map((stop) => stop.slice()) };
    }
    return paint;
}

/**
 * 変換・線と塗りの設定・パスの命令・描く命令を記録する偽の `ctx` を作る（このテストの中だけで使う）。
 * 記録するのは描く命令（`stroke`・`fill`・`clip`・`drawImage`）ごとに1つで、その時点のパスの命令（局所の座標と行列）・設定・行列を持つ。
 * `ctx.canvas` は `ownerDocument.createElement` だけを持ち、幅・高さは持たない（不透明度の範囲を描き先の大きさで切らせないため）。
 * 作った要素の `getContext('2d')` は同じ作りの偽の `ctx` を返し、`drawImage(要素, x, y)` のとき、その記録を `(x, y)` ずらして描き先の記録へ移してから、`drawImage` の記録を足す。
 * @returns {{ctx: Object, records: Array<Object>, readState: function(): {matrix: Object, settings: Object, depth: number}}}
 *   偽の `ctx`・描く命令の記録（共有の配列）・今の状態（行列・設定・`save` の積み重ね）を読む関数
 */
function createRecordingContext() {
    const records = [];
    const settings = { ...SETTING_DEFAULTS, lineDash: [] };
    const stack = [];
    let matrix = { ...IDENTITY };
    let path = [];
    const ctx = {};

    const copySettings = () => ({ ...settings, lineDash: settings.lineDash.slice() });
    const addPath = (name) => (...args) => {
        path.push({ name, args, matrix: { ...matrix } });
    };
    const makeGradient = (type) => (...args) => ({
        isGradient: true,
        type,
        args,
        stops: [],
        addColorStop(offset, color) {
            this.stops.push([offset, color]);
        },
    });

    for (const name of Object.keys(SETTING_DEFAULTS)) {
        Object.defineProperty(ctx, name, {
            get() {
                return settings[name];
            },
            set(value) {
                settings[name] = value;
            },
        });
    }
    for (const name of ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'rect', 'closePath']) {
        ctx[name] = addPath(name);
    }
    ctx.beginPath = () => {
        path = [];
    };
    ctx.setLineDash = (list) => {
        settings.lineDash = Array.from(list);
    };
    ctx.getLineDash = () => settings.lineDash.slice();
    ctx.save = () => {
        stack.push({ matrix: { ...matrix }, settings: copySettings() });
    };
    ctx.restore = () => {
        const saved = stack.pop();
        if (saved !== undefined) {
            matrix = saved.matrix;
            Object.assign(settings, saved.settings);
        }
    };
    ctx.transform = (a, b, c, d, e, f) => {
        matrix = multiplyMatrix(matrix, { a, b, c, d, e, f });
    };
    ctx.setTransform = (a, b, c, d, e, f) => {
        matrix = { a, b, c, d, e, f };
    };
    ctx.getTransform = () => ({ ...matrix });
    ctx.translate = (x, y) => ctx.transform(1, 0, 0, 1, x, y);
    ctx.rotate = (angle) => ctx.transform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0);
    ctx.scale = (x, y) => ctx.transform(x, 0, 0, y, 0, 0);
    ctx.createLinearGradient = makeGradient('linear');
    ctx.createRadialGradient = makeGradient('radial');
    ctx.stroke = () => {
        records.push({
            op: 'stroke',
            style: {
                strokeStyle: snapshotPaint(settings.strokeStyle),
                lineWidth: settings.lineWidth,
                lineCap: settings.lineCap,
                lineJoin: settings.lineJoin,
                miterLimit: settings.miterLimit,
                lineDash: settings.lineDash.slice(),
                globalAlpha: settings.globalAlpha,
            },
            path: path.slice(),
            matrix: { ...matrix },
        });
    };
    ctx.fill = (rule = 'nonzero') => {
        records.push({
            op: 'fill',
            rule,
            style: { fillStyle: snapshotPaint(settings.fillStyle), globalAlpha: settings.globalAlpha },
            path: path.slice(),
            matrix: { ...matrix },
        });
    };
    ctx.clip = (rule = 'nonzero') => {
        records.push({ op: 'clip', rule, path: path.slice(), matrix: { ...matrix } });
    };
    ctx.drawImage = (element, x, y) => {
        for (const record of element.records) {
            records.push(translateRecord(record, x, y));
        }
        records.push({ op: 'drawImage', globalAlpha: settings.globalAlpha, image: { width: element.width, height: element.height, x, y } });
    };
    ctx.canvas = {
        ownerDocument: {
            createElement(tag) {
                const layer = createRecordingContext();
                return { tag, width: 0, height: 0, records: layer.records, getContext: () => layer.ctx };
            },
        },
    };
    const readState = () => ({ matrix: { ...matrix }, settings: copySettings(), depth: stack.length });
    return { ctx, records, readState };
}

/**
 * `ellipse` の命令の引数から、局所の座標の標本の点を求める（始まりの角から終わりの角まで `ELLIPSE_SAMPLES` 等分。時計回り）。
 * @param {Array<number>} args - `ellipse(x, y, radiusX, radiusY, rotation, startAngle, endAngle, counterclockwise)` の引数
 * @returns {Array<number[]>} 局所の座標の点 `[x, y]` の並び
 */
function sampleEllipse(args) {
    const [x, y, radiusX, radiusY, rotation, startAngle, endAngle] = args;
    const cosR = Math.cos(rotation);
    const sinR = Math.sin(rotation);
    const points = [];
    for (let i = 0; i <= ELLIPSE_SAMPLES; i++) {
        const angle = startAngle + (endAngle - startAngle) * i / ELLIPSE_SAMPLES;
        const ex = radiusX * Math.cos(angle);
        const ey = radiusY * Math.sin(angle);
        points.push([x + ex * cosR - ey * sinR, y + ex * sinR + ey * cosR]);
    }
    return points;
}

/**
 * パスの命令1つの点（制御点を含む。`ellipse` は標本の点、`rect` は4隅）を、命令を呼んだときの行列で写した座標にする。
 * @param {{name: string, args: Array<number>, matrix: Object}} command - パスの命令の記録
 * @returns {Array<number[]>} 写した点 `[x, y]` の並び（点を持たない命令は空）
 */
function toCommandPoints(command) {
    const { name, args, matrix } = command;
    const map = (x, y) => applyMatrix(matrix, x, y);
    switch (name) {
        case 'moveTo':
        case 'lineTo':
            return [map(args[0], args[1])];
        case 'quadraticCurveTo':
            return [map(args[0], args[1]), map(args[2], args[3])];
        case 'bezierCurveTo':
            return [map(args[0], args[1]), map(args[2], args[3]), map(args[4], args[5])];
        case 'rect':
            return [map(args[0], args[1]), map(args[0] + args[2], args[1]), map(args[0] + args[2], args[1] + args[3]), map(args[0], args[1] + args[3])];
        case 'ellipse':
            return sampleEllipse(args).map(([x, y]) => map(x, y));
        default:
            return [];
    }
}

/**
 * 塗り・線の値の控えを、比べるための値にする（グラデーションは、作った引数の点を塗った時点の行列で写した座標と色の並び）。
 * @param {*} paint - `snapshotPaint` の結果
 * @param {Object} matrix - 塗った（線を引いた）時点の行列
 * @returns {*} 比べるための値
 */
function toComparablePaint(paint, matrix) {
    if (typeof paint !== 'object' || paint === null) {
        return paint;
    }
    const a = paint.args;
    const points = paint.gradient === 'linear'
        ? [applyMatrix(matrix, a[0], a[1]), applyMatrix(matrix, a[2], a[3])]
        : [applyMatrix(matrix, a[0], a[1]), applyMatrix(matrix, a[0] + a[2], a[1]), applyMatrix(matrix, a[3], a[4]), applyMatrix(matrix, a[3] + a[5], a[4])];
    return { gradient: paint.gradient, points, stops: paint.stops };
}

/**
 * 描く命令の記録を、比べるための値（命令・設定・各命令の点を行列で写した座標）にする。
 * 行列そのものは入れない（エディタの `transform` と書き出しの `translate`→`rotate`→`scale` で末尾の小数が違っても、写した点で比べるため）。
 * @param {Array<Object>} records - `createRecordingContext` の描く命令の記録
 * @returns {Array<Object>} 比べるための値の並び（`drawImage` の整数の値は `image` に入る）
 */
function toComparable(records) {
    return records.map((record) => {
        if (record.op === 'drawImage') {
            return { op: 'drawImage', globalAlpha: record.globalAlpha, image: { ...record.image } };
        }
        const path = record.path.map((command) => ({ name: command.name, points: toCommandPoints(command) }));
        if (record.op === 'stroke') {
            return { op: 'stroke', style: { ...record.style, strokeStyle: toComparablePaint(record.style.strokeStyle, record.matrix) }, path };
        }
        if (record.op === 'fill') {
            return {
                op: 'fill',
                rule: record.rule,
                style: { fillStyle: toComparablePaint(record.style.fillStyle, record.matrix), globalAlpha: record.style.globalAlpha },
                path,
            };
        }
        return { op: record.op, rule: record.rule, path };
    });
}

/**
 * 比べるための値が合うことを確かめる（数は誤差 `TOLERANCE` まで。`image`（`drawImage` の画素の値）の中の数は誤差なし）。
 * @param {*} actual - 実際の値
 * @param {*} expected - 期待する値
 * @param {string} label - 食い違ったときに出す場所の名前
 * @param {boolean} [exact] - 数を誤差なしで比べるか
 * @param {number} [tolerance] - 数の誤差（既定は `TOLERANCE`）
 * @returns {void}
 */
function assertComparableEqual(actual, expected, label, exact = false, tolerance = TOLERANCE) {
    if (typeof expected === 'number' && typeof actual === 'number') {
        if (exact) {
            assert.equal(actual, expected, label);
        } else {
            assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} vs ${expected}`);
        }
    } else if (Array.isArray(expected)) {
        assert.ok(Array.isArray(actual), `${label}: 配列でない`);
        assert.equal(actual.length, expected.length, `${label}: 長さ`);
        expected.forEach((value, index) => assertComparableEqual(actual[index], value, `${label}[${index}]`, exact, tolerance));
    } else if (typeof expected === 'object' && expected !== null) {
        assert.ok(typeof actual === 'object' && actual !== null, `${label}: オブジェクトでない`);
        assert.deepEqual(Object.keys(actual), Object.keys(expected), `${label}: キー`);
        for (const key of Object.keys(expected)) {
            assertComparableEqual(actual[key], expected[key], `${label}.${key}`, exact || key === 'image', tolerance);
        }
    } else {
        assert.equal(actual, expected, label);
    }
}

/**
 * 図形のアイテムを作る（図形の `id` は公開プロパティへ直接代入する）。
 * @param {Object} shape - 図形
 * @param {string} id - 図形の識別子
 * @returns {Object} 図形のアイテム
 */
function shapeItem(shape, id) {
    shape.id = id;
    return { kind: 'shape', shape, name: id, visible: true, locked: false };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダの識別子
 * @param {Array<Object>} children - 中のアイテム
 * @param {Object} [extra] - 足すキー（`opacity`・`clip`）
 * @returns {Object} フォルダのアイテム
 */
function groupItem(id, children, extra = {}) {
    return { kind: 'group', id, name: id, visible: true, locked: false, children, ...extra };
}

/**
 * 翼のキャンバスの図形・フォルダのアイテムを作る。パーツの原点から左（x が負の向き）へ約 40px 伸び、翼が左右の端を決める。
 * 外側の線（太さ4）の塗りのある四角と、不透明度 50 のフォルダ（線のある四角と円を重ねる）。
 * 内側の線（`'inside'`）は入れない：内側の線は2倍の太さで引いて形の内側だけ残す（`clip`）ので、線の外形の点が `bounds`（内側の線は広げない）を超え、
 * 見えない所なのに誤って落ちるため（描く点の確かめは `clip` で切られた所を見分けない）。内側の線の `bounds` は `SpriteSerializer` の既存のテストが確かめている。
 * @param {number} [scale] - 絵の大きさの倍率（座標だけに掛ける。1が通常で、2が大きく直した絵）
 * @returns {Array<Object>} アイテムの並び
 */
function buildWingItems(scale = 1) {
    const k = scale;
    return [
        shapeItem(new Rect(-40 * k, -6 * k, -4 * k, 10 * k, '#1a3a8a', 4, '#6fa8ff', 'outside'), 'wing-outer'),
        groupItem('wing-folder', [
            shapeItem(new Rect(-36 * k, -4 * k, -18 * k, 6 * k, '#ffd800', 2, '#cc3300'), 'wing-rect'),
            shapeItem(new Ellipse(-26 * k, 1 * k, -19 * k, 8 * k, 'circle', '#003366', 2, '#33ccff'), 'wing-circle'),
        ], { opacity: 50 }),
    ];
}

/**
 * 胴体のキャンバスの図形のアイテムを作る。とがった角（既定の `miter`）の太い線（太さ8）の閉じた三角に線形のグラデーションの塗りと、四角い端（`square`）の開いた線（太さ6）。
 * 三角の先の角は細く、`1 / sin(角/2)` が `miterLimit`（10）以下になる。
 * @returns {Array<Object>} アイテムの並び
 */
function buildBodyItems() {
    const gradient = {
        type: 'linear',
        stops: [{ offset: 0, color: '#ff3b30' }, { offset: 1, color: '#3a1d9e' }],
        origin: { x: -10, y: -50 },
        unitX: { x: 10, y: -50 },
        unitY: { x: -10, y: 20 },
    };
    return [
        shapeItem(new Path([{ x: 0, y: -50 }, { x: 10, y: 20 }, { x: -10, y: 20 }], true, '#101820', 8, '#ff3b30', 'line', 'center', {}, gradient), 'body-triangle'),
        shapeItem(new Path([{ x: -20, y: 30 }, { x: 20, y: 36 }], false, '#222222', 6, null, 'line', 'center', { strokeCap: 'square' }), 'body-line'),
    ];
}

/**
 * 操縦席のキャンバスの図形・フォルダのアイテムを作る。切り抜きのフォルダ（一番下は塗りのある円、上に円からはみ出す線のある四角を2つ）と、
 * 塗りのある開いたパス（版8の開いた線の塗り）。
 * @returns {Array<Object>} アイテムの並び
 */
function buildCockpitItems() {
    return [
        groupItem('cockpit-clip', [
            shapeItem(new Ellipse(0, 0, 14, 14, 'circle', '#202020', 2, '#88ccee'), 'cockpit-circle'),
            shapeItem(new Rect(-22, -6, 2, 4, '#aa0000', 3, null), 'cockpit-rect-a'),
            shapeItem(new Rect(-2, 4, 24, 16, '#00aa00', 3, null), 'cockpit-rect-b'),
        ], { clip: true }),
        shapeItem(new Path([{ x: -8, y: 20 }, { x: 8, y: 24 }, { x: 2, y: 34 }], false, '#333333', 2, '#ffaa00'), 'cockpit-open'),
    ];
}

/**
 * 戦闘機のキャラクターの記録を作る（パーツは後ろほど手前）。
 * 位置は、写した外枠の角が整数ちょうどに乗らない値にする（不透明度の画面外のキャンバスの `floor`・`ceil` が、エディタの `transform` と書き出しの
 * `translate`→`rotate`→`scale` の小数の誤差で割れないように）。
 * @returns {{id: string, name: string, document: {parts: Array<Object>}}} 記録
 */
function buildFighterRecord() {
    const part = (id, canvasId, x, y, extra = {}) => ({ ...createPart({ id, canvasId, canvasName: canvasId.replace('-id', ''), x, y }), ...extra });
    return {
        id: 'fighter-id',
        name: CHARACTER_NAME,
        document: {
            parts: [
                part('part-wing-left', 'wing-id', -14.3, 6.2),
                part('part-wing-right', 'wing-id', 14.3, 6.2, { flipX: true }),
                part('part-body', 'body-id', 0.4, 0.7),
                part('part-cockpit', 'cockpit-id', 0.2, -12.6, { rotation: 30, scaleX: 1.5, scaleY: 0.75 }),
            ],
        },
    };
}

/**
 * 戦闘機のキャンバス3つのアイテムを作る。
 * @param {number} [wingScale] - 翼の絵の大きさの倍率（差し替えの確かめで大きく直した絵を作るため）
 * @returns {Object<string, Array<Object>>} キャンバスの識別子 → アイテムの並び
 */
function buildFighterCanvases(wingScale = 1) {
    return {
        'wing-id': buildWingItems(wingScale),
        'body-id': buildBodyItems(),
        'cockpit-id': buildCockpitItems(),
    };
}

/**
 * 保存先から読んだ形（`DocumentSerializer` の読み込み結果）を作る。
 * @param {Array<Object>} items - アイテムの並び
 * @returns {Object} 読み込み結果（`ok`・`items`・`shapes`・`skipped`）
 */
function readStored(items) {
    return DocumentSerializer.deserialize(DocumentSerializer.serialize(items));
}

/**
 * エディタの手順そのまま（`CharacterEditorSetup` と同じつなぎ）で、戦闘機の一式を書き出して、zip へ入る項目を受け取る。
 * @param {number} [wingScale] - 翼の絵の大きさの倍率
 * @returns {Promise<{entries: Array<{path: string, content: (string|null)}>, record: Object, canvases: Object<string, Array<Object>>, result: Object}>}
 *   zip へ入る項目（`/` で終わるパスはフォルダ）・記録・キャンバスのアイテム・`exportCharacterSet` の結果
 */
async function exportFighterSet(wingScale = 1) {
    const record = buildFighterRecord();
    const canvases = buildFighterCanvases(wingScale);
    const documentFileIO = new DocumentFileIO();
    const downloads = [];
    const operations = new CanvasFileOperations({
        fileIO: {},
        canvasLibrary: { getState: () => ({ loading: false, busy: false, canManage: true, canvases: [] }), onChange: () => {} },
        inserter: {},
        model: { getItems: () => [] },
        prepareInsert: () => {},
    });
    const exporter = new CharacterExporter({
        characterLibrary: { listDocuments: () => [record], listProjectDocuments: () => [record] },
        canvasLibrary: {
            getState: () => ({ canvases: Object.keys(canvases).map((id) => ({ id, name: id.replace('-id', '') })) }),
            readCanvasDocument: async (id) => readStored(canvases[id]),
        },
        buildSpriteModule: (items) => operations.buildSpriteModule(items),
        toCharacterModuleText: (params) => CharacterModuleExporter.toModuleText(params),
        fileIO: {
            toSpriteModuleFileName: (name) => documentFileIO.toSpriteModuleFileName(name),
            toCharacterModuleFileName: (name) => documentFileIO.toCharacterModuleFileName(name),
            toZipFolderName: (name, date) => documentFileIO.toZipFolderName(name, date),
            downloadCharacterModule: () => {
                throw new Error('キャラクターだけのダウンロードは使わない');
            },
            downloadZip: (entries, name, date) => downloads.push({ entries, name, date }),
        },
        toNameKey: toCanvasNameKey,
    });
    const result = await exporter.exportCharacterSet({ characterId: record.id, openCanvas: { id: null, items: [] } });
    assert.equal(result.downloaded, true);
    assert.equal(downloads.length, 1);
    return { entries: downloads[0].entries, record, canvases, result };
}

/**
 * 項目（`/` で終わるパスはフォルダ）を新しい一時フォルダへパスのとおりに書き出す。一時フォルダはテストの終わりに消す。
 * @param {import('node:test').TestContext} t - テストの文脈
 * @param {Array<{path: string, content: (string|null)}>} entries - 書き出す項目
 * @returns {string} 一時フォルダのパス
 */
function writeEntries(t, entries) {
    const root = mkdtempSync(join(tmpdir(), 'ozve-engine-round-trip-'));
    t.after(() => {
        rmSync(root, { recursive: true, force: true });
    });
    for (const entry of entries) {
        if (entry.path.endsWith('/')) {
            mkdirSync(join(root, entry.path), { recursive: true });
        } else {
            mkdirSync(dirname(join(root, entry.path)), { recursive: true });
            writeFileSync(join(root, entry.path), entry.content, 'utf8');
        }
    }
    return root;
}

/**
 * 一式を書き出して実ファイルに置き、包みのフォルダの中のキャラクターファイルを `import` して既定の export を返す。
 * @param {import('node:test').TestContext} t - テストの文脈
 * @param {number} [wingScale] - 翼の絵の大きさの倍率
 * @returns {Promise<{character: Object, entries: Array<Object>, record: Object, canvases: Object<string, Array<Object>>}>}
 *   キャラクターファイルの既定の export・zip の項目・記録・キャンバスのアイテム
 */
async function importFighter(t, wingScale = 1) {
    const exported = await exportFighterSet(wingScale);
    const root = writeEntries(t, exported.entries);
    const characterEntry = exported.entries.find((entry) => entry.path.endsWith('/+' + CHARACTER_NAME + '.js'));
    assert.ok(characterEntry !== undefined, 'キャラクターファイルが項目にある');
    const module = await import(pathToFileURL(join(root, characterEntry.path)).href);
    return { character: module.default, entries: exported.entries, record: exported.record, canvases: exported.canvases };
}

/**
 * エディタのパーツの描画（`drawCharacterParts`）で、記録の絵を偽の `ctx` へ描く。絵の控えは保存先から読んだ形のアイテムから `buildCanvasArt` で作る
 * （`CharacterEditorSetup` が渡す `shapeExtentReader` の口と同じ関数で外枠を求める）。
 * @param {Object} fake - `createRecordingContext` の結果
 * @param {Object} record - キャラクターの記録
 * @param {Object<string, Array<Object>>} canvases - キャンバスの識別子 → アイテムの並び
 * @returns {void}
 */
function drawWithEditor(fake, record, canvases) {
    const arts = {};
    for (const id of Object.keys(canvases)) {
        arts[id] = buildCanvasArt(
            readStored(canvases[id]).items,
            (shapes) => SpriteSerializer.computeShapesBounds(shapes),
            (shapes) => SpriteSerializer.computeShapesGeometryBounds(shapes)
        );
    }
    drawCharacterParts(fake.ctx, record.document.parts, {
        resolveArt: (canvasId) => arts[canvasId],
        viewScale: 1,
        measureShapeBounds: (shape) => SpriteSerializer.computeShapesBounds([shape]),
        measureGroupBounds: (unit) => SpriteSerializer.computeDrawUnitBounds(unit),
        markColors: MARK_COLORS,
    });
}

/**
 * 2次元の向きを長さ1にする（長さがほぼ0なら `null`）。
 * @param {number} x - 向きの x
 * @param {number} y - 向きの y
 * @returns {number[]|null} 単位の向き `[x, y]`、または `null`
 */
function normalizeDirection(x, y) {
    const length = Math.hypot(x, y);
    return length > 1e-12 ? [x / length, y / length] : null;
}

/**
 * 向きの候補を先頭から見て、最初に長さのある物を単位の向きにして返す（接線が0になる制御点の重なりのとき、次の点へ進むため）。
 * @param {Array<number[]>} candidates - 向き `[x, y]` の候補（優先順）
 * @returns {number[]|null} 単位の向き、すべて長さ0なら `null`
 */
function pickDirection(candidates) {
    for (const [x, y] of candidates) {
        const direction = normalizeDirection(x, y);
        if (direction !== null) {
            return direction;
        }
    }
    return null;
}

/**
 * 3次のベジェ曲線の区間を、標本の点と各点の接線の向きを持つ区間にする（始まりの接線は制御点1 − 始点、終わりの接線は終点 − 制御点2。重なるときは次の点）。
 * 標本の間では角を作らない（接線は微分から求め、標本の弦から求めない）。
 * @param {number[]} p0 - 始点
 * @param {number[]} c1 - 制御点1
 * @param {number[]} c2 - 制御点2
 * @param {number[]} p1 - 終点
 * @returns {{start: number[], end: number[], samples: Array<{point: number[], direction: (number[]|null)}>}} 区間
 */
function createBezierSegment(p0, c1, c2, p1) {
    const samples = [];
    for (let i = 0; i <= CURVE_SAMPLES; i++) {
        const t = i / CURVE_SAMPLES;
        const u = 1 - t;
        const point = [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p1[k]);
        let direction;
        if (i === 0) {
            direction = pickDirection([[c1[0] - p0[0], c1[1] - p0[1]], [c2[0] - p0[0], c2[1] - p0[1]], [p1[0] - p0[0], p1[1] - p0[1]]]);
        } else if (i === CURVE_SAMPLES) {
            direction = pickDirection([[p1[0] - c2[0], p1[1] - c2[1]], [p1[0] - c1[0], p1[1] - c1[1]], [p1[0] - p0[0], p1[1] - p0[1]]]);
        } else {
            const derivative = [0, 1].map((k) => 3 * (u * u * (c1[k] - p0[k]) + 2 * u * t * (c2[k] - c1[k]) + t * t * (p1[k] - c2[k])));
            direction = normalizeDirection(derivative[0], derivative[1]);
        }
        samples.push({ point, direction });
    }
    return { start: p0, end: p1, samples };
}

/**
 * 直線の区間を作る（長さ0なら `null`）。
 * @param {number[]} p0 - 始点
 * @param {number[]} p1 - 終点
 * @returns {{start: number[], end: number[], samples: Array<{point: number[], direction: (number[]|null)}>}|null} 区間
 */
function createLineSegment(p0, p1) {
    const direction = normalizeDirection(p1[0] - p0[0], p1[1] - p0[1]);
    if (direction === null) {
        return null;
    }
    return { start: p0, end: p1, samples: [{ point: p0, direction }, { point: p1, direction }] };
}

/**
 * `ellipse` の命令の区間を作る（標本の点は `sampleEllipse` と同じ。接線は角度の微分から求める。標本の進む向きは始まりの角から終わりの角）。
 * @param {Array<number>} args - `ellipse` の引数
 * @returns {{start: number[], end: number[], samples: Array<{point: number[], direction: (number[]|null)}>}} 区間
 */
function createEllipseSegment(args) {
    const [, , radiusX, radiusY, rotation, startAngle, endAngle] = args;
    const sign = endAngle >= startAngle ? 1 : -1;
    const cosR = Math.cos(rotation);
    const sinR = Math.sin(rotation);
    const points = sampleEllipse(args);
    const samples = points.map((point, i) => {
        const angle = startAngle + (endAngle - startAngle) * i / ELLIPSE_SAMPLES;
        const ex = -radiusX * Math.sin(angle) * sign;
        const ey = radiusY * Math.cos(angle) * sign;
        return { point, direction: normalizeDirection(ex * cosR - ey * sinR, ex * sinR + ey * cosR) };
    });
    return { start: points[0], end: points[points.length - 1], samples };
}

/**
 * パスの命令の記録（局所の座標）を、部分パスの並びに分ける。`moveTo`・`rect`・（現在の点が無いときの）`ellipse` で部分パスが始まり、
 * `closePath`・`rect` で閉じる。閉じた部分パスは終点から始点への区間を持つ（長さ0なら持たない）。曲線の区間は標本の点と接線を持つ。
 * @param {Array<{name: string, args: Array<number>, matrix: Object}>} path - パスの命令の記録
 * @returns {Array<{begin: number[], closed: boolean, segments: Array<Object>}>} 部分パスの並び
 */
function splitSubpaths(path) {
    const subpaths = [];
    let current = null;
    const open = (point) => {
        current = { begin: point, point, closed: false, segments: [] };
        subpaths.push(current);
    };
    const ensureOpen = (point) => {
        if (current === null || current.closed) {
            open(current === null ? point : current.begin);
        }
    };
    const add = (segment, end) => {
        if (segment !== null) {
            current.segments.push(segment);
        }
        current.point = end;
    };
    const close = () => {
        add(createLineSegment(current.point, current.begin), current.begin);
        current.closed = true;
    };
    for (const { name, args } of path) {
        switch (name) {
            case 'moveTo':
                open([args[0], args[1]]);
                break;
            case 'lineTo':
                ensureOpen([args[0], args[1]]);
                add(createLineSegment(current.point, [args[0], args[1]]), [args[0], args[1]]);
                break;
            case 'bezierCurveTo':
                ensureOpen([args[0], args[1]]);
                add(createBezierSegment(current.point, [args[0], args[1]], [args[2], args[3]], [args[4], args[5]]), [args[4], args[5]]);
                break;
            case 'quadraticCurveTo': {
                ensureOpen([args[0], args[1]]);
                const p0 = current.point;
                const c = [args[0], args[1]];
                const p1 = [args[2], args[3]];
                const c1 = [p0[0] + 2 / 3 * (c[0] - p0[0]), p0[1] + 2 / 3 * (c[1] - p0[1])];
                const c2 = [p1[0] + 2 / 3 * (c[0] - p1[0]), p1[1] + 2 / 3 * (c[1] - p1[1])];
                add(createBezierSegment(p0, c1, c2, p1), p1);
                break;
            }
            case 'ellipse': {
                const arc = createEllipseSegment(args);
                if (current === null || current.closed) {
                    open(arc.start);
                } else {
                    add(createLineSegment(current.point, arc.start), arc.start);
                }
                add(arc, arc.end);
                break;
            }
            case 'rect': {
                const [x, y, width, height] = args;
                open([x, y]);
                add(createLineSegment([x, y], [x + width, y]), [x + width, y]);
                add(createLineSegment([x + width, y], [x + width, y + height]), [x + width, y + height]);
                add(createLineSegment([x + width, y + height], [x, y + height]), [x, y + height]);
                close();
                break;
            }
            case 'closePath':
                if (current !== null && !current.closed) {
                    close();
                }
                break;
            default:
                break;
        }
    }
    return subpaths;
}

/**
 * 描く命令の記録の、パスの命令の行列がすべて同じことを確かめ、その行列を返す（パスの局所の座標を1つの行列で写すための前提）。
 * 命令が無ければ `null`。グラデーションの塗りは、パスを作った後に行列を変えて `fill` するので、パスの行列は記録自体の行列と違うことがある。
 * @param {{op: string, path: Array<{name: string, matrix: Object}>}} record - `stroke`・`fill` の記録
 * @returns {Object|null} パスの命令の行列
 */
function readPathMatrix(record) {
    if (record.path.length === 0) {
        return null;
    }
    const matrix = record.path[0].matrix;
    for (const command of record.path) {
        for (const key of Object.keys(IDENTITY)) {
            assert.ok(Math.abs(command.matrix[key] - matrix[key]) <= TOLERANCE, `${record.op} のパスの命令 ${command.name} の行列が先頭の命令と違う`);
        }
    }
    return matrix;
}

/**
 * 塗り（`fill`）の記録の、描く点を求める（部分パスの点。曲線は標本の点で、制御点を含めない）。局所の座標をパスの命令の行列で写した座標を返す。
 * @param {{op: string, path: Array<Object>, matrix: Object}} record - `fill` の記録
 * @returns {Array<number[]>} 点 `[x, y]` の並び
 */
function collectFillPoints(record) {
    const matrix = readPathMatrix(record);
    const points = [];
    for (const subpath of splitSubpaths(record.path)) {
        points.push(subpath.begin);
        for (const segment of subpath.segments) {
            for (const sample of segment.samples) {
                points.push(sample.point);
            }
        }
    }
    return points.map(([x, y]) => applyMatrix(matrix, x, y));
}

/**
 * 円の標本の点（中心から半径 `radius`）を局所の座標で求める（丸い角・丸い端の外形の点）。
 * @param {number[]} center - 中心
 * @param {number} radius - 半径
 * @returns {Array<number[]>} 点 `[x, y]` の並び
 */
function sampleCircle(center, radius) {
    const points = [];
    for (let i = 0; i < CIRCLE_SAMPLES; i++) {
        const angle = 2 * Math.PI * i / CIRCLE_SAMPLES;
        points.push([center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)]);
    }
    return points;
}

/**
 * 線（`stroke`）の記録の、線の外形の点を求める。局所の座標（線の太さも局所の値）で求めてから、記録の行列で写す。
 * 区間の標本の点から法線の向きに ±太さ/2。角（命令の境目と閉じた部分パスの始点）は `lineJoin` で決める：
 * `'miter'` は、曲がる角 φ で `1 / cos(φ/2) <= miterLimit` のとき、角の外向き（入る向き − 出る向き）へ 太さ/2 ÷ cos(φ/2) の点、`'round'` は半径 太さ/2 の円の標本。
 * 開いた部分パスの端は `lineCap` で決める：`'square'` は接線の外向きへ 太さ/2 進めた ±太さ/2 の点、`'round'` は円の標本。
 * 破線は見ない（破線の線は全体より小さいので、外形は全体を覆う）。
 * @param {{op: string, path: Array<Object>, matrix: Object, style: Object}} record - `stroke` の記録
 * @returns {{points: Array<number[]>, miterTips: number, squareCapPoints: number}} 写した外形の点・とがった角の点の数・四角い端の点の数
 */
function collectStrokeOutline(record) {
    const pathMatrix = readPathMatrix(record);
    if (pathMatrix !== null) {
        for (const key of Object.keys(IDENTITY)) {
            assert.ok(Math.abs(pathMatrix[key] - record.matrix[key]) <= TOLERANCE, 'stroke の行列がパスの命令の行列と違う（線の太さを局所の座標で求められない）');
        }
    }
    const { lineWidth, lineJoin, lineCap, miterLimit } = record.style;
    const half = lineWidth / 2;
    const local = [];
    let miterTips = 0;
    let squareCapPoints = 0;
    const offsetPoints = (point, direction) => {
        if (direction !== null) {
            local.push([point[0] - direction[1] * half, point[1] + direction[0] * half]);
            local.push([point[0] + direction[1] * half, point[1] - direction[0] * half]);
        }
    };
    const addJoin = (vertex, incoming, outgoing) => {
        if (incoming === null || outgoing === null) {
            return;
        }
        const diffX = incoming[0] - outgoing[0];
        const diffY = incoming[1] - outgoing[1];
        if (Math.hypot(diffX, diffY) < 1e-9) {
            return;
        }
        if (lineJoin === 'round') {
            local.push(...sampleCircle(vertex, half));
        } else if (lineJoin === 'miter') {
            const turn = Math.acos(Math.max(-1, Math.min(1, incoming[0] * outgoing[0] + incoming[1] * outgoing[1])));
            const cosHalf = Math.cos(turn / 2);
            if (cosHalf > 1e-12 && 1 / cosHalf <= miterLimit) {
                const outward = normalizeDirection(diffX, diffY);
                const reach = half / cosHalf;
                local.push([vertex[0] + outward[0] * reach, vertex[1] + outward[1] * reach]);
                miterTips++;
            }
        }
    };
    const addCap = (point, outward) => {
        if (outward === null) {
            return;
        }
        if (lineCap === 'square') {
            const tip = [point[0] + outward[0] * half, point[1] + outward[1] * half];
            offsetPoints(tip, outward);
            squareCapPoints += 2;
        } else if (lineCap === 'round') {
            local.push(...sampleCircle(point, half));
        }
    };
    for (const subpath of splitSubpaths(record.path)) {
        const { segments, closed } = subpath;
        for (const segment of segments) {
            for (const sample of segment.samples) {
                offsetPoints(sample.point, sample.direction);
            }
        }
        const startDirection = (segment) => segment.samples[0].direction;
        const endDirection = (segment) => segment.samples[segment.samples.length - 1].direction;
        for (let i = 0; i + 1 < segments.length; i++) {
            addJoin(segments[i].end, endDirection(segments[i]), startDirection(segments[i + 1]));
        }
        if (segments.length > 0) {
            const first = segments[0];
            const last = segments[segments.length - 1];
            if (closed) {
                addJoin(last.end, endDirection(last), startDirection(first));
            } else {
                const back = startDirection(first) === null ? null : startDirection(first).map((value) => -value);
                addCap(first.start, back);
                addCap(last.end, endDirection(last));
            }
        }
    }
    return { points: local.map(([x, y]) => applyMatrix(record.matrix, x, y)), miterTips, squareCapPoints };
}

/**
 * 焼き付けの範囲として渡す `bounds` が、エンジンのキャンバスキャッシュの引数の条件を満たすことを確かめる。
 * 写し元：エンジンの `oz/src/CanvasCache.js` の `validateCreateArgs` の `bounds` の条件（`null` でないオブジェクト・4つの値が有限の数・`maxX > minX`・`maxY > minY`）。
 * エンジンの条件が変わると、この写しは古くなる（正はエンジンの資料25章の表）。
 * @param {*} bounds - 確かめる `bounds`
 * @returns {void}
 */
function assertEngineBakeBounds(bounds) {
    assert.ok(typeof bounds === 'object' && bounds !== null, 'bounds が null でないオブジェクト');
    const { minX, minY, maxX, maxY } = bounds;
    for (const value of [minX, minY, maxX, maxY]) {
        assert.ok(typeof value === 'number' && Number.isFinite(value), `bounds の値が有限の数: ${value}`);
    }
    assert.ok(maxX > minX, 'maxX > minX');
    assert.ok(maxY > minY, 'maxY > minY');
}

/**
 * 描く命令の記録の、描く点（塗りの点・線の外形の点。切り抜き `clip` のパスは含めない）が、全部 `bounds` に収まることを確かめる（誤差 `TOLERANCE`）。
 * 内側の線を入れない前提（一式の作り方のコメント）。空回りしないよう、とがった角の点・四角い端の点が求まった数を返す。
 * @param {Array<Object>} records - `createRecordingContext` の描く命令の記録
 * @param {{minX: number, minY: number, maxX: number, maxY: number}} bounds - 収まるべき範囲
 * @returns {{points: number, miterTips: number, squareCapPoints: number}} 確かめた点の数・とがった角の点の数・四角い端の点の数
 */
function assertDrawnPointsInBounds(records, bounds) {
    let count = 0;
    let miterTips = 0;
    let squareCapPoints = 0;
    records.forEach((record, index) => {
        let points = [];
        if (record.op === 'fill') {
            points = collectFillPoints(record);
        } else if (record.op === 'stroke') {
            const outline = collectStrokeOutline(record);
            points = outline.points;
            miterTips += outline.miterTips;
            squareCapPoints += outline.squareCapPoints;
        }
        for (const [x, y] of points) {
            const label = `records[${index}] ${record.op} の点 (${x}, ${y}) が bounds に収まる`;
            assert.ok(x >= bounds.minX - TOLERANCE && x <= bounds.maxX + TOLERANCE && y >= bounds.minY - TOLERANCE && y <= bounds.maxY + TOLERANCE, label);
        }
        count += points.length;
    });
    return { points: count, miterTips, squareCapPoints };
}

/**
 * 比べるための値の塗り・線の値の、グラデーションの点だけを行列で写す（色の文字列とグラデーションの色の並びはそのまま）。
 * @param {*} paint - `toComparablePaint` の結果
 * @param {Object} m - 写す行列
 * @returns {*} 写した値
 */
function mapComparablePaint(paint, m) {
    if (typeof paint !== 'object' || paint === null) {
        return paint;
    }
    return { ...paint, points: paint.points.map(([x, y]) => applyMatrix(m, x, y)) };
}

/**
 * 比べるための値を、外の変換の行列で写す。命令・設定は同じまま、各点（パスの点・グラデーションの点）だけを写す。
 * `drawImage` は、画素の範囲の丸めが外の変換で変わるので、`image`（x・y・幅・高さ）を外して返す（画面外のキャンバスに描いた点は別の記録として比べる）。
 * 線の太さは局所の値のまま（外の拡大で変わらない）。
 * @param {Array<Object>} comparable - `toComparable` の結果
 * @param {Object} m - 外の変換の行列
 * @returns {Array<Object>} 写した比べるための値
 */
function mapComparableByMatrix(comparable, m) {
    return comparable.map((entry) => {
        if (entry.op === 'drawImage') {
            return { op: entry.op, globalAlpha: entry.globalAlpha };
        }
        const mapped = { ...entry, path: entry.path.map((command) => ({ ...command, points: command.points.map(([x, y]) => applyMatrix(m, x, y)) })) };
        if (entry.style !== undefined) {
            const style = { ...entry.style };
            if ('strokeStyle' in style) {
                style.strokeStyle = mapComparablePaint(style.strokeStyle, m);
            }
            if ('fillStyle' in style) {
                style.fillStyle = mapComparablePaint(style.fillStyle, m);
            }
            mapped.style = style;
        }
        return mapped;
    });
}

/**
 * 比べるための値から、`drawImage` の `image`（画素の範囲）を外す。
 * @param {Array<Object>} comparable - `toComparable` の結果
 * @returns {Array<Object>} `image` を外した値
 */
function stripDrawImage(comparable) {
    return comparable.map((entry) => (entry.op === 'drawImage' ? { op: entry.op, globalAlpha: entry.globalAlpha } : entry));
}

describe('キャラクター一式の書き出し: エンジンの約束との往復（一式の中身・描けること・焼き付けの範囲・外の変換・差し替え）', () => {
    it('T1: 一式の項目が、包みのフォルダ・キャラクターファイル・パーツのJSだけである', async () => {
        const { entries, result } = await exportFighterSet();
        assert.deepEqual(result.missingPartNames, []);
        assert.deepEqual(result.incompleteCanvasNames, []);
        const folders = entries.filter((entry) => entry.path.endsWith('/'));
        assert.equal(folders.length, 1);
        const folder = folders[0].path;
        assert.match(folder, /^\d{6}_\d{4}_fighter\/$/);
        assert.deepEqual(
            entries.map((entry) => entry.path).sort(),
            [folder, folder + '+fighter.js', folder + 'body.js', folder + 'cockpit.js', folder + 'wing.js'].sort()
        );
        for (const entry of entries) {
            assert.equal(entry.content === null, entry.path === folder, entry.path);
        }
    });

    it('T2: import と draw(ctx) だけで描け、エディタのパーツの描画と同じ絵になり、描いた後に ctx の状態が元のまま', async (t) => {
        const { character, record, canvases } = await importFighter(t);
        assert.equal(typeof character.draw, 'function');

        const exported = createRecordingContext();
        character.draw(exported.ctx);
        const editor = createRecordingContext();
        drawWithEditor(editor, record, canvases);

        const actual = toComparable(exported.records);
        const expected = toComparable(editor.records);
        // 空回りしないよう、絵が持つ描き方（不透明度の画面外のキャンバス・切り抜き・グラデーション・とがった角・四角い端・外側の線）が記録にあることを確かめる。
        assert.ok(expected.some((entry) => entry.op === 'drawImage'), '不透明度の drawImage がある');
        assert.ok(expected.some((entry) => entry.op === 'clip'), 'clip がある');
        assert.ok(expected.some((entry) => entry.op === 'fill' && typeof entry.style.fillStyle === 'object'), 'グラデーションの fill がある');
        assert.ok(expected.some((entry) => entry.op === 'stroke' && entry.style.lineJoin === 'miter' && entry.style.lineWidth === 8), 'とがった角の太い線がある');
        assert.ok(expected.some((entry) => entry.op === 'stroke' && entry.style.lineCap === 'square'), '四角い端の線がある');
        assertComparableEqual(actual, expected, 'records');

        // 初めの状態が既定でも既定でなくても、描いた後は行列・線と塗りの設定・save の積み重ねが初めのままである。
        for (const prepare of [
            () => {},
            (ctx) => {
                ctx.translate(30, -12);
                ctx.lineWidth = 7;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'bevel';
                ctx.miterLimit = 3;
                ctx.globalAlpha = 0.5;
                ctx.fillStyle = '#123456';
                ctx.strokeStyle = '#654321';
                ctx.setLineDash([2, 3]);
                ctx.save();
            },
        ]) {
            const fake = createRecordingContext();
            prepare(fake.ctx);
            const before = fake.readState();
            character.draw(fake.ctx);
            assert.deepEqual(fake.readState(), before);
        }
    });

    it('T3: bounds がエンジンの焼き付けの範囲の条件を満たし、外の変換なしで描いた点が全部 bounds に収まる', async (t) => {
        const { character } = await importFighter(t);
        assert.equal(typeof character.draw, 'function');
        assertEngineBakeBounds(character.bounds);

        const fake = createRecordingContext();
        character.draw(fake.ctx);
        const checked = assertDrawnPointsInBounds(fake.records, character.bounds);
        // 空回りしないよう、点が求まったこと、とがった角の点と四角い端の点が1つ以上求まったことを確かめる。
        assert.ok(checked.points > 0, '描く点が求まる');
        assert.ok(checked.miterTips >= 1, 'とがった角の点が求まる');
        assert.ok(checked.squareCapPoints >= 1, '四角い端の点が求まる');
    });

    it('T4: 外の変換をかけて描いても、命令と設定が同じで、各点が外の変換で写した点と一致する', async (t) => {
        const { character } = await importFighter(t);

        const plain = createRecordingContext();
        character.draw(plain.ctx);
        const transformed = createRecordingContext();
        transformed.ctx.translate(320.5, 180.25);
        transformed.ctx.rotate(0.6);
        transformed.ctx.scale(1.75, 0.6);
        const outer = transformed.ctx.getTransform();
        character.draw(transformed.ctx);

        assert.ok(plain.records.some((record) => record.op === 'drawImage'), '不透明度の drawImage がある');
        const expected = mapComparableByMatrix(toComparable(plain.records), outer);
        const actual = stripDrawImage(toComparable(transformed.records));
        // 座標の大きさ（外の変換で数百になる）に合わせた誤差で比べる。画面外のキャンバスに描いた点は、描き先の画素の座標に直した点で比べる。
        assertComparableEqual(actual, expected, 'records', false, 1e-6);
    });

    it('T5: パーツ1枚のJSだけを大きく直した絵に差し替えると、絵と bounds が変わり、描く点が広がった bounds に収まる', async (t) => {
        const original = await importFighter(t);
        const edited = await exportFighterSet(2);
        // 差し替え：元の一式のテキストはそのまま置き、wing.js だけ大きく直した絵のテキストにする（別の一時フォルダ）。
        const editedWing = edited.entries.find((entry) => entry.path.endsWith('/wing.js'));
        assert.ok(editedWing !== undefined, '直した一式に wing.js がある');
        const replacedEntries = original.entries.map((entry) => (entry.path.endsWith('/wing.js') ? { ...entry, content: editedWing.content } : entry));
        assert.notEqual(replacedEntries.find((entry) => entry.path.endsWith('/wing.js')).content, original.entries.find((entry) => entry.path.endsWith('/wing.js')).content);
        const root = writeEntries(t, replacedEntries);
        const characterEntry = replacedEntries.find((entry) => entry.path.endsWith('/+' + CHARACTER_NAME + '.js'));
        const replaced = (await import(pathToFileURL(join(root, characterEntry.path)).href)).default;

        const after = createRecordingContext();
        replaced.draw(after.ctx);
        const editor = createRecordingContext();
        drawWithEditor(editor, original.record, buildFighterCanvases(2));
        assertComparableEqual(toComparable(after.records), toComparable(editor.records), 'records');

        const before = createRecordingContext();
        original.character.draw(before.ctx);
        assert.notDeepEqual(toComparable(after.records), toComparable(before.records), '差し替える前の絵と違う');

        assert.ok(replaced.bounds.minX < original.character.bounds.minX, 'minX が小さくなる');
        assert.ok(replaced.bounds.maxX > original.character.bounds.maxX, 'maxX が大きくなる');
        assertEngineBakeBounds(replaced.bounds);
        const checked = assertDrawnPointsInBounds(after.records, replaced.bounds);
        assert.ok(checked.points > 0, '描く点が求まる');
        assert.ok(checked.miterTips >= 1, 'とがった角の点が求まる');
        assert.ok(checked.squareCapPoints >= 1, '四角い端の点が求まる');
    });
});
