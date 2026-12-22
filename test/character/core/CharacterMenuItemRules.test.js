/**
 * 責務：core/CharacterMenuItemRulesのキャラクターエディタのメニューの定義（項目・順・区切り）と、項目の押せる/押せない・✓を検証する。
 * 共通の項目の名前・キー・titleがベクターエディタの定義と同じことも確かめる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_MENU_DEFINITIONS, resolveCharacterMenuItemStates } from '../../../js/character/core/CharacterMenuItemRules.js';
import { MENU_DEFINITIONS, isCanvasManageLocked, resolveMenuItemStates } from '../../../js/common/core/MenuItemRules.js';

/** ベクターエディタの全項目のidごとの定義。 @type {Map<string, Object>} */
const VECTOR_ITEMS = new Map(
    MENU_DEFINITIONS.flatMap((menu) => menu.entries.filter((entry) => entry.kind === 'item')).map((entry) => [entry.id, entry]),
);

/**
 * loading・busy・canManageの8通りの組み合わせ。
 * @returns {Array<{loading: boolean, busy: boolean, canManage: boolean}>} 8通り
 */
function allStates() {
    const states = [];
    for (const loading of [false, true]) {
        for (const busy of [false, true]) {
            for (const canManage of [false, true]) {
                states.push({ loading, busy, canManage });
            }
        }
    }
    return states;
}

/**
 * 表示の状態の値を作る。
 * @param {Object} [overrides] 上書きする値
 * @returns {Object} displayState.getState()の7つ
 */
function createDisplay(overrides = {}) {
    return { outline: false, darkBackground: false, gridVisible: false, underlayVisible: false, dimUnselected: false, floatWindowsVisible: true, characterAnchorLinksVisible: false, ...overrides };
}

const OPEN = { loading: false, busy: false, canManage: true };

describe('CHARACTER_MENU_DEFINITIONS 項目の定義', () => {
    it('メニューは3つで、id・名前・順がファイル・編集・表示', () => {
        assert.deepEqual(CHARACTER_MENU_DEFINITIONS.map((menu) => [menu.id, menu.label]), [['file', 'ファイル'], ['edit', '編集'], ['view', '表示']]);
    });

    it('項目のid・名前・順と区切りの位置が、ファイル：新規キャラクター・開く・区切り・出力（JS）・出力（キャラクター一式・zip）・開いているプロジェクトをzipで保存する・区切り・保存データをすべて消去する、編集：取り消し・やり直し・区切り・複製・削除・区切り・すべて選択・選択の反転・区切り・重なり順の4つ、表示：背景（黒）・グリッド・区切り・拡大・縮小・表示のリセット・全体を画面に収める・区切り・パネルを隠す', () => {
        const actual = CHARACTER_MENU_DEFINITIONS.map((menu) => menu.entries.map((entry) => (entry.kind === 'separator' ? '-' : [entry.id, entry.label])));
        assert.deepEqual(actual, [
            [['newCharacter', '新規キャラクター'], ['openFile', '開く'], '-', ['exportCharacter', '出力（JS）'], ['exportCharacterSet', '出力（キャラクター一式・zip）'], ['exportProjectZip', '開いているプロジェクトをzipで保存する'], '-', ['eraseSavedData', '保存データをすべて消去する']],
            [['undo', '取り消し'], ['redo', 'やり直し'], '-', ['duplicate', '複製'], ['delete', '削除'], '-', ['selectAll', 'すべて選択'], ['invertSelection', '選択の反転'], '-', ['flipHorizontal', '横に反転'], ['flipVertical', '縦に反転'], '-', ['bringToFront', '最前面へ'], ['bringForward', '前へ'], ['sendBackward', '後ろへ'], ['sendToBack', '最背面へ']],
            [['background', '背景（黒）'], ['grid', 'グリッド'], ['characterAnchorLinks', '親のリンク'], '-', ['zoomIn', '拡大'], ['zoomOut', '縮小'], ['resetView', '表示のリセット'], ['fitView', '全体を画面に収める'], '-', ['hidePanels', 'パネルを隠す']],
        ]);
    });

    it('新規キャラクターはcommandがcreateCharacterで、キー・title・✓を持たない', () => {
        const entry = CHARACTER_MENU_DEFINITIONS[0].entries[0];
        assert.equal(entry.command, 'createCharacter');
        assert.equal(entry.keyLabel, null);
        assert.equal(entry.keyAction, null);
        assert.equal(entry.title, null);
        assert.equal(entry.checkable, false);
    });

    it('出力（JS）・出力（キャラクター一式・zip）はcommandが同名で、キー・✓を持たず、titleを持つ', () => {
        const entries = CHARACTER_MENU_DEFINITIONS[0].entries;
        for (const id of ['exportCharacter', 'exportCharacterSet']) {
            const entry = entries.find((candidate) => candidate.kind === 'item' && candidate.id === id);
            assert.equal(entry.command, id);
            assert.equal(entry.keyLabel, null);
            assert.equal(entry.keyAction, null);
            assert.equal(entry.checkable, false);
            assert.equal(typeof entry.title, 'string');
        }
    });

    it('共通の項目は、ベクターエディタの同じidの項目と同じ定義（名前・キー・title・command）', () => {
        let checked = 0;
        for (const menu of CHARACTER_MENU_DEFINITIONS) {
            for (const entry of menu.entries) {
                if (entry.kind !== 'item' || ['newCharacter', 'exportCharacter', 'exportCharacterSet', 'characterAnchorLinks'].includes(entry.id)) continue;
                assert.deepEqual(entry, VECTOR_ITEMS.get(entry.id), entry.id);
                checked += 1;
            }
        }
        assert.equal(checked, 22);
    });

    it('定義は凍結されている', () => {
        assert.equal(Object.isFrozen(CHARACTER_MENU_DEFINITIONS), true);
        for (const menu of CHARACTER_MENU_DEFINITIONS) {
            assert.equal(Object.isFrozen(menu), true);
            assert.equal(Object.isFrozen(menu.entries), true);
            for (const entry of menu.entries) {
                assert.equal(Object.isFrozen(entry), true);
            }
        }
    });
});

describe('resolveCharacterMenuItemStates', () => {
    it('全項目のidを持つ', () => {
        const states = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN });
        assert.deepEqual(Object.keys(states), ['newCharacter', 'openFile', 'exportCharacter', 'exportCharacterSet', 'exportProjectZip', 'eraseSavedData', 'undo', 'redo', 'duplicate', 'delete', 'selectAll', 'invertSelection', 'flipHorizontal', 'flipVertical', 'bringToFront', 'bringForward', 'sendBackward', 'sendToBack', 'background', 'grid', 'characterAnchorLinks', 'zoomIn', 'zoomOut', 'resetView', 'fitView', 'hidePanels']);
    });

    it('取り消し・やり直しは、historyのcanUndo・canRedoに従い、ベクターエディタの状態（fileState）に左右されない', () => {
        for (const canUndo of [false, true]) {
            for (const canRedo of [false, true]) {
                for (const fileState of allStates()) {
                    const states = resolveCharacterMenuItemStates({ fileState, display: createDisplay(), characterState: OPEN, history: { canUndo, canRedo } });
                    assert.equal(states.undo.enabled, canUndo, JSON.stringify(fileState));
                    assert.equal(states.redo.enabled, canRedo, JSON.stringify(fileState));
                    assert.equal(states.undo.checked, false);
                    assert.equal(states.redo.checked, false);
                }
            }
        }
    });

    it('historyが無いときは、取り消し・やり直しは押せない', () => {
        const states = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN });
        assert.equal(states.undo.enabled, false);
        assert.equal(states.redo.enabled, false);
    });

    it('複製・削除は選択があるときだけ押せ、重なり順の4つはcanReorderの各値に従い、すべて選択・選択の反転は常に押せる', () => {
        const none = { hasSelection: false, canReorder: { bringToFront: false, bringForward: false, sendBackward: false, sendToBack: false } };
        const off = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN, parts: none });
        for (const id of ['duplicate', 'delete', 'bringToFront', 'bringForward', 'sendBackward', 'sendToBack']) {
            assert.equal(off[id].enabled, false, id);
        }
        assert.equal(off.selectAll.enabled, true);
        assert.equal(off.invertSelection.enabled, true);
        const selected = { hasSelection: true, canReorder: { bringToFront: true, bringForward: false, sendBackward: true, sendToBack: false } };
        const on = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN, parts: selected });
        assert.equal(on.duplicate.enabled, true);
        assert.equal(on.delete.enabled, true);
        assert.deepEqual([on.bringToFront.enabled, on.bringForward.enabled, on.sendBackward.enabled, on.sendToBack.enabled], [true, false, true, false]);
        assert.equal(on.duplicate.checked, false);
    });

    it('横・縦に反転はparts.canFlipが真のときだけ押せる（partsが無いときは押せない）', () => {
        const base = { hasSelection: true, canReorder: { bringToFront: true, bringForward: true, sendBackward: true, sendToBack: true } };
        const on = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN, parts: { ...base, canFlip: true } });
        const off = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN, parts: { ...base, canFlip: false } });
        const none = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN });
        assert.deepEqual([on.flipHorizontal.enabled, on.flipVertical.enabled], [true, true]);
        assert.deepEqual([off.flipHorizontal.enabled, off.flipVertical.enabled], [false, false]);
        assert.deepEqual([none.flipHorizontal.enabled, none.flipVertical.enabled], [false, false]);
    });

    it('アンカーを選んでいるときは、複製・削除が押せ、重なり順の4つと横・縦に反転は（partsが押せる値でも）押せない', () => {
        const parts = { hasSelection: true, canFlip: true, canReorder: { bringToFront: true, bringForward: true, sendBackward: true, sendToBack: true } };
        const noParts = { hasSelection: false, canFlip: false, canReorder: { bringToFront: false, bringForward: false, sendBackward: false, sendToBack: false } };
        for (const facts of [parts, noParts]) {
            const states = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN, parts: facts, characterAnchors: { hasSelection: true } });
            for (const id of ['duplicate', 'delete']) {
                assert.equal(states[id].enabled, true, id);
            }
            for (const id of ['bringToFront', 'bringForward', 'sendBackward', 'sendToBack', 'flipHorizontal', 'flipVertical']) {
                assert.equal(states[id].enabled, false, id);
            }
        }
        const off = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN, parts, characterAnchors: { hasSelection: false } });
        assert.equal(off.bringToFront.enabled, true);
        assert.equal(off.flipHorizontal.enabled, true);
        const omitted = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN, parts: noParts });
        assert.equal(omitted.duplicate.enabled, false);
    });

    it('partsが無いときは、複製・削除・重なり順は押せず、すべて選択・選択の反転は押せる', () => {
        const states = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN });
        for (const id of ['duplicate', 'delete', 'bringToFront', 'bringForward', 'sendBackward', 'sendToBack']) {
            assert.equal(states[id].enabled, false, id);
        }
        assert.equal(states.selectAll.enabled, true);
        assert.equal(states.invertSelection.enabled, true);
    });

    it('新規キャラクターは、キャラクターの状態の8通りで、isCanvasManageLockedが偽のときだけ押せる', () => {
        for (const characterState of allStates()) {
            const states = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState });
            assert.equal(states.newCharacter.enabled, !isCanvasManageLocked(characterState), JSON.stringify(characterState));
            assert.equal(states.newCharacter.enabled, !characterState.loading && !characterState.busy && characterState.canManage, JSON.stringify(characterState));
            assert.equal(states.newCharacter.checked, false);
        }
    });

    it('新規キャラクターは、ベクターエディタ側の状態（fileState）に左右されない', () => {
        for (const fileState of allStates()) {
            const states = resolveCharacterMenuItemStates({ fileState, display: createDisplay(), characterState: OPEN });
            assert.equal(states.newCharacter.enabled, true, JSON.stringify(fileState));
        }
    });

    it('出力（JS）・出力（キャラクター一式・zip）は、characterStateが読み込み中・処理中でなく、開いているキャラクターがあるときだけ押せる', () => {
        for (const characterState of allStates()) {
            for (const openCharacterId of [null, '', 'c1']) {
                const states = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: { ...characterState, openCharacterId } });
                const expected = !characterState.loading && !characterState.busy && openCharacterId === 'c1';
                assert.equal(states.exportCharacter.enabled, expected, JSON.stringify([characterState, openCharacterId]));
                assert.equal(states.exportCharacterSet.enabled, expected, JSON.stringify([characterState, openCharacterId]));
                assert.equal(states.exportCharacter.checked, false);
                assert.equal(states.exportCharacterSet.checked, false);
            }
        }
    });

    it('出力（JS）・出力（キャラクター一式・zip）は、ベクターエディタ側の状態（fileState）に左右されない', () => {
        for (const fileState of allStates()) {
            const states = resolveCharacterMenuItemStates({ fileState, display: createDisplay(), characterState: { ...OPEN, openCharacterId: 'c1' } });
            assert.equal(states.exportCharacter.enabled, true, JSON.stringify(fileState));
            assert.equal(states.exportCharacterSet.enabled, true, JSON.stringify(fileState));
        }
    });

    it('開いているプロジェクトをzipで保存するは、resolveMenuItemStatesの判定（fileState）に加えて、characterStateが読み込み中・処理中でないときだけ押せる', () => {
        for (const fileState of allStates()) {
            const expectedBase = resolveMenuItemStates({ fileState, display: createDisplay() }).exportProjectZip.enabled;
            for (const characterState of allStates()) {
                const states = resolveCharacterMenuItemStates({ fileState, display: createDisplay(), characterState });
                assert.equal(states.exportProjectZip.enabled, expectedBase && !characterState.loading && !characterState.busy, JSON.stringify([fileState, characterState]));
                assert.equal(states.exportProjectZip.checked, false);
            }
        }
    });

    it('開くは、resolveMenuItemStatesの判定（fileState）に加えて、characterStateが読み込み中・処理中でないときだけ押せる', () => {
        for (const fileState of allStates()) {
            const expectedBase = resolveMenuItemStates({ fileState, display: createDisplay() }).openFile.enabled;
            for (const characterState of allStates()) {
                const states = resolveCharacterMenuItemStates({ fileState, display: createDisplay(), characterState });
                assert.equal(states.openFile.enabled, expectedBase && !characterState.loading && !characterState.busy, JSON.stringify([fileState, characterState]));
                assert.equal(states.openFile.checked, false);
            }
        }
    });

    it('保存データをすべて消去するは、fileStateの8通りで、resolveMenuItemStatesと同じ値（キャラクターの状態は見ない）', () => {
        for (const fileState of allStates()) {
            const expected = resolveMenuItemStates({ fileState, display: createDisplay() }).eraseSavedData;
            for (const characterState of allStates()) {
                const states = resolveCharacterMenuItemStates({ fileState, display: createDisplay(), characterState });
                assert.deepEqual(states.eraseSavedData, expected, JSON.stringify(fileState));
            }
        }
    });

    it('背景・グリッド・拡大・縮小・表示のリセット・全体を画面に収める・パネルを隠すは、どの状態でも押せる', () => {
        for (const characterState of allStates()) {
            const states = resolveCharacterMenuItemStates({ fileState: { loading: true, busy: true, canManage: false }, display: createDisplay(), characterState });
            for (const id of ['background', 'grid', 'characterAnchorLinks', 'zoomIn', 'zoomOut', 'resetView', 'fitView', 'hidePanels']) {
                assert.equal(states[id].enabled, true, id);
            }
        }
    });

    it('親のリンクは、commandを持たず（キー専用）、キーL・toggleCharacterAnchorLinks・✓あり・titleありで、表示の状態の値のとおり✓になる', () => {
        const entry = CHARACTER_MENU_DEFINITIONS[2].entries.find((candidate) => candidate.kind === 'item' && candidate.id === 'characterAnchorLinks');
        assert.equal(entry.command, null);
        assert.equal(entry.keyLabel, 'L');
        assert.equal(entry.keyAction, 'toggleCharacterAnchorLinks');
        assert.equal(entry.checkable, true);
        assert.equal(typeof entry.title, 'string');
        const off = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay({ characterAnchorLinksVisible: false }), characterState: OPEN });
        const on = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay({ characterAnchorLinksVisible: true }), characterState: OPEN });
        assert.deepEqual(off.characterAnchorLinks, { enabled: true, checked: false });
        assert.deepEqual(on.characterAnchorLinks, { enabled: true, checked: true });
    });

    it('✓は、背景（黒）・グリッド・パネルを隠す・親のリンクだけが表示の状態に従い、ほかは偽', () => {
        const off = resolveCharacterMenuItemStates({ fileState: OPEN, display: createDisplay(), characterState: OPEN });
        assert.deepEqual(Object.entries(off).filter(([, state]) => state.checked).map(([id]) => id), []);
        const on = resolveCharacterMenuItemStates({
            fileState: OPEN,
            display: createDisplay({ darkBackground: true, gridVisible: true, floatWindowsVisible: false, outline: true, underlayVisible: true, characterAnchorLinksVisible: true }),
            characterState: OPEN,
        });
        assert.deepEqual(Object.entries(on).filter(([, state]) => state.checked).map(([id]) => id), ['background', 'grid', 'characterAnchorLinks', 'hidePanels']);
    });

    it('引数を書き換えない', () => {
        const facts = { fileState: { ...OPEN }, display: createDisplay(), characterState: { ...OPEN } };
        const snapshot = JSON.stringify(facts);
        resolveCharacterMenuItemStates(facts);
        assert.equal(JSON.stringify(facts), snapshot);
    });
});
