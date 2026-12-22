/**
 * 責務: キャラクターファイルの組み立てが、データの`anchors`（キーの順・値・並び・書かない名前・宣言の行の形）を約束どおり書くことを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';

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

/**
 * 書き出したテキストのデータのJSONを、渡したJSONのテキストに差し替える（読み取りのテスト用）。
 * @param {string} text キャラクターファイルのテキスト
 * @param {string} json 差し替えるJSONのテキスト
 * @returns {string} 差し替えたテキスト
 */
function replaceDataText(text, json) {
    return text.replace(CharacterModuleExporter.extractCharacterDataText(text), () => json);
}

/**
 * 読み取りのテスト用に、`parts`の個数ぶんのパーツを持つファイルのテキストを作り、データの`parts`・`anchors`を指定の値にする。
 * @param {Array<*>} dataParts データの`parts`
 * @param {string} anchorsJson `anchors`のJSONのテキスト（`undefined`のときキーを書かない）
 * @returns {string} テキスト
 */
function makeFileText(dataParts, anchorsJson) {
    const base = CharacterModuleExporter.toModuleText({ parts: [makePart()] });
    const partsJson = JSON.stringify(dataParts);
    const tail = anchorsJson === undefined ? '' : ',"anchors":' + anchorsJson;
    return replaceDataText(base, '{"format":"oz-vector-editor-character-module","formatVersion":1,"parts":' + partsJson + tail + '}');
}

const GOOD_DATA_PART = { canvasName: 'a' };
const ANCHOR_VALUE = '{"x":1,"y":2,"angle":3,"parent":0,"localX":4,"localY":5,"localAngle":6}';

describe('CharacterModuleExporter.readModuleText: anchors', () => {
    it('書き出したテキストを読み戻すと名前・並び・parentPartIndex・local・world が戻る', () => {
        const text = CharacterModuleExporter.toModuleText({
            parts: [makePart(), makePart()],
            characterAnchors: [makeCharacterAnchor('b', { parentPartIndex: 1 }), makeCharacterAnchor('a', { parentPartIndex: null })],
        });
        const read = CharacterModuleExporter.readModuleText(text);
        assert.equal(read.status, 'ok');
        assert.equal(read.droppedCharacterAnchorCount, 0);
        assert.deepEqual(read.characterAnchors, [
            { name: 'b', parentPartIndex: 1, local: { x: 0.1, y: 0.2, angle: 10 }, world: { x: 1.123456789, y: -2.5, angle: 33.3333 } },
            { name: 'a', parentPartIndex: null, local: { x: 0.1, y: 0.2, angle: 10 }, world: { x: 1.123456789, y: -2.5, angle: 33.3333 } },
        ]);
    });

    it('読めない要素が parts の前・間にあっても parentPartIndex は読めたパーツの番号を指す', () => {
        const dataParts = [null, GOOD_DATA_PART, 5, GOOD_DATA_PART];
        const anchors = '{"p1":{"parent":1},"p3":{"parent":3},"bad0":{"parent":0},"bad2":{"parent":2}}';
        const read = CharacterModuleExporter.readModuleText(makeFileText(dataParts, anchors));
        assert.equal(read.parts.length, 2);
        assert.equal(read.droppedCount, 2);
        const byName = Object.fromEntries(read.characterAnchors.map((characterAnchor) => [characterAnchor.name, characterAnchor.parentPartIndex]));
        assert.deepEqual(byName, { p1: 0, p3: 1, bad0: null, bad2: null });
    });

    it('parent が番号でない・負・範囲の外・小数のときは null', () => {
        const anchors = '{"a":{"parent":"0"},"b":{"parent":-1},"c":{"parent":1},"d":{"parent":0.5},"e":{"parent":null},"f":{}}';
        const read = CharacterModuleExporter.readModuleText(makeFileText([GOOD_DATA_PART], anchors));
        assert.deepEqual(read.characterAnchors.map((characterAnchor) => characterAnchor.parentPartIndex), [null, null, null, null, null, null]);
        assert.equal(read.droppedCharacterAnchorCount, 0);
    });

    it('名前の決まりに合わない名前（__proto__・数字で始まる・65文字）と値がオブジェクトでないアンカーは捨てて数える', () => {
        const longName = 'a'.repeat(65);
        const anchors = '{"__proto__":' + ANCHOR_VALUE + ',"1a":' + ANCHOR_VALUE + ',"' + longName + '":' + ANCHOR_VALUE
            + ',"n":null,"s":"x","arr":[1],"num":3,"ok":' + ANCHOR_VALUE + '}';
        const read = CharacterModuleExporter.readModuleText(makeFileText([GOOD_DATA_PART], anchors));
        assert.deepEqual(read.characterAnchors.map((characterAnchor) => characterAnchor.name), ['ok']);
        assert.equal(read.droppedCharacterAnchorCount, 7);
        assert.equal(Object.getPrototypeOf(read.characterAnchors[0]), Object.prototype);
    });

    it('JSON のテキストで同じキーが2回あるときは1つ（後ろの値）になり、数えない', () => {
        const anchors = '{"dup":{"x":1,"parent":0},"dup":{"x":2,"parent":0}}';
        const read = CharacterModuleExporter.readModuleText(makeFileText([GOOD_DATA_PART], anchors));
        assert.equal(read.characterAnchors.length, 1);
        assert.equal(read.characterAnchors[0].world.x, 2);
        assert.equal(read.droppedCharacterAnchorCount, 0);
    });

    it('anchors がオブジェクトでない（配列・null・数）・無いときはアンカー無しで数えず、anchors の無い版1のファイルも ok で読める', () => {
        for (const anchors of ['[]', 'null', '3', '"x"', undefined]) {
            const read = CharacterModuleExporter.readModuleText(makeFileText([GOOD_DATA_PART], anchors));
            assert.equal(read.status, 'ok');
            assert.deepEqual(read.characterAnchors, []);
            assert.equal(read.droppedCharacterAnchorCount, 0);
            assert.equal(read.parts.length, 1);
        }
    });

    it('値の中の数が壊れていてもアンカーは捨てず、値はファイルのまま渡す', () => {
        const read = CharacterModuleExporter.readModuleText(makeFileText([GOOD_DATA_PART], '{"w":{"x":"a","parent":0}}'));
        assert.equal(read.droppedCharacterAnchorCount, 0);
        assert.deepEqual(read.characterAnchors, [
            { name: 'w', parentPartIndex: 0, local: { x: undefined, y: undefined, angle: undefined }, world: { x: 'a', y: undefined, angle: undefined } },
        ]);
    });

    it("'unsupportedVersion'・'notCharacter' の結果は今のまま（anchors の形が悪くても notCharacter にしない）", () => {
        const text = CharacterModuleExporter.toModuleText({ parts: [makePart()] });
        const newer = replaceDataText(text, '{"format":"oz-vector-editor-character-module","formatVersion":2,"parts":[],"anchors":{}}');
        assert.deepEqual(CharacterModuleExporter.readModuleText(newer), { status: 'unsupportedVersion', formatVersion: 2 });
        assert.deepEqual(CharacterModuleExporter.readModuleText('const x = 1;\n'), { status: 'notCharacter' });
        assert.equal(CharacterModuleExporter.readModuleText(makeFileText([GOOD_DATA_PART], '7')).status, 'ok');
    });
});
