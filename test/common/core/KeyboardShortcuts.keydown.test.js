/**
 * 責務：KeyboardShortcutsのkeydownハンドラ経由で、反転のキー（Shift+H・Shift+V）の一致・不一致・受理判定と、図形のツールの数字キー・`P`の割り当てを検証する。
 * 行のドラッグ中（isDraggingとisCancelableDragがともに真）のキーの受理判定と、エディタのモードごとに働くキーも確かめる。documentとDOMの型の仮の値をglobalThisへ置き、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { KeyboardShortcuts } from '../../../js/common/core/KeyboardShortcuts.js';
import { OperationMode, CharacterOperationMode } from '../../../js/common/core/InputModes.js';
import { SHAPE_TYPES, ShapeFactory, CURVE_SHAPE_TYPE } from '../../../js/common/core/ShapeFactory.js';
import { EDITOR_MODE } from '../../../js/common/core/EditorModeRules.js';

/** 仮の値を置く前のglobalThisのプロパティの記述子（キー→記述子またはundefined）。 @type {Map<string, PropertyDescriptor|undefined>} */
const savedDescriptors = new Map();

/** KeyboardShortcutsのコンストラクタが登録したkeydownハンドラ（置いた仮のdocumentが受け取る）。 @type {Function|null} */
let keydownHandler = null;

/**
 * globalThisへ値を置く（元の記述子を控える）。
 * @param {string} name プロパティ名
 * @param {*} value 置く値
 */
function installGlobal(name, value) {
    savedDescriptors.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

/**
 * 呼び出しを記録する注入コールバック群を作る。反転の2つは戻り値を指定できる。
 * @param {{flip?: boolean, dragging?: boolean, cancelable?: boolean}} [options] flip：反転のコールバックの戻り値、dragging：isDraggingの戻り値、cancelable：isCancelableDragの戻り値
 * @returns {{actions: Object, calls: string[], args: Array<Array<*>>}} コールバック群・呼び出した名前の記録・その引数の記録
 */
function createRecordingActions(options = {}) {
    const calls = [];
    const args = [];
    const flipResult = options.flip ?? true;
    return {
        calls,
        args,
        actions: new Proxy({}, {
            /**
             * プロパティ参照のトラップ。名前を記録する関数を返す。
             * @param {Object} target 対象（未使用）
             * @param {string|symbol} name 参照されたプロパティ名
             * @returns {Function} コールバック
             */
            get(target, name) {
                return (...callArgs) => {
                    if (name === 'isDragging') {
                        return options.dragging ?? false;
                    }
                    if (name === 'isCancelableDrag') {
                        return options.cancelable ?? false;
                    }
                    calls.push(name);
                    args.push(callArgs);
                    return name === 'flipHorizontal' || name === 'flipVertical' ? flipResult : true;
                };
            },
        }),
    };
}

/**
 * keydownを送り、ハンドラが呼んだcallsとpreventDefaultの有無を返す。
 * @param {Object} actionsOptions createRecordingActionsのoptions
 * @param {Object} eventInit イベントの値（code・shiftKey等）
 * @param {{mode?: string, isActive?: () => boolean}} [modeGate] KeyboardShortcutsの第3引数（省くと2引数で生成する）
 * @returns {{calls: string[], args: Array<Array<*>>, prevented: boolean}} 結果
 */
function press(actionsOptions, eventInit, modeGate) {
    const { actions, calls, args } = createRecordingActions(actionsOptions);
    if (modeGate === undefined) {
        new KeyboardShortcuts(actions);
    } else {
        new KeyboardShortcuts(actions, {}, modeGate);
    }
    let prevented = false;
    keydownHandler({
        isComposing: false,
        repeat: false,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        ...eventInit,
        preventDefault() {
            prevented = true;
        },
    });
    return { calls, args, prevented };
}

describe('KeyboardShortcuts keydown 反転のキー（Shift+H・Shift+V）', () => {
    before(() => {
        installGlobal('HTMLInputElement', class HTMLInputElement {});
        installGlobal('HTMLTextAreaElement', class HTMLTextAreaElement {});
        installGlobal('HTMLElement', class HTMLElement {});
        installGlobal('document', {
            activeElement: null,
            addEventListener(type, handler) {
                if (type === 'keydown') {
                    keydownHandler = handler;
                }
            },
        });
    });

    after(() => {
        for (const [name, descriptor] of savedDescriptors) {
            if (descriptor === undefined) {
                delete globalThis[name];
            } else {
                Object.defineProperty(globalThis, name, descriptor);
            }
        }
        savedDescriptors.clear();
        keydownHandler = null;
    });

    it('Shift+H は flipHorizontal だけを呼び、true なら preventDefault する', () => {
        const result = press({}, { code: 'KeyH', shiftKey: true });
        assert.deepEqual(result.calls, ['flipHorizontal']);
        assert.equal(result.prevented, true);
    });

    it('Shift+V は flipVertical だけを呼び、true なら preventDefault する', () => {
        const result = press({}, { code: 'KeyV', shiftKey: true });
        assert.deepEqual(result.calls, ['flipVertical']);
        assert.equal(result.prevented, true);
    });

    it('数字キー：Digit1・Numpad1 でペン、Digit3〜5・Numpad3〜5 で弧・矩形・円の setShapeType を呼ぶ', () => {
        const expected = { 1: 'pen', 3: 'arc', 4: 'rect', 5: 'circle' };
        for (const [digit, type] of Object.entries(expected)) {
            for (const code of [`Digit${digit}`, `Numpad${digit}`]) {
                const result = press({}, { code });
                assert.deepEqual(result.calls, ['setShapeType'], code);
                assert.deepEqual(result.args, [[type]], code);
                assert.equal(result.prevented, true, code);
            }
        }
    });

    it('P は selectPenFamilyTool だけを引数なしで呼び、preventDefault する（Shift+P・Ctrl+P は呼ばない）', () => {
        const result = press({}, { code: 'KeyP' });
        assert.deepEqual(result.calls, ['selectPenFamilyTool']);
        assert.deepEqual(result.args, [[undefined]]);
        assert.equal(result.prevented, true);
        assert.deepEqual(press({}, { code: 'KeyP', shiftKey: true }).calls, []);
        assert.deepEqual(press({}, { code: 'KeyP', ctrlKey: true }).calls, []);
    });

    it('数字キー：Digit2・Numpad2 で setShapeType が曲線ツールの種別で呼ばれる', () => {
        for (const code of ['Digit2', 'Numpad2']) {
            assert.deepEqual(press({}, { code }).args, [[CURVE_SHAPE_TYPE]], code);
        }
    });

    it('数字キー：数字を持つ種別に数字が1つずつあり、その数字のキーで setShapeType がその種別で呼ばれる', () => {
        const typesWithDigit = SHAPE_TYPES.filter((type) => ShapeFactory.getToolDigit(type) !== null);
        const digits = typesWithDigit.map((type) => ShapeFactory.getToolDigit(type));
        assert.equal(new Set(digits).size, typesWithDigit.length);
        typesWithDigit.forEach((type, i) => {
            const result = press({}, { code: `Digit${digits[i]}` });
            assert.deepEqual(result.args, [[type]], type);
        });
    });

    it('数字キー：数字の無い種別（フリーハンド）の項は無く、Digitnull・Numpadnull の code では何も呼ばれない', () => {
        for (const code of ['Digitnull', 'Numpadnull']) {
            const result = press({}, { code });
            assert.deepEqual(result.calls, [], code);
            assert.equal(result.prevented, false, code);
        }
    });

    it('反転が false（図形を選んでいない等）なら呼ぶが preventDefault しない', () => {
        for (const code of ['KeyH', 'KeyV']) {
            const result = press({ flip: false }, { code, shiftKey: true });
            assert.equal(result.calls.length, 1);
            assert.equal(result.prevented, false);
        }
    });

    it('H・V 単体は今までどおり setMode（キャンバス移動・選択）で、反転は呼ばない', () => {
        for (const code of ['KeyH', 'KeyV']) {
            const result = press({}, { code });
            assert.deepEqual(result.calls, ['setMode']);
        }
    });

    it('F 単体は setMode(OperationMode.FILL) を呼び preventDefault する', () => {
        const result = press({}, { code: 'KeyF' });
        assert.deepEqual(result.calls, ['setMode']);
        assert.deepEqual(result.args[0], [OperationMode.FILL]);
        assert.equal(result.prevented, true);
    });

    it('Ctrl+F・Meta+F・Shift+F・Alt+F・キーリピートの F は何も呼ばず preventDefault しない', () => {
        for (const init of [
            { code: 'KeyF', ctrlKey: true },
            { code: 'KeyF', metaKey: true },
            { code: 'KeyF', shiftKey: true },
            { code: 'KeyF', altKey: true },
            { code: 'KeyF', repeat: true },
        ]) {
            const result = press({}, init);
            assert.deepEqual(result.calls, [], JSON.stringify(init));
            assert.equal(result.prevented, false, JSON.stringify(init));
        }
    });

    it('Ctrl+V は paste、Ctrl+Shift+V は pasteInPlace のままで、反転は呼ばない', () => {
        assert.deepEqual(press({}, { code: 'KeyV', ctrlKey: true }).calls, ['paste']);
        assert.deepEqual(press({}, { code: 'KeyV', ctrlKey: true, shiftKey: true }).calls, ['pasteInPlace']);
    });

    it('Ctrl+Shift+H・Meta+Shift+H・Alt+Shift+H・Alt+Shift+V は一致せず何も呼ばない', () => {
        for (const init of [
            { code: 'KeyH', ctrlKey: true, shiftKey: true },
            { code: 'KeyH', metaKey: true, shiftKey: true },
            { code: 'KeyH', altKey: true, shiftKey: true },
            { code: 'KeyV', altKey: true, shiftKey: true },
        ]) {
            const result = press({}, init);
            assert.deepEqual(result.calls, []);
            assert.equal(result.prevented, false);
        }
    });

    it('キーリピートでは反転を実行せず、ctrl: false なので preventDefault もしない', () => {
        for (const code of ['KeyH', 'KeyV']) {
            const result = press({}, { code, shiftKey: true, repeat: true });
            assert.deepEqual(result.calls, []);
            assert.equal(result.prevented, false);
        }
    });

    it('ドラッグ中は反転を実行せず、preventDefault もしない', () => {
        for (const code of ['KeyH', 'KeyV']) {
            const result = press({ dragging: true }, { code, shiftKey: true });
            assert.deepEqual(result.calls, []);
            assert.equal(result.prevented, false);
        }
    });

    it('IME変換中は反転を実行しない', () => {
        const result = press({}, { code: 'KeyH', shiftKey: true, isComposing: true });
        assert.deepEqual(result.calls, []);
    });

    it('行のドラッグ中（isDraggingとisCancelableDragがともに真）は、Delete・Ctrl+Z・V・Home・矢印を実行しない', () => {
        for (const init of [
            { code: 'Delete' },
            { code: 'KeyZ', ctrlKey: true },
            { code: 'KeyV' },
            { code: 'Home' },
            { code: 'ArrowLeft' },
        ]) {
            assert.deepEqual(press({ dragging: true, cancelable: true }, init).calls, []);
        }
    });

    it('行のドラッグ中のEscは、修飾キーなし・Shift・Alt・Ctrlのどれでもcancelを1回呼び、preventDefaultする', () => {
        for (const init of [
            { code: 'Escape' },
            { code: 'Escape', shiftKey: true },
            { code: 'Escape', altKey: true },
            { code: 'Escape', ctrlKey: true },
        ]) {
            const result = press({ dragging: true, cancelable: true }, init);
            assert.deepEqual(result.calls, ['cancel']);
            assert.equal(result.prevented, true);
        }
    });
});

/**
 * 今のベクターエディタの対応表を書き写した表（キー→呼ばれる注入の関数と引数）。mode省略時・ベクターのモードで、これと同じになる。
 * @type {Array<{init: Object, action: string, arg?: *}>}
 */
const VECTOR_KEY_TABLE = [
    { init: { code: 'KeyV' }, action: 'setMode', arg: OperationMode.SELECT },
    { init: { code: 'KeyP' }, action: 'selectPenFamilyTool' },
    { init: { code: 'KeyH' }, action: 'setMode', arg: OperationMode.PAN },
    { init: { code: 'KeyA' }, action: 'setMode', arg: OperationMode.VERTEX },
    { init: { code: 'KeyG' }, action: 'setMode', arg: OperationMode.GRADIENT },
    { init: { code: 'KeyF' }, action: 'setMode', arg: OperationMode.FILL },
    { init: { code: 'Digit1' }, action: 'setShapeType', arg: 'pen' },
    { init: { code: 'Digit4' }, action: 'setShapeType', arg: 'rect' },
    { init: { code: 'Digit0', ctrlKey: true }, action: 'resetView' },
    { init: { code: 'Equal', ctrlKey: true, shiftKey: true }, action: 'zoomStep', arg: 1 },
    { init: { code: 'Minus', ctrlKey: true }, action: 'zoomStep', arg: -1 },
    { init: { code: 'Escape' }, action: 'cancel' },
    { init: { code: 'KeyA', ctrlKey: true }, action: 'selectAll' },
    { init: { code: 'Delete' }, action: 'deleteSelection' },
    { init: { code: 'KeyJ' }, action: 'join' },
    { init: { code: 'Home' }, action: 'bringToFront' },
    { init: { code: 'PageUp' }, action: 'bringForward' },
    { init: { code: 'PageDown' }, action: 'sendBackward' },
    { init: { code: 'End' }, action: 'sendToBack' },
    { init: { code: 'KeyZ', ctrlKey: true }, action: 'undo' },
    { init: { code: 'KeyZ', ctrlKey: true, shiftKey: true }, action: 'redo' },
    { init: { code: 'KeyY', ctrlKey: true }, action: 'redo' },
    { init: { code: 'KeyC', ctrlKey: true }, action: 'copy' },
    { init: { code: 'KeyX', ctrlKey: true }, action: 'cut' },
    { init: { code: 'KeyV', ctrlKey: true }, action: 'paste' },
    { init: { code: 'KeyD', ctrlKey: true }, action: 'duplicate' },
    { init: { code: 'KeyV', ctrlKey: true, shiftKey: true }, action: 'pasteInPlace' },
    { init: { code: 'KeyI', ctrlKey: true }, action: 'invertSelection' },
    { init: { code: 'KeyG', ctrlKey: true }, action: 'group' },
    { init: { code: 'KeyG', ctrlKey: true, shiftKey: true }, action: 'ungroup' },
    { init: { code: 'KeyZ' }, action: 'toggleOutline' },
    { init: { code: 'KeyX' }, action: 'toggleBackground' },
    { init: { code: 'KeyC' }, action: 'toggleGrid' },
    { init: { code: 'KeyB' }, action: 'toggleUnderlay' },
    { init: { code: 'Tab' }, action: 'toggleFloatWindows' },
    { init: { code: 'KeyD' }, action: 'resetColors' },
    { init: { code: 'KeyI' }, action: 'startEyedropper' },
    { init: { code: 'KeyU' }, action: 'startUnderlayTool' },
    { init: { code: 'ArrowLeft' }, action: 'nudgeSelection', arg: { dx: -1, dy: 0 } },
    { init: { code: 'ArrowDown', shiftKey: true }, action: 'nudgeSelection', arg: { dx: 0, dy: 10 } },
    { init: { code: 'KeyH', shiftKey: true }, action: 'flipHorizontal' },
    { init: { code: 'KeyV', shiftKey: true }, action: 'flipVertical' },
];

/**
 * キャラクターのモードで働くキー（キー→呼ばれる注入の関数と引数）。表にないキーは何も起きない。
 * @type {Array<{init: Object, action: string, arg?: *}>}
 */
const CHARACTER_KEY_TABLE = [
    { init: { code: 'KeyV' }, action: 'setMode', arg: OperationMode.SELECT },
    { init: { code: 'KeyH' }, action: 'setMode', arg: OperationMode.PAN },
    { init: { code: 'KeyA' }, action: 'setMode', arg: CharacterOperationMode.CHARACTER_ANCHOR },
    { init: { code: 'Digit0', ctrlKey: true }, action: 'resetView' },
    { init: { code: 'Equal', ctrlKey: true }, action: 'zoomStep', arg: 1 },
    { init: { code: 'Minus', ctrlKey: true }, action: 'zoomStep', arg: -1 },
    { init: { code: 'Escape' }, action: 'cancel' },
    { init: { code: 'KeyA', ctrlKey: true }, action: 'selectAll' },
    { init: { code: 'KeyI', ctrlKey: true }, action: 'invertSelection' },
    { init: { code: 'Delete' }, action: 'deleteSelection' },
    { init: { code: 'Backspace' }, action: 'deleteSelection' },
    { init: { code: 'KeyD', ctrlKey: true }, action: 'duplicate' },
    { init: { code: 'Home' }, action: 'bringToFront' },
    { init: { code: 'PageUp' }, action: 'bringForward' },
    { init: { code: 'PageDown' }, action: 'sendBackward' },
    { init: { code: 'End' }, action: 'sendToBack' },
    { init: { code: 'ArrowLeft' }, action: 'nudgeSelection', arg: { dx: -1, dy: 0 } },
    { init: { code: 'ArrowRight' }, action: 'nudgeSelection', arg: { dx: 1, dy: 0 } },
    { init: { code: 'ArrowUp' }, action: 'nudgeSelection', arg: { dx: 0, dy: -1 } },
    { init: { code: 'ArrowDown' }, action: 'nudgeSelection', arg: { dx: 0, dy: 1 } },
    { init: { code: 'ArrowLeft', shiftKey: true }, action: 'nudgeSelection', arg: { dx: -10, dy: 0 } },
    { init: { code: 'ArrowRight', shiftKey: true }, action: 'nudgeSelection', arg: { dx: 10, dy: 0 } },
    { init: { code: 'ArrowUp', shiftKey: true }, action: 'nudgeSelection', arg: { dx: 0, dy: -10 } },
    { init: { code: 'ArrowDown', shiftKey: true }, action: 'nudgeSelection', arg: { dx: 0, dy: 10 } },
    { init: { code: 'KeyH', shiftKey: true }, action: 'flipHorizontal' },
    { init: { code: 'KeyV', shiftKey: true }, action: 'flipVertical' },
    { init: { code: 'KeyZ', ctrlKey: true }, action: 'undo' },
    { init: { code: 'KeyZ', ctrlKey: true, shiftKey: true }, action: 'redo' },
    { init: { code: 'KeyY', ctrlKey: true }, action: 'redo' },
    { init: { code: 'KeyX' }, action: 'toggleBackground' },
    { init: { code: 'KeyC' }, action: 'toggleGrid' },
    { init: { code: 'KeyL' }, action: 'toggleCharacterAnchorLinks' },
    { init: { code: 'Tab' }, action: 'toggleFloatWindows' },
];

/**
 * サウンドのモードで働くキー（キー→呼ばれる注入の関数と引数）。表にないキーは何も起きない。
 * @type {Array<{init: Object, action: string, arg?: *}>}
 */
const SOUND_KEY_TABLE = [
    { init: { code: 'ArrowUp' }, action: 'moveSoundSelection', arg: -1 },
    { init: { code: 'ArrowDown' }, action: 'moveSoundSelection', arg: 1 },
    { init: { code: 'Delete' }, action: 'deleteSelection' },
    { init: { code: 'Backspace' }, action: 'deleteSelection' },
    { init: { code: 'Escape' }, action: 'cancel' },
    { init: { code: 'Space' }, action: 'toggleSoundPlay' },
];

describe('KeyboardShortcuts keydown モードごとのキー', () => {
    before(() => {
        installGlobal('HTMLInputElement', class HTMLInputElement {});
        installGlobal('HTMLTextAreaElement', class HTMLTextAreaElement {});
        installGlobal('HTMLElement', class HTMLElement {});
        installGlobal('document', {
            activeElement: null,
            addEventListener(type, handler) {
                if (type === 'keydown') {
                    keydownHandler = handler;
                }
            },
        });
    });

    after(() => {
        for (const [name, descriptor] of savedDescriptors) {
            if (descriptor === undefined) {
                delete globalThis[name];
            } else {
                Object.defineProperty(globalThis, name, descriptor);
            }
        }
        savedDescriptors.clear();
        keydownHandler = null;
    });

    it('modeを省いたとき（2引数・3引数でmodeなし）、今の表の全キーが今と同じ注入の関数・引数で呼ばれ、preventDefaultされる', () => {
        for (const gate of [undefined, {}, { isActive: () => true }, { mode: EDITOR_MODE.VECTOR }]) {
            for (const { init, action, arg } of VECTOR_KEY_TABLE) {
                const result = press({}, init, gate);
                assert.deepEqual(result.calls, [action], JSON.stringify(init));
                assert.deepEqual(result.args, [[arg]], JSON.stringify(init));
                assert.equal(result.prevented, true, JSON.stringify(init));
            }
        }
    });

    it('キャラクターのモードでは、キャラクターの表のキーだけが注入の関数を呼び、preventDefaultされる', () => {
        for (const { init, action, arg } of CHARACTER_KEY_TABLE) {
            const result = press({}, init, { mode: EDITOR_MODE.CHARACTER });
            assert.deepEqual(result.calls, [action], JSON.stringify(init));
            assert.deepEqual(result.args, [[arg]], JSON.stringify(init));
            assert.equal(result.prevented, true, JSON.stringify(init));
        }
    });

    it('キャラクターのモードでは、図形のツール・塗り・下絵・編集などのキーは何も呼ばず、preventDefaultもしない', () => {
        const characterActions = new Set(CHARACTER_KEY_TABLE.map((row) => row.action));
        let checked = 0;
        for (const { init, action } of VECTOR_KEY_TABLE) {
            if (characterActions.has(action)) {
                continue;
            }
            const result = press({}, init, { mode: EDITOR_MODE.CHARACTER });
            assert.deepEqual(result.calls, [], JSON.stringify(init));
            assert.equal(result.prevented, false, JSON.stringify(init));
            checked += 1;
        }
        assert.ok(checked >= 15);
    });

    it('ベクターのモードでは、キャラクターの表と同じキーも今のまま働く（両方のモードのエントリ）', () => {
        for (const { init, action } of CHARACTER_KEY_TABLE) {
            if (action === 'toggleCharacterAnchorLinks') {
                continue;
            }
            const result = press({}, init, { mode: EDITOR_MODE.VECTOR });
            assert.deepEqual(result.calls, [action], JSON.stringify(init));
        }
    });

    it('親のリンクのキー（L）はキャラクターのモードだけで働き、ベクターのモード・modeなしでは何も呼ばず、preventDefaultもしない', () => {
        for (const gate of [undefined, {}, { mode: EDITOR_MODE.VECTOR }]) {
            const result = press({}, { code: 'KeyL' }, gate);
            assert.deepEqual(result.calls, [], JSON.stringify(gate));
            assert.equal(result.prevented, false, JSON.stringify(gate));
        }
        for (const init of [{ code: 'KeyL', ctrlKey: true }, { code: 'KeyL', shiftKey: true }]) {
            const result = press({}, init, { mode: EDITOR_MODE.CHARACTER });
            assert.deepEqual(result.calls, [], JSON.stringify(init));
            assert.equal(result.prevented, false, JSON.stringify(init));
        }
    });

    it('サウンドのモードでは、サウンドの表のキーが注入の関数を呼び、preventDefaultされる', () => {
        for (const { init, action, arg } of SOUND_KEY_TABLE) {
            const result = press({}, init, { mode: EDITOR_MODE.SOUND });
            assert.deepEqual(result.calls, [action], JSON.stringify(init));
            assert.deepEqual(result.args, [[arg]], JSON.stringify(init));
            assert.equal(result.prevented, true, JSON.stringify(init));
        }
    });

    it('サウンドのモードでは、ほかのモードの表の残りのキーは何も呼ばず、preventDefaultもしない', () => {
        /**
         * キーの組み合わせを1つの文字列にする。
         * @param {Object} init イベントの値
         * @returns {string}
         */
        const toKey = (init) => `${init.code} ${init.ctrlKey === true} ${init.shiftKey === true}`;
        const soundKeys = new Set(SOUND_KEY_TABLE.map((row) => toKey(row.init)));
        const rest = [
            ...VECTOR_KEY_TABLE.map((row) => row.init),
            ...CHARACTER_KEY_TABLE.map((row) => row.init),
            ...['Digit2', 'Digit3', 'Digit5', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].map((code) => ({ code })),
            ...['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Delete', 'Backspace', 'Escape'].map((code) => ({ code, shiftKey: true })),
            ...['ArrowUp', 'ArrowDown', 'Delete'].map((code) => ({ code, ctrlKey: true })),
        ].filter((init) => !soundKeys.has(toKey(init)));
        for (const code of ['Tab', 'ArrowLeft', 'ArrowRight']) {
            assert.ok(rest.some((init) => init.code === code), code);
        }
        for (const init of rest) {
            const result = press({}, init, { mode: EDITOR_MODE.SOUND });
            assert.deepEqual(result.calls, [], JSON.stringify(init));
            assert.equal(result.prevented, false, JSON.stringify(init));
        }
    });

    it('サウンドのモードの↑・↓はキーリピートでも実行し、Delete・Escは実行しない', () => {
        const gate = { mode: EDITOR_MODE.SOUND };
        for (const code of ['ArrowUp', 'ArrowDown']) {
            assert.deepEqual(press({}, { code, repeat: true }, gate).calls, ['moveSoundSelection'], code);
        }
        for (const code of ['Delete', 'Backspace', 'Escape']) {
            assert.deepEqual(press({}, { code, repeat: true }, gate).calls, [], code);
        }
    });

    it('サウンドのモードのコールバックの有無の検査は、サウンドのエントリの範囲で行う', () => {
        const names = ['isDragging', 'isCancelableDrag', 'cancel', 'deleteSelection', 'moveSoundSelection', 'toggleSoundPlay'];
        const actions = Object.fromEntries(names.map((name) => [name, () => true]));
        assert.doesNotThrow(() => new KeyboardShortcuts(actions, {}, { mode: EDITOR_MODE.SOUND }));
        for (const name of ['moveSoundSelection', 'toggleSoundPlay']) {
            const missing = { ...actions, [name]: undefined };
            assert.throws(() => new KeyboardShortcuts(missing, {}, { mode: EDITOR_MODE.SOUND }), new RegExp(name));
        }
    });

    it('サウンドのモードのSpaceのキーリピートは、何も呼ばず、preventDefaultだけする', () => {
        const result = press({}, { code: 'Space', repeat: true }, { mode: EDITOR_MODE.SOUND });
        assert.deepEqual(result.calls, []);
        assert.equal(result.prevented, true);
    });

    it('サウンドのモードのShift+Space・Ctrl+Space・Alt+Spaceは一致しない', () => {
        for (const modifier of ['shiftKey', 'ctrlKey', 'altKey']) {
            const result = press({}, { code: 'Space', [modifier]: true }, { mode: EDITOR_MODE.SOUND });
            assert.deepEqual(result.calls, [], modifier);
            assert.equal(result.prevented, false, modifier);
        }
    });

    it('ベクターエディタ・キャラクターエディタのSpaceは、何も呼ばず、preventDefaultもしない（キーリピートも）', () => {
        for (const mode of [undefined, EDITOR_MODE.VECTOR, EDITOR_MODE.CHARACTER]) {
            for (const repeat of [false, true]) {
                const result = press({}, { code: 'Space', repeat }, { mode });
                assert.deepEqual(result.calls, [], `${mode} ${repeat}`);
                assert.equal(result.prevented, false, `${mode} ${repeat}`);
            }
        }
    });

    it('サウンドのモードでメニューを開いている間は、Spaceは呼ばれず、Escは閉じるだけ', () => {
        const closed = [];
        const { actions, calls } = createRecordingActions();
        new KeyboardShortcuts(actions, { isMenuOpen: () => true, closeMenu: () => closed.push('closed') }, { mode: EDITOR_MODE.SOUND });
        let prevented = 0;
        const base = { isComposing: false, repeat: false, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, preventDefault() { prevented += 1; } };
        keydownHandler({ ...base, code: 'Space' });
        assert.deepEqual(closed, []);
        keydownHandler({ ...base, code: 'Escape' });
        assert.deepEqual(closed, ['closed']);
        assert.deepEqual(calls, []);
        assert.equal(prevented, 2);
    });

    it('isActiveが偽なら、どのキーも何も呼ばず、preventDefaultもしない（ctrl付き・Escも）', () => {
        for (const mode of [undefined, EDITOR_MODE.VECTOR, EDITOR_MODE.CHARACTER, EDITOR_MODE.SOUND]) {
            for (const { init } of [...VECTOR_KEY_TABLE, ...SOUND_KEY_TABLE]) {
                const result = press({}, init, { mode, isActive: () => false });
                assert.deepEqual(result.calls, [], `${mode} ${JSON.stringify(init)}`);
                assert.equal(result.prevented, false, `${mode} ${JSON.stringify(init)}`);
            }
        }
    });

    it('isActiveの値は押すたびに照会される', () => {
        let active = false;
        const { actions, calls } = createRecordingActions();
        new KeyboardShortcuts(actions, {}, { isActive: () => active });
        const event = { isComposing: false, repeat: false, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, code: 'KeyV', preventDefault() {} };
        keydownHandler(event);
        assert.deepEqual(calls, []);
        active = true;
        keydownHandler(event);
        assert.deepEqual(calls, ['setMode']);
    });

    it('コールバックの有無の検査は、modeのエントリの範囲で行う', () => {
        const characterOnlyNames = ['isDragging', 'isCancelableDrag', 'setMode', 'resetView', 'zoomStep', 'cancel', 'selectAll', 'invertSelection', 'deleteSelection', 'duplicate', 'bringToFront', 'bringForward', 'sendBackward', 'sendToBack', 'nudgeSelection', 'flipHorizontal', 'flipVertical', 'undo', 'redo', 'toggleBackground', 'toggleGrid', 'toggleCharacterAnchorLinks', 'toggleFloatWindows'];
        const actions = Object.fromEntries(characterOnlyNames.map((name) => [name, () => true]));
        assert.doesNotThrow(() => new KeyboardShortcuts(actions, {}, { mode: EDITOR_MODE.CHARACTER }));
        const missingUndo = { ...actions, undo: undefined };
        assert.throws(() => new KeyboardShortcuts(missingUndo, {}, { mode: EDITOR_MODE.CHARACTER }), /undo/);
        const missingRedo = { ...actions, redo: undefined };
        assert.throws(() => new KeyboardShortcuts(missingRedo, {}, { mode: EDITOR_MODE.CHARACTER }), /redo/);
        assert.throws(() => new KeyboardShortcuts(actions), /操作コールバックが注入されていません/);
        assert.throws(() => new KeyboardShortcuts(actions, {}, { mode: EDITOR_MODE.VECTOR }), /操作コールバックが注入されていません/);
        const missingCancel = { ...actions, cancel: undefined };
        assert.throws(() => new KeyboardShortcuts(missingCancel, {}, { mode: EDITOR_MODE.CHARACTER }), /cancel/);
    });

    it('modeが知らない値・isActiveが関数でないときはError', () => {
        const { actions } = createRecordingActions();
        assert.throws(() => new KeyboardShortcuts(actions, {}, { mode: 'unknown' }), /mode/);
        assert.throws(() => new KeyboardShortcuts(actions, {}, { mode: null }), /mode/);
        assert.throws(() => new KeyboardShortcuts(actions, {}, { isActive: true }), /isActive/);
    });

    it('キャラクターのモードのEsc・メニューを開いている間のキーも、isActiveが真なら今までの手順どおり働く', () => {
        const closed = [];
        const { actions, calls } = createRecordingActions();
        new KeyboardShortcuts(actions, { isMenuOpen: () => true, closeMenu: () => closed.push('closed') }, { mode: EDITOR_MODE.CHARACTER });
        let prevented = 0;
        const base = { isComposing: false, repeat: false, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, preventDefault() { prevented += 1; } };
        keydownHandler({ ...base, code: 'Escape' });
        keydownHandler({ ...base, code: 'KeyP' });
        assert.deepEqual(closed, ['closed']);
        assert.deepEqual(calls, []);
        assert.equal(prevented, 1);
    });
});
