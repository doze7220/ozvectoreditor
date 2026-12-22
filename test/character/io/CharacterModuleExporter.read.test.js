/**
 * 責務: CharacterModuleExporter の取り出し（extractCharacterDataText）と読み取り（readModuleText）の振る舞いを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';

/**
 * 1パーツ分の入力を作る。
 * @param {Object} [overrides] 上書きする項目（`part`は項目ごとに上書き）
 * @returns {Object} CharacterModulePart
 */
function makePart(overrides = {}) {
    const { part = {}, ...rest } = overrides;
    return {
        part: { name: null, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...part },
        canvasName: 'arm',
        spriteFileName: 'arm.js',
        spriteBounds: { minX: -4, minY: -2, maxX: 4, maxY: 26 },
        ...rest,
    };
}

const SAMPLE = [
    makePart({ part: { name: '右腕', x: 12, y: -30, rotation: 30 } }),
    makePart({ canvasName: 'shield', spriteFileName: null, spriteBounds: null, part: { visible: false, scaleX: 0.8, scaleY: 0.8, flipX: true } }),
];

/**
 * 組み立てたテキストの宣言の行のデータを、取り出して読み、書き換えてから同じ形のテキストへ戻す。
 * @param {Array<Object>} parts 組み立てに渡すパーツ
 * @param {function(Object): void} edit データを書き換える関数
 * @returns {string} 書き換えたテキスト
 */
function buildWith(parts, edit) {
    const text = CharacterModuleExporter.toModuleText({ parts });
    const json = CharacterModuleExporter.extractCharacterDataText(text);
    const data = JSON.parse(json);
    edit(data);
    return text.replace(json, JSON.stringify(data));
}

describe('CharacterModuleExporter.extractCharacterDataText', () => {
    it('組み立てたテキストから取り出した JSON が、組み立てに渡した値と同じ', () => {
        const text = CharacterModuleExporter.toModuleText({ parts: SAMPLE });
        const data = JSON.parse(CharacterModuleExporter.extractCharacterDataText(text));
        assert.equal(data.format, 'oz-vector-editor-character-module');
        assert.equal(data.formatVersion, 1);
        assert.equal(data.parts.length, 2);
        assert.equal(data.parts[0].name, '右腕');
        assert.equal(data.parts[0].canvasName, 'arm');
        assert.equal(data.parts[0].x, 12);
        assert.equal(data.parts[1].visible, false);
        assert.equal(data.parts[1].flipX, true);
        assert.equal(data.parts[1].sprite, null);
    });

    it('CRLF のテキストからも取り出せる', () => {
        const text = CharacterModuleExporter.toModuleText({ parts: SAMPLE });
        const lf = CharacterModuleExporter.extractCharacterDataText(text);
        assert.equal(CharacterModuleExporter.extractCharacterDataText(text.replace(/\n/g, '\r\n')), lf);
    });

    it('宣言の行が無い・終わりが無い・文字列でない値は null', () => {
        assert.equal(CharacterModuleExporter.extractCharacterDataText('export default {};\n'), null);
        const text = CharacterModuleExporter.toModuleText({ parts: SAMPLE });
        const json = CharacterModuleExporter.extractCharacterDataText(text);
        const start = text.indexOf(json);
        assert.equal(CharacterModuleExporter.extractCharacterDataText(text.slice(0, start + json.length)), null);
        assert.equal(CharacterModuleExporter.extractCharacterDataText(null), null);
        assert.equal(CharacterModuleExporter.extractCharacterDataText(3), null);
    });
});

describe('CharacterModuleExporter.readModuleText', () => {
    it('組み立てたテキストを読み戻せる（値はファイルのまま）', () => {
        const result = CharacterModuleExporter.readModuleText(CharacterModuleExporter.toModuleText({ parts: SAMPLE }));
        assert.equal(result.status, 'ok');
        assert.equal(result.droppedCount, 0);
        assert.deepEqual(result.parts, [
            { canvasName: 'arm', values: { name: '右腕', visible: true, x: 12, y: -30, rotation: 30, scaleX: 1, scaleY: 1, flipX: false, flipY: false } },
            { canvasName: 'shield', values: { name: null, visible: false, x: 0, y: 0, rotation: 0, scaleX: 0.8, scaleY: 0.8, flipX: true, flipY: false } },
        ]);
    });

    it('知らないキーは無視し、sprite・spriteBounds は読まない', () => {
        const text = buildWith(SAMPLE, (data) => {
            data.extra = 1;
            data.parts[0].unknown = 'x';
        });
        const result = CharacterModuleExporter.readModuleText(text);
        assert.equal(result.status, 'ok');
        assert.deepEqual(Object.keys(result.parts[0]), ['canvasName', 'values']);
        assert.deepEqual(Object.keys(result.parts[0].values), ['name', 'visible', 'x', 'y', 'rotation', 'scaleX', 'scaleY', 'flipX', 'flipY']);
    });

    it('キャラクターファイルではない物は notCharacter', () => {
        const rewrite = (edit) => CharacterModuleExporter.readModuleText(buildWith(SAMPLE, edit));
        assert.deepEqual(CharacterModuleExporter.readModuleText('export default {};\n'), { status: 'notCharacter' });
        assert.deepEqual(CharacterModuleExporter.readModuleText(null), { status: 'notCharacter' });
        assert.equal(rewrite((data) => { data.format = 'other'; }).status, 'notCharacter');
        assert.equal(rewrite((data) => { data.formatVersion = 1.5; }).status, 'notCharacter');
        assert.equal(rewrite((data) => { data.formatVersion = 0; }).status, 'notCharacter');
        assert.equal(rewrite((data) => { data.formatVersion = '1'; }).status, 'notCharacter');
        assert.equal(rewrite((data) => { data.parts = {}; }).status, 'notCharacter');
        assert.equal(rewrite((data) => { delete data.parts; }).status, 'notCharacter');
    });

    it('JSON として読めない宣言・プレーンなオブジェクトでないデータは notCharacter', () => {
        const text = CharacterModuleExporter.toModuleText({ parts: SAMPLE });
        const json = CharacterModuleExporter.extractCharacterDataText(text);
        assert.equal(CharacterModuleExporter.readModuleText(text.replace(json, '{broken')).status, 'notCharacter');
        assert.equal(CharacterModuleExporter.readModuleText(text.replace(json, '[]')).status, 'notCharacter');
        assert.equal(CharacterModuleExporter.readModuleText(text.replace(json, 'null')).status, 'notCharacter');
    });

    it('新しい版は unsupportedVersion（parts は見ない）', () => {
        const text = buildWith(SAMPLE, (data) => { data.formatVersion = 2; data.parts = []; });
        assert.deepEqual(CharacterModuleExporter.readModuleText(text), { status: 'unsupportedVersion', formatVersion: 2 });
    });

    it('パーツとして読めない要素だけを捨てて数える（壊れた値の要素は捨てない）', () => {
        const text = buildWith(SAMPLE, (data) => {
            data.parts.push(null, 5, 'x', [], { name: 'a' }, { canvasName: '' }, { canvasName: 3 });
            data.parts.push({ canvasName: 'broken', visible: 'no', x: 'a', rotation: null, scaleX: -1 });
        });
        const result = CharacterModuleExporter.readModuleText(text);
        assert.equal(result.status, 'ok');
        assert.equal(result.droppedCount, 7);
        assert.equal(result.parts.length, 3);
        assert.equal(result.parts[2].canvasName, 'broken');
        assert.equal(result.parts[2].values.visible, 'no');
    });

    it('引数を書き換えず、例外を投げない', () => {
        const text = CharacterModuleExporter.toModuleText({ parts: SAMPLE });
        const copy = String(text);
        CharacterModuleExporter.readModuleText(text);
        assert.equal(text, copy);
        assert.doesNotThrow(() => CharacterModuleExporter.readModuleText(undefined));
    });
});
