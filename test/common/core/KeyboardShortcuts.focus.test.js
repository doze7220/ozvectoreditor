/**
 * 責務：KeyboardShortcutsのkeydownハンドラ経由で、フォーカスしている入力部品（スライダー・数字の欄・チェックボックス）ごとのキーの受理判定を検証する。
 * documentとDOMの型の仮の値をglobalThisへ置き、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { KeyboardShortcuts } from '../../../js/common/core/KeyboardShortcuts.js';

/** 仮の値を置く前のglobalThisのプロパティの記述子（キー→記述子またはundefined）。 @type {Map<string, PropertyDescriptor|undefined>} */
const savedDescriptors = new Map();

/** KeyboardShortcutsのコンストラクタが登録したkeydownハンドラ（置いた仮のdocumentが受け取る）。 @type {Function|null} */
let keydownHandler = null;

/** 仮のHTMLInputElementのクラス（置いた後に参照する）。 @type {Function|null} */
let FakeInput = null;

/** 仮のdocument（activeElementを差し替えて使う）。 @type {{activeElement: *}|null} */
let fakeDocument = null;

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
 * 呼び出しを記録する注入コールバック群を作る（isDragging・isCancelableDragは記録せず偽を返す。ほかは記録して真を返す）。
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
 * フォーカス中の要素を指定してkeydownを送り、ハンドラが呼んだcallsとpreventDefaultの有無を返す。
 * @param {*} activeElement フォーカス中の要素（なければnull）
 * @param {Object} eventInit イベントの値（code・shiftKey・ctrlKey等）
 * @returns {{calls: string[], prevented: boolean}} 結果
 */
function press(activeElement, eventInit) {
    fakeDocument.activeElement = activeElement;
    const { actions, calls } = createRecordingActions();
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
    return { calls, prevented };
}

/**
 * 仮のinput要素を作る。
 * @param {string} type inputのtype
 * @returns {Object} 仮のHTMLInputElement
 */
function createInput(type) {
    const element = new FakeInput();
    element.type = type;
    return element;
}

/** スライダー・数字の欄に譲るキー（どれも注入の操作を呼ばず、preventDefaultもしない）。 */
const YIELDED_KEYS = [
    ['Backspace', { code: 'Backspace' }],
    ['Delete', { code: 'Delete' }],
    ['V（選択ツール）', { code: 'KeyV' }],
    ['A（直接選択ツール）', { code: 'KeyA' }],
    ['D（線と塗りの色を戻す）', { code: 'KeyD' }],
    ['ArrowLeft', { code: 'ArrowLeft' }],
    ['Shift+ArrowLeft', { code: 'ArrowLeft', shiftKey: true }],
    ['Escape', { code: 'Escape' }],
    ['Ctrl+Z', { code: 'KeyZ', ctrlKey: true }],
];

describe('KeyboardShortcuts keydown フォーカス中の入力部品ごとのキーの受理', () => {
    before(() => {
        installGlobal('HTMLInputElement', class HTMLInputElement {});
        installGlobal('HTMLTextAreaElement', class HTMLTextAreaElement {});
        installGlobal('HTMLElement', class HTMLElement {});
        installGlobal('HTMLButtonElement', class HTMLButtonElement {});
        FakeInput = globalThis.HTMLInputElement;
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
        FakeInput = null;
        fakeDocument = null;
    });

    for (const type of ['range', 'number']) {
        for (const [label, eventInit] of YIELDED_KEYS) {
            it(`type=${type} にフォーカスがあるとき ${label} は何も呼ばず preventDefault もしない`, () => {
                const result = press(createInput(type), eventInit);
                assert.deepEqual(result.calls, []);
                assert.equal(result.prevented, false);
            });
        }
    }

    it('type=checkbox にフォーカスがあるとき Backspace・Delete は呼ばない（手順4）', () => {
        assert.deepEqual(press(createInput('checkbox'), { code: 'Backspace' }).calls, []);
        assert.deepEqual(press(createInput('checkbox'), { code: 'Delete' }).calls, []);
    });

    it('type=checkbox にフォーカスがあるとき Ctrl+Z は undo を呼ぶ（Ctrl付きは手順4の対象外）', () => {
        const result = press(createInput('checkbox'), { code: 'KeyZ', ctrlKey: true });
        assert.deepEqual(result.calls, ['undo']);
        assert.equal(result.prevented, true);
    });

    it('フォーカスなし（null）のとき Delete は deleteSelection を呼ぶ（対照）', () => {
        const result = press(null, { code: 'Delete' });
        assert.deepEqual(result.calls, ['deleteSelection']);
        assert.equal(result.prevented, true);
    });

    it('フォーカスなし（null）のとき ArrowLeft は nudgeSelection を呼ぶ（対照）', () => {
        const result = press(null, { code: 'ArrowLeft' });
        assert.deepEqual(result.calls, ['nudgeSelection']);
        assert.equal(result.prevented, true);
    });
});
