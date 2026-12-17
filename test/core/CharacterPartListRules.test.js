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
} from '../../js/core/CharacterPartListRules.js';
import { resolveListClickSelection } from '../../js/core/ListSelectionRules.js';
import { resolveDropPlace } from '../../js/core/ListDragRules.js';
import { PLACE_KIND } from '../../js/core/ItemPlaceRules.js';
import { CANVAS_ART_STATUS } from '../../js/core/CanvasArtRules.js';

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
        const rows = buildPartRows(PARTS);
        assert.deepEqual(rows.map((row) => row.id), ['D', 'C', 'B', 'A']);
        assert.deepEqual(rows[0], { id: 'D', kind: 'part', depth: 0, ancestorIds: [], collapsed: false, isEmpty: false });
    });
    it('引数を書き換えない・空の並びは空', () => {
        const copy = [...PARTS];
        buildPartRows(copy);
        assert.deepEqual(copy, PARTS);
        assert.deepEqual(buildPartRows([]), []);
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
        assert.deepEqual(views[1], { id: 'C', name: '頭', selected: true, visible: true, missing: false });
        assert.deepEqual(views[2], { id: 'B', name: 'Canvas B', selected: false, visible: false, missing: true });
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
        const rows = buildPartRows(PARTS);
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
    const rowIds = buildPartRows(PARTS).map((row) => row.id); // D, C, B, A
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
