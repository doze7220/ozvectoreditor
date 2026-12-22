/**
 * 責務: キャラクターファイルのテキストの形（先頭のコメント・import・データのキーと値・利用者の名前の扱い）と、データをテキストから取り出せることを検証する。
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

/**
 * テキストから、取り出す口でデータのJSONのテキストを取り出して読む。
 * @param {string} text モジュールのテキスト
 * @returns {Object} データ
 */
function extractData(text) {
    const json = CharacterModuleExporter.extractCharacterDataText(text);
    assert.equal(typeof json, 'string');
    assert.equal(text.split('\n').filter((line) => line.includes(json)).length, 1);
    return JSON.parse(json);
}

describe('CharacterModuleExporter.toModuleText', () => {
    const sampleParts = [
        makePart({ part: { name: '右腕', x: 12, y: -30, rotation: 30 } }),
        makePart({ part: { name: '左腕', x: -12, y: -30, rotation: -30, flipX: true } }),
        makePart({ canvasName: 'shield', spriteFileName: null, spriteBounds: null, part: { visible: false, x: -20, y: -10, scaleX: 0.8, scaleY: 0.8 } }),
    ];

    it('先頭のコメント・import・SPRITES・末尾の改行の形', () => {
        const text = CharacterModuleExporter.toModuleText({ parts: sampleParts });
        assert.ok(text.startsWith('/**\n * OZ Vector Editor が出力したキャラクター（ESモジュール）。'));
        assert.ok(text.endsWith('export default { ...characterData, bounds: computeBounds(), draw };\n'));
        const lines = text.split('\n');
        assert.equal(lines.filter((line) => line.startsWith('import ')).length, 1);
        assert.ok(lines.includes('import sprite0 from "./arm.js";'));
        assert.ok(lines.includes('const SPRITES = [sprite0];'));
        const headerEnd = lines.indexOf(' */');
        assert.equal(lines[headerEnd + 1], 'import sprite0 from "./arm.js";');
    });

    it('import は重ならない物を最初に出た順に並べる', () => {
        const text = CharacterModuleExporter.toModuleText({
            parts: [
                makePart({ spriteFileName: 'b.js' }),
                makePart({ spriteFileName: 'a.js' }),
                makePart({ spriteFileName: 'b.js' }),
            ],
        });
        const lines = text.split('\n');
        assert.deepEqual(lines.filter((line) => line.startsWith('import ')), ['import sprite0 from "./b.js";', 'import sprite1 from "./a.js";']);
        assert.ok(lines.includes('const SPRITES = [sprite0, sprite1];'));
        assert.deepEqual(extractData(text).parts.map((part) => part.sprite), [0, 1, 0]);
    });

    it('描くパーツが0個なら import が無く SPRITES は空', () => {
        const none = CharacterModuleExporter.toModuleText({ parts: [] });
        assert.equal(none.split('\n').filter((line) => line.startsWith('import ')).length, 0);
        assert.ok(none.split('\n').includes('const SPRITES = [];'));
        assert.deepEqual(extractData(none).parts, []);
        const hidden = CharacterModuleExporter.toModuleText({ parts: [makePart({ spriteFileName: null, spriteBounds: null })] });
        assert.equal(hidden.includes('\nimport '), false);
        assert.ok(hidden.split('\n').includes('const SPRITES = [];'));
    });

    it('import の文字列は % → %25、# → %23 の順で符号化し、空白・日本語・+・\' はそのまま', () => {
        const text = CharacterModuleExporter.toModuleText({
            parts: [
                makePart({ spriteFileName: 'a#b%c.js' }),
                makePart({ spriteFileName: "右 腕+'x.js" }),
            ],
        });
        const lines = text.split('\n');
        assert.ok(lines.includes('import sprite0 from "./a%23b%25c.js";'));
        assert.ok(lines.includes('import sprite1 from ' + JSON.stringify("./右 腕+'x.js") + ';'));
        const twice = CharacterModuleExporter.toModuleText({ parts: [makePart({ spriteFileName: '%#.js' })] });
        assert.ok(twice.split('\n').includes('import sprite0 from "./%25%23.js";'));
    });

    it('データのキーの順と値（度・比のまま、隠した・絵が無いパーツは sprite: null・spriteBounds: null）', () => {
        const data = extractData(CharacterModuleExporter.toModuleText({ parts: sampleParts }));
        assert.deepEqual(Object.keys(data), ['format', 'formatVersion', 'parts', 'anchors']);
        assert.equal(data.format, 'oz-vector-editor-character-module');
        assert.equal(data.formatVersion, 1);
        assert.deepEqual(Object.keys(data.parts[0]), [
            'name', 'canvasName', 'visible', 'x', 'y', 'rotation', 'scaleX', 'scaleY', 'flipX', 'flipY', 'sprite', 'spriteBounds',
        ]);
        assert.deepEqual(data.parts[0], {
            name: '右腕', canvasName: 'arm', visible: true, x: 12, y: -30, rotation: 30, scaleX: 1, scaleY: 1, flipX: false, flipY: false,
            sprite: 0, spriteBounds: { minX: -4, minY: -2, maxX: 4, maxY: 26 },
        });
        assert.equal(data.parts[1].flipX, true);
        assert.equal(data.parts[1].rotation, -30);
        assert.deepEqual(data.parts[2], {
            name: null, canvasName: 'shield', visible: false, x: -20, y: -10, rotation: 0, scaleX: 0.8, scaleY: 0.8, flipX: false, flipY: false,
            sprite: null, spriteBounds: null,
        });
        assert.deepEqual(Object.keys(data.parts[0].spriteBounds), ['minX', 'minY', 'maxX', 'maxY']);
    });

    it('絵が無いパーツ（spriteFileName が null）は spriteBounds が渡されても null にする', () => {
        const data = extractData(CharacterModuleExporter.toModuleText({
            parts: [makePart({ spriteFileName: null, spriteBounds: { minX: 0, minY: 0, maxX: 1, maxY: 1 } })],
        }));
        assert.equal(data.parts[0].sprite, null);
        assert.equal(data.parts[0].spriteBounds, null);
    });

    it('パーツの識別子・canvasId はデータに書かない', () => {
        const data = extractData(CharacterModuleExporter.toModuleText({
            parts: [makePart({ part: { id: 'p1', canvasId: 'c1' } })],
        }));
        assert.equal('id' in data.parts[0], false);
        assert.equal('canvasId' in data.parts[0], false);
    });

    it('利用者の名前はデータの JSON の文字列と import の文字列の外に出ない', () => {
        const evil = '*/ alert(1) /* " \' \\     `${x}` \n //';
        const text = CharacterModuleExporter.toModuleText({
            parts: [makePart({ part: { name: evil }, canvasName: evil, spriteFileName: evil + '.js' })],
        });
        const data = extractData(text);
        assert.equal(data.parts[0].name, evil);
        assert.equal(data.parts[0].canvasName, evil);
        const lines = text.split('\n');
        // 先頭のコメントに名前は入らない（データの行と import の行以外に、名前の目印が無い）。
        const json = CharacterModuleExporter.extractCharacterDataText(text);
        const others = lines.filter((line) => !line.includes(json) && !line.startsWith('import '));
        assert.equal(others.some((line) => line.includes('alert(1)')), false);
        // import の行は1行で、JSON 文字列として読み戻せる。
        const importLines = lines.filter((line) => line.startsWith('import '));
        assert.equal(importLines.length, 1);
        const literal = importLines[0].slice('import sprite0 from '.length, -1);
        assert.equal(JSON.parse(literal), './' + evil + '.js');
    });

    it('引数を書き換えない', () => {
        const parts = JSON.parse(JSON.stringify(sampleParts));
        const copy = JSON.parse(JSON.stringify(parts));
        CharacterModuleExporter.toModuleText({ parts });
        assert.deepEqual(parts, copy);
    });

    it('生成するテキストは import（先頭の行を除く）・テンプレート文字列・外部の名前・?? ・?. を使わない', () => {
        const text = CharacterModuleExporter.toModuleText({ parts: sampleParts });
        const json = CharacterModuleExporter.extractCharacterDataText(text);
        const withoutData = text.split('\n').filter((line) => !line.includes(json) && !line.startsWith('import ')).join('\n');
        assert.equal(/\bimport\b/.test(withoutData.replace(/^\s*(\*|\/\*\*).*$/gm, '')), false);
        assert.equal(withoutData.includes('`'), false);
        assert.equal(/\b(window|document|globalThis)\b/.test(withoutData.replace(/^\s*(\*|\/\*\*).*$/gm, '')), false);
        assert.equal(withoutData.includes('??'), false);
        assert.equal(withoutData.includes('?.'), false);
    });
});
