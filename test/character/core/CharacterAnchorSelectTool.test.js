/**
 * 責務: CharacterAnchorSelectTool（押す・追従・離す・中断の値の受け渡し、親のリンクを引く間の点、カーソルの材料）を偽の依存で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterAnchorSelectTool } from '../../../js/character/core/CharacterAnchorSelectTool.js';
import { CANVAS_ART_STATUS, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';

const EMPTY_ART = Object.freeze({ ...MISSING_ART, status: CANVAS_ART_STATUS.EMPTY });

/**
 * パーツを作る。
 * @param {string} id 識別子
 * @param {Object} [values] 上書きする値
 * @returns {Object} パーツ
 */
function part(id, values = {}) {
    return { id, canvasId: `c-${id}`, canvasName: id, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...values };
}

/**
 * アンカーを作る。
 * @param {string} id 識別子
 * @param {string|null} parentId 親
 * @param {number} x 相対x
 * @param {number} y 相対y
 * @param {number} angle 相対角度
 * @returns {Object} アンカー
 */
function anchor(id, parentId, x, y, angle) {
    return { id, name: id, parentId, x, y, angle };
}

/**
 * 部品と偽の依存を組み立てる。偽の手順は呼ばれた順と引数を `calls` に残す。
 * @param {Object} [options]
 * @param {Array<Object>} [options.parts] パーツの並び
 * @param {Array<Object>} [options.anchors] アンカーの並び
 * @param {string|null} [options.selectedId] 選んでいるアンカー
 * @param {boolean} [options.showLinks] 親のリンクを出しているか
 * @param {number|null} [options.step] スナップの刻み
 * @param {boolean} [options.beginResult] `beginCharacterAnchorDrag` の結果
 * @returns {Object}
 */
function build({ parts = [], anchors = [], selectedId = null, showLinks = true, step = null, beginResult = true } = {}) {
    const calls = [];
    const state = { selectedId, notified: 0 };
    const editor = {
        getCharacterAnchors: () => anchors,
        beginCharacterAnchorDrag: (id) => { calls.push(['begin', id]); return beginResult; },
        previewCharacterAnchorDrag: (values) => { calls.push(['preview', values]); },
        endCharacterAnchorDrag: () => { calls.push(['end']); return true; },
        cancelCharacterAnchorDrag: () => { calls.push(['cancel']); },
        relinkCharacterAnchor: (id, placement) => { calls.push(['relink', id, placement]); return true; },
    };
    const selection = {
        getSelectedCharacterAnchorId: () => state.selectedId,
        setSelectedCharacterAnchorId: (id) => { state.selectedId = id; calls.push(['select', id]); },
    };
    const tool = new CharacterAnchorSelectTool({
        getParts: () => parts,
        characterAnchorEditor: editor,
        selection,
        isCharacterAnchorLinksVisible: () => showLinks,
        resolveArt: () => EMPTY_ART,
        getUnitSnapStep: () => step,
        hitTolerancePx: 4,
    });
    tool.onChange(() => { state.notified += 1; });
    return { tool, calls, state };
}

describe('probe・describeCursorTarget', () => {
    it('選んでいるアンカーの矢印の先・親のリンクの端・印の順に当たる', () => {
        const anchors = [anchor('a1', null, 100, 0, 0)];
        const { tool } = build({ anchors, selectedId: 'a1' });
        assert.deepEqual(tool.probe({ world: { x: 128, y: 0 }, viewScale: 1 }), { kind: 'arrow', characterAnchorId: 'a1' });
        assert.deepEqual(tool.probe({ world: { x: 0, y: 0 }, viewScale: 1 }), { kind: 'link', characterAnchorId: 'a1' });
        assert.deepEqual(tool.probe({ world: { x: 100, y: 0 }, viewScale: 1 }), { kind: 'mark', characterAnchorId: 'a1' });
        assert.equal(tool.probe({ world: { x: 50, y: 50 }, viewScale: 1 }), null);
    });

    it('親のリンクを隠していれば端は当たらない', () => {
        const { tool } = build({ anchors: [anchor('a1', null, 100, 0, 0)], selectedId: 'a1', showLinks: false });
        assert.equal(tool.probe({ world: { x: 0, y: 0 }, viewScale: 1 }), null);
    });

    it('カーソルの材料は種類・引いていない・キャラ全体の角度のラジアン', () => {
        const { tool } = build({ anchors: [anchor('a1', null, 100, 0, 90)], selectedId: 'a1' });
        const hit = tool.probe({ world: { x: 100, y: 0 }, viewScale: 1 });
        assert.deepEqual(tool.describeCursorTarget(hit), { kind: 'mark', dragging: false, angle: Math.PI / 2 });
        assert.equal(tool.describeCursorTarget(null), null);
        assert.equal(tool.describeCursorTarget({ kind: 'mark', characterAnchorId: 'zz' }), null);
    });
});

describe('印を引く', () => {
    it('押すとそのアンカーを選び、引き始めで手順を始め、追従で値を渡し、離すと1件で終える', () => {
        const anchors = [anchor('a1', null, 10, 20, 30)];
        const { tool, calls, state } = build({ anchors });
        const hit = { kind: 'mark', characterAnchorId: 'a1' };
        assert.equal(tool.press(hit, { x: 10, y: 20 }), true);
        assert.equal(state.selectedId, 'a1');
        assert.equal(tool.getCursorTarget(), null);
        tool.start();
        assert.deepEqual(calls.slice(1), [['begin', 'a1']]);
        tool.follow({ world: { x: 15, y: 27 }, shift: false, ctrl: false });
        assert.deepEqual(calls[2], ['preview', { x: 15, y: 27, angle: 30 }]);
        assert.deepEqual(tool.getCursorTarget(), { kind: 'mark', dragging: true, angle: (30 * Math.PI) / 180 });
        tool.finish({ world: { x: 15, y: 27 }, viewScale: 1, moved: true });
        assert.deepEqual(calls[3], ['end']);
        assert.equal(tool.getCursorTarget(), null);
    });

    it('Shift で向きを限定し、刻みと Ctrl で丸めを替える', () => {
        const anchors = [anchor('a1', null, 0, 0, 0)];
        const shifted = build({ anchors });
        shifted.tool.press({ kind: 'mark', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        shifted.tool.start();
        shifted.tool.follow({ world: { x: 9, y: 2 }, shift: true, ctrl: false });
        assert.deepEqual(shifted.calls.at(-1), ['preview', { x: 9, y: 0, angle: 0 }]);

        const snapped = build({ anchors, step: 10 });
        snapped.tool.press({ kind: 'mark', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        snapped.tool.start();
        snapped.tool.follow({ world: { x: 13, y: 4 }, shift: false, ctrl: false });
        assert.deepEqual(snapped.calls.at(-1), ['preview', { x: 10, y: 0, angle: 0 }]);
        snapped.tool.follow({ world: { x: 13, y: 4 }, shift: false, ctrl: true });
        assert.deepEqual(snapped.calls.at(-1), ['preview', { x: 13, y: 4, angle: 0 }]);
    });

    it('引き始める前に離すと手順を呼ばない', () => {
        const { tool, calls } = build({ anchors: [anchor('a1', null, 0, 0, 0)] });
        tool.press({ kind: 'mark', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        tool.finish({ world: { x: 0, y: 0 }, viewScale: 1, moved: false });
        assert.deepEqual(calls, [['select', 'a1']]);
    });

    it('手順が始めを受け付けなければ追従も離すも手順を呼ばない', () => {
        const { tool, calls } = build({ anchors: [anchor('a1', null, 0, 0, 0)], beginResult: false });
        tool.press({ kind: 'mark', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        tool.start();
        tool.follow({ world: { x: 5, y: 5 }, shift: false, ctrl: false });
        tool.finish({ world: { x: 5, y: 5 }, viewScale: 1, moved: true });
        assert.deepEqual(calls, [['select', 'a1'], ['begin', 'a1']]);
    });

    it('中断すると手順を中断する（終えない）', () => {
        const { tool, calls } = build({ anchors: [anchor('a1', null, 0, 0, 0)] });
        tool.press({ kind: 'mark', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        tool.start();
        tool.cancel();
        assert.deepEqual(calls.slice(2), [['cancel']]);
        tool.finish({ world: { x: 0, y: 0 }, viewScale: 1, moved: true });
        assert.equal(calls.some((call) => call[0] === 'end'), false);
    });

    it('無いアンカーを押しても引く準備はしない', () => {
        const { tool, calls } = build({ anchors: [] });
        assert.equal(tool.press({ kind: 'mark', characterAnchorId: 'zz' }, { x: 0, y: 0 }), false);
        assert.deepEqual(calls, []);
    });
});

describe('矢印の先を引く', () => {
    it('選択はそのままで、カーソルの方を向く値を渡す。Shift で15度の倍数', () => {
        const anchors = [anchor('a1', null, 0, 0, 0)];
        const { tool, calls } = build({ anchors, selectedId: 'a1' });
        assert.equal(tool.press({ kind: 'arrow', characterAnchorId: 'a1' }, { x: 28, y: 0 }), true);
        assert.equal(calls.some((call) => call[0] === 'select'), false);
        tool.start();
        tool.follow({ world: { x: 0, y: 10 }, shift: false, ctrl: false });
        assert.deepEqual(calls.at(-1), ['preview', { x: 0, y: 0, angle: 90 }]);
        assert.deepEqual(tool.getCursorTarget(), { kind: 'arrow', dragging: true, angle: Math.PI / 2 });
        tool.follow({ world: { x: 10, y: 4 }, shift: true, ctrl: false });
        assert.deepEqual(calls.at(-1), ['preview', { x: 0, y: 0, angle: 15 }]);
        tool.finish({ world: { x: 10, y: 4 }, viewScale: 1, moved: true });
        assert.deepEqual(calls.at(-1), ['end']);
    });

    it('中心に重なると値を渡さない', () => {
        const { tool, calls } = build({ anchors: [anchor('a1', null, 0, 0, 0)], selectedId: 'a1' });
        tool.press({ kind: 'arrow', characterAnchorId: 'a1' }, { x: 28, y: 0 });
        tool.start();
        tool.follow({ world: { x: 0, y: 0 }, shift: false, ctrl: false });
        assert.equal(calls.some((call) => call[0] === 'preview'), false);
    });
});

describe('親のリンクの端を引く', () => {
    const parts = [part('p', { x: 100, y: 0 })];
    const anchors = [anchor('a1', null, 5, 5, 0)];

    it('引く間の点が押した位置・今の位置になり、通知される。離すと消える', () => {
        const { tool, state, calls } = build({ parts, anchors, selectedId: 'a1' });
        assert.equal(tool.press({ kind: 'link', characterAnchorId: 'a1' }, { x: 0, y: 0 }), true);
        assert.equal(tool.getCharacterAnchorLinkDragView(), null);
        tool.start();
        assert.deepEqual(tool.getCharacterAnchorLinkDragView(), { characterAnchorId: 'a1', x: 0, y: 0 });
        assert.deepEqual(tool.getCursorTarget(), { kind: 'link', dragging: true, angle: 0 });
        tool.follow({ world: { x: 40, y: 8 }, shift: false, ctrl: false });
        assert.deepEqual(tool.getCharacterAnchorLinkDragView(), { characterAnchorId: 'a1', x: 40, y: 8 });
        assert.equal(calls.some((call) => call[0] === 'begin' || call[0] === 'preview'), false);
        const before = state.notified;
        tool.finish({ world: { x: 900, y: 900 }, viewScale: 1, moved: true });
        assert.equal(tool.getCharacterAnchorLinkDragView(), null);
        assert.equal(state.notified, before + 1);
    });

    it('パーツの上で離すと付け直し（親と相対の値）を1回渡す', () => {
        const { tool, calls } = build({ parts, anchors, selectedId: 'a1' });
        tool.press({ kind: 'link', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        tool.start();
        tool.follow({ world: { x: 100, y: 0 }, shift: false, ctrl: false });
        tool.finish({ world: { x: 100, y: 0 }, viewScale: 1, moved: true });
        const relinks = calls.filter((call) => call[0] === 'relink');
        assert.equal(relinks.length, 1);
        assert.equal(relinks[0][1], 'a1');
        assert.equal(relinks[0][2].parentId, 'p');
        assert.equal(relinks[0][2].x, -95);
        assert.equal(relinks[0][2].y, 5);
    });

    it('どこにも当たらない・今の親と同じ・引いていないときは付け直さない', () => {
        const none = build({ parts, anchors, selectedId: 'a1' });
        none.tool.press({ kind: 'link', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        none.tool.start();
        none.tool.finish({ world: { x: 500, y: 500 }, viewScale: 1, moved: true });
        assert.equal(none.calls.some((call) => call[0] === 'relink'), false);

        const same = build({ parts, anchors, selectedId: 'a1' });
        same.tool.press({ kind: 'link', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        same.tool.start();
        same.tool.finish({ world: { x: 2, y: 1 }, viewScale: 1, moved: true });
        assert.equal(same.calls.some((call) => call[0] === 'relink'), false);

        const notMoved = build({ parts, anchors, selectedId: 'a1' });
        notMoved.tool.press({ kind: 'link', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        notMoved.tool.finish({ world: { x: 100, y: 0 }, viewScale: 1, moved: false });
        assert.equal(notMoved.calls.some((call) => call[0] === 'relink'), false);
    });

    it('中断すると付け直さず点を捨てて通知する', () => {
        const { tool, calls, state } = build({ parts, anchors, selectedId: 'a1' });
        tool.press({ kind: 'link', characterAnchorId: 'a1' }, { x: 0, y: 0 });
        tool.start();
        const before = state.notified;
        tool.cancel();
        assert.equal(tool.getCharacterAnchorLinkDragView(), null);
        assert.equal(state.notified, before + 1);
        assert.equal(calls.some((call) => call[0] === 'relink' || call[0] === 'cancel'), false);
    });
});
