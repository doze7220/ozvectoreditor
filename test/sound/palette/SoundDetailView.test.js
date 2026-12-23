/**
 * 責務：SoundDetailViewを偽の要素で配線し、ボタン・状況・ファイル名・種類・誤り・覚え書きと、音が無いときの案内の出し入れを検証する。
 * 要素は注入するため、globalThisへは何も置かない。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundDetailView } from '../../../js/sound/palette/SoundDetailView.js';

/** 偽のルート要素が解決するセレクタ。 */
const SELECTORS = [
    '#sound-detail-empty', '#sound-detail-body', '#sound-detail-name', '#sound-detail-kind', '#sound-detail-memo',
    '#sound-detail-error', '#sound-play-status', '.sound-detail-scroll',
    '#sound-play-once', '#sound-play-loop', '#sound-play-seam', '#sound-play-stop'
];

/**
 * 偽の要素を作る。`textContent`への書き込みの回数、クリックのリスナー、クラスを記録する。
 * @param {string[]} log 呼ばれた順の記録
 * @returns {Object}
 */
function createElement(log) {
    let text = '';
    const classes = new Set();
    const listeners = [];
    return {
        hidden: true,
        disabled: false,
        scrollTop: 0,
        writes: 0,
        get textContent() { return text; },
        set textContent(value) { text = value; this.writes += 1; },
        classList: {
            toggle: (name, force) => (force ? classes.add(name) : classes.delete(name)),
            contains: (name) => classes.has(name)
        },
        addEventListener: (type, listener) => { if (type === 'click') listeners.push(listener); },
        click: () => listeners.forEach((listener) => listener()),
        blur: () => log.push('blur')
    };
}

/**
 * 表示1つと偽の要素を作る。
 * @returns {{view: SoundDetailView, elements: Object<string, Object>, log: string[]}}
 */
function createFixture() {
    const log = [];
    const elements = Object.fromEntries(SELECTORS.map((selector) => [selector, createElement(log)]));
    const view = new SoundDetailView({ querySelector: (selector) => elements[selector] ?? null }, {
        onPlayOnce: () => log.push('once'),
        onToggleLoop: () => log.push('loop'),
        onPlaySeam: () => log.push('seam'),
        onStop: () => log.push('stop')
    });
    return { view, elements, log };
}

/**
 * 中央の表示の値を作る。
 * @param {Object} [overrides] 差し替える値
 * @returns {Object}
 */
function createPlayView(overrides = {}) {
    return {
        buttons: { once: false, loop: false, seam: false },
        isLoopPressed: false,
        displayKind: null,
        errorReason: null,
        status: null,
        ...overrides
    };
}

/**
 * 音を1つ選んでいる状態を作る。
 * @param {string} id 音の識別子
 * @param {string} [name] ファイル名
 * @returns {Object}
 */
function selected(id, name = 'x') {
    return { loading: false, sounds: [{}], selectedSound: { id, name } };
}

describe('SoundDetailView', () => {
    it('音が無いときだけ案内を出し、読み込み中は出さない', () => {
        const { view, elements } = createFixture();
        const barSelectors = ['#sound-play-once', '#sound-play-loop', '#sound-play-seam', '#sound-play-stop', '#sound-play-status'];
        for (const selector of barSelectors) {
            elements[selector].hidden = false;
        }
        view.render({ loading: true, sounds: [], selectedSound: null }, null, createPlayView());
        assert.equal(elements['#sound-detail-empty'].hidden, true);
        view.render({ loading: false, sounds: [], selectedSound: null }, null, createPlayView());
        assert.equal(elements['#sound-detail-empty'].hidden, false);
        assert.equal(elements['#sound-detail-body'].hidden, true);
        // 音が無いときもボタンの帯は隠さない
        assert.deepEqual(barSelectors.map((selector) => elements[selector].hidden), barSelectors.map(() => false));
        view.render({ loading: false, sounds: [{}], selectedSound: null }, null, createPlayView());
        assert.equal(elements['#sound-detail-empty'].hidden, true);
    });

    it('ファイル名・種類・覚え書きをtextContentで出し、覚え書きが無ければ欄を隠す', () => {
        const { view, elements } = createFixture();
        view.render(selected('a', '<i>.chip.json'), '一行目\n<b>二行目</b>', createPlayView({ displayKind: 'chip' }));
        assert.equal(elements['#sound-detail-body'].hidden, false);
        assert.equal(elements['#sound-detail-name'].textContent, '<i>.chip.json');
        assert.equal(elements['#sound-detail-kind'].textContent, 'CHIP');
        assert.equal(elements['#sound-detail-memo'].textContent, '一行目\n<b>二行目</b>');
        assert.equal(elements['#sound-detail-memo'].hidden, false);
        view.render(selected('b'), null, createPlayView({ displayKind: 'constructor' }));
        assert.equal(elements['#sound-detail-kind'].textContent, '?');
        assert.equal(elements['#sound-detail-memo'].hidden, true);
    });

    it('種類の札の文字は表示の種類で決め、誤りの理由は無ければ欄を隠す', () => {
        const { view, elements } = createFixture();
        view.render(selected('a'), null, createPlayView({ displayKind: 'se' }));
        assert.equal(elements['#sound-detail-kind'].textContent, '効果音');
        assert.equal(elements['#sound-detail-error'].hidden, true);
        view.render(selected('a'), null, createPlayView({ displayKind: 'song' }));
        assert.equal(elements['#sound-detail-kind'].textContent, '曲');
        view.render(selected('a'), null, createPlayView({ displayKind: 'chip', errorReason: '<b>理由</b>' }));
        assert.equal(elements['#sound-detail-error'].textContent, '<b>理由</b>');
        assert.equal(elements['#sound-detail-error'].hidden, false);
        view.render({ loading: false, sounds: [{}], selectedSound: null }, null, createPlayView());
        assert.equal(elements['#sound-detail-error'].hidden, true);
    });

    it('ボタンの押せる・押し込みと、状況の1行を当てる', () => {
        const { view, elements } = createFixture();
        const loop = elements['#sound-play-loop'];
        view.render(selected('a'), null, createPlayView({
            buttons: { once: true, loop: true, seam: false }, isLoopPressed: true, status: 'loading'
        }));
        assert.equal(elements['#sound-play-once'].disabled, false);
        assert.equal(loop.disabled, false);
        assert.equal(elements['#sound-play-seam'].disabled, true);
        assert.equal(elements['#sound-play-stop'].disabled, false);
        assert.equal(loop.classList.contains('active'), true);
        assert.equal(elements['#sound-play-status'].textContent, '読み込み中…');
        view.render(selected('a'), null, createPlayView({ status: 'unreadable' }));
        assert.equal(loop.disabled, true);
        assert.equal(loop.classList.contains('active'), false);
        assert.equal(elements['#sound-play-status'].textContent, '音の中身を読み出せませんでした');
        view.render(selected('a'), null, createPlayView());
        assert.equal(elements['#sound-play-status'].textContent, '');
    });

    it('ボタンはblurしてから、それぞれの操作を呼ぶ', () => {
        const { elements, log } = createFixture();
        for (const name of ['once', 'loop', 'seam', 'stop']) {
            elements[`#sound-play-${name}`].click();
        }
        assert.deepEqual(log, ['blur', 'once', 'blur', 'loop', 'blur', 'seam', 'blur', 'stop']);
    });

    it('同じ値の描き直しでは文字を書かず、スクロールは選んだ音が変わったときだけ戻す', () => {
        const { view, elements } = createFixture();
        const scroll = elements['.sound-detail-scroll'];
        const playView = createPlayView({ displayKind: 'chip', errorReason: '理由' });
        view.render(selected('a'), '覚え書き', playView);
        const writes = SELECTORS.map((selector) => elements[selector].writes);
        scroll.scrollTop = 50;
        view.render(selected('a'), '覚え書き', playView);
        assert.deepEqual(SELECTORS.map((selector) => elements[selector].writes), writes);
        assert.equal(scroll.scrollTop, 50);
        view.render(selected('b'), null, playView);
        assert.equal(scroll.scrollTop, 0);
    });

    it('要素が欠けていれば警告して何もしない', () => {
        const original = console.warn;
        let warned = 0;
        console.warn = () => { warned += 1; };
        try {
            new SoundDetailView(null).render({ loading: false, sounds: [], selectedSound: null }, null, createPlayView());
        } finally {
            console.warn = original;
        }
        assert.equal(warned, 1);
    });
});
