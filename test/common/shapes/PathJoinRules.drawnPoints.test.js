/**
 * 責務: PathJoinRulesの`listDrawnPointHandleNames`（作成途中の線の打った点の頂点のハンドル名。付いてくる線の先を除く）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    listDrawnPointHandleNames,
    createPenDraft,
    createDrawnCurve,
    addDrawnPoint
} from '../../../js/common/shapes/PathJoinRules.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

describe('listDrawnPointHandleNames', () => {
    it('ペンの描き始め（頂点2つ）は始点の名前1つ', () => {
        assert.deepEqual(listDrawnPointHandleNames(createPenDraft(0, 0, 10, 0)), ['vertex-0']);
    });

    it('点を2回打った線（頂点4つ）は末尾を除く先頭3つ', () => {
        const drawn = addDrawnPoint(addDrawnPoint(createPenDraft(0, 0, 10, 0), 'pen'), 'pen');
        assert.equal(drawn.getVertexHandleNames().length, 4);
        assert.deepEqual(listDrawnPointHandleNames(drawn), drawn.getVertexHandleNames().slice(0, 3));
        assert.deepEqual(listDrawnPointHandleNames(drawn), ['vertex-0', 'vertex-1', 'vertex-2']);
    });

    it('曲線のツールの描き始めは始点の名前1つ', () => {
        assert.deepEqual(listDrawnPointHandleNames(createDrawnCurve(0, 0, 10, 10)), ['vertex-0']);
    });

    it('閉じたパス・四角は空', () => {
        const closed = new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], true);
        assert.deepEqual(listDrawnPointHandleNames(closed), []);
        assert.deepEqual(listDrawnPointHandleNames(new Rect(0, 0, 10, 10)), []);
    });

    it('引数を書き換えず、毎回新しい配列を返す', () => {
        const drawn = createPenDraft(0, 0, 10, 0);
        const before = JSON.stringify(drawn.toJSON());
        const a = listDrawnPointHandleNames(drawn);
        const b = listDrawnPointHandleNames(drawn);
        assert.equal(JSON.stringify(drawn.toJSON()), before);
        assert.notEqual(a, b);
        assert.deepEqual(a, b);
    });
});
