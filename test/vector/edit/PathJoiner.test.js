/**
 * 責務: PathJoiner（選択中の線の結合の手順：受理判定・許容距離の換算・モデルへの反映と履歴の呼び出し順）の振る舞いを検証する。
 * 偽のmodel・editRecorderでの呼び出しの検証と、実物のVectorModel・SnapshotAdapter・HistoryManagerを組み合わせたUndo/Redoの往復を含む。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PathJoiner } from '../../../js/vector/edit/PathJoiner.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/**
 * 2点を結ぶ開いたパス（頂点2つ・`'bezier'`の区間1つ）を作る。引っ張る点は始点→終点を3等分する点（曲線の図形の例だった形と同じ）。
 * @param {number} x1 - 始点X
 * @param {number} y1 - 始点Y
 * @param {number} x2 - 終点X
 * @param {number} y2 - 終点Y
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @returns {Path} 開いたパス
 */
function makeBezierLine(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null) {
    const segment = {
        kind: 'bezier',
        control1: { x: x1 + (x2 - x1) / 3, y: y1 + (y2 - y1) / 3 },
        control2: { x: x1 + (x2 - x1) * 2 / 3, y: y1 + (y2 - y1) * 2 / 3 },
    };
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, strokeColor, strokeWidth, fillColor, [segment]);
}

/**
 * idを直接代入した直線を作る。
 * @param {string} id 代入するid
 * @param {number} x1 始点x
 * @param {number} y1 始点y
 * @param {number} x2 終点x
 * @param {number} y2 終点y
 * @returns {Line} 直線
 */
function makeLine(id, x1, y1, x2, y2) {
    const line = new Line(x1, y1, x2, y2, '#112233', 2);
    line.id = id;
    return line;
}

/**
 * idを直接代入したパスを作る。
 * @param {string} id 代入するid
 * @param {Array<{x:number,y:number}>} points 頂点
 * @param {boolean} [closed=false] 閉じているか
 * @returns {Path} パス
 */
function makePath(id, points, closed = false) {
    const path = new Path(points, closed, '#445566', 3);
    path.id = id;
    return path;
}

/**
 * idを直接代入した曲線（頂点2つ・`'bezier'`の区間1つの開いたパス）を作る。
 * @param {string} id 代入するid
 * @returns {Path} 曲線のパス
 */
function makeCurve(id) {
    const curve = makeBezierLine(0, 0, 10, 10, '#000000', 1);
    curve.id = id;
    return curve;
}

/**
 * パスの区間の種類を頂点順に並べる。
 * @param {Path} path パス
 * @returns {Array<string>} 各区間の種類
 */
function kindsOf(path) {
    return path.toJSON().segments.map((s) => s.kind);
}

/**
 * 偽のmodel・editRecorder・screenLengthToWorldとPathJoinerを作る。
 * @param {Array<Object>} shapes getShapesが返す図形（重なり順）
 * @param {Array<string>} selectedIds 選択中のid
 * @param {Object} [options] 偽物の設定
 * @param {number} [options.tolerance=0] screenLengthToWorldが返す値
 * @param {*} [options.replaceResult='placed'] replaceShapeが返す値
 * @returns {{ joiner: PathJoiner, calls: Array<Array<*>>, lengths: Array<number> }} 結合器と呼び出し記録
 */
function setupFake(shapes, selectedIds, { tolerance = 0, replaceResult = 'placed' } = {}) {
    const calls = [];
    const lengths = [];
    const model = {
        getShapes: () => shapes,
        getEditableSelectedShapes: () => shapes.filter((shape) => selectedIds.includes(shape.id)),
        isSelected: (id) => selectedIds.includes(id),
        replaceShape: (...args) => {
            calls.push(['replaceShape', ...args]);
            return replaceResult;
        }
    };
    const editRecorder = {
        beginEdit: () => { calls.push(['beginEdit']); },
        commitEdit: () => { calls.push(['commitEdit']); return true; }
    };
    const screenLengthToWorld = (length) => {
        lengths.push(length);
        return tolerance;
    };
    const joiner = new PathJoiner({ model, editRecorder, screenLengthToWorld });
    return { joiner, calls, lengths };
}

/**
 * 実物のVectorModel・SnapshotAdapter・HistoryManager・PathJoinerを組み合わせる。
 * @param {Array<Object>} shapes 入れる図形（重なり順。idは代入済み）
 * @param {boolean} [restoreSelection=true] SnapshotAdapterのshouldRestoreSelectionの値
 * @returns {{ model: VectorModel, history: HistoryManager, joiner: PathJoiner }} 組み合わせた実物
 */
function setupReal(shapes, restoreSelection = true) {
    const model = new VectorModel();
    model.replaceAllShapes(shapes);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => restoreSelection });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const joiner = new PathJoiner({ model, editRecorder: history, screenLengthToWorld: (length) => length });
    return { model, history, joiner };
}

/**
 * モデルの図形一式を図形データ（toJSON）の配列で返す。
 * @param {VectorModel} model モデル
 * @returns {Array<Object>} 図形データの配列（重なり順）
 */
function dump(model) {
    return model.getShapes().map((s) => s.toJSON());
}

test('canJoin: 受理する選択（開いたパス1本・直線2本）でtrue', () => {
    const p = makePath('p', [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]);
    const one = setupFake([p], ['p']);
    assert.equal(one.joiner.canJoin(), true);
    assert.deepEqual(one.calls, []);
    const a = makeLine('a', 0, 0, 10, 0);
    const b = makeLine('b', 20, 0, 30, 0);
    const two = setupFake([a, b], ['a', 'b']);
    assert.equal(two.joiner.canJoin(), true);
    assert.deepEqual(two.calls, []);
});

test('canJoin: 受理しない選択（0個・直線1本・3本・2点の曲線のパス1本）でfalse。記録先・replaceShapeを呼ばない', () => {
    const a = makeLine('a', 0, 0, 10, 0);
    const b = makeLine('b', 20, 0, 30, 0);
    const c = makeLine('c', 40, 0, 50, 0);
    const k = makeCurve('k');
    const cases = [
        [[a, b], []],
        [[a, b], ['a']],
        [[a, b, c], ['a', 'b', 'c']],
        [[k], ['k']]
    ];
    for (const [shapes, selected] of cases) {
        const { joiner, calls } = setupFake(shapes, selected);
        assert.equal(joiner.canJoin(), false);
        assert.deepEqual(calls, []);
    }
});

test('join（受理しない選択）: falseで、beginEdit・replaceShape・commitEditを呼ばない', () => {
    const a = makeLine('a', 0, 0, 10, 0);
    const { joiner, calls, lengths } = setupFake([a], ['a']);
    assert.equal(joiner.join(), false);
    assert.deepEqual(calls, []);
    assert.deepEqual(lengths, [5]);
});

test('join（閉じる）: beginEdit→replaceShape→commitEditの順に1回ずつ。引数は(元のid, 閉じたPath, keepId:true)', () => {
    const p = makePath('p', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    const { joiner, calls } = setupFake([p], ['p']);
    assert.equal(joiner.join(), true);
    assert.deepEqual(calls.map((c) => c[0]), ['beginEdit', 'replaceShape', 'commitEdit']);
    const [, targetId, path, options] = calls[1];
    assert.equal(targetId, 'p');
    assert.equal(path.toJSON().closed, true);
    assert.deepEqual(options, { keepId: true, removeIds: [] });
});

test('join（2本）: getShapesの並びで奥の図形がA。並びを入れ替えるとtargetId・removeIdsが入れ替わる', () => {
    const a = makeLine('a', 0, 0, 10, 0);
    const b = makeLine('b', 20, 0, 30, 0);
    const first = setupFake([a, b], ['a', 'b']);
    assert.equal(first.joiner.join(), true);
    const [, t1, path1, o1] = first.calls[1];
    assert.equal(t1, 'a');
    assert.equal(path1.toJSON().closed, false);
    assert.deepEqual(o1, { keepId: false, removeIds: ['b'] });

    const second = setupFake([b, a], ['a', 'b']);
    assert.equal(second.joiner.join(), true);
    const [, t2, , o2] = second.calls[1];
    assert.equal(t2, 'b');
    assert.deepEqual(o2, { keepId: false, removeIds: ['a'] });
});

test('許容距離の換算: screenLengthToWorldが5で呼ばれ、戻り値が重なりの判定に使われる', () => {
    // 端点の距離8の2本（Aの終点(10,0)とBの始点(18,0)）
    const make = () => [makeLine('a', 0, 0, 10, 0), makeLine('b', 18, 0, 30, 0)];
    const merged = setupFake(make(), ['a', 'b'], { tolerance: 10 });
    merged.joiner.join();
    assert.deepEqual(merged.lengths, [5]);
    assert.equal(merged.calls[1][2].toJSON().points.length, 3);

    const apart = setupFake(make(), ['a', 'b'], { tolerance: 5 });
    apart.joiner.join();
    assert.deepEqual(apart.lengths, [5]);
    assert.equal(apart.calls[1][2].toJSON().points.length, 4);
});

test('選択されていない図形は結合の対象にならない', () => {
    const a = makeLine('a', 0, 0, 10, 0);
    const b = makeLine('b', 20, 0, 30, 0);
    const c = makeLine('c', 40, 0, 50, 0);
    const { joiner, calls } = setupFake([a, b, c], ['a', 'c']);
    assert.equal(joiner.join(), true);
    const [, targetId, , options] = calls[1];
    assert.equal(targetId, 'a');
    assert.deepEqual(options.removeIds, ['c']);
});

test('replaceShapeがnullを返したらjoinはfalse（beginEdit・commitEditは1回ずつ）', () => {
    const p = makePath('p', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    const { joiner, calls } = setupFake([p], ['p'], { replaceResult: null });
    assert.equal(joiner.join(), false);
    assert.deepEqual(calls.map((c) => c[0]), ['beginEdit', 'replaceShape', 'commitEdit']);
});

test('実物の組み合わせ: 2本の結合（間に別の図形）→ undo 1回で元に戻り → redo 1回で結合後に戻る', () => {
    const a = makeLine('a', 0, 0, 10, 0);
    const m = makeLine('m', 0, 50, 10, 50);
    const b = makeLine('b', 100, 0, 110, 0);
    const { model, history, joiner } = setupReal([a, m, b]);
    const original = dump(model);
    model.setSelection(['a', 'b']);

    assert.equal(history.canUndo(), false);
    assert.equal(joiner.join(), true);
    const joined = dump(model);
    assert.equal(joined.length, 2);
    assert.equal(joined[0].type, 'path');
    assert.equal(joined[0].closed, false);
    assert.equal(joined[0].points.length, 4);
    assert.equal(joined[1].id, 'm');
    assert.equal(history.canUndo(), true);
    assert.equal(history.canRedo(), false);

    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false, '履歴は1件だけ');
    assert.equal(history.canRedo(), true);

    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), joined);
    assert.equal(history.canRedo(), false);
    assert.equal(history.canUndo(), true);
});

test('実物の組み合わせ: 開いたパス1本を閉じる → undo で同じidの開いたパス → redo で閉じたパス', () => {
    const p = makePath('p', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    const { model, history, joiner } = setupReal([p]);
    const original = dump(model);
    model.setSelection(['p']);

    assert.equal(joiner.join(), true);
    const closed = dump(model);
    assert.equal(closed.length, 1);
    assert.equal(closed[0].id, 'p');
    assert.equal(closed[0].closed, true);

    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(model.getShapes()[0].toJSON().closed, false);
    assert.equal(history.canUndo(), false);

    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), closed);
});

test('実物の組み合わせ: 選択集合は与えたshouldRestoreSelectionに従って復元される', () => {
    const make = () => [makeLine('a', 0, 0, 10, 0), makeLine('b', 100, 0, 110, 0)];
    const restored = setupReal(make(), true);
    restored.model.setSelection(['a', 'b']);
    restored.joiner.join();
    restored.history.undo();
    assert.deepEqual([...restored.model.getSelectedIds()].sort(), ['a', 'b']);

    const notRestored = setupReal(make(), false);
    notRestored.model.setSelection(['a', 'b']);
    notRestored.joiner.join();
    notRestored.history.undo();
    assert.deepEqual(notRestored.model.getSelectedIds(), []);
});

test('実物の組み合わせ: 結合できない選択でjoinしても履歴が増えない', () => {
    const a = makeLine('a', 0, 0, 10, 0);
    const b = makeLine('b', 20, 0, 30, 0);
    const c = makeLine('c', 40, 0, 50, 0);
    const { model, history, joiner } = setupReal([a, b, c]);
    const original = dump(model);

    model.setSelection(['a']);
    assert.equal(joiner.join(), false);
    model.setSelection(['a', 'b', 'c']);
    assert.equal(joiner.join(), false);
    model.setSelection([]);
    assert.equal(joiner.join(), false);

    assert.equal(history.canUndo(), false);
    assert.equal(history.canRedo(), false);
    assert.deepEqual(dump(model), original);
});

/**
 * 頂点を通る曲線（一様なCatmull-Romを3次ベジェに直した形）になる、全区間`'bezier'`の区間の並びを作る。
 * @param {Array<{x: number, y: number}>} points - 頂点
 * @param {boolean} closed - 閉じたパスか
 * @returns {Array<{kind: string, control1: {x: number, y: number}, control2: {x: number, y: number}}>} 区間の並び（開いたパスn−1・閉じたパスn個）
 */
function curveSegmentsThrough(points, closed) {
    const n = points.length;
    const m = closed ? n : n - 1;
    return Array.from({ length: m }, (_, i) => {
        const a = points[i];
        const b = points[(i + 1) % n];
        const prev = closed ? (i - 1 + m) % m : i - 1;
        const next = closed ? (i + 1) % m : i + 1;
        const q0 = prev >= 0 && prev !== i ? points[prev] : { x: 2 * a.x - b.x, y: 2 * a.y - b.y };
        const q3 = next < m && next !== i ? points[(next + 1) % n] : { x: 2 * b.x - a.x, y: 2 * b.y - a.y };
        return {
            kind: 'bezier',
            control1: { x: a.x + (b.x - q0.x) / 6, y: a.y + (b.y - q0.y) / 6 },
            control2: { x: b.x - (q3.x - a.x) / 6, y: b.y - (q3.y - a.y) / 6 },
        };
    });
}

test('canJoin・join（曲線のパスを含む選択）: 曲線のパス1本は閉じ・曲線のパスと直線は結合でき、区間の種類を保つ。取り消し・やり直しも1回', () => {
    const smoothPoints = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
    const smooth = new Path(smoothPoints, false, '#445566', 3, null, curveSegmentsThrough(smoothPoints, false));
    smooth.id = 's';
    const line = makeLine('a', 10, 10, 30, 10);

    const one = setupFake([smooth], ['s'], { tolerance: 5 });
    assert.equal(one.joiner.canJoin(), true);
    assert.equal(one.joiner.join(), true);
    assert.deepEqual(one.calls.map((c) => c[0]), ['beginEdit', 'replaceShape', 'commitEdit']);
    const [, targetId, closedPath, options] = one.calls[1];
    assert.equal(targetId, 's');
    assert.equal(options.keepId, true);
    assert.equal(closedPath.toJSON().closed, true);
    assert.deepEqual(kindsOf(closedPath), ['bezier', 'bezier', 'line']);

    const two = setupFake([smooth, line], ['s', 'a'], { tolerance: 5 });
    assert.equal(two.joiner.canJoin(), true);
    assert.equal(two.joiner.join(), true);
    assert.deepEqual(two.calls.map((c) => c[0]), ['beginEdit', 'replaceShape', 'commitEdit']);
    assert.deepEqual(two.calls[1][3].removeIds, ['a']);

    const { model, history, joiner } = setupReal([smooth, line]);
    model.setSelection(['s', 'a']);
    const original = dump(model);
    assert.equal(joiner.join(), true);
    const joined = dump(model);
    assert.equal(joined.length, 1);
    assert.deepEqual(joined[0].segments.map((s) => s.kind), ['bezier', 'bezier', 'line']);
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false);
    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), joined);
    assert.equal(history.canRedo(), false);
});

/**
 * 全区間が'bezier'（頂点を通る曲線の形）の開いたパス（常に開く）を、idを代入して作る。
 * @param {string} id 代入するid
 * @param {Array<[number, number]>} coords 頂点の座標（[x, y]の並び）
 * @returns {Path} 全区間が'bezier'のパス
 */
function makeSmoothPathOf(id, coords) {
    const points = coords.map(([x, y]) => ({ x, y }));
    const path = new Path(points, false, '#445566', 3, null, curveSegmentsThrough(points, false));
    path.id = id;
    return path;
}

test('join（区間の種類を保つ。Phase 09-01b）: 端点が重なる曲線のパス2本は全区間bezierの1本になる', () => {
    const a = makeSmoothPathOf('a', [[0, 0], [10, 0], [20, 10]]);
    const b = makeSmoothPathOf('b', [[20, 10], [30, 20], [40, 20]]);
    const { joiner, calls } = setupFake([a, b], ['a', 'b'], { tolerance: 5 });
    assert.equal(joiner.join(), true);
    assert.deepEqual(calls.map((c) => c[0]), ['beginEdit', 'replaceShape', 'commitEdit']);
    const joined = calls[1][2];
    const json = joined.toJSON();
    assert.equal(json.closed, false);
    assert.equal(json.points.length, 5);
    assert.deepEqual(json.segments.map((s) => s.kind), ['bezier', 'bezier', 'bezier', 'bezier']);
});

test('join（区間の種類を保つ。Phase 09-01b）: 端点が離れた曲線のパス2本は間を埋める区間だけがlineになる', () => {
    const a = makeSmoothPathOf('a', [[0, 0], [10, 0], [20, 10]]);
    const b = makeSmoothPathOf('b', [[60, 10], [70, 20], [80, 20]]);
    const { joiner, calls } = setupFake([a, b], ['a', 'b'], { tolerance: 5 });
    assert.equal(joiner.join(), true);
    const joined = calls[1][2];
    assert.equal(joined.toJSON().points.length, 6);
    assert.deepEqual(kindsOf(joined), ['bezier', 'bezier', 'line', 'bezier', 'bezier']);
});

test('join（区間の種類を保つ。Phase 09-01b）: 両端が重なる曲線のパス1本は元のidの閉じたパスで全区間bezierになる', () => {
    const p = makeSmoothPathOf('p', [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]);
    const { joiner, calls } = setupFake([p], ['p'], { tolerance: 5 });
    assert.equal(joiner.join(), true);
    const [, targetId, closedPath, options] = calls[1];
    assert.equal(targetId, 'p');
    assert.equal(options.keepId, true);
    const json = closedPath.toJSON();
    assert.equal(json.closed, true);
    assert.equal(json.points.length, 4);
    assert.deepEqual(json.segments.map((s) => s.kind), ['bezier', 'bezier', 'bezier', 'bezier']);
});

test('canJoin・join（2点の曲線のパスを含む選択。Phase 09-03a）: 偽物の依存で2点の曲線のパスと直線の結合ができ、置き換える図形に曲がり方を持つ区間がある', () => {
    const k = makeCurve('k');
    const a = makeLine('a', 10, 10, 30, 10);
    const { joiner, calls } = setupFake([k, a], ['k', 'a'], { tolerance: 5 });
    assert.equal(joiner.canJoin(), true);
    assert.deepEqual(calls, []);
    assert.equal(joiner.join(), true);
    assert.deepEqual(calls.map((c) => c[0]), ['beginEdit', 'replaceShape', 'commitEdit']);
    const [, , joined] = calls[1];
    assert.equal(joined.toJSON().closed, false);
    assert.equal(kindsOf(joined).includes('bezier'), true);
    assert.deepEqual(kindsOf(joined), ['bezier', 'line']);
});

test('join（2点の曲線のパスを含む選択。Phase 09-03a）: 実物の組み合わせで2点の曲線のパスと直線を結合 → 取り消し1回で元の2点の曲線のパスと直線 → やり直しで結合後', () => {
    const k = makeCurve('k');
    const a = makeLine('a', 10, 10, 30, 10);
    const { model, history, joiner } = setupReal([k, a]);
    model.setSelection(['k', 'a']);
    const original = dump(model);
    assert.equal(joiner.join(), true);
    const joined = dump(model);
    assert.equal(joined.length, 1);
    assert.equal(joined[0].type, 'path');
    assert.equal(joined[0].segments.some((s) => s.kind === 'bezier'), true);
    assert.equal(history.undo(), true);
    const restored = dump(model);
    assert.deepEqual(restored, original);
    assert.equal(restored[0].type, 'path');
    assert.deepEqual(restored[0].points, [{ x: 0, y: 0 }, { x: 10, y: 10 }]);
    assert.equal(history.canUndo(), false);
    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), joined);
    assert.equal(history.canRedo(), false);
});

/**
 * idを直接代入した弧（中心(100,200)・横の半径60・縦の半径30。左端(40,200)・右端(160,200)）を作る。
 * @param {string} id 代入するid
 * @returns {Ellipse} 弧
 */
function makeArc(id) {
    const arc = new Ellipse(100, 200, 160, 230, 'arc', '#abcdef', 4);
    arc.id = id;
    return arc;
}

test('canJoin・join（弧を含む選択。Phase 09-03b）: 偽物の依存で弧と直線は結合でき、弧1本は閉じたパスにできる。置き換える図形の区間はbezier・bezier・line', () => {
    const arc = makeArc('r');
    const line = makeLine('a', 160, 200, 200, 200);

    const one = setupFake([arc], ['r'], { tolerance: 5 });
    assert.equal(one.joiner.canJoin(), true);
    assert.equal(one.joiner.join(), true);
    assert.deepEqual(one.calls.map((c) => c[0]), ['beginEdit', 'replaceShape', 'commitEdit']);
    assert.equal(one.calls[1][1], 'r');
    assert.equal(one.calls[1][2].toJSON().closed, true);
    assert.deepEqual(kindsOf(one.calls[1][2]), ['bezier', 'bezier', 'line']);
    assert.deepEqual(one.calls[1][3], { keepId: true, removeIds: [] });

    const two = setupFake([arc, line], ['r', 'a'], { tolerance: 5 });
    assert.equal(two.joiner.canJoin(), true);
    assert.deepEqual(two.calls, []);
    assert.equal(two.joiner.join(), true);
    assert.deepEqual(two.calls.map((c) => c[0]), ['beginEdit', 'replaceShape', 'commitEdit']);
    const [, targetId, joined, options] = two.calls[1];
    assert.equal(targetId, 'r');
    assert.deepEqual(options, { keepId: false, removeIds: ['a'] });
    assert.equal(joined.toJSON().closed, false);
    assert.deepEqual(kindsOf(joined), ['bezier', 'bezier', 'line']);
});

test('join（弧を含む選択。Phase 09-03b）: 実物の組み合わせで弧と直線を結合 → 取り消し1回で元の弧と直線 → やり直しで結合後', () => {
    const arc = makeArc('r');
    const line = makeLine('a', 160, 200, 200, 200);
    const { model, history, joiner } = setupReal([arc, line]);
    model.setSelection(['r', 'a']);
    const original = dump(model);
    const arcData = arc.toJSON();
    assert.equal(joiner.join(), true);
    const joined = dump(model);
    assert.equal(joined.length, 1);
    assert.equal(joined[0].type, 'path');
    assert.deepEqual(joined[0].segments.map((s) => s.kind), ['bezier', 'bezier', 'line']);
    assert.equal(history.undo(), true);
    const restored = dump(model);
    assert.deepEqual(restored, original);
    assert.equal(restored[0].type, 'arc');
    assert.deepEqual(restored[0], arcData);
    assert.equal(history.canUndo(), false);
    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), joined);
    assert.equal(history.canRedo(), false);
});
