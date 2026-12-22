/**
 * 責務: 実物のVectorModel・HistoryManagerを組み合わせた曲線ツールの最後の点の取り消し（履歴・図形一式が変わらないこと）を検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EndpointSnapper } from '../../../js/vector/edit/EndpointSnapper.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';

const TOOL = 'curve';

/**
 * 実物のVectorModel・SnapshotAdapter・HistoryManager・EndpointSnapperを組み合わせる（換算は等倍）。
 * @returns {{model: VectorModel, history: HistoryManager, snapper: EndpointSnapper}} 組み合わせ
 */
function setupReal() {
    const model = new VectorModel();
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const snapper = new EndpointSnapper({ model, editRecorder: history, screenLengthToWorld: (length) => length });
    return { model, history, snapper };
}

test('実物の組み合わせ（曲線のツール）: 最後の点を消しても履歴・図形一式は変わらず、始点だけならやめる', () => {
    const { model, history, snapper } = setupReal();
    model.startDraft(0, 0, TOOL);
    for (const p of [{ x: 40, y: 10 }, { x: 80, y: -10 }, { x: 120, y: 30 }]) {
        snapper.moveDrawnLineTip(p, TOOL);
        assert.equal(snapper.clickDrawnLine(null, null, TOOL), true);
    }
    snapper.moveDrawnLineTip({ x: 150, y: 50 }, TOOL);
    // 点は [P0, P1, P2, P3, T]（頂点5つ）
    let count = model.getDraftShape().toJSON().points.length;
    assert.equal(count, 5);
    while (count > 2) {
        assert.equal(snapper.removeDrawnLinePoint(TOOL), true);
        const data = model.getDraftShape().toJSON();
        count -= 1;
        assert.equal(data.points.length, count);
        assert.ok(data.segments.every((s) => s.kind === 'bezier'));
        assert.equal(history.canUndo(), false);
        assert.deepEqual(model.getShapes(), []);
    }
    assert.equal(snapper.removeDrawnLinePoint(TOOL), false);
    assert.equal(model.getDraftShape(), null);
    assert.equal(history.canUndo(), false);
    assert.deepEqual(model.getShapes(), []);
});
