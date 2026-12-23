/**
 * 責務：SoundVolumeFieldを偽の要素で配線し、スライダー・数字の欄の通知、書き戻し、フォーカスを外す条件を検証する。
 * 要素は注入するため、globalThisへは何も置かない。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundVolumeField } from '../../../js/sound/palette/SoundVolumeField.js';

/**
 * 偽の入力欄を作る。`blur()`の回数を数え、`blur`のリスナーも呼ぶ。
 * @returns {Object}
 */
function createInput() {
    const listeners = new Map();
    return {
        value: '',
        blurs: 0,
        /**
         * 種類ごとのリスナーを登録する（同じ種類は後の1つだけ残る）。
         * @param {string} type
         * @param {Function} listener
         * @returns {void}
         */
        addEventListener(type, listener) { listeners.set(type, listener); },
        /**
         * 登録済みのリスナーを呼ぶ。未登録なら何もしない。
         * @param {string} type
         * @param {Object} [event]
         * @returns {void}
         */
        fire(type, event = {}) { listeners.get(type)?.(event); },
        /**
         * 呼び出し回数を数え、`blur`のリスナーを呼ぶ。
         * @returns {void}
         */
        blur() { this.blurs += 1; this.fire('blur'); }
    };
}

/**
 * 欄1つと偽の要素を作る。`onInput`は受けた文字列を記録する。
 * @returns {{field: SoundVolumeField, slider: Object, number: Object, inputs: string[]}}
 */
function createFixture() {
    const slider = createInput();
    const number = createInput();
    const elements = { '#sound-volume-slider': slider, '#sound-volume-number': number };
    const inputs = [];
    const field = new SoundVolumeField(
        { querySelector: (selector) => elements[selector] ?? null },
        { onInput: (text) => inputs.push(text) }
    );
    return { field, slider, number, inputs };
}

describe('SoundVolumeField', () => {
    it('onInputが関数でなければErrorを投げる', () => {
        assert.throws(() => new SoundVolumeField(null, {}), /onInput/);
    });

    it('要素が欠けていれば配線せず、renderは何もしない', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const field = new SoundVolumeField({ querySelector: () => null }, { onInput: () => {} });
        assert.doesNotThrow(() => field.render(50));
        assert.equal(warn.mock.callCount(), 1);
    });

    it('renderはスライダーと数字の欄に値を書く', () => {
        const { field, slider, number } = createFixture();
        field.render(40);
        assert.equal(slider.value, '40');
        assert.equal(number.value, '40');
    });

    it('スライダーのinputと数字の欄のchangeで、欄の文字列をonInputへ渡す', () => {
        const { slider, number, inputs } = createFixture();
        slider.value = '30';
        slider.fire('input');
        number.value = '70';
        number.fire('change');
        assert.deepEqual(inputs, ['30', '70']);
    });

    it('数字の欄がフォーカス中はrenderが数字を書かず、blurで最後の値を書き戻す', () => {
        const { field, slider, number } = createFixture();
        field.render(100);
        number.fire('focus');
        number.value = '5';
        field.render(60);
        assert.equal(slider.value, '60');
        assert.equal(number.value, '5');
        number.fire('blur');
        assert.equal(number.value, '60');
        field.render(20);
        assert.equal(number.value, '20');
    });

    it('changeの後は、値が変わらずrenderが来なくても最後の値を書き戻す', () => {
        const { field, number } = createFixture();
        field.render(100);
        number.fire('focus');
        number.value = '150';
        number.fire('change');
        assert.equal(number.value, '100');
    });

    it('スライダーは、pointerup・pointercancelでblurする', () => {
        for (const type of ['pointerup', 'pointercancel']) {
            const { slider } = createFixture();
            slider.fire('pointerdown');
            slider.fire(type);
            assert.equal(slider.blurs, 1);
        }
    });

    it('スライダーは、ポインタで操作中のchangeでblurし、キーボードのchangeではblurしない', () => {
        const { slider } = createFixture();
        slider.fire('change');
        assert.equal(slider.blurs, 0);
        slider.fire('pointerdown');
        slider.fire('change');
        assert.equal(slider.blurs, 1);
        slider.fire('change');
        assert.equal(slider.blurs, 1);
    });

    it('数字の欄はEnterでblurし、ほかのキーではblurしない', () => {
        const { number } = createFixture();
        number.fire('keydown', { key: 'ArrowUp' });
        assert.equal(number.blurs, 0);
        number.fire('keydown', { key: 'Enter' });
        assert.equal(number.blurs, 1);
    });
});
