/**
 * 責務: FileContentReader.readFileText の中身での判別（キャンバスのファイル・キャラクターファイル・読み込み不可）の振る舞いを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FileContentReader } from '../../js/io/FileContentReader.js';
import { DocumentSerializer } from '../../js/io/DocumentSerializer.js';
import { SpriteSerializer } from '../../js/io/SpriteSerializer.js';
import { CodeExporter } from '../../js/io/CodeExporter.js';
import { CharacterModuleExporter } from '../../js/io/CharacterModuleExporter.js';
import { Line } from '../../js/shapes/Line.js';
import { Rect } from '../../js/shapes/Rect.js';

/**
 * 図形の並びを作る。
 * @returns {Array<object>} 図形
 */
function makeShapes() {
    return [new Line(0, 0, 10, 10, '#112233', 2), new Rect(1, 2, 20, 30, '#000000', 1, '#ff0000')];
}

/**
 * 1パーツ分の組み立ての入力を作る。
 * @param {string} canvasName - キャンバス名
 * @returns {object} CharacterModulePart
 */
function makePart(canvasName) {
    return {
        part: { name: null, visible: true, x: 3, y: 4, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false },
        canvasName,
        spriteFileName: canvasName + '.js',
        spriteBounds: { minX: 0, minY: 0, maxX: 4, maxY: 4 },
    };
}

/**
 * キャラクターファイルのテキストを組み立て、データの値を書き換えて同じ形のテキストへ戻す。
 * @param {function(object): void} edit - データを書き換える関数
 * @returns {string} テキスト
 */
function characterText(edit = () => {}) {
    const text = CharacterModuleExporter.toModuleText({ parts: [makePart('arm'), makePart('leg')] });
    const json = CharacterModuleExporter.extractCharacterDataText(text);
    const data = JSON.parse(json);
    edit(data);
    return text.replace(json, JSON.stringify(data));
}

describe('FileContentReader.readFileText: キャラクターファイルでなければ deserializeFromText と同じ結果', () => {
    it('作業データのJSONは読み込み不可で、deserializeFromText と同じ結果', (t) => {
        t.mock.method(console, 'warn', () => {});
        const text = JSON.stringify(DocumentSerializer.serialize(makeShapes()));
        const read = FileContentReader.readFileText(text);
        assert.equal(read.kind, 'canvas');
        assert.deepStrictEqual(read.result, FileContentReader.deserializeFromText(text));
        assert.equal(read.result.ok, false);
    });

    it('source 入りのスプライトのJSは deserializeFromText と同じ結果', () => {
        const data = { ...SpriteSerializer.serialize(makeShapes()), source: DocumentSerializer.serialize(makeShapes()) };
        const text = CodeExporter.toModuleText(data);
        const read = FileContentReader.readFileText(text);
        assert.equal(read.kind, 'canvas');
        assert.deepStrictEqual(read.result, FileContentReader.deserializeFromText(text));
        assert.equal(read.result.ok, true);
    });

    it('source の無いスプライトのJSは deserializeFromText と同じ結果', () => {
        const data = SpriteSerializer.serialize(makeShapes());
        delete data.source;
        const text = CodeExporter.toModuleText(data);
        const read = FileContentReader.readFileText(text);
        assert.equal(read.kind, 'canvas');
        assert.deepStrictEqual(read.result, FileContentReader.deserializeFromText(text));
    });
});

describe('FileContentReader.readFileText: キャラクターファイル', () => {
    it('キャラクターファイルは kind が character で、パーツを読む', () => {
        const read = FileContentReader.readFileText(characterText());
        assert.equal(read.kind, 'character');
        assert.equal(read.result.status, 'ok');
        assert.deepEqual(read.result.parts.map((part) => part.canvasName), ['arm', 'leg']);
        assert.equal(read.result.droppedCount, 0);
    });

    it('壊れた値のパーツを含んでも ok で読む', () => {
        const read = FileContentReader.readFileText(characterText((data) => { data.parts[0].x = 'abc'; data.parts[0].scaleX = null; }));
        assert.equal(read.kind, 'character');
        assert.equal(read.result.status, 'ok');
        assert.equal(read.result.parts.length, 2);
    });

    it('新しい版は character の unsupportedVersion で、警告は1回', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const read = FileContentReader.readFileText(characterText((data) => { data.formatVersion = 99; }));
        assert.equal(read.kind, 'character');
        assert.equal(read.result.status, 'unsupportedVersion');
        assert.equal(read.result.formatVersion, 99);
        assert.equal(warn.mock.callCount(), 1);
    });

    it('宣言はあるが識別子が違うと canvas の読み込み不可（今と同じ error・警告は各呼び出しで1回）', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const text = characterText((data) => { data.format = 'other'; });
        const read = FileContentReader.readFileText(text);
        assert.equal(warn.mock.callCount(), 1);
        assert.equal(read.kind, 'canvas');
        assert.equal(read.result.ok, false);
        assert.deepStrictEqual(read.result, FileContentReader.deserializeFromText(text));
        assert.equal(warn.mock.callCount(), 2);
    });

    it('宣言はあるが JSON として読めないと canvas の読み込み不可', (t) => {
        t.mock.method(console, 'warn', () => {});
        const text = CharacterModuleExporter.toModuleText({ parts: [makePart('arm')] });
        const json = CharacterModuleExporter.extractCharacterDataText(text);
        const broken = text.replace(json, json.slice(0, -3));
        const read = FileContentReader.readFileText(broken);
        assert.equal(read.kind, 'canvas');
        assert.equal(read.result.ok, false);
        assert.equal(typeof read.result.error, 'string');
    });

    it('ファイル名の頭の印ではなく中身で見分ける（キャラクターの中身を持たない文字列は canvas）', (t) => {
        t.mock.method(console, 'warn', () => {});
        const read = FileContentReader.readFileText('+hero.js のつもりの普通のテキスト');
        assert.equal(read.kind, 'canvas');
        assert.equal(read.result.ok, false);
    });
});
