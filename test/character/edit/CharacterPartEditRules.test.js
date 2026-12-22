/**
 * 責務: CharacterPartEditRules（パーツの並び・値の変更の規則）の結果を、手で作ったパーツの並びで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    listMovablePartIds,
    applyPartOffsets,
    insertPartDuplicates,
    removeParts,
    reorderParts,
    canReorderParts,
    applyPartOrder,
    togglePartVisible,
    renamePart,
    buildPartNudgeGroupKey,
    applyPartTransformValues,
} from '../../../js/character/edit/CharacterPartEditRules.js';
import { ShapeOrderOperation, reorderSelected } from '../../../js/common/edit/ShapeOrderRules.js';

/**
 * テスト用のパーツを作る。
 * @param {string} id 識別子
 * @param {Object} [extra] 上書きする値
 * @returns {Object} パーツ
 */
function part(id, extra = {}) {
    return { id, canvasId: `c-${id}`, canvasName: `Canvas ${id}`, name: null, visible: true, x: 10, y: 20, ...extra };
}
/**
 * 識別子の並びを取り出す。
 * @param {Object[]} parts パーツの並び
 * @returns {string[]} 識別子
 */
function ids(parts) {
    return parts.map((p) => p.id);
}
/**
 * 連番の識別子を発行する関数を作る。
 * @returns {() => string} 発行する関数
 */
function issuer() {
    let n = 0;
    return () => `new${++n}`;
}
const OFFSET = { dx: 5, dy: 7 };

describe('insertPartDuplicates', () => {
    it('1つ：元のすぐ手前（並びで直後）へ入り、位置がずれ、id が新しい', () => {
        const parts = [part('A'), part('B'), part('C')];
        const r = insertPartDuplicates(parts, ['B'], issuer(), OFFSET);
        assert.deepEqual(ids(r.parts), ['A', 'B', 'new1', 'C']);
        assert.deepEqual(r.duplicateIds, ['new1']);
        assert.equal(r.parts[2].x, 15);
        assert.equal(r.parts[2].y, 27);
    });
    it('続いた2つ：[A, A\', B, B\']', () => {
        const r = insertPartDuplicates([part('A'), part('B')], ['A', 'B'], issuer(), OFFSET);
        assert.deepEqual(ids(r.parts), ['A', 'new1', 'B', 'new2']);
        assert.deepEqual(r.duplicateIds, ['new1', 'new2']);
    });
    it('飛び飛び', () => {
        const r = insertPartDuplicates([part('A'), part('B'), part('C')], ['A', 'C'], issuer(), OFFSET);
        assert.deepEqual(ids(r.parts), ['A', 'new1', 'B', 'C', 'new2']);
    });
    it('名前は null のまま・付けた名前のまま・表示・知らないキーが写る', () => {
        const parts = [part('A'), part('B', { name: 'Arm', visible: false, angle: 30, extra: { k: 1 } })];
        const r = insertPartDuplicates(parts, ['A', 'B'], issuer(), OFFSET);
        assert.equal(r.parts[1].name, null);
        const copyB = r.parts[3];
        assert.equal(copyB.name, 'Arm');
        assert.equal(copyB.visible, false);
        assert.equal(copyB.angle, 30);
        assert.deepEqual(copyB.extra, { k: 1 });
        assert.notEqual(copyB.extra, parts[1].extra);
    });
    it('引数を書き換えない・対象が無ければ null', () => {
        const parts = [part('A')];
        const snapshot = structuredClone(parts);
        insertPartDuplicates(parts, ['A'], issuer(), OFFSET);
        assert.deepEqual(parts, snapshot);
        assert.equal(insertPartDuplicates(parts, ['Z'], issuer(), OFFSET), null);
    });
});

describe('removeParts', () => {
    it('選んだものを除く・無ければ null', () => {
        const parts = [part('A'), part('B'), part('C')];
        assert.deepEqual(ids(removeParts(parts, ['A', 'C'])), ['B']);
        assert.equal(removeParts(parts, ['Z']), null);
        assert.equal(parts.length, 3);
    });
});

describe('reorderParts / canReorderParts', () => {
    const parts = ['A', 'B', 'C', 'D', 'E'].map((i) => part(i));
    const sel = ['B', 'D'];
    it('飛び飛びの選択で reorderSelected と同じ結果', () => {
        for (const op of Object.values(ShapeOrderOperation)) {
            const expected = reorderSelected(parts, (p) => sel.includes(p.id), op);
            assert.deepEqual(ids(reorderParts(parts, sel, op)), ids(expected), op);
        }
    });
    it('前へ・後ろへ・最前面・最背面の具体例', () => {
        assert.deepEqual(ids(reorderParts(parts, sel, ShapeOrderOperation.BRING_FORWARD)), ['A', 'C', 'B', 'E', 'D']);
        assert.deepEqual(ids(reorderParts(parts, sel, ShapeOrderOperation.SEND_BACKWARD)), ['B', 'A', 'D', 'C', 'E']);
        assert.deepEqual(ids(reorderParts(parts, sel, ShapeOrderOperation.BRING_TO_FRONT)), ['A', 'C', 'E', 'B', 'D']);
        assert.deepEqual(ids(reorderParts(parts, sel, ShapeOrderOperation.SEND_TO_BACK)), ['B', 'D', 'A', 'C', 'E']);
    });
    it('変わらないとき null と false', () => {
        assert.equal(reorderParts(parts, ['E'], ShapeOrderOperation.BRING_TO_FRONT), null);
        assert.equal(canReorderParts(parts, ['E'], ShapeOrderOperation.BRING_FORWARD), false);
        assert.equal(canReorderParts(parts, ['A'], ShapeOrderOperation.BRING_FORWARD), true);
        assert.equal(reorderParts(parts, [], ShapeOrderOperation.BRING_FORWARD), null);
    });
});

describe('applyPartOrder', () => {
    const parts = [part('A'), part('B'), part('C')];
    it('同じ組の並べ替えを受ける', () => {
        assert.deepEqual(ids(applyPartOrder(parts, ['C', 'A', 'B'])), ['C', 'A', 'B']);
    });
    it('違う組・同じ並びは null', () => {
        assert.equal(applyPartOrder(parts, ['A', 'B', 'C']), null);
        assert.equal(applyPartOrder(parts, ['A', 'B']), null);
        assert.equal(applyPartOrder(parts, ['A', 'B', 'X']), null);
        assert.equal(applyPartOrder(parts, ['A', 'A', 'B']), null);
    });
});

describe('togglePartVisible', () => {
    it('表示と非表示を切り替える', () => {
        const parts = [part('A'), part('B')];
        const hidden = togglePartVisible(parts, 'A');
        assert.equal(hidden[0].visible, false);
        assert.equal(hidden[1], parts[1]);
        assert.equal(togglePartVisible(hidden, 'A')[0].visible, true);
        assert.equal(parts[0].visible, true);
        assert.equal(togglePartVisible(parts, 'Z'), null);
    });
});

describe('renamePart', () => {
    it('名前を付ける・空で null へ戻す', () => {
        const parts = [part('A'), part('B', { name: 'Arm' })];
        assert.equal(renamePart(parts, 'A', 'Head')[0].name, 'Head');
        assert.equal(renamePart(parts, 'B', '')[1].name, null);
    });
    it('今の名前と同じなら null', () => {
        assert.equal(renamePart([part('B', { name: 'Arm' })], 'B', 'Arm'), null);
    });
    it('名前が null で空・元のキャンバスの名前と同じなら null', () => {
        const parts = [part('A')];
        assert.equal(renamePart(parts, 'A', ''), null);
        assert.equal(renamePart(parts, 'A', 'Canvas A'), null);
    });
    it('同じ名前のパーツがあってもよい・該当なしは null', () => {
        const parts = [part('A', { name: 'Arm' }), part('B')];
        assert.equal(renamePart(parts, 'B', 'Arm')[1].name, 'Arm');
        assert.equal(renamePart(parts, 'Z', 'X'), null);
    });
});

describe('listMovablePartIds / applyPartOffsets', () => {
    it('選んでいて表示している物だけ・並びの順', () => {
        const parts = [part('A'), part('B', { visible: false }), part('C')];
        assert.deepEqual(listMovablePartIds(parts, ['C', 'B', 'A']), ['A', 'C']);
        assert.deepEqual(listMovablePartIds(parts, []), []);
    });
    it('始めの位置からずらす・ほかは同じ要素・引数を変えない', () => {
        const parts = [part('A', { x: 1, y: 2 }), part('B', { x: 3, y: 4 })];
        const origins = new Map([['A', { x: 100, y: 200 }]]);
        const r = applyPartOffsets(parts, origins, { dx: 5, dy: -5 });
        assert.equal(r[0].x, 105);
        assert.equal(r[0].y, 195);
        assert.equal(r[1], parts[1]);
        assert.equal(parts[0].x, 1);
    });
});

describe('buildPartNudgeGroupKey', () => {
    it('対象が違えば違い、同じなら同じ', () => {
        assert.equal(buildPartNudgeGroupKey(['A', 'B']), buildPartNudgeGroupKey(['A', 'B']));
        assert.notEqual(buildPartNudgeGroupKey(['A']), buildPartNudgeGroupKey(['B']));
        assert.ok(buildPartNudgeGroupKey(['A']).includes('"A"'));
    });
});

describe('applyPartTransformValues', () => {
    const values = (extra = {}) => ({ x: 1, y: 2, rotation: 30, scaleX: 2, scaleY: 3, flipX: true, flipY: false, ...extra });
    it('id のパーツへ7つの値を当て、ほかは同じ参照・引数を変えない', () => {
        const parts = [part('A'), part('B')];
        const r = applyPartTransformValues(parts, [{ id: 'A', values: values() }]);
        assert.deepEqual(
            { x: r[0].x, y: r[0].y, rotation: r[0].rotation, scaleX: r[0].scaleX, scaleY: r[0].scaleY, flipX: r[0].flipX, flipY: r[0].flipY },
            values()
        );
        assert.equal(r[0].id, 'A');
        assert.equal(r[1], parts[1]);
        assert.notEqual(parts[0].rotation, 30);
    });
    it('値が変わらない・知らない id だけ・空の変更は null', () => {
        const parts = [part('A', values())];
        assert.equal(applyPartTransformValues(parts, [{ id: 'A', values: values() }]), null);
        assert.equal(applyPartTransformValues(parts, [{ id: 'Z', values: values({ x: 99 }) }]), null);
        assert.equal(applyPartTransformValues(parts, []), null);
    });
    it('変わらないパーツは同じ参照のまま、変わるパーツだけ新しくなる', () => {
        const parts = [part('A', values()), part('B')];
        const r = applyPartTransformValues(parts, [{ id: 'A', values: values() }, { id: 'B', values: values() }]);
        assert.equal(r[0], parts[0]);
        assert.notEqual(r[1], parts[1]);
    });
});
