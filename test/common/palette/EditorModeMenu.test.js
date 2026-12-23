/**
 * 責務：EditorModeMenuを偽の要素で配線し、描画・開閉・項目と覆いの通知・開いている間のキーの扱いを検証する。
 * documentの仮の値をglobalThisへ置き、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { EditorModeMenu } from '../../../js/common/palette/EditorModeMenu.js';

/** 仮の値を置く前の`document`の記述子。 @type {PropertyDescriptor|undefined} */
let savedDocument;

/** 偽の`document`へ登録された`keydown`の受け口。 @type {Array<{listener: Function, capture: boolean}>} */
let keyListeners = [];

/**
 * 偽の要素を作る。
 * @returns {Object} 受けた関数・属性・子を記録する素のオブジェクト
 */
function createFakeElement() {
    const element = {
        listeners: {},
        attributes: {},
        classes: {},
        children: [],
        hidden: true,
        textContent: '',
        className: '',
        blurCount: 0,
        classList: { toggle(name, force) { element.classes[name] = Boolean(force); } },
        addEventListener(type, listener) { element.listeners[type] = listener; },
        setAttribute(name, value) { element.attributes[name] = value; },
        replaceChildren(...nodes) { element.children = nodes; },
        blur() { element.blurCount += 1; }
    };
    return element;
}

/**
 * 部品1つと、偽の要素・通知の記録を作る。
 * @param {(event: Object) => string} [resolveKey] キーの扱いの判定
 * @returns {{menu: EditorModeMenu, host: Object, button: Object, list: Object, backdrop: Object, selected: string[], keyDown: Function}}
 */
function createFixture(resolveKey = (event) => event.action) {
    keyListeners = [];
    const button = createFakeElement();
    const list = createFakeElement();
    const backdrop = createFakeElement();
    const host = createFakeElement();
    const elements = { '#editor-mode-switch': button, '#editor-mode-menu': list, '#editor-mode-backdrop': backdrop };
    host.querySelector = (selector) => elements[selector] ?? null;
    const selected = [];
    const menu = new EditorModeMenu(host, { onSelect: (mode) => selected.push(mode), resolveKey });
    const keyDown = (action) => {
        const event = {
            action,
            prevented: false,
            stopped: false,
            preventDefault() { event.prevented = true; },
            stopPropagation() { event.stopped = true; }
        };
        for (const { listener } of keyListeners) listener(event);
        return event;
    };
    return { menu, host, button, list, backdrop, selected, keyDown };
}

const ITEMS = [
    { mode: 'vector', name: 'ベクターエディタ', isCurrent: false },
    { mode: 'character', name: 'キャラクターエディタ', isCurrent: true }
];

describe('EditorModeMenu', () => {
    before(() => {
        savedDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
        Object.defineProperty(globalThis, 'document', {
            configurable: true,
            writable: true,
            value: {
                createElement: () => createFakeElement(),
                addEventListener(type, listener, capture) {
                    if (type === 'keydown') keyListeners.push({ listener, capture });
                }
            }
        });
    });

    after(() => {
        if (savedDocument) Object.defineProperty(globalThis, 'document', savedDocument);
        else delete globalThis.document;
    });

    it('ボタンの文字と印、項目の✓と名前を順に描く', () => {
        const { menu, button, list } = createFixture();
        menu.render({ label: 'モード：キャラクターエディタ', items: ITEMS });
        assert.deepEqual(button.children.map((c) => c.textContent), ['モード：キャラクターエディタ', '▾']);
        assert.equal(button.children[1].attributes['aria-hidden'], 'true');
        assert.deepEqual(list.children.map((item) => item.children.map((c) => c.textContent)),
            [['', 'ベクターエディタ'], ['✓', 'キャラクターエディタ']]);
    });

    it('open・closeで一覧・覆い・重なりのクラスを切り替える', () => {
        const { menu, host, button, list, backdrop } = createFixture();
        assert.equal(menu.isOpen(), false);
        menu.open();
        assert.equal(menu.isOpen(), true);
        assert.equal(list.hidden, false);
        assert.equal(backdrop.hidden, false);
        assert.equal(host.classes['is-mode-menu-open'], true);
        assert.equal(button.attributes['aria-expanded'], 'true');
        menu.close();
        assert.equal(menu.isOpen(), false);
        assert.equal(backdrop.hidden, true);
        assert.equal(host.classes['is-mode-menu-open'], false);
    });

    it('項目を押すとblurしてモードを通知する', () => {
        const { menu, list, selected } = createFixture();
        menu.render({ label: 'x', items: ITEMS });
        list.children[0].listeners.click();
        assert.equal(list.children[0].blurCount, 1);
        assert.deepEqual(selected, ['vector']);
    });

    it('覆いを押すと閉じる', () => {
        const { menu, backdrop } = createFixture();
        menu.open();
        let prevented = false;
        backdrop.listeners.mousedown({ preventDefault() { prevented = true; } });
        assert.equal(prevented, true);
        assert.equal(menu.isOpen(), false);
    });

    it('キーはcaptureで受け、判定の結果ごとに扱う', () => {
        const { menu, keyDown } = createFixture();
        assert.equal(keyListeners[0].capture, true);
        const closed = keyDown('block');
        assert.equal(closed.stopped, false);
        menu.open();
        const ignored = keyDown('ignore');
        assert.deepEqual([ignored.stopped, ignored.prevented], [false, false]);
        const passed = keyDown('pass');
        assert.deepEqual([passed.stopped, passed.prevented], [true, false]);
        const blocked = keyDown('block');
        assert.deepEqual([blocked.stopped, blocked.prevented, menu.isOpen()], [true, true, true]);
        const escaped = keyDown('close');
        assert.deepEqual([escaped.stopped, escaped.prevented, menu.isOpen()], [true, true, false]);
    });

    it('要素が欠けていれば警告して何もしない', () => {
        const original = console.warn;
        let warned = 0;
        console.warn = () => { warned += 1; };
        try {
            const menu = new EditorModeMenu(null, { onSelect: () => {}, resolveKey: () => 'block' });
            menu.render({ label: 'x', items: ITEMS });
            menu.open();
            assert.equal(menu.isOpen(), false);
        } finally {
            console.warn = original;
        }
        assert.equal(warned, 1);
    });
});
