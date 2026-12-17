/**
 * 責務：CharacterExportRules の使うキャンバスの計画・パーツの組み立て・プロジェクトのキャラクターの振り分けを検証する。
 * 状態を持たない関数だけを使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    planCharacterCanvases,
    assembleCharacterModuleParts,
    planProjectCharacters
} from '../../js/edit/CharacterExportRules.js';

/** 名前の比べ方の鍵（大文字小文字と先頭の印を無視する偽物）。 @param {string} name 名前 @returns {string} */
const toNameKey = (name) => name.toLowerCase().replace(/^[_#+\s]+/, '');
/** スプライトのファイル名（偽物）。 @param {string} name 名前 @returns {string} */
const toSpriteFileName = (name) => `${name}.js`;

/**
 * テスト用のパーツ。
 * @param {string} canvasId 元のキャンバスの識別子
 * @param {Object} [extra] 上書きする項目
 * @returns {Object}
 */
function part(canvasId, extra = {}) {
    return { id: `p-${canvasId}`, canvasId, canvasName: `old-${canvasId}`, name: null, visible: true, ...extra };
}

describe('planCharacterCanvases', () => {
    const canvases = [{ id: 'a', name: 'arm' }, { id: 'b', name: 'body' }, { id: 'c', name: 'Arm' }];

    it('同じキャンバスの2回使いは1つにして、パーツの並びの順に返す', () => {
        const parts = [part('b'), part('a'), part('b')];
        const result = planCharacterCanvases({ parts, canvases, includeHidden: false, toNameKey });
        assert.deepEqual(result, { canvasIds: ['b', 'a'], blockedCanvasNames: [] });
    });

    it('隠したパーツは includeHidden が偽なら対象にせず、真なら対象にする', () => {
        const parts = [part('a'), part('b', { visible: false })];
        assert.deepEqual(planCharacterCanvases({ parts, canvases, includeHidden: false, toNameKey }).canvasIds, ['a']);
        assert.deepEqual(planCharacterCanvases({ parts, canvases, includeHidden: true, toNameKey }).canvasIds, ['a', 'b']);
    });

    it('一覧に無いキャンバスは対象にしない', () => {
        const parts = [part('zzz'), part('a')];
        const result = planCharacterCanvases({ parts, canvases, includeHidden: true, toNameKey });
        assert.deepEqual(result.canvasIds, ['a']);
    });

    it('名前が同じになる2つのキャンバスは、全部の名前を canvasIds の順で返す', () => {
        const parts = [part('c'), part('b'), part('a')];
        const result = planCharacterCanvases({ parts, canvases, includeHidden: false, toNameKey });
        assert.deepEqual(result.canvasIds, ['c', 'b', 'a']);
        assert.deepEqual(result.blockedCanvasNames, ['Arm', 'arm']);
    });

    it('同じ名前のキャンバスの片方が隠したパーツだけなら、includeHidden が偽のときは書き出せる', () => {
        const parts = [part('a'), part('c', { visible: false })];
        assert.deepEqual(planCharacterCanvases({ parts, canvases, includeHidden: false, toNameKey }).blockedCanvasNames, []);
        assert.deepEqual(planCharacterCanvases({ parts, canvases, includeHidden: true, toNameKey }).blockedCanvasNames, ['arm', 'Arm']);
    });

    it('引数を書き換えない', () => {
        const parts = [part('a'), part('c')];
        const snapshot = JSON.stringify({ parts, canvases });
        planCharacterCanvases({ parts, canvases, includeHidden: true, toNameKey });
        assert.equal(JSON.stringify({ parts, canvases }), snapshot);
    });
});

describe('assembleCharacterModuleParts', () => {
    const canvases = [{ id: 'a', name: 'arm2' }, { id: 'b', name: 'body' }];
    const bounds = { minX: -1, minY: -2, maxX: 3, maxY: 4 };

    it('表示して絵が読めたパーツは、一覧の今の名前でファイル名を決め、bounds を持つ', () => {
        const parts = [part('a', { name: '右腕' })];
        const sprites = new Map([['a', { bounds }]]);
        const result = assembleCharacterModuleParts({ parts, canvases, sprites, toSpriteFileName });
        assert.deepEqual(result.moduleParts, [{ part: parts[0], canvasName: 'arm2', spriteFileName: 'arm2.js', spriteBounds: bounds }]);
        assert.deepEqual(result.missingPartNames, []);
    });

    it('bounds が null の絵は spriteBounds が null で、ファイル名は決まる', () => {
        const parts = [part('a')];
        const sprites = new Map([['a', { bounds: null }]]);
        const result = assembleCharacterModuleParts({ parts, canvases, sprites, toSpriteFileName });
        assert.equal(result.moduleParts[0].spriteFileName, 'arm2.js');
        assert.equal(result.moduleParts[0].spriteBounds, null);
    });

    it('隠したパーツは絵があっても描かず、missing にも入れない。canvasName は一覧の今の名前', () => {
        const parts = [part('a', { visible: false })];
        const sprites = new Map([['a', { bounds }]]);
        const result = assembleCharacterModuleParts({ parts, canvases, sprites, toSpriteFileName });
        assert.deepEqual(result.moduleParts, [{ part: parts[0], canvasName: 'arm2', spriteFileName: null, spriteBounds: null }]);
        assert.deepEqual(result.missingPartNames, []);
    });

    it('元のキャンバスが一覧に無いパーツは控えの canvasName を使い、表示するなら missing に名前を入れる', () => {
        const parts = [part('gone', { name: '盾' }), part('gone2')];
        const sprites = new Map();
        const result = assembleCharacterModuleParts({ parts, canvases, sprites, toSpriteFileName });
        assert.deepEqual(result.moduleParts.map((p) => p.canvasName), ['old-gone', 'old-gone2']);
        assert.deepEqual(result.moduleParts.map((p) => p.spriteFileName), [null, null]);
        assert.deepEqual(result.missingPartNames, ['盾', 'old-gone2']);
    });

    it('絵が読めなかったパーツの名前が null のときは、一覧の今の名前を missing に入れる', () => {
        const parts = [part('b'), part('a', { name: 'X' }), part('b')];
        const result = assembleCharacterModuleParts({ parts, canvases, sprites: new Map(), toSpriteFileName });
        assert.deepEqual(result.missingPartNames, ['body', 'X', 'body']);
    });

    it('全パーツを並びのまま返し、引数を書き換えない', () => {
        const parts = [part('a'), part('b', { visible: false }), part('a')];
        const sprites = new Map([['a', { bounds }]]);
        const snapshot = JSON.stringify({ parts, canvases, sprites: [...sprites] });
        const result = assembleCharacterModuleParts({ parts, canvases, sprites, toSpriteFileName });
        assert.equal(result.moduleParts.length, 3);
        assert.deepEqual(result.moduleParts.map((p) => p.part), parts);
        assert.equal(JSON.stringify({ parts, canvases, sprites: [...sprites] }), snapshot);
    });
});

describe('planProjectCharacters', () => {
    const canvases = [{ id: 'a', name: 'arm' }, { id: 'c', name: 'Arm' }, { id: 'b', name: 'body' }];
    const rec = (id, name, parts) => ({ id, name, document: { parts } });

    it('同じ名前のキャンバスを使う記録だけ blocked にし、ほかは並びのまま included にする', () => {
        const records = [
            rec('1', 'hero', [part('a')]),
            rec('2', 'twin', [part('a'), part('c')]),
            rec('3', 'villain', [part('b')])
        ];
        const result = planProjectCharacters({ records, canvases, toNameKey });
        assert.deepEqual(result.included.map((r) => r.id), ['1', '3']);
        assert.deepEqual(result.blocked, [{ characterName: 'twin', canvasNames: ['arm', 'Arm'] }]);
    });

    it('隠したパーツの分では blocked にしない', () => {
        const records = [rec('1', 'hero', [part('a'), part('c', { visible: false })])];
        const result = planProjectCharacters({ records, canvases, toNameKey });
        assert.deepEqual(result.included.map((r) => r.id), ['1']);
        assert.deepEqual(result.blocked, []);
    });

    it('引数を書き換えない', () => {
        const records = [rec('2', 'twin', [part('a'), part('c')])];
        const snapshot = JSON.stringify({ records, canvases });
        planProjectCharacters({ records, canvases, toNameKey });
        assert.equal(JSON.stringify({ records, canvases }), snapshot);
    });
});
