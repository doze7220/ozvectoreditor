/**
 * 責務：SoundDetailViewを偽の要素で配線し、ファイル名・種類・覚え書きと、音が無いときの案内の出し入れを検証する。
 * 要素は注入するため、globalThisへは何も置かない。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundDetailView } from '../../../js/sound/palette/SoundDetailView.js';

/** 偽のルート要素が解決するセレクタ。 */
const SELECTORS = ['#sound-detail-empty', '#sound-detail-body', '#sound-detail-name', '#sound-detail-kind', '#sound-detail-memo'];

/**
 * 表示1つと偽の要素を作る。
 * @returns {{view: SoundDetailView, elements: Object<string, {hidden: boolean, textContent: string}>}}
 */
function createFixture() {
    const elements = Object.fromEntries(SELECTORS.map((selector) => [selector, { hidden: true, textContent: '' }]));
    const view = new SoundDetailView({ querySelector: (selector) => elements[selector] ?? null });
    return { view, elements };
}

describe('SoundDetailView', () => {
    it('音が無いときだけ案内を出し、読み込み中は出さない', () => {
        const { view, elements } = createFixture();
        view.render({ loading: true, sounds: [], selectedSound: null }, null);
        assert.equal(elements['#sound-detail-empty'].hidden, true);
        view.render({ loading: false, sounds: [], selectedSound: null }, null);
        assert.equal(elements['#sound-detail-empty'].hidden, false);
        assert.equal(elements['#sound-detail-body'].hidden, true);
        view.render({ loading: false, sounds: [{}], selectedSound: null }, null);
        assert.equal(elements['#sound-detail-empty'].hidden, true);
    });

    it('ファイル名・種類・覚え書きをtextContentで出し、覚え書きが無ければ欄を隠す', () => {
        const { view, elements } = createFixture();
        view.render({ loading: false, sounds: [{}], selectedSound: { name: '<i>.chip.json', kind: 'chip' } }, '一行目\n<b>二行目</b>');
        assert.equal(elements['#sound-detail-body'].hidden, false);
        assert.equal(elements['#sound-detail-name'].textContent, '<i>.chip.json');
        assert.equal(elements['#sound-detail-kind'].textContent, 'CHIP');
        assert.equal(elements['#sound-detail-memo'].textContent, '一行目\n<b>二行目</b>');
        assert.equal(elements['#sound-detail-memo'].hidden, false);
        view.render({ loading: false, sounds: [{}], selectedSound: { name: 'x', kind: 'constructor' } }, null);
        assert.equal(elements['#sound-detail-kind'].textContent, '?');
        assert.equal(elements['#sound-detail-memo'].hidden, true);
    });

    it('要素が欠けていれば警告して何もしない', () => {
        const original = console.warn;
        let warned = 0;
        console.warn = () => { warned += 1; };
        try {
            new SoundDetailView(null).render({ loading: false, sounds: [], selectedSound: null }, null);
        } finally {
            console.warn = original;
        }
        assert.equal(warned, 1);
    });
});
