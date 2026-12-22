/**
 * 責務：KeyboardShortcutsの第2引数（menuKeyGate）による、メニューを開いている間のキーの扱い（手順2b）を検証する。
 * documentとDOMの型の仮の値をglobalThisへ置き、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { KeyboardShortcuts } from '../../../js/common/core/KeyboardShortcuts.js';

/** 仮の値を置く前のglobalThisのプロパティの記述子（キー→記述子またはundefined）。 @type {Map<string, PropertyDescriptor|undefined>} */
const savedDescriptors = new Map();

/** KeyboardShortcutsのコンストラクタが登録したkeydownハンドラ。 @type {Function|null} */
let keydownHandler = null;

/** 仮のdocument（activeElementを差し替える）。 @type {{activeElement: *, addEventListener: Function}|null} */
let fakeDocument = null;

/** 仮のテキスト入力の欄の型（isTextInputElementがinstanceofで見る）。 @type {Function|null} */
let FakeInput = null;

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
 * 呼び出しを記録する注入コールバック群を作る（どの名前でも関数を返すProxy。isDragging・isCancelableDragは偽）。
 * @returns {{actions: Object, calls: string[]}} コールバック群と呼び出した名前の記録
 */
function createRecordingActions() {
    const calls = [];
    return {
        calls,
        actions: new Proxy({}, {
            /**
             * プロパティ参照のトラップ。名前を記録する関数を返す。
             * @param {Object} target 対象（未使用）
             * @param {string|symbol} name 参照されたプロパティ名
             * @returns {Function} コールバック
             */
            get(target, name) {
                return () => {
                    if (name === 'isDragging' || name === 'isCancelableDrag') {
                        return false;
                    }
                    calls.push(name);
                    return true;
                };
            },
        }),
    };
}

/**
 * keydownを送り、呼ばれた注入の名前・closeMenuの回数・preventDefaultの有無を返す。
 * @param {{open: boolean}|undefined} gate メニューを開いているか（undefinedなら第2引数を省く）
 * @param {Object} eventInit イベントの値（code・shiftKey等）
 * @returns {{calls: string[], closed: number, prevented: boolean}} 結果
 */
function press(gate, eventInit) {
    const { actions, calls } = createRecordingActions();
    let closed = 0;
    if (gate === undefined) {
        new KeyboardShortcuts(actions);
    } else {
        new KeyboardShortcuts(actions, { isMenuOpen: () => gate.open, closeMenu: () => { closed++; } });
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
    return { calls, closed, prevented };
}

describe('KeyboardShortcuts メニューを開いている間のキー（手順2b）', () => {
    before(() => {
        FakeInput = class HTMLInputElement {
            /** テキスト入力の欄（typeはtext）。 */
            constructor() {
                this.type = 'text';
            }
        };
        installGlobal('HTMLInputElement', FakeInput);
        installGlobal('HTMLTextAreaElement', class HTMLTextAreaElement {});
        installGlobal('HTMLElement', class HTMLElement {});
        fakeDocument = {
            activeElement: null,
            addEventListener(type, handler) {
                if (type === 'keydown') {
                    keydownHandler = handler;
                }
            },
        };
        installGlobal('document', fakeDocument);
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

    const OPEN = { open: true };
    const CLOSED = { open: false };

    it('Esc は closeMenu だけを呼び（cancel は呼ばず）preventDefault する', () => {
        const result = press(OPEN, { code: 'Escape' });
        assert.deepEqual(result.calls, []);
        assert.equal(result.closed, 1);
        assert.equal(result.prevented, true);
    });

    it('対応表に一致するそのほかのキーは何も呼ばず preventDefault する', () => {
        const cases = [
            { code: 'Delete' },
            { code: 'KeyZ', ctrlKey: true },
            { code: 'KeyV' },
            { code: 'Tab' },
            { code: 'ArrowLeft' },
            { code: 'ArrowLeft', shiftKey: true },
            { code: 'KeyG', ctrlKey: true },
        ];
        for (const eventInit of cases) {
            const result = press(OPEN, eventInit);
            assert.deepEqual(result.calls, [], JSON.stringify(eventInit));
            assert.equal(result.closed, 0, JSON.stringify(eventInit));
            assert.equal(result.prevented, true, JSON.stringify(eventInit));
        }
    });

    it('対応表に無いキー（F5・Ctrl+F5・Shift+Tab・Alt+V）は何も呼ばず preventDefault もしない', () => {
        const cases = [
            { code: 'F5' },
            { code: 'F5', ctrlKey: true },
            { code: 'Tab', shiftKey: true },
            { code: 'KeyV', altKey: true },
        ];
        for (const eventInit of cases) {
            const result = press(OPEN, eventInit);
            assert.deepEqual(result.calls, [], JSON.stringify(eventInit));
            assert.equal(result.closed, 0, JSON.stringify(eventInit));
            assert.equal(result.prevented, false, JSON.stringify(eventInit));
        }
    });

    it('IME変換中・テキスト入力の欄にフォーカスがあるときは何もしない', () => {
        const composing = press(OPEN, { code: 'Escape', isComposing: true });
        assert.deepEqual(composing, { calls: [], closed: 0, prevented: false });

        fakeDocument.activeElement = new FakeInput();
        try {
            const typing = press(OPEN, { code: 'Escape' });
            assert.deepEqual(typing, { calls: [], closed: 0, prevented: false });
        } finally {
            fakeDocument.activeElement = null;
        }
    });

    it('閉じている間は今までどおり（Esc で cancel・Delete で deleteSelection。closeMenu は呼ばない）', () => {
        const esc = press(CLOSED, { code: 'Escape' });
        assert.deepEqual(esc.calls, ['cancel']);
        assert.equal(esc.closed, 0);
        assert.equal(esc.prevented, true);

        const del = press(CLOSED, { code: 'Delete' });
        assert.deepEqual(del.calls, ['deleteSelection']);
        assert.equal(del.closed, 0);
        assert.equal(del.prevented, true);
    });

    it('第2引数を省いたときは閉じているのと同じ', () => {
        const esc = press(undefined, { code: 'Escape' });
        assert.deepEqual(esc.calls, ['cancel']);
        const del = press(undefined, { code: 'Delete' });
        assert.deepEqual(del.calls, ['deleteSelection']);
    });

    it('isMenuOpen だけ・closeMenu だけ・空のオブジェクトでも生成できる', () => {
        const { actions } = createRecordingActions();
        assert.doesNotThrow(() => new KeyboardShortcuts(actions, { isMenuOpen: () => true }));
        assert.doesNotThrow(() => new KeyboardShortcuts(actions, { closeMenu: () => {} }));
        assert.doesNotThrow(() => new KeyboardShortcuts(actions, {}));
    });

    it('第2引数の値が関数でないと Error', () => {
        const { actions } = createRecordingActions();
        assert.throws(() => new KeyboardShortcuts(actions, { isMenuOpen: true }), Error);
        assert.throws(() => new KeyboardShortcuts(actions, { closeMenu: 'close' }), Error);
        assert.throws(() => new KeyboardShortcuts(actions, 'gate'), Error);
    });
});
