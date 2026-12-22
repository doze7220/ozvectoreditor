/**
 * 責務: 書き出したキャラクターファイルを一時フォルダの実ファイルで import し、描く順・掛ける変換・外枠 bounds・パーツのJSの読み込みが約束どおりであることを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { DocumentFileIO } from '../../../js/common/io/DocumentFileIO.js';
import { toPartWorldPoint, transformPartBounds } from '../../../js/character/core/CharacterPartRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

const TOLERANCE = 1e-9;

/**
 * テストごとの新しい一時フォルダを作り、テストの終わりに消す。
 * @param {import('node:test').TestContext} t テストの文脈
 * @returns {string} 一時フォルダのパス
 */
function makeTempDir(t) {
    const dir = mkdtempSync(join(tmpdir(), 'ozve-character-module-'));
    t.after(() => {
        rmSync(dir, { recursive: true, force: true });
    });
    return dir;
}

/**
 * 一時フォルダ内のファイルを動的 import して既定の export を返す。
 * @param {string} dir 一時フォルダ
 * @param {string} fileName ファイル名
 * @returns {Promise<Object>} 既定の export
 */
async function importFromDir(dir, fileName) {
    const module = await import(pathToFileURL(join(dir, fileName)).href);
    return module.default;
}

/**
 * 偽のスプライトのJS（既定の export に bounds と draw を持つ）のテキストを作る。draw は `ctx.log(名前)` と、決まった点の `ctx.mark(x, y)` を呼ぶ。
 * @param {string} label 描いたと分かる名前
 * @param {*} bounds `bounds` の値（`undefined` なら bounds を書かない）
 * @param {boolean} [throws] draw が例外を投げるか
 * @returns {string} JSのテキスト
 */
function makeSpriteSource(label, bounds, throws = false) {
    const boundsLine = bounds === undefined ? '' : 'bounds: ' + JSON.stringify(bounds) + ',\n';
    return 'export default {\n' + boundsLine
        + 'draw(ctx) {\n'
        + 'ctx.log(' + JSON.stringify(label) + ');\n'
        + 'ctx.mark(0, 0); ctx.mark(10, 0); ctx.mark(0, 10); ctx.mark(3, -7);\n'
        + (throws ? "throw new Error('boom');\n" : '')
        + '},\n};\n';
}

/**
 * 呼び出しを記録し、変換の行列（`translate`→`rotate`→`scale` の積）を持つ偽の ctx を作る。
 * `mark(x, y)` は今の行列で写した点を `points` へ足す。
 * @returns {{ctx: Object, calls: Array<Array<*>>, points: Array<{x: number, y: number}>, depth: function(): number}}
 */
function createMatrixCtx() {
    const calls = [];
    const points = [];
    const stack = [];
    let m = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    const ctx = {
        save() {
            calls.push(['save']);
            stack.push({ ...m });
        },
        restore() {
            calls.push(['restore']);
            m = stack.pop();
        },
        translate(x, y) {
            calls.push(['translate', x, y]);
            m = { ...m, e: m.a * x + m.c * y + m.e, f: m.b * x + m.d * y + m.f };
        },
        rotate(r) {
            calls.push(['rotate', r]);
            const cos = Math.cos(r);
            const sin = Math.sin(r);
            m = { ...m, a: m.a * cos + m.c * sin, b: m.b * cos + m.d * sin, c: -m.a * sin + m.c * cos, d: -m.b * sin + m.d * cos };
        },
        scale(x, y) {
            calls.push(['scale', x, y]);
            m = { ...m, a: m.a * x, b: m.b * x, c: m.c * y, d: m.d * y };
        },
        log(label) {
            calls.push(['draw', label]);
        },
        mark(x, y) {
            points.push({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f });
        },
    };
    return { ctx, calls, points, depth: () => stack.length };
}

/**
 * 書き出しの1パーツ分の入力を作る。
 * @param {Object} [overrides] 上書きする項目（`part` は項目ごとに上書き）
 * @returns {Object} CharacterModulePart
 */
function makePart(overrides = {}) {
    const { part = {}, ...rest } = overrides;
    return {
        part: { name: null, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...part },
        canvasName: 'a',
        spriteFileName: 'a.js',
        spriteBounds: { minX: 0, minY: -7, maxX: 10, maxY: 10 },
        ...rest,
    };
}

/**
 * 外枠が一致するか（小数の誤差を許す）。
 * @param {*} actual 実際の外枠
 * @param {*} expected 期待する外枠
 */
function assertBoundsClose(actual, expected) {
    for (const key of ['minX', 'minY', 'maxX', 'maxY']) {
        assert.ok(Math.abs(actual[key] - expected[key]) < TOLERANCE, key + ': ' + actual[key] + ' vs ' + expected[key]);
    }
}

/**
 * 外枠の和を求める。
 * @param {Array<Object>} list 外枠の並び
 * @returns {Object|null} 和
 */
function unionBounds(list) {
    return list.reduce((sum, b) => (sum === null ? { ...b } : {
        minX: Math.min(sum.minX, b.minX), minY: Math.min(sum.minY, b.minY), maxX: Math.max(sum.maxX, b.maxX), maxY: Math.max(sum.maxY, b.maxY),
    }), null);
}

const TRANSFORM_CASES = [
    { x: 12, y: -30, rotation: 30, scaleX: 1, scaleY: 1, flipX: false, flipY: false },
    { x: -5, y: 8, rotation: -90, scaleX: 2, scaleY: 0.5, flipX: false, flipY: false },
    { x: 0, y: 0, rotation: 180, scaleX: 1, scaleY: 1, flipX: true, flipY: false },
    { x: 3, y: 4, rotation: 45, scaleX: 1.5, scaleY: 3, flipX: false, flipY: true },
    { x: -20, y: -10, rotation: -30, scaleX: 0.2, scaleY: 7, flipX: true, flipY: true },
    { x: 1, y: 2, rotation: -135, scaleX: 0.8, scaleY: 1.25, flipX: false, flipY: false },
    { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: true, flipY: false },
    { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: true },
];

describe('CharacterModuleExporter: 書き出したキャラクターファイルを import して描く', () => {
    it('奥から手前の順に、translate → rotate → scale の引数で描き、save と restore の数がそろう', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', { minX: 0, minY: 0, maxX: 1, maxY: 1 }));
        writeFileSync(join(dir, 'b.js'), makeSpriteSource('B', { minX: 0, minY: 0, maxX: 1, maxY: 1 }));
        const text = CharacterModuleExporter.toModuleText({
            parts: [
                makePart({ part: { x: 1, y: 2, rotation: 90, scaleX: 2, scaleY: 3, flipX: true } }),
                makePart({ spriteFileName: null, spriteBounds: null, part: { visible: false, x: 99 } }),
                makePart({ spriteFileName: 'b.js', canvasName: 'b', part: { x: -4, y: 5, rotation: -30, scaleX: 0.5, scaleY: 0.5, flipY: true } }),
            ],
        });
        writeFileSync(join(dir, '+hero.js'), text);
        const hero = await importFromDir(dir, '+hero.js');
        const { ctx, calls, depth } = createMatrixCtx();
        hero.draw(ctx);
        assert.deepEqual(calls, [
            ['save'], ['translate', 1, 2], ['rotate', 90 * Math.PI / 180], ['scale', -2, 3], ['draw', 'A'], ['restore'],
            ['save'], ['translate', -4, 5], ['rotate', -30 * Math.PI / 180], ['scale', 0.5, -0.5], ['draw', 'B'], ['restore'],
        ]);
        assert.equal(depth(), 0);
    });

    it('draw は this を使わず、取り出して呼んでも動く', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', { minX: 0, minY: 0, maxX: 1, maxY: 1 }));
        writeFileSync(join(dir, '+hero.js'), CharacterModuleExporter.toModuleText({ parts: [makePart()] }));
        const { draw } = await importFromDir(dir, '+hero.js');
        const { ctx, calls } = createMatrixCtx();
        draw(ctx);
        assert.ok(calls.some((call) => call[0] === 'draw' && call[1] === 'A'));
    });

    it('パーツの draw が例外を投げても restore してから投げ直す', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', null));
        writeFileSync(join(dir, 'b.js'), makeSpriteSource('B', null, true));
        writeFileSync(join(dir, '+hero.js'), CharacterModuleExporter.toModuleText({
            parts: [makePart(), makePart({ spriteFileName: 'b.js' }), makePart()],
        }));
        const hero = await importFromDir(dir, '+hero.js');
        const { ctx, calls, depth } = createMatrixCtx();
        assert.throws(() => hero.draw(ctx), /boom/);
        assert.equal(calls.filter((call) => call[0] === 'save').length, 2);
        assert.equal(calls.filter((call) => call[0] === 'restore').length, 2);
        assert.equal(depth(), 0);
        assert.equal(calls.filter((call) => call[0] === 'draw').length, 2);
    });

    it('パーツの点の写り先が CharacterPartRules.toPartWorldPoint と一致する（回転・別々の倍率・反転）', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', { minX: 0, minY: -7, maxX: 10, maxY: 10 }));
        for (const [index, values] of TRANSFORM_CASES.entries()) {
            writeFileSync(join(dir, '+case' + index + '.js'), CharacterModuleExporter.toModuleText({ parts: [makePart({ part: values })] }));
            const character = await importFromDir(dir, '+case' + index + '.js');
            const { ctx, points } = createMatrixCtx();
            character.draw(ctx);
            const local = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, { x: 3, y: -7 }];
            assert.equal(points.length, local.length);
            local.forEach((point, i) => {
                const expected = toPartWorldPoint(values, point);
                assert.ok(Math.abs(points[i].x - expected.x) < TOLERANCE, 'x case ' + index);
                assert.ok(Math.abs(points[i].y - expected.y) < TOLERANCE, 'y case ' + index);
            });
        }
    });

    it('名前に空白・日本語・#・%・\'・+ を含むキャンバスのJSを import できる', async (t) => {
        const dir = makeTempDir(t);
        const fileIO = new DocumentFileIO();
        const names = ['my arm', '右腕', 'a#b', '100%', "it's", 'a+b', 'x%23y'];
        const parts = [];
        for (const name of names) {
            const fileName = fileIO.toSpriteModuleFileName(name);
            writeFileSync(join(dir, fileName), makeSpriteSource(name, { minX: 0, minY: 0, maxX: 1, maxY: 1 }));
            parts.push(makePart({ canvasName: name, spriteFileName: fileName }));
        }
        writeFileSync(join(dir, '+hero.js'), CharacterModuleExporter.toModuleText({ parts }));
        const hero = await importFromDir(dir, '+hero.js');
        const { ctx, calls } = createMatrixCtx();
        hero.draw(ctx);
        assert.deepEqual(calls.filter((call) => call[0] === 'draw').map((call) => call[1]), names);
    });

    it('隠したパーツ・絵が無いパーツは描かれず import もされない（ファイルが無くても読める）', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', { minX: 0, minY: 0, maxX: 1, maxY: 1 }));
        const text = CharacterModuleExporter.toModuleText({
            parts: [
                makePart({ part: { visible: false }, spriteFileName: null, spriteBounds: null, canvasName: 'hidden' }),
                makePart(),
                makePart({ spriteFileName: null, spriteBounds: null, canvasName: 'missing' }),
            ],
        });
        assert.equal(text.includes('hidden.js'), false);
        writeFileSync(join(dir, '+hero.js'), text);
        const hero = await importFromDir(dir, '+hero.js');
        const { ctx, calls } = createMatrixCtx();
        hero.draw(ctx);
        assert.deepEqual(calls.filter((call) => call[0] === 'draw'), [['draw', 'A']]);
        assert.equal(hero.parts.length, 3);
        assert.equal(hero.parts[0].sprite, null);
    });

    it('同じキャンバスの2回使いは import が1回で、2回描く', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', { minX: 0, minY: 0, maxX: 1, maxY: 1 }));
        const text = CharacterModuleExporter.toModuleText({ parts: [makePart(), makePart({ part: { flipX: true } })] });
        assert.equal(text.split('\n').filter((line) => line.startsWith('import ')).length, 1);
        writeFileSync(join(dir, '+hero.js'), text);
        const hero = await importFromDir(dir, '+hero.js');
        const { ctx, calls } = createMatrixCtx();
        hero.draw(ctx);
        assert.equal(calls.filter((call) => call[0] === 'draw').length, 2);
    });

    it('既定の export はデータ（format・formatVersion・parts・anchors）と bounds と draw を持つ', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', { minX: 0, minY: 0, maxX: 1, maxY: 1 }));
        writeFileSync(join(dir, '+hero.js'), CharacterModuleExporter.toModuleText({ parts: [makePart()] }));
        const hero = await importFromDir(dir, '+hero.js');
        assert.equal(hero.format, 'oz-vector-editor-character-module');
        assert.equal(hero.formatVersion, 1);
        assert.equal(Array.isArray(hero.parts), true);
        assert.deepEqual(hero.anchors, {});
        assert.equal(typeof hero.draw, 'function');
        assert.notEqual(hero.bounds, undefined);
    });

    it('anchors は character.anchors.<名前> で引け、あるなしで draw の命令と bounds は変わらない', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', { minX: 0, minY: 0, maxX: 10, maxY: 10 }));
        const parts = [makePart({ part: { x: 5, y: 6, rotation: 30 } })];
        const characterAnchors = [{ name: 'vulcan_l', world: { x: 12.5, y: -3.25, angle: 45 }, parentPartIndex: 0, local: { x: 1, y: 2, angle: 15 } }];
        writeFileSync(join(dir, '+with.js'), CharacterModuleExporter.toModuleText({ parts, characterAnchors }));
        writeFileSync(join(dir, '+without.js'), CharacterModuleExporter.toModuleText({ parts }));
        const withAnchors = await importFromDir(dir, '+with.js');
        const without = await importFromDir(dir, '+without.js');
        assert.deepEqual(withAnchors.anchors.vulcan_l, { x: 12.5, y: -3.25, angle: 45, parent: 0, localX: 1, localY: 2, localAngle: 15 });
        const drawWith = createMatrixCtx();
        const drawWithout = createMatrixCtx();
        withAnchors.draw(drawWith.ctx);
        without.draw(drawWithout.ctx);
        assert.deepEqual(drawWith.calls, drawWithout.calls);
        assert.deepEqual(withAnchors.bounds, without.bounds);
    });
});

describe('CharacterModuleExporter: 外枠 bounds', () => {
    it('描くパーツごとの transformPartBounds の和と一致する（回転・別々の倍率・反転）', async (t) => {
        const dir = makeTempDir(t);
        const spriteBounds = { minX: -4, minY: -2, maxX: 4, maxY: 26 };
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', spriteBounds));
        const parts = TRANSFORM_CASES.map((values) => makePart({ part: values, spriteBounds }));
        writeFileSync(join(dir, '+hero.js'), CharacterModuleExporter.toModuleText({ parts }));
        const hero = await importFromDir(dir, '+hero.js');
        const expected = unionBounds(TRANSFORM_CASES.map((values) => transformPartBounds(values, spriteBounds)));
        assertBoundsClose(hero.bounds, expected);
        // 1つずつでも一致する。
        for (const [index, values] of TRANSFORM_CASES.entries()) {
            writeFileSync(join(dir, '+one' + index + '.js'), CharacterModuleExporter.toModuleText({ parts: [makePart({ part: values, spriteBounds })] }));
            const one = await importFromDir(dir, '+one' + index + '.js');
            assertBoundsClose(one.bounds, transformPartBounds(values, spriteBounds));
        }
    });

    it('パーツのJSを大きい絵に差し替えると広がる（別の一時フォルダ）', async (t) => {
        const small = makeTempDir(t);
        const large = makeTempDir(t);
        writeFileSync(join(small, 'a.js'), makeSpriteSource('A', { minX: 0, minY: 0, maxX: 10, maxY: 10 }));
        writeFileSync(join(large, 'a.js'), makeSpriteSource('A', { minX: -50, minY: -50, maxX: 60, maxY: 70 }));
        const text = CharacterModuleExporter.toModuleText({ parts: [makePart({ spriteBounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 }, part: { x: 5, y: 5 } })] });
        writeFileSync(join(small, '+hero.js'), text);
        writeFileSync(join(large, '+hero.js'), text);
        const heroSmall = await importFromDir(small, '+hero.js');
        const heroLarge = await importFromDir(large, '+hero.js');
        assertBoundsClose(heroSmall.bounds, { minX: 5, minY: 5, maxX: 15, maxY: 15 });
        assertBoundsClose(heroLarge.bounds, { minX: -45, minY: -45, maxX: 65, maxY: 75 });
    });

    it('スプライトの bounds が無い・読めないパーツは書き出したときの spriteBounds を使う', async (t) => {
        const dir = makeTempDir(t);
        const spriteBounds = { minX: 1, minY: 2, maxX: 3, maxY: 4 };
        writeFileSync(join(dir, 'none.js'), makeSpriteSource('N', undefined));
        writeFileSync(join(dir, 'bad.js'), makeSpriteSource('B', { minX: 5, minY: 0, maxX: 1, maxY: 1 }));
        writeFileSync(join(dir, 'text.js'), makeSpriteSource('T', 'x'));
        writeFileSync(join(dir, 'nan.js'), 'export default { bounds: { minX: NaN, minY: 0, maxX: 1, maxY: 1 }, draw() {} };\n');
        for (const fileName of ['none.js', 'bad.js', 'text.js', 'nan.js']) {
            const characterName = '+' + fileName;
            writeFileSync(join(dir, characterName), CharacterModuleExporter.toModuleText({ parts: [makePart({ spriteFileName: fileName, spriteBounds })] }));
            const hero = await importFromDir(dir, characterName);
            assertBoundsClose(hero.bounds, spriteBounds);
        }
    });

    it('スプライトの bounds が null（図形0個）のパーツは足さない。足す外枠が無ければ null', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, 'empty.js'), makeSpriteSource('E', null));
        writeFileSync(join(dir, 'a.js'), makeSpriteSource('A', { minX: 0, minY: 0, maxX: 2, maxY: 2 }));
        const spriteBounds = { minX: 100, minY: 100, maxX: 200, maxY: 200 };
        writeFileSync(join(dir, '+only-empty.js'), CharacterModuleExporter.toModuleText({ parts: [makePart({ spriteFileName: 'empty.js', spriteBounds })] }));
        assert.equal((await importFromDir(dir, '+only-empty.js')).bounds, null);
        writeFileSync(join(dir, '+mixed.js'), CharacterModuleExporter.toModuleText({
            parts: [makePart({ spriteFileName: 'empty.js', spriteBounds }), makePart({ spriteFileName: 'a.js', spriteBounds: { minX: 0, minY: 0, maxX: 2, maxY: 2 } })],
        }));
        assertBoundsClose((await importFromDir(dir, '+mixed.js')).bounds, { minX: 0, minY: 0, maxX: 2, maxY: 2 });
    });

    it('空のキャラクター・描くパーツが無いキャラクターは null', async (t) => {
        const dir = makeTempDir(t);
        writeFileSync(join(dir, '+empty.js'), CharacterModuleExporter.toModuleText({ parts: [] }));
        const empty = await importFromDir(dir, '+empty.js');
        assert.equal(empty.bounds, null);
        const { ctx, calls } = createMatrixCtx();
        empty.draw(ctx);
        assert.deepEqual(calls, []);
        writeFileSync(join(dir, '+hidden.js'), CharacterModuleExporter.toModuleText({
            parts: [makePart({ part: { visible: false }, spriteFileName: null, spriteBounds: null })],
        }));
        assert.equal((await importFromDir(dir, '+hidden.js')).bounds, null);
    });
});

describe('CharacterModuleExporter: 本アプリのスプライトのJS（CodeExporter）を部品として描ける', () => {
    it('スプライトの bounds を使って外枠を求め、図形を描く', async (t) => {
        const dir = makeTempDir(t);
        const spriteData = SpriteSerializer.serialize([new Rect(-20, -30, 20, 30, '#cc3300', 4)]);
        writeFileSync(join(dir, 'body.js'), CodeExporter.toModuleText(spriteData));
        const values = { x: 10, y: 20, rotation: 30, scaleX: 1.5, scaleY: 2, flipX: true, flipY: false };
        writeFileSync(join(dir, '+hero.js'), CharacterModuleExporter.toModuleText({
            parts: [makePart({ part: values, spriteFileName: 'body.js', spriteBounds: spriteData.bounds })],
        }));
        const hero = await importFromDir(dir, '+hero.js');
        assertBoundsClose(hero.bounds, transformPartBounds(values, spriteData.bounds));
        const log = [];
        const ctx = new Proxy({}, {
            get: (_, name) => (...args) => {
                log.push([name, ...args]);
            },
            set: (_, name, value) => {
                log.push(['set:' + String(name), value]);
                return true;
            },
        });
        hero.draw(ctx);
        const names = log.map((entry) => entry[0]);
        assert.ok(names.includes('translate'));
        assert.ok(names.includes('rotate'));
        assert.ok(names.includes('scale'));
        assert.ok(names.includes('stroke'));
        assert.equal(names.filter((name) => name === 'save').length, names.filter((name) => name === 'restore').length);
    });
});
