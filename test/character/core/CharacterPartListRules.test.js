/**
 * 責務: CharacterPartListRules（パーツの一覧の規則）と、その行を使った一覧の選び方・落とし先を手で作った値で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    resolvePartDisplayName,
    buildPartRows,
    resolvePartRowViews,
    resolvePartRowHighlight,
    resolvePartDropOrder,
    resolvePartDropPlace,
    listPartRowIds,
    toPartListRowMode,
} from '../../../js/character/core/CharacterPartListRules.js';
import { resolveListClickSelection } from '../../../js/common/core/ListSelectionRules.js';
import { resolveDropPlace, resolvePlaceMark, resolveDraggedRowIds } from '../../../js/common/core/ListDragRules.js';
import { OperationMode, CharacterOperationMode } from '../../../js/common/core/InputModes.js';
import { PLACE_KIND } from '../../../js/common/core/ItemPlaceRules.js';
import { CANVAS_ART_STATUS } from '../../../js/character/core/CanvasArtRules.js';

/**
 * テスト用のパーツを作る。
 * @param {string} id 識別子
 * @param {Object} [extra] 上書きする値
 * @returns {Object} パーツ
 */
function part(id, extra = {}) {
    return { id, canvasId: `c-${id}`, canvasName: `Canvas ${id}`, name: null, visible: true, x: 0, y: 0, ...extra };
}

/** 後ろから前へ A, B, C, D のパーツの並び（行は手前が上＝D, C, B, A）。 */
const PARTS = ['A', 'B', 'C', 'D'].map((id) => part(id));

describe('resolvePartDisplayName', () => {
    it('名前が無ければ元のキャンバスの名前、あればその名前', () => {
        assert.equal(resolvePartDisplayName(part('A')), 'Canvas A');
        assert.equal(resolvePartDisplayName(part('A', { name: '腕' })), '腕');
    });
    it('canvasName が変わると名前の無いパーツの表示が変わり、名前のあるパーツは変わらない', () => {
        assert.equal(resolvePartDisplayName(part('A', { canvasName: '改名後' })), '改名後');
        assert.equal(resolvePartDisplayName(part('A', { name: '腕', canvasName: '改名後' })), '腕');
    });
});

describe('buildPartRows', () => {
    it('手前のものほど上（並びの逆）で、フォルダでない行の項目だけを持つ', () => {
        const rows = buildPartRows({ parts: PARTS });
        assert.deepEqual(rows.map((row) => row.id), ['D', 'C', 'B', 'A']);
        assert.deepEqual(rows[0], { id: 'D', kind: 'part', depth: 0, ancestorIds: [], collapsed: false, isEmpty: false });
    });
    it('引数を書き換えない・空の並びは空', () => {
        const copy = [...PARTS];
        buildPartRows({ parts: copy });
        assert.deepEqual(copy, PARTS);
        assert.deepEqual(buildPartRows({ parts: [] }), []);
    });
});

describe('resolvePartRowViews・resolvePartRowHighlight', () => {
    const arts = { 'c-B': { status: CANVAS_ART_STATUS.MISSING }, 'c-C': { status: CANVAS_ART_STATUS.READY } };
    const parts = [part('A'), part('B', { visible: false }), part('C', { name: '頭' }), part('D')];
    const views = resolvePartRowViews({
        parts,
        isSelected: (id) => id === 'C' || id === 'A',
        resolveArt: (canvasId) => arts[canvasId] ?? null,
    });
    it('手前が上の順で、名前・選択・表示・無い印を持つ', () => {
        assert.deepEqual(views.map((view) => view.id), ['D', 'C', 'B', 'A']);
        assert.deepEqual(views[1], { id: 'C', kind: 'part', name: '頭', indent: 0, selected: true, visible: true, missing: false });
        assert.deepEqual(views[2], { id: 'B', kind: 'part', name: 'Canvas B', indent: 0, selected: false, visible: false, missing: true });
        assert.equal(views[0].missing, false);
    });
    it('選ばれている行の識別子と添字は行の順', () => {
        assert.deepEqual(resolvePartRowHighlight(views), { selectedIds: ['C', 'A'], indexes: [1, 3] });
    });
    it('選ばれている行が無ければ空', () => {
        assert.deepEqual(resolvePartRowHighlight([]), { selectedIds: [], indexes: [] });
    });
});

describe('resolvePartDropOrder', () => {
    /**
     * 落とし先から並びを求める。
     * @param {string[]} dragged 動かすパーツ
     * @param {Object|null} place 場所
     * @returns {?string[]} 並び
     */
    const order = (dragged, place) => resolvePartDropOrder({ parts: PARTS, draggedIds: dragged, place });

    it('above は行のすぐ手前（並びでそのすぐ後ろ）へ入る', () => {
        assert.deepEqual(order(['A'], { kind: PLACE_KIND.ABOVE, id: 'C' }), ['B', 'C', 'A', 'D']);
    });
    it('below は行のすぐ後ろ（並びでそのすぐ前）へ入る', () => {
        assert.deepEqual(order(['D'], { kind: PLACE_KIND.BELOW, id: 'B' }), ['A', 'D', 'B', 'C']);
    });
    it('bottom（id が null）は一番後ろ（並びの先頭）へ入る', () => {
        assert.deepEqual(order(['C'], { kind: PLACE_KIND.BOTTOM, id: null }), ['C', 'A', 'B', 'D']);
    });
    it('飛び飛びに選んだ複数は元の順のまま入る', () => {
        assert.deepEqual(order(['D', 'B'], { kind: PLACE_KIND.ABOVE, id: 'A' }), ['A', 'B', 'D', 'C']);
        assert.deepEqual(order(['D', 'B'], { kind: PLACE_KIND.BOTTOM, id: null }), ['B', 'D', 'A', 'C']);
    });
    it('場所の行が動かすものの中・並びに無い行・ほかの場所・場所なし・動かすものなしは null', () => {
        assert.equal(order(['A', 'B'], { kind: PLACE_KIND.ABOVE, id: 'B' }), null);
        assert.equal(order(['A'], { kind: PLACE_KIND.BELOW, id: 'A' }), null);
        assert.equal(order(['A'], { kind: PLACE_KIND.ABOVE, id: 'Z' }), null);
        assert.equal(order(['A'], { kind: PLACE_KIND.INSIDE, id: 'B' }), null);
        assert.equal(order(['A'], { kind: PLACE_KIND.BOTTOM, id: 'B' }), null);
        assert.equal(order(['A'], null), null);
        assert.equal(order([], { kind: PLACE_KIND.BOTTOM, id: null }), null);
        assert.equal(order(['Z'], { kind: PLACE_KIND.BOTTOM, id: null }), null);
    });
    it('resolveDropPlace の結果をそのまま渡して期待の並びになる', () => {
        const rows = buildPartRows({ parts: PARTS });
        const area = { left: 0, right: 100, top: 0, height: 80, scrollTop: 0, maxScrollTop: 0, rowHeight: 20 };
        // 行は上から D, C, B, A。2行目（C）の上半分 → C の above。
        const aboveC = resolveDropPlace({ pointerX: 10, pointerY: 22, area, rows });
        assert.deepEqual(aboveC, { kind: PLACE_KIND.ABOVE, id: 'C' });
        assert.deepEqual(order(['A'], aboveC), ['B', 'C', 'A', 'D']);
        // 2行目（C）の下半分 → C の below。
        const belowC = resolveDropPlace({ pointerX: 10, pointerY: 35, area, rows });
        assert.deepEqual(belowC, { kind: PLACE_KIND.BELOW, id: 'C' });
        assert.deepEqual(order(['D'], belowC), ['A', 'B', 'D', 'C']);
        // 最後の行より下 → 一番下。
        const bottom = resolveDropPlace({ pointerX: 10, pointerY: 95, area: { ...area, height: 120 }, rows });
        assert.deepEqual(bottom, { kind: PLACE_KIND.BOTTOM, id: null });
        assert.deepEqual(order(['D'], bottom), ['D', 'A', 'B', 'C']);
    });
    it('引数を書き換えない', () => {
        const copy = [...PARTS];
        order(['A'], { kind: PLACE_KIND.ABOVE, id: 'C' });
        assert.deepEqual(copy, PARTS);
    });
});

describe('一覧の選び方（buildPartRows の行の順を resolveListClickSelection へ渡す）', () => {
    const rowIds = buildPartRows({ parts: PARTS }).map((row) => row.id); // D, C, B, A
    /**
     * 行のクリックから次の選択を求める。
     * @param {Object} params 上書きする材料
     * @returns {{ids: string[], anchorId: ?string}} 結果
     */
    const click = (params) => resolveListClickSelection({
        rowIds, selectedIds: [], hitId: 'C', additive: false, range: false, anchorId: null, ...params,
    });

    it('ふつうのクリックはその行だけ・起点は押した行', () => {
        assert.deepEqual(click({ selectedIds: ['A'] }), { ids: ['C'], anchorId: 'C' });
    });
    it('Ctrl＋クリックで足す・外す（起点は押した行）', () => {
        assert.deepEqual(click({ selectedIds: ['A'], additive: true }), { ids: ['A', 'C'], anchorId: 'C' });
        assert.deepEqual(click({ selectedIds: ['A', 'C'], additive: true }), { ids: ['A'], anchorId: 'C' });
    });
    it('Shift＋クリックは起点から押した行までの続いた範囲で、行の順（手前が上）で決まる', () => {
        // 行の順は D, C, B, A。起点 D から A までは全部（パーツの並び A..D とは逆から数える）。
        assert.deepEqual(click({ selectedIds: ['D'], hitId: 'A', range: true, anchorId: 'D' }).ids, ['D', 'C', 'B', 'A']);
        // 起点 A から C までは行の順で C, B, A。
        assert.deepEqual(click({ selectedIds: ['A'], hitId: 'C', range: true, anchorId: 'A' }).ids, ['C', 'B', 'A']);
    });
    it('Shift では返す起点が渡したまま', () => {
        assert.equal(click({ selectedIds: ['A'], hitId: 'C', range: true, anchorId: 'A' }).anchorId, 'A');
    });
    it('起点が無いとき、上から最初の選ばれている行が起点になる', () => {
        // 選ばれているのは B と A（行の順で B が先）。B から D までは D, C, B。
        assert.deepEqual(click({ selectedIds: ['A', 'B'], hitId: 'D', range: true, anchorId: null }).ids, ['D', 'C', 'B']);
    });
});

/**
 * テスト用のアンカーを作る。
 * @param {string} id 識別子
 * @param {?string} parentId 親
 * @returns {Object} アンカー
 */
function anchor(id, parentId) {
    return { id, name: `name-${id}`, parentId, x: 0, y: 0, angle: 0 };
}

describe('アンカーの行（並び・見た目）', () => {
    // パーツは後ろから A, B, C。a1・a3 は C の、a2 は A の、o1 は原点、lost は親が今のパーツに無い。
    const anchors = [anchor('a1', 'C'), anchor('o1', null), anchor('a2', 'A'), anchor('a3', 'C'), anchor('lost', 'GONE')];
    const parts = ['A', 'B', 'C'].map((id) => part(id));

    it('原点のアンカー（親が無いものを含む）が一番上、パーツの直下にそのアンカー（置いた順）', () => {
        const rows = buildPartRows({ parts, anchors });
        assert.deepEqual(rows.map((row) => row.id), ['o1', 'lost', 'C', 'a1', 'a3', 'B', 'A', 'a2']);
        assert.deepEqual(rows[0], { id: 'o1', kind: 'characterAnchor', depth: 0, ancestorIds: [], collapsed: false, isEmpty: false });
        assert.deepEqual(rows[1].ancestorIds, []);
        assert.deepEqual(rows[3], { id: 'a1', kind: 'characterAnchor', depth: 1, ancestorIds: ['C'], collapsed: false, isEmpty: false });
        assert.equal(rows[2].kind, 'part');
    });
    it('親のパーツを引くと、その下のアンカーの行も薄く出る', () => {
        const rows = buildPartRows({ parts, anchors });
        assert.deepEqual(resolveDraggedRowIds({ rows, draggedIds: ['C'] }), ['C', 'a1', 'a3']);
    });
    it('見た目はアンカーの行に名前・字下げ・選ばれているかだけを持つ', () => {
        const views = resolvePartRowViews({ parts, anchors, isSelected: () => false, resolveArt: () => null });
        assert.deepEqual(views.map((view) => view.id), ['o1', 'lost', 'C', 'a1', 'a3', 'B', 'A', 'a2']);
        assert.deepEqual(views[0], { id: 'o1', kind: 'characterAnchor', name: 'name-o1', indent: 0, selected: false });
        assert.deepEqual(views[3], { id: 'a1', kind: 'characterAnchor', name: 'name-a1', indent: 12, selected: false });
        assert.equal(views[2].kind, 'part');
        assert.deepEqual(resolvePartRowHighlight(views).selectedIds, []);
    });
    it('選んでいるアンカーの行だけ selected になり、スクロールの材料（resolvePartRowHighlight）に入る', () => {
        const views = resolvePartRowViews({
            parts,
            anchors,
            isSelected: () => false,
            isCharacterAnchorSelected: (id) => id === 'a3',
            resolveArt: () => null
        });
        assert.deepEqual(views.filter((view) => view.selected).map((view) => view.id), ['a3']);
        assert.deepEqual(resolvePartRowHighlight(views), { selectedIds: ['a3'], indexes: [4] });
    });
    it('親の識別子が undefined のアンカーも原点のアンカーとして一番上に出す（親が見つからないものと同じ扱い）', () => {
        const undefinedParent = { id: 'u', name: 'name-u', x: 0, y: 0, angle: 0 };
        const rows = buildPartRows({ parts, anchors: [anchor('a1', 'C'), undefinedParent, anchor('lost', 'GONE')] });
        assert.deepEqual(rows.map((row) => row.id), ['u', 'lost', 'C', 'a1', 'B', 'A']);
        assert.deepEqual(rows[0].ancestorIds, []);
        assert.equal(rows[0].depth, 0);
    });
    it('listPartRowIds はアンカーを飛ばしてパーツだけを行の順で返す', () => {
        assert.deepEqual(listPartRowIds(parts), ['C', 'B', 'A']);
    });
});

describe('resolvePartDropPlace・resolvePartDropOrder（アンカーの行）', () => {
    // 行は上から P3, a3（P3 のアンカー）, P2, P1, a1（P1 のアンカー）。原点のアンカー o は一番上。
    const parts = ['P1', 'P2', 'P3'].map((id) => part(id));
    const anchors = [anchor('o', null), anchor('a1', 'P1'), anchor('a3', 'P3')];
    const rows = buildPartRows({ parts, anchors });
    const ABOVE = (id) => ({ kind: PLACE_KIND.ABOVE, id });
    const BELOW = (id) => ({ kind: PLACE_KIND.BELOW, id });
    const BOTTOM = { kind: PLACE_KIND.BOTTOM, id: null };
    const fix = (dragged, place) => resolvePartDropPlace({ rows, place, draggedIds: dragged });
    const order = (dragged, place) => resolvePartDropOrder({ parts, anchors, draggedIds: dragged, place });

    it('行は o, P3, a3, P2, P1, a1', () => {
        assert.deepEqual(rows.map((row) => row.id), ['o', 'P3', 'a3', 'P2', 'P1', 'a1']);
    });
    it('null を渡すと null を返す', () => {
        assert.equal(resolvePartDropPlace({ rows, place: null, draggedIds: ['P2'] }), null);
    });
    it('パーツの行の above・アンカーの行を持たない行の below・bottom・知らない行はそのまま', () => {
        assert.deepEqual(fix(['P1'], ABOVE('P3')), ABOVE('P3'));
        assert.deepEqual(fix(['P1'], BELOW('P2')), BELOW('P2'));
        assert.deepEqual(fix(['P1'], BOTTOM), BOTTOM);
        assert.deepEqual(fix(['P1'], ABOVE('zzz')), ABOVE('zzz'));
    });
    it('アンカーの行を持つパーツの below とそのアンカーの行は、まとまりの後ろの境目（次のパーツの above）になる', () => {
        assert.deepEqual(fix(['P2'], BELOW('P3')), ABOVE('P1'));
        assert.deepEqual(fix(['P1'], BELOW('P3')), ABOVE('P2'));
        assert.deepEqual(fix(['P1'], ABOVE('a3')), ABOVE('P2'));
        assert.deepEqual(fix(['P1'], BELOW('a3')), ABOVE('P2'));
    });
    it('境目の線は字下げ0になる・一番下のまとまりの境目は bottom', () => {
        const mark = resolvePlaceMark({ rows, place: fix(['P1'], BELOW('a3')) });
        assert.deepEqual(mark, { id: 'P2', edge: 'before', indent: 0 });
        const last = fix(['P3'], BELOW('a1'));
        assert.deepEqual(last, BOTTOM);
        assert.deepEqual(resolvePlaceMark({ rows, place: last }), { id: 'a1', edge: 'after', indent: 0 });
    });
    it('境目の後が動かすものだけなら、その先の動かすもの以外を探す', () => {
        assert.deepEqual(fix(['P2'], BELOW('a3')), ABOVE('P1'));
        assert.deepEqual(fix(['P2', 'P1'], BELOW('a3')), BOTTOM);
    });
    it('まとまりのパーツを動かしているときは直さずそのまま返し、並びは null', () => {
        for (const place of [ABOVE('P3'), BELOW('P3'), ABOVE('a3'), BELOW('a3')]) {
            assert.deepEqual(fix(['P3'], place), place);
            assert.equal(order(['P3'], place), null);
        }
    });
    it('原点のアンカーの行は、動かすもの以外で一番上のパーツの above', () => {
        assert.deepEqual(fix(['P2'], ABOVE('o')), ABOVE('P3'));
        assert.deepEqual(fix(['P3'], BELOW('o')), ABOVE('P2'));
        assert.equal(fix(['P1', 'P2', 'P3'], ABOVE('o')), null);
    });
    it('親が見つからないアンカーの行は原点のアンカーとして扱う', () => {
        const lostAnchors = [anchor('lost', 'GONE')];
        const lostRows = buildPartRows({ parts, anchors: lostAnchors });
        assert.deepEqual(lostRows.map((row) => row.id), ['lost', 'P3', 'P2', 'P1']);
        assert.deepEqual(resolvePartDropPlace({ rows: lostRows, place: BELOW('lost'), draggedIds: ['P3'] }), ABOVE('P2'));
        assert.deepEqual(
            resolvePartDropOrder({ parts, anchors: lostAnchors, draggedIds: ['P1'], place: ABOVE('lost') }),
            ['P2', 'P3', 'P1']
        );
        assert.equal(resolvePartDropOrder({ parts, anchors: lostAnchors, draggedIds: ['P1', 'P2', 'P3'], place: ABOVE('lost') }), null);
    });
    it('アンカーの行へ落とすと、親がパーツならその親の below、原点なら一番手前', () => {
        assert.deepEqual(order(['P3'], BELOW('a1')), order(['P3'], BELOW('P1')));
        assert.deepEqual(order(['P3'], BELOW('a1')), ['P3', 'P1', 'P2']);
        assert.deepEqual(order(['P1'], ABOVE('o')), ['P2', 'P3', 'P1']);
        assert.equal(order(['P1', 'P2', 'P3'], BELOW('o')), null);
        assert.equal(order(['P1'], BOTTOM) === null, false);
    });
    it('直す前と直した後の場所で同じ並び（または null）になる', () => {
        const places = [ABOVE('o'), BELOW('o'), ABOVE('P3'), BELOW('P3'), ABOVE('a3'), BELOW('a3'), ABOVE('P2'), BELOW('P2'), ABOVE('P1'), BELOW('P1'), ABOVE('a1'), BELOW('a1'), BOTTOM];
        const draggedSets = [['P1'], ['P2'], ['P3'], ['P1', 'P3'], ['P2', 'P3'], ['P1', 'P2', 'P3']];
        for (const dragged of draggedSets) {
            for (const place of places) {
                assert.deepEqual(order(dragged, fix(dragged, place)), order(dragged, place), `${dragged}/${place.kind}/${place.id}`);
            }
        }
    });
    it('resolveDropPlace の結果を通しても使える', () => {
        const area = { left: 0, right: 100, top: 0, height: 120, scrollTop: 0, maxScrollTop: 0, rowHeight: 20 };
        // 3行目（a3）の上半分
        const raw = resolveDropPlace({ pointerX: 10, pointerY: 42, area, rows });
        assert.deepEqual(raw, ABOVE('a3'));
        assert.deepEqual(fix(['P1'], raw), ABOVE('P2'));
    });
});

describe('toPartListRowMode', () => {
    it('アンカーのツールは選択、ほかは同じ値', () => {
        assert.equal(toPartListRowMode(CharacterOperationMode.CHARACTER_ANCHOR), OperationMode.SELECT);
        assert.equal(toPartListRowMode(OperationMode.PAN), OperationMode.PAN);
        assert.equal(toPartListRowMode(OperationMode.SELECT), OperationMode.SELECT);
    });
});
