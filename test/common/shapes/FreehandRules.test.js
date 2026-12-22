/**
 * 責務: フリーハンドの規則（FreehandRules）のツールの見分け・長さの換算・パスへの組み立て・仮の作成途中の図形を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FREEHAND_TOOL, isFreehandTool, canCloseFreehandTrace, resolveFreehandFitLengths, buildFreehandPath, buildFreehandClosedPath, createFreehandDraft } from '../../../js/common/shapes/FreehandRules.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

const LENGTHS = { tolerance: 2, minDistance: 0.5, cornerSpan: 10 };

/**
 * 点を等間隔に並べた直線の跡を作る。
 * @param {{x: number, y: number}} from - 始点
 * @param {{x: number, y: number}} to - 終点
 * @param {number} count - 区間の数
 * @returns {Array<{x: number, y: number}>} 跡（始点を含み終点を含まない）
 */
function line(from, to, count) {
    const points = [];
    for (let i = 0; i < count; i++) {
        points.push({ x: from.x + (to.x - from.x) * i / count, y: from.y + (to.y - from.y) * i / count });
    }
    return points;
}

describe('FreehandRules', () => {
    it('isFreehandTool: freehandだけ真', () => {
        assert.equal(FREEHAND_TOOL, 'freehand');
        assert.equal(isFreehandTool('freehand'), true);
        assert.equal(isFreehandTool('pen'), false);
        assert.equal(isFreehandTool('curve'), false);
        assert.equal(isFreehandTool(null), false);
        assert.equal(isFreehandTool(undefined), false);
    });

    it('resolveFreehandFitLengths: 恒等の換算・倍率・許容誤差の差し替え', () => {
        assert.deepEqual(resolveFreehandFitLengths((l) => l, 2), { tolerance: 2, minDistance: 2, cornerSpan: 10 });
        assert.deepEqual(resolveFreehandFitLengths((l) => l / 2, 2), { tolerance: 1, minDistance: 1, cornerSpan: 5 });
        assert.deepEqual(resolveFreehandFitLengths((l) => l, 5), { tolerance: 5, minDistance: 2, cornerSpan: 10 });
    });

    it('buildFreehandPath: 「L」の字は開いたパスで区間がすべてbezier・真ん中が角', () => {
        const trace = [...line({ x: 0, y: 0 }, { x: 100, y: 0 }, 50), ...line({ x: 100, y: 0 }, { x: 100, y: 100 }, 50), { x: 100, y: 100 }];
        const path = buildFreehandPath(trace, LENGTHS);
        assert.ok(path);
        assert.equal(path.closed, false);
        assert.equal(path.points.length, 3);
        assert.equal(path.segments.length, 2);
        assert.ok(path.segments.every((s) => s.kind === 'bezier'));
        assert.equal(isSmoothAnchor(path, 1), false);
    });

    it('buildFreehandPath: ゆるやかな弧は間の点がなめらか', () => {
        const trace = [];
        for (let i = 0; i <= 120; i++) {
            const a = (Math.PI * 1.5 * i) / 120;
            trace.push({ x: 100 * Math.cos(a), y: 100 * Math.sin(a) });
        }
        const path = buildFreehandPath(trace, LENGTHS);
        assert.ok(path);
        assert.ok(path.points.length >= 3, `点の数: ${path.points.length}`);
        assert.ok(path.points.length < trace.length / 5);
        for (let i = 1; i < path.points.length - 1; i++) {
            assert.equal(isSmoothAnchor(path, i), true);
        }
    });

    it('buildFreehandPath: 作れないとき（空・1点・全部同じ位置）はnull', () => {
        assert.equal(buildFreehandPath([], LENGTHS), null);
        assert.equal(buildFreehandPath([{ x: 1, y: 1 }], LENGTHS), null);
        assert.equal(buildFreehandPath([{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }], LENGTHS), null);
    });

    it('createFreehandDraft: 頂点2つ・lineの区間1つの開いたパス', () => {
        const draft = createFreehandDraft(1, 2, 3, 4);
        assert.equal(draft.closed, false);
        assert.deepEqual(draft.points, [{ x: 1, y: 2 }, { x: 3, y: 4 }]);
        assert.equal(draft.segments.length, 1);
        assert.equal(draft.segments[0].kind, 'line');
    });

    it('buildFreehandPath: つなぐ端は先頭・末尾がpointになり、引数を書き換えない', () => {
        const trace = [...line({ x: 1, y: 2 }, { x: 100, y: 2 }, 50), { x: 100, y: 3 }];
        const copy = JSON.parse(JSON.stringify(trace));
        const path = buildFreehandPath(trace, LENGTHS, {
            start: { point: { x: 0, y: 0 }, handle: null },
            end: { point: { x: 103, y: 5 }, handle: null }
        });
        assert.ok(path);
        assert.deepEqual(path.points[0], { x: 0, y: 0 });
        assert.deepEqual(path.points[path.points.length - 1], { x: 103, y: 5 });
        assert.deepEqual(trace, copy);
    });

    it('buildFreehandPath: handleの向きに跡が続くとつなぎ目がなめらか・ヒゲが無いと角', () => {
        // 相手の端点(0,0)・ヒゲ(-10,0)＝相手は+x向きに進んで来た。跡は+x向きに続く
        const trace = [...line({ x: 0, y: 0 }, { x: 100, y: 0 }, 50), { x: 100, y: 0 }];
        const smooth = buildFreehandPath(trace, LENGTHS, { start: { point: { x: 0, y: 0 }, handle: { x: -10, y: 0 } }, end: null });
        assert.ok(smooth);
        assert.ok(smooth.segments[0].control1.x > 0);
        const noHandle = buildFreehandPath(trace, LENGTHS, { start: { point: { x: 0, y: 0 }, handle: null }, end: null });
        assert.ok(noHandle);
    });

    it('buildFreehandPath: 相手の向きが跡と大きく違うと跡自身の向きを使う', () => {
        const trace = [...line({ x: 0, y: 0 }, { x: 100, y: 0 }, 50), { x: 100, y: 0 }];
        // 相手は+y向きに来た（handle=(0,-10)）。跡は+x向き＝90°ずれ
        const path = buildFreehandPath(trace, LENGTHS, { start: { point: { x: 0, y: 0 }, handle: { x: 0, y: -10 } }, end: null });
        assert.ok(path);
        const c1 = path.segments[0].control1;
        assert.ok(c1.x > 0 && Math.abs(c1.y) < 1e-6, `control1: ${JSON.stringify(c1)}`);
    });

    it('buildFreehandPath: jointsを省いた結果はつなぐ端なしと同じ', () => {
        const trace = [...line({ x: 0, y: 0 }, { x: 100, y: 0 }, 50), ...line({ x: 100, y: 0 }, { x: 100, y: 100 }, 50), { x: 100, y: 100 }];
        assert.deepEqual(buildFreehandPath(trace, LENGTHS), buildFreehandPath(trace, LENGTHS, { start: null, end: null }));
    });

    it('buildFreehandClosedPath: 円の跡は閉じたパスで点3つ以上・すべてなめらか', () => {
        const trace = [];
        for (let i = 0; i <= 120; i++) {
            const a = (Math.PI * 2 * i) / 120;
            trace.push({ x: 100 * Math.cos(a), y: 100 * Math.sin(a) });
        }
        const path = buildFreehandClosedPath(trace, LENGTHS);
        assert.ok(path);
        assert.equal(path.closed, true);
        assert.ok(path.points.length >= 3);
        assert.equal(path.segments.length, path.points.length);
        assert.ok(path.segments.every((s) => s.kind === 'bezier'));
        for (let i = 0; i < path.points.length; i++) assert.equal(isSmoothAnchor(path, i), true);
    });

    it('buildFreehandClosedPath: 作れないとき（空・1点・全部同じ位置）はnull', () => {
        assert.equal(buildFreehandClosedPath([], LENGTHS), null);
        assert.equal(buildFreehandClosedPath([{ x: 1, y: 1 }], LENGTHS), null);
        assert.equal(buildFreehandClosedPath([{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }], LENGTHS), null);
    });

    it('canCloseFreehandTrace: ちょうど距離は偽・より遠くは真・戻ってきても真', () => {
        assert.equal(canCloseFreehandTrace([{ x: 0, y: 0 }, { x: 8, y: 0 }], 8), false);
        assert.equal(canCloseFreehandTrace([{ x: 0, y: 0 }, { x: 8.001, y: 0 }], 8), true);
        assert.equal(canCloseFreehandTrace([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 0, y: 1 }], 8), true);
        assert.equal(canCloseFreehandTrace([{ x: 0, y: 0 }], 8), false);
        assert.equal(canCloseFreehandTrace([], 8), false);
    });
});
