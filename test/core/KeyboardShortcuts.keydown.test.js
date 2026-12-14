/**
 * 責務：KeyboardShortcutsのkeydownハンドラ経由で、反転のキー（Shift+H・Shift+V）の一致・不一致・受理判定と、図形のツールの数字キー・`P`の割り当てを検証する。
 * 行のドラッグ中（isDraggingとisCancelableDragがともに真）のキーの受理判定も確かめる。
 * documentとDOMの型の仮の値をglobalThisへ置き、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { KeyboardShortcuts } from '../../js/core/KeyboardShortcuts.js';
import { OperationMode } from '../../js/core/InputModes.js';
import { SHAPE_TYPES, ShapeFactory, CURVE_SHAPE_TYPE } from '../../js/core/ShapeFactory.js';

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
 * @returns {{calls: string[], args: Array<Array<*>>, prevented: boolean}} 結果
 */
function press(actionsOptions, eventInit) {
    const { actions, calls, args } = createRecordingActions(actionsOptions);
    new KeyboardShortcuts(actions);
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
