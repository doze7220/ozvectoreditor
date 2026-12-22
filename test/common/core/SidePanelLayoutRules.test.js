/**
 * 責務：SidePanelLayoutRules（右のパネルの列の高さの配分・境目のドラッグ・折りたたみの規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    resolveAvailableHeight,
    resolveChromeHeight,
    resolvePanelMinHeight,
    resolveFillPanelIndex,
    resolvePanelHeights,
    resolveScrollHeight,
    resolveSplitterStates,
    resolveSplitterDrag,
    togglePanelOpen
} from '../../../js/common/core/SidePanelLayoutRules.js';

/**
 * 2枚のパネル（キャンバスの一覧・図形の一覧）の入力を作る。
 * @param {Object[]} [overrides] - パネルごとの上書き（0番・1番）
 * @returns {Object[]} パネルの並び
 */
function twoPanels(overrides = [{}, {}]) {
    return [
        { open: true, headerHeight: 24, minHeight: 197, requestedHeight: 349, ...overrides[0] },
        { open: true, headerHeight: 24, minHeight: 93, requestedHeight: null, ...overrides[1] }
    ];
}

/**
 * 2枚のパネルの高さの配分を求める。
 * @param {number} availableHeight - 配れる高さ
 * @param {Object[]} [overrides] - パネルごとの上書き
 * @returns {number[]} 表示の高さ
 */
function heights(availableHeight, overrides) {
    return resolvePanelHeights({ availableHeight, panels: twoPanels(overrides) });
}

describe('resolveAvailableHeight', () => {
    it('列の高さから境目を引く', () => {
        assert.equal(resolveAvailableHeight({ columnHeight: 692, splitterHeights: [5] }), 687);
    });
    it('境目が無ければ列の高さのまま', () => {
        assert.equal(resolveAvailableHeight({ columnHeight: 692, splitterHeights: [] }), 692);
    });
    it('境目が2つなら両方を引く', () => {
        assert.equal(resolveAvailableHeight({ columnHeight: 692, splitterHeights: [5, 5] }), 682);
    });
    it('境目の合計が列の高さを超えれば0', () => {
        assert.equal(resolveAvailableHeight({ columnHeight: 3, splitterHeights: [5] }), 0);
    });
    it('不正な値は0として扱う', () => {
        assert.equal(resolveAvailableHeight({ columnHeight: NaN, splitterHeights: [5] }), 0);
        assert.equal(resolveAvailableHeight({ columnHeight: -5, splitterHeights: [] }), 0);
        assert.equal(resolveAvailableHeight({ columnHeight: Infinity, splitterHeights: [] }), 0);
        assert.equal(resolveAvailableHeight({ columnHeight: 100, splitterHeights: [NaN, -3, Infinity, 5] }), 95);
    });
    it('splitterHeightsが配列でなければ空として扱う', () => {
        assert.equal(resolveAvailableHeight({ columnHeight: 692, splitterHeights: undefined }), 692);
        assert.equal(resolveAvailableHeight({ columnHeight: 692, splitterHeights: 5 }), 692);
    });
});

describe('resolveChromeHeight', () => {
    it('パネルの高さからスクロールする部分を引く', () => {
        assert.equal(resolveChromeHeight({ panelHeight: 349, scrollHeight: 186 }), 163);
    });
    it('スクロールする部分の方が大きければ0', () => {
        assert.equal(resolveChromeHeight({ panelHeight: 100, scrollHeight: 186 }), 0);
    });
    it('不正な値は0として扱う', () => {
        assert.equal(resolveChromeHeight({ panelHeight: NaN, scrollHeight: 10 }), 0);
        assert.equal(resolveChromeHeight({ panelHeight: 100, scrollHeight: NaN }), 100);
        assert.equal(resolveChromeHeight({ panelHeight: -1, scrollHeight: -1 }), 0);
    });
});

describe('resolvePanelMinHeight', () => {
    it('固定の高さと最小のスクロールの和', () => {
        assert.equal(resolvePanelMinHeight({ chromeHeight: 163, scrollMinHeight: 34 }), 197);
    });
    it('不正な値（NaNを含む）は0として扱う', () => {
        assert.equal(resolvePanelMinHeight({ chromeHeight: 163, scrollMinHeight: NaN }), 163);
        assert.equal(resolvePanelMinHeight({ chromeHeight: NaN, scrollMinHeight: 34 }), 34);
        assert.equal(resolvePanelMinHeight({ chromeHeight: -1, scrollMinHeight: Infinity }), 0);
    });
});

describe('resolveFillPanelIndex', () => {
    it('両方開く→1', () => {
        assert.equal(resolveFillPanelIndex(twoPanels()), 1);
    });
    it('下だけたたむ→0', () => {
        assert.equal(resolveFillPanelIndex(twoPanels([{}, { open: false }])), 0);
    });
    it('上だけたたむ→1', () => {
        assert.equal(resolveFillPanelIndex(twoPanels([{ open: false }, {}])), 1);
    });
    it('両方たたむ→-1', () => {
        assert.equal(resolveFillPanelIndex(twoPanels([{ open: false }, { open: false }])), -1);
    });
    it('3枚（開・開・たたむ）→1', () => {
        assert.equal(resolveFillPanelIndex([{ open: true }, { open: true }, { open: false }]), 1);
    });
    it('空の配列→-1', () => {
        assert.equal(resolveFillPanelIndex([]), -1);
    });
});

describe('resolvePanelHeights', () => {
    it('初期の配分：両方開いて覚えている高さ349→[349, 338]', () => {
        assert.deepEqual(heights(687), [349, 338]);
    });
    it('覚えている高さが最小より小さければ最小、nullなら最小', () => {
        assert.deepEqual(heights(687, [{ requestedHeight: 100 }]), [197, 490]);
        assert.deepEqual(heights(687, [{ requestedHeight: null }]), [197, 490]);
        assert.deepEqual(heights(687, [{ requestedHeight: NaN }]), [197, 490]);
    });
    it('画面の高さが小さくなるとまず下が縮む', () => {
        assert.deepEqual(heights(500), [349, 151]);
    });
    it('下が最小に届くと上が縮む', () => {
        assert.deepEqual(heights(350), [257, 93]);
    });
    it('両方の最小に満たなければ合計が超える', () => {
        assert.deepEqual(heights(250), [197, 93]);
    });
    it('同じ覚えている高さのまま戻すと元の高さになる', () => {
        heights(350);
        assert.deepEqual(heights(687), [349, 338]);
    });
    it('上だけたたむ→[24, 663]', () => {
        assert.deepEqual(heights(687, [{ open: false }]), [24, 663]);
    });
    it('下だけたたむ→[663, 24]（上が残りを使い、覚えている高さを使わない）', () => {
        assert.deepEqual(heights(687, [{}, { open: false }]), [663, 24]);
    });
    it('両方たたむ→[24, 24]', () => {
        assert.deepEqual(heights(687, [{ open: false }, { open: false }]), [24, 24]);
    });
    it('引数（覚えている高さを含む）を書き換えない', () => {
        const panels = twoPanels();
        const copy = structuredClone(panels);
        resolvePanelHeights({ availableHeight: 350, panels });
        assert.deepEqual(panels, copy);
    });
    it('3枚（開・開・開）で真ん中が覚えている高さ、一番下が残り、足りないときは真ん中から先に縮む', () => {
        const panels = [
            { open: true, headerHeight: 24, minHeight: 100, requestedHeight: 200 },
            { open: true, headerHeight: 24, minHeight: 100, requestedHeight: 200 },
            { open: true, headerHeight: 24, minHeight: 100, requestedHeight: null }
        ];
        assert.deepEqual(resolvePanelHeights({ availableHeight: 600, panels }), [200, 200, 200]);
        assert.deepEqual(resolvePanelHeights({ availableHeight: 450, panels }), [200, 150, 100]);
        assert.deepEqual(resolvePanelHeights({ availableHeight: 350, panels }), [150, 100, 100]);
    });
    it('3枚（開・たたむ・開）：たたんでいるパネルは見出しの高さ', () => {
        const panels = [
            { open: true, headerHeight: 24, minHeight: 100, requestedHeight: 200 },
            { open: false, headerHeight: 24, minHeight: 100, requestedHeight: 200 },
            { open: true, headerHeight: 24, minHeight: 100, requestedHeight: null }
        ];
        assert.deepEqual(resolvePanelHeights({ availableHeight: 600, panels }), [200, 24, 376]);
    });
    it('空の配列は空の配列', () => {
        assert.deepEqual(resolvePanelHeights({ availableHeight: 100, panels: [] }), []);
    });
});

describe('resolveScrollHeight', () => {
    it('パネルの高さから固定の高さを引く', () => {
        assert.equal(resolveScrollHeight({ panelHeight: 349, chromeHeight: 163, scrollMinHeight: 34 }), 186);
    });
    it('最小で止まる', () => {
        assert.equal(resolveScrollHeight({ panelHeight: 170, chromeHeight: 163, scrollMinHeight: 34 }), 34);
    });
});

describe('resolveSplitterStates', () => {
    it('両方開く→[true]', () => {
        assert.deepEqual(resolveSplitterStates(twoPanels()), [true]);
    });
    it('どちらかをたたむ→[false]', () => {
        assert.deepEqual(resolveSplitterStates(twoPanels([{ open: false }, {}])), [false]);
        assert.deepEqual(resolveSplitterStates(twoPanels([{}, { open: false }])), [false]);
    });
    it('1枚・0枚→[]', () => {
        assert.deepEqual(resolveSplitterStates([{ open: true }]), []);
        assert.deepEqual(resolveSplitterStates([]), []);
    });
    it('3枚の組み合わせ', () => {
        assert.deepEqual(resolveSplitterStates([{ open: true }, { open: true }, { open: true }]), [true, true]);
        assert.deepEqual(resolveSplitterStates([{ open: true }, { open: true }, { open: false }]), [true, false]);
        assert.deepEqual(resolveSplitterStates([{ open: true }, { open: false }, { open: true }]), [false, false]);
    });
});

describe('resolveSplitterDrag', () => {
    /**
     * 基本の引数（上349・下338・押した位置430・最小197と93）に上書きして呼ぶ。
     * @param {Object} extra - 上書きする項目
     * @returns {{upperHeight: number, lowerHeight: number}} 結果
     */
    function drag(extra) {
        return resolveSplitterDrag({
            upperStartHeight: 349, lowerStartHeight: 338, startY: 430, currentY: 430,
            upperMinHeight: 197, lowerMinHeight: 93, ...extra
        });
    }
    it('+50で上が伸び下が縮む', () => {
        assert.deepEqual(drag({ currentY: 480 }), { upperHeight: 399, lowerHeight: 288 });
    });
    it('動かなければ引き始めの高さのまま', () => {
        assert.deepEqual(drag({}), { upperHeight: 349, lowerHeight: 338 });
    });
    it('-1000で上は最小・下は残り', () => {
        assert.deepEqual(drag({ currentY: -570 }), { upperHeight: 197, lowerHeight: 490 });
    });
    it('+1000で下は最小・上は残り', () => {
        assert.deepEqual(drag({ currentY: 1430 }), { upperHeight: 594, lowerHeight: 93 });
    });
    it('startY・currentYが有限の数でなければ動かない', () => {
        assert.deepEqual(drag({ currentY: NaN }), { upperHeight: 349, lowerHeight: 338 });
        assert.deepEqual(drag({ startY: NaN, currentY: 480 }), { upperHeight: 349, lowerHeight: 338 });
        assert.deepEqual(drag({ currentY: Infinity }), { upperHeight: 349, lowerHeight: 338 });
    });
    it('y座標が負でも差で動く', () => {
        assert.deepEqual(drag({ startY: -10, currentY: 40 }), { upperHeight: 399, lowerHeight: 288 });
    });
    it('上限が下限より小さければ上は最小', () => {
        const result = drag({ upperStartHeight: 150, lowerStartHeight: 100, currentY: 500 });
        assert.equal(result.upperHeight, 197);
        assert.equal(result.lowerHeight, 53);
    });
    it('結果を覚えている高さにして配分に渡すと同じ高さになる', () => {
        const result = drag({ currentY: 480 });
        assert.deepEqual(heights(687, [{ requestedHeight: result.upperHeight }]), [result.upperHeight, result.lowerHeight]);
    });
});

describe('togglePanelOpen', () => {
    const states = [{ open: true, requestedHeight: 349 }, { open: true, requestedHeight: null }];
    /**
     * 状態の配列を、配分の入力に直す（2枚の基本の最小の高さを付ける）。
     * @param {Object[]} list - 状態の配列
     * @returns {Object[]} パネルの並び
     */
    function toInput(list) {
        return list.map((s, i) => ({
            open: s.open, headerHeight: 24, minHeight: i === 0 ? 197 : 93, requestedHeight: s.requestedHeight
        }));
    }
    it('指定のパネルのopenだけを反転し、requestedHeightはそのまま', () => {
        assert.deepEqual(togglePanelOpen(states, 0), [{ open: false, requestedHeight: 349 }, { open: true, requestedHeight: null }]);
    });
    it('引数を書き換えず新しい配列を返す', () => {
        const copy = structuredClone(states);
        const result = togglePanelOpen(states, 1);
        assert.deepEqual(states, copy);
        assert.notEqual(result, states);
        assert.notEqual(result[0], states[0]);
    });
    it('範囲の外なら写しを返す', () => {
        const result = togglePanelOpen(states, 5);
        assert.deepEqual(result, states);
        assert.notEqual(result, states);
    });
    it('たたんで開き直すと元の配分に戻る', () => {
        const reopened = togglePanelOpen(togglePanelOpen(states, 0), 0);
        assert.deepEqual(reopened, states);
        assert.deepEqual(resolvePanelHeights({ availableHeight: 687, panels: toInput(reopened) }), [349, 338]);
        const reopenedLower = togglePanelOpen(togglePanelOpen(states, 1), 1);
        assert.deepEqual(resolvePanelHeights({ availableHeight: 687, panels: toInput(reopenedLower) }), [349, 338]);
    });
});

describe('新しい配列を返す', () => {
    it('配分・境目の状態は引数と別の配列', () => {
        const panels = twoPanels();
        const copy = structuredClone(panels);
        const splitters = [5];
        const result = resolvePanelHeights({ availableHeight: 687, panels });
        resolveAvailableHeight({ columnHeight: 692, splitterHeights: splitters });
        const states = resolveSplitterStates(panels);
        assert.deepEqual(panels, copy);
        assert.deepEqual(splitters, [5]);
        assert.notEqual(result, panels);
        assert.notEqual(states, panels);
    });
});
