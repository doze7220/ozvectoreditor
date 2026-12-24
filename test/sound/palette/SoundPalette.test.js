/**
 * 責務：SoundPaletteを偽の要素で配線し、行の並び・札・印・クリックとダブルクリックの呼び分け・ファイルを選ぶ欄・知らせの文・プロジェクトの一覧を検証する。
 * documentとwindowの仮の値をglobalThisへ置き、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { SoundPalette } from '../../../js/sound/palette/SoundPalette.js';
import { isDoublePress } from '../../../js/common/core/DoublePressRules.js';

/** 仮の値を置く前のglobalThisのプロパティの記述子。 @type {Map<string, PropertyDescriptor|undefined>} */
const savedDescriptors = new Map();

/** `window.confirm`が受けた文。 @type {string[]} */
const confirmMessages = [];

/**
 * globalThisへ値を置く（元の記述子を控える）。
 * @param {string} name プロパティ名
 * @param {*} value 置く値
 * @returns {void}
 */
function installGlobal(name, value) {
    savedDescriptors.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

/**
 * 偽の要素を作る。
 * @param {string} [tagName] 要素の名前
 * @returns {Object} 受けた関数・属性・子を記録する素のオブジェクト
 */
function createFakeElement(tagName = 'div') {
    const element = {
        tagName,
        parent: null,
        listeners: {},
        attributes: {},
        classes: {},
        children: [],
        dataset: {},
        style: {},
        className: '',
        textContent: '',
        title: '',
        value: '',
        files: [],
        hidden: false,
        disabled: false,
        blurCount: 0,
        clickCount: 0,
        scrollCount: 0,
        classList: {
            /**
             * クラスの有無を記録する。
             * @param {string} name クラス名
             * @param {boolean} force 付けるか
             * @returns {void}
             */
            toggle(name, force) { element.classes[name] = Boolean(force); },
        },
        /**
         * 受け手を記録する。
         * @param {string} type イベント名
         * @param {Function} listener 受け手
         * @returns {void}
         */
        addEventListener(type, listener) { element.listeners[type] = listener; },
        /**
         * 属性を記録する。
         * @param {string} name 属性名
         * @param {string} value 値
         * @returns {void}
         */
        setAttribute(name, value) { element.attributes[name] = value; },
        /**
         * 子を末尾に足す（フラグメントは中の子を足す）。
         * @param {...Object} nodes 足す子
         * @returns {void}
         */
        append(...nodes) {
            for (const node of nodes) {
                const added = node.tagName === 'fragment' ? node.children : [node];
                for (const child of added) {
                    child.parent = element;
                    element.children.push(child);
                }
            }
        },
        /**
         * 子を1つ足す。
         * @param {Object} node 足す子
         * @returns {void}
         */
        appendChild(node) { element.append(node); },
        /**
         * 子を入れ替える。
         * @param {...Object} nodes 新しい子
         * @returns {void}
         */
        replaceChildren(...nodes) {
            element.children = [];
            element.append(...nodes);
        },
        /**
         * 自分か祖先でセレクタに当たる要素を返す（このテストで使う3つの形だけ）。
         * @param {string} selector セレクタ
         * @returns {Object|null}
         */
        closest(selector) {
            const keys = { '[data-sound-id]': 'soundId', 'button[data-action]': 'action', 'button[data-project-id]': 'projectId' };
            for (let node = element; node; node = node.parent) {
                if (Object.hasOwn(keys, selector) && node.dataset[keys[selector]] !== undefined) return node;
            }
            return null;
        },
        /** @returns {void} */
        blur() { element.blurCount += 1; },
        /** @returns {void} */
        click() { element.clickCount += 1; },
        /** @returns {void} */
        scrollIntoView() { element.scrollCount += 1; },
        /** @returns {boolean} */
        contains: () => false,
        /** @returns {Object} 固定の矩形 */
        getBoundingClientRect: () => ({ left: 10, bottom: 44, width: 200 }),
    };
    return element;
}

/** 偽のルート要素が解決するセレクタ。 */
const SELECTORS = [
    '#sound-list', '#sound-issue-notice', '#sound-notice', '#sound-file-input', '#sound-project-bar', '#sound-project-name',
    '#sound-project-label', '#sound-project-menu', '#sound-project-backdrop',
];

/**
 * パレット1つと、偽の要素・通知の記録を作る。
 * @returns {{palette: SoundPalette, root: Object, elements: Object<string, Object>, calls: Array<Array<*>>}}
 */
function createFixture() {
    const elements = Object.fromEntries(SELECTORS.map((selector) => [selector, createFakeElement()]));
    const root = createFakeElement();
    /**
     * セレクタに当たる偽の要素を返す。
     * @param {string} selector セレクタ
     * @returns {Object|null}
     */
    root.querySelector = (selector) => elements[selector] ?? null;
    const calls = [];
    const palette = new SoundPalette(root, {
        onSelect: (id) => calls.push(['select', id]),
        onDelete: (id) => calls.push(['delete', id]),
        onSwitchProject: (id) => calls.push(['switch', id]),
        onImportFiles: (files) => calls.push(['import', files]),
        onActivate: (id) => calls.push(['activate', id]),
        isDoublePress,
    });
    return { palette, root, elements, calls };
}

/**
 * `render`に渡す状態を作る。
 * @param {Object} [overrides] 上書きする値
 * @returns {Object} 状態
 */
function createState(overrides = {}) {
    return {
        loading: false,
        busy: false,
        canSwitchProject: true,
        projects: [{ id: 'p1', name: '一' }, { id: 'p2', name: '二' }],
        project: { id: 'p1', name: '一' },
        sounds: [
            { id: 's1', name: 'a.chip.json', kind: 'chip' },
            { id: 's2', name: '<b>.mp3', kind: 'mp3' },
            { id: 's3', name: 'c.wav', kind: 'wav' },
        ],
        selectedId: null,
        issue: null,
        notice: null,
        ...overrides,
    };
}

/**
 * 一覧の上の押下を1回起こす（位置は固定）。
 * @param {Object} list 偽の一覧
 * @param {Object} target 押す要素
 * @param {number} timeStamp 押下の時刻（ミリ秒）
 * @param {number} [button] ボタンの番号（0は左）
 * @returns {void}
 */
function press(list, target, timeStamp, button = 0) {
    list.listeners.mousedown({ target, timeStamp, button, clientX: 5, clientY: 5 });
}

describe('SoundPalette', () => {
    before(() => {
        installGlobal('document', {
            createElement: (tagName) => createFakeElement(tagName),
            createDocumentFragment: () => createFakeElement('fragment'),
            addEventListener() {},
            removeEventListener() {},
            activeElement: null,
        });
        installGlobal('window', {
            confirm: (message) => {
                confirmMessages.push(message);
                return true;
            },
        });
    });

    after(() => {
        for (const [name, descriptor] of savedDescriptors) {
            if (descriptor) Object.defineProperty(globalThis, name, descriptor);
            else delete globalThis[name];
        }
    });

    it('行を順に並べ、名前はtextContentとtitle、種類の札を出し、選んだ行にcurrentを付ける', () => {
        const { palette, elements } = createFixture();
        palette.render(createState({ selectedId: 's2' }));
        const rows = elements['#sound-list'].children;
        assert.deepEqual(rows.map((row) => row.children.map((child) => child.textContent)), [
            ['a.chip.json', '▶', '誤り', 'CHIP', '🗑'], ['<b>.mp3', '▶', '誤り', 'MP3', '🗑'], ['c.wav', '▶', '誤り', 'WAV', '🗑'],
        ]);
        assert.deepEqual(rows.map((row) => [row.children[1].hidden, row.children[2].hidden]), [[true, true], [true, true], [true, true]]);
        assert.equal(rows[1].children[0].title, '<b>.mp3');
        assert.deepEqual(rows.map((row) => row.classes.current), [false, true, false]);
        assert.equal(elements['#sound-project-label'].textContent, '一');
    });

    it('保存できない状態の文を出し、無ければ隠す。知らせと同時なら両方出る', () => {
        const { palette, elements } = createFixture();
        const issue = elements['#sound-issue-notice'];
        const notice = elements['#sound-notice'];
        palette.render(createState({ issue: 'unavailable' }));
        assert.equal(issue.textContent, '音をブラウザに保存できません。音の読み込みはできず、前に読み込んだ音が一覧に出ないことがあります。');
        assert.equal(issue.hidden, false);
        assert.equal(notice.hidden, true);
        palette.render(createState());
        assert.equal(issue.textContent, '');
        assert.equal(issue.hidden, true);
        palette.render(createState({ issue: 'unavailable', notice: { kind: 'savedDataEraseFailed' } }));
        assert.equal(issue.hidden, false);
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, '保存データを消去できませんでした。');
    });

    it('表に無い種類でも例外にならない', () => {
        const { palette, elements } = createFixture();
        palette.render(createState({ sounds: [{ id: 's1', name: 'x', kind: 'toString' }] }));
        assert.equal(elements['#sound-list'].children[0].children[3].textContent, '?');
    });

    it('選んだ音が変わったときだけ行を送る', () => {
        const { palette, elements } = createFixture();
        const list = elements['#sound-list'];
        palette.render(createState({ selectedId: 's2' }));
        assert.equal(list.children[1].scrollCount, 1);
        palette.render(createState({ selectedId: 's2' }));
        assert.equal(list.children[1].scrollCount, 0);
        palette.render(createState({ selectedId: 's3' }));
        assert.equal(list.children[2].scrollCount, 1);
    });

    it('読み込み中は行を出さず、処理中は🗑を押せない', () => {
        const { palette, elements } = createFixture();
        const list = elements['#sound-list'];
        palette.render(createState({ loading: true }));
        assert.deepEqual(list.children.map((child) => child.textContent), ['読み込み中…']);
        palette.render(createState({ busy: true }));
        assert.deepEqual(list.children.map((row) => row.children[4].disabled), [true, true, true]);
    });

    it('行のクリックは選ぶ、🗑は削除。押せない🗑は何もしない', () => {
        const { palette, elements, calls } = createFixture();
        const list = elements['#sound-list'];
        palette.render(createState());
        const [first, second] = list.children;
        list.listeners.click({ target: first.children[0] });
        list.listeners.click({ target: first.children[3] });
        list.listeners.click({ target: second.children[4] });
        assert.deepEqual(calls, [['select', 's1'], ['select', 's1'], ['delete', 's2']]);
        assert.equal(second.children[4].blurCount, 1);
        second.children[4].disabled = true;
        list.listeners.click({ target: second.children[4] });
        assert.equal(calls.length, 3);
    });

    it('印に合わせて札の文字・誤り・流れている印を出す', () => {
        const { palette, elements } = createFixture();
        palette.render(createState(), new Map([
            ['s1', { displayKind: 'song', hasError: false, isLooping: true }],
            ['s2', { displayKind: 'se', hasError: false, isLooping: false }],
            ['s3', { displayKind: 'chip', hasError: true, isLooping: false }],
        ]));
        const rows = elements['#sound-list'].children;
        assert.deepEqual(rows.map((row) => row.children[3].textContent), ['曲', '効果音', 'CHIP']);
        assert.deepEqual(rows.map((row) => row.children[1].hidden), [false, true, true]);
        assert.deepEqual(rows.map((row) => row.children[2].hidden), [true, true, false]);
        assert.equal(rows[0].children[1].title, 'ループで流しています');
    });

    it('renderMarksは行の要素を作り直さず、スクロールせずに印だけを書き換える', () => {
        const { palette, elements } = createFixture();
        palette.render(createState({ selectedId: 's1' }));
        const before = [...elements['#sound-list'].children];
        palette.renderMarks(new Map([['s1', { displayKind: 'song', hasError: true, isLooping: true }]]));
        const rows = elements['#sound-list'].children;
        rows.forEach((row, index) => assert.equal(row, before[index]));
        assert.deepEqual(rows[0].children.slice(1, 4).map((child) => [child.textContent, child.hidden]),
            [['▶', false], ['誤り', false], ['曲', false]]);
        assert.equal(rows[0].scrollCount, 1);
        assert.equal(rows[1].children[3].textContent, 'MP3');
        palette.renderMarks(new Map());
        assert.equal(rows[0].children[3].textContent, 'CHIP');
        assert.equal(rows[0].children[1].hidden, true);
    });

    it('左ボタンの2回の押下でonActivateを1回呼び、3回続けて押しても1回', () => {
        const { palette, elements, calls } = createFixture();
        const list = elements['#sound-list'];
        palette.render(createState());
        const target = list.children[0].children[0];
        press(list, target, 1000);
        assert.equal(calls.length, 0);
        press(list, target, 1100);
        press(list, target, 1200);
        assert.deepEqual(calls, [['activate', 's1']]);
    });

    it('別の行・間が空いた・右ボタンの押下では呼ばない', () => {
        const { palette, elements, calls } = createFixture();
        const list = elements['#sound-list'];
        palette.render(createState());
        const [first, second] = list.children;
        press(list, first.children[0], 1000);
        press(list, second.children[0], 1100);
        press(list, second.children[0], 2000);
        press(list, first.children[0], 3000, 2);
        press(list, first.children[0], 3100, 2);
        assert.deepEqual(calls, []);
    });

    it('1回目の後に行が作り直されても効く', () => {
        const { palette, elements, calls } = createFixture();
        const list = elements['#sound-list'];
        palette.render(createState());
        press(list, list.children[1].children[0], 1000);
        palette.render(createState({ selectedId: 's2' }));
        press(list, list.children[1].children[0], 1100);
        assert.deepEqual(calls, [['activate', 's2']]);
    });

    it('🗑を2回押しても呼ばず、間に🗑を押すと数え直す', () => {
        const { palette, elements, calls } = createFixture();
        const list = elements['#sound-list'];
        palette.render(createState());
        const [first] = list.children;
        press(list, first.children[4], 1000);
        press(list, first.children[4], 1100);
        press(list, first.children[0], 1200);
        press(list, first.children[4], 1300);
        press(list, first.children[0], 1400);
        assert.deepEqual(calls, []);
    });

    it('ファイルを選ぶ欄は、配列に写してからvalueを空にする', () => {
        const { palette, elements, calls } = createFixture();
        const input = elements['#sound-file-input'];
        palette.openFilePicker();
        assert.equal(input.clickCount, 1);
        input.value = 'C:\\fakepath\\a.wav';
        input.files = [{ name: 'a.wav' }];
        input.listeners.change();
        assert.equal(input.value, '');
        assert.deepEqual(calls, [['import', [{ name: 'a.wav' }]]]);
        input.files = [];
        input.listeners.change();
        assert.equal(calls.length, 1);
    });

    it('知らせの種類ごとの文と、知らせが無いとき・知らない種類で欄を隠すこと', () => {
        const { palette, elements } = createFixture();
        const notice = elements['#sound-notice'];
        /**
         * 知らせを描いて欄の文を返す。
         * @param {Object|null} value 知らせ
         * @returns {string|null} 隠れていれば`null`
         */
        const show = (value) => {
            palette.render(createState({ notice: value }));
            return notice.hidden ? null : notice.textContent;
        };
        assert.equal(show({ kind: 'imported', importedCount: 5, replacedCount: 2 }), '5件を読み込みました（うち差し替え 2件）');
        assert.equal(show({ kind: 'imported', importedCount: 3, replacedCount: 0 }), '3件を読み込みました');
        assert.equal(show({ kind: 'deleteFailed' }), '音を削除できませんでした。');
        assert.match(show({ kind: 'projectSoundsDeleteFailed' }), /中の音を削除できませんでした/);
        assert.equal(show({ kind: 'savedDataEraseFailed' }), '保存データを消去できませんでした。');
        assert.equal(show({ kind: 'toString' }), null);
        assert.equal(show(null), null);
    });

    it('プロジェクトの一覧は、切り替えられない間ほかを押せず、選ぶと通知する', () => {
        const { palette, elements, calls } = createFixture();
        const name = elements['#sound-project-name'];
        const menu = elements['#sound-project-menu'];
        palette.render(createState({ canSwitchProject: false }));
        name.listeners.click();
        assert.deepEqual(menu.children.map((item) => item.disabled), [false, true]);
        palette.render(createState());
        assert.deepEqual(menu.children.map((item) => item.disabled), [false, false]);
        menu.listeners.click({ target: menu.children[1] });
        assert.deepEqual(calls, [['switch', 'p2']]);
        assert.equal(menu.hidden, true);
    });

    it('削除の確認は名前を入れた文で、結果を返す', () => {
        const { palette } = createFixture();
        assert.equal(palette.confirmDelete('shot.wav'), true);
        assert.equal(confirmMessages.at(-1), '音「shot.wav」を一覧から削除しますか？元のファイルは消えません。この操作は取り消せません。');
    });
});
