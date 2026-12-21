/**
 * 責務: キャラクターファイルの組み立てが、データの`anchors`（キーの順・値・並び・書かない名前・宣言の行の形）を約束どおり書くことを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterModuleExporter } from '../../js/io/CharacterModuleExporter.js';

/**
 * 書き出しの1パーツ分の入力を作る。
 * @returns {Object} CharacterModulePart
 */
function makePart() {
    return {
        part: { name: null, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false },
        canvasName: 'a',
        spriteFileName: 'a.js',
        spriteBounds: { minX: 0, minY: 0, maxX: 1, maxY: 1 },
    };
}

/**
 * 1アンカー分の入力を作る。
 * @param {string} name 名前
 * @param {Object} [overrides] 上書きする項目
 * @returns {Object} CharacterModuleCharacterAnchor
 */
function makeCharacterAnchor(name, overrides = {}) {
    return { name, world: { x: 1.123456789, y: -2.5, angle: 33.3333 }, parentPartIndex: 0, local: { x: 0.1, y: 0.2, angle: 10 }, ...overrides };
}

/**
 * 組み立てたテキストからデータを取り出す。
 * @param {string} text キャラクターファイルのテキスト
 * @returns {Object} データ
 */
function extractData(text) {
    return JSON.parse(CharacterModuleExporter.extractCharacterDataText(text));
}

describe('CharacterModuleExporter.toModuleText: anchors', () => {
    it('データのキーの順は format・formatVersion・parts・anchors で、値のキーの順と値（丸めない）が決まっている', () => {
        const data = extractData(CharacterModuleExporter.toModuleText({ parts: [makePart()], characterAnchors: [makeCharacterAnchor('a1')] }));
        assert.deepEqual(Object.keys(data), ['format', 'formatVersion', 'parts', 'anchors']);
        assert.deepEqual(Object.keys(data.anchors.a1), ['x', 'y', 'angle', 'parent', 'localX', 'localY', 'localAngle']);
        assert.deepEqual(data.anchors.a1, { x: 1.123456789, y: -2.5, angle: 33.3333, parent: 0, localX: 0.1, localY: 0.2, localAngle: 10 });
    });

    it('原点の子は parent が null で、相対の値は渡した値のまま書く', () => {
        const characterAnchor = makeCharacterAnchor('root', { parentPartIndex: null, local: { x: 1.123456789, y: -2.5, angle: 33.3333 } });
        const data = extractData(CharacterModuleExporter.toModuleText({ parts: [makePart()], characterAnchors: [characterAnchor] }));
        assert.equal(data.anchors.root.parent, null);
        assert.equal(data.anchors.root.localX, data.anchors.root.x);
    });

    it('キーの並びはアンカーの並びの順', () => {
        const names = ['zeta', 'alpha', '_mid', 'beta2'];
        const data = extractData(CharacterModuleExporter.toModuleText({ parts: [makePart()], characterAnchors: names.map((name) => makeCharacterAnchor(name)) }));
        assert.deepEqual(Object.keys(data.anchors), names);
    });

    it('アンカーが無い・省いたときは {} を書く', () => {
        assert.deepEqual(extractData(CharacterModuleExporter.toModuleText({ parts: [makePart()], characterAnchors: [] })).anchors, {});
        assert.deepEqual(extractData(CharacterModuleExporter.toModuleText({ parts: [makePart()] })).anchors, {});
    });

    it('名前の決まりに合わない名前と2つ目の同じ名前は書かない（プロトタイプは変わらない）', () => {
        const characterAnchors = [
            makeCharacterAnchor('__proto__'),
            makeCharacterAnchor('1abc'),
            makeCharacterAnchor(''),
            makeCharacterAnchor('ok'),
            makeCharacterAnchor('ok', { world: { x: 99, y: 99, angle: 99 } }),
        ];
        const text = CharacterModuleExporter.toModuleText({ parts: [makePart()], characterAnchors });
        const data = extractData(text);
        assert.deepEqual(Object.keys(data.anchors), ['ok']);
        assert.equal(data.anchors.ok.x, 1.123456789);
        assert.equal(Object.getPrototypeOf(data.anchors), Object.prototype);
        assert.equal(Object.getPrototypeOf(data), Object.prototype);
    });

    it('宣言の行の形は変わらず、1行で取り出せる', () => {
        const text = CharacterModuleExporter.toModuleText({ parts: [makePart()], characterAnchors: [makeCharacterAnchor('a1')] });
        const lines = text.split('\n').filter((line) => line.startsWith('const characterData = '));
        assert.equal(lines.length, 1);
        assert.equal(lines[0].endsWith(';'), true);
        assert.notEqual(CharacterModuleExporter.extractCharacterDataText(text), null);
    });

    it('引数を書き換えない', () => {
        const parts = [makePart()];
        const characterAnchors = [makeCharacterAnchor('a1'), makeCharacterAnchor('__proto__')];
        const copyParts = JSON.parse(JSON.stringify(parts));
        const copyAnchors = JSON.parse(JSON.stringify(characterAnchors));
        CharacterModuleExporter.toModuleText({ parts, characterAnchors });
        assert.deepEqual(parts, copyParts);
        assert.deepEqual(characterAnchors, copyAnchors);
    });
});
