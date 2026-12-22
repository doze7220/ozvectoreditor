/**
 * 責務: ColorRulesの公開する口（色の読み書き・16進と不透明度の欄の受理・換算・状態の更新・表示内容）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    normalizeHexColor,
    toTransparentHexColor,
    pickerStateFromColor,
    colorFromPickerState,
    updateStateFromSquare,
    updateStateFromHue,
    updateStateFromAlpha,
    updateStateFromHexInput,
    updateStateFromOpacityInput,
    buildColorPickerView,
    buildHueGradientColors
} from '../../../js/vector/edit/ColorRules.js';

const BASE = { h: 120, s: 0.5, v: 0.5, a: 255 };

describe('ColorRules 色の文字列の読みと書き', () => {
    it('3・4・6・8桁を受け、大文字小文字を問わない', () => {
        assert.equal(normalizeHexColor('#ff00aa'), '#ff00aa');
        assert.equal(normalizeHexColor('#F0A'), '#ff00aa');
        assert.equal(normalizeHexColor('#FF00AA'), '#ff00aa');
        assert.equal(normalizeHexColor('#FF00AA80'), '#ff00aa80');
        assert.equal(normalizeHexColor('#f0a8'), '#ff00aa88');
    });
    it('アルファ255は6桁にする', () => {
        assert.equal(normalizeHexColor('#FF00AAFF'), '#ff00aa');
        assert.equal(normalizeHexColor('#F0AF'), '#ff00aa');
    });
    it('0詰めする', () => {
        assert.equal(normalizeHexColor('#01020304'), '#01020304');
        assert.equal(normalizeHexColor('#010203'), '#010203');
    });
    it('正しくない値は null', () => {
        for (const bad of ['ff00aa', ' #ff00aa', '#ff00aa ', '#12345', '#1234567', '#gggggg', 'red', 'rgb(1,2,3)', '', null, undefined, 123]) {
            assert.equal(normalizeHexColor(bad), null, String(bad));
            assert.equal(pickerStateFromColor(bad), null, String(bad));
        }
    });
});

describe('ColorRules toTransparentHexColor', () => {
    it('同じRGBでアルファ0の小文字8桁にする', () => {
        assert.equal(toTransparentHexColor('#ff0000'), '#ff000000');
        assert.equal(toTransparentHexColor('#FF000080'), '#ff000000');
        assert.equal(toTransparentHexColor('#f00'), '#ff000000');
        assert.equal(toTransparentHexColor('#f008'), '#ff000000');
    });
    it('normalizeHexColorで読み直すと同じ値になる', () => {
        for (const c of ['#ff0000', '#FF000080', '#f00', '#01020304']) {
            const t = toTransparentHexColor(c);
            assert.equal(normalizeHexColor(t), t);
        }
    });
    it('読めなければ null', () => {
        for (const bad of ['red', 'ff0000', ' #ff0000', '#12345', '', null, undefined, 123]) {
            assert.equal(toTransparentHexColor(bad), null, String(bad));
        }
    });
});

describe('ColorRules 16進の欄の受理', () => {
    it('#の有無・大文字小文字・前後の空白を問わず3・6・8桁を受ける', () => {
        for (const text of ['#00ff00', '00ff00', ' #00FF00 ', '0F0', '#0f0']) {
            assert.equal(colorFromPickerState(updateStateFromHexInput(BASE, text)), '#00ff00', text);
        }
    });
    it('3・6桁はアルファを元のまま、8桁はアルファも変える', () => {
        const half = { ...BASE, a: 100 };
        assert.equal(updateStateFromHexInput(half, '#00ff00').a, 100);
        assert.equal(updateStateFromHexInput(half, '0f0').a, 100);
        const next = updateStateFromHexInput(half, '#00ff0080');
        assert.equal(next.a, 128);
        assert.equal(colorFromPickerState(next), '#00ff0080');
        assert.equal(buildColorPickerView(next, '#000000').hexText, '#00ff00');
    });
    it('4桁・5桁・不正な文字・空・nullは null', () => {
        for (const bad of ['#0f08', '0f08', '#12345', 'zzzzzz', '', '   ', '#', '##00ff00', null, undefined, 12]) {
            assert.equal(updateStateFromHexInput(BASE, bad), null, String(bad));
        }
    });
    it('灰色では色相を、黒では色相と彩度を保つ', () => {
        const state = { h: 200, s: 0.7, v: 0.4, a: 255 };
        const gray = updateStateFromHexInput(state, '808080');
        assert.equal(gray.h, 200);
        assert.equal(gray.s, 0);
        const black = updateStateFromHexInput(state, '000000');
        assert.equal(black.h, 200);
        assert.equal(black.s, 0.7);
        assert.equal(black.v, 0);
    });
});

describe('ColorRules 不透明度の欄の受理と換算', () => {
    it('受理する値と受理しない値', () => {
        for (const ok of ['0', '100', ' 7 ', '50.0']) {
            assert.notEqual(updateStateFromOpacityInput(BASE, ok), null, ok);
        }
        for (const bad of ['', '-1', '101', '1.5', 'abc', null, undefined, 5]) {
            assert.equal(updateStateFromOpacityInput(BASE, bad), null, String(bad));
        }
        assert.equal(updateStateFromOpacityInput(BASE, ' 7 ').a, 18);
        assert.equal(updateStateFromOpacityInput(BASE, '50.0').a, 128);
    });
    it('%→アルファ', () => {
        assert.equal(updateStateFromOpacityInput(BASE, '0').a, 0);
        assert.equal(updateStateFromOpacityInput(BASE, '100').a, 255);
        assert.equal(updateStateFromOpacityInput(BASE, '50').a, 128);
        assert.equal(updateStateFromOpacityInput(BASE, '1').a, 3);
    });
    it('アルファ→%', () => {
        const text = (a) => buildColorPickerView({ ...BASE, a }, '#000000').opacityText;
        assert.equal(text(255), '100');
        assert.equal(text(0), '0');
        assert.equal(text(128), '50');
        assert.equal(text(254), '99');
        assert.equal(text(253), '99');
        assert.equal(text(1), '1');
        assert.equal(text(2), '1');
    });
    it('0〜100の整数の%は往復で元に戻る', () => {
        for (let p = 0; p <= 100; p++) {
            const next = updateStateFromOpacityInput(BASE, String(p));
            assert.equal(buildColorPickerView(next, '#000000').opacityText, String(p), String(p));
        }
    });
    it('100%で6桁・99%で8桁、8桁のfeは99%表示のまま8桁', () => {
        assert.match(colorFromPickerState(updateStateFromOpacityInput(BASE, '100')), /^#[0-9a-f]{6}$/);
        assert.match(colorFromPickerState(updateStateFromOpacityInput(BASE, '99')), /^#[0-9a-f]{8}$/);
        const state = pickerStateFromColor('#ff0000fe');
        assert.equal(buildColorPickerView(state, '#ff0000fe').opacityText, '99');
        assert.equal(colorFromPickerState(state), '#ff0000fe');
    });
});

describe('ColorRules 色相・彩度・明度との往復', () => {
    it('原色・白・黒・灰色の状態', () => {
        assert.deepEqual(pickerStateFromColor('#00ff00'), { h: 120, s: 1, v: 1, a: 255 });
        assert.deepEqual(pickerStateFromColor('#ff0000'), { h: 0, s: 1, v: 1, a: 255 });
        assert.deepEqual(pickerStateFromColor('#0000ff'), { h: 240, s: 1, v: 1, a: 255 });
        assert.deepEqual(pickerStateFromColor('#ffffff'), { h: 0, s: 0, v: 1, a: 255 });
        assert.deepEqual(pickerStateFromColor('#000000'), { h: 0, s: 0, v: 0, a: 255 });
        const gray = pickerStateFromColor('#808080');
        assert.equal(gray.s, 0);
        assert.equal(gray.h, 0);
    });
    it('状態から色、h=360はh=0と同じ色', () => {
        assert.equal(colorFromPickerState({ h: 120, s: 1, v: 1, a: 255 }), '#00ff00');
        assert.equal(colorFromPickerState({ h: 360, s: 1, v: 1, a: 255 }), colorFromPickerState({ h: 0, s: 1, v: 1, a: 255 }));
    });
    it('色→状態→色が元に戻る（不透明は6桁・半透明は8桁）', () => {
        const steps = [];
        for (let i = 0; i <= 255; i += 17) steps.push(i);
        const hex = (n) => n.toString(16).padStart(2, '0');
        for (const r of steps) {
            for (const g of steps) {
                for (const b of steps) {
                    const color = `#${hex(r)}${hex(g)}${hex(b)}`;
                    assert.equal(colorFromPickerState(pickerStateFromColor(color)), color);
                }
            }
        }
        assert.equal(colorFromPickerState(pickerStateFromColor('#12345680')), '#12345680');
        assert.equal(colorFromPickerState(pickerStateFromColor('#123456fe')), '#123456fe');
    });
});

describe('ColorRules 四角・帯の更新', () => {
    it('範囲外は端で止まる', () => {
        const sq = updateStateFromSquare(BASE, -0.5, 1.5);
        assert.equal(sq.s, 0);
        assert.equal(sq.v, 0);
        const sq2 = updateStateFromSquare(BASE, 1.5, -0.5);
        assert.equal(sq2.s, 1);
        assert.equal(sq2.v, 1);
        assert.equal(updateStateFromHue(BASE, -0.5).h, 360);
        assert.equal(updateStateFromHue(BASE, 1.5).h, 0);
        assert.equal(updateStateFromAlpha(BASE, -0.5).a, 255);
        assert.equal(updateStateFromAlpha(BASE, 1.5).a, 0);
        assert.equal(updateStateFromAlpha(BASE, 0.5).a, 128);
    });
    it('有限でない値はその軸を変えない', () => {
        const sq = updateStateFromSquare(BASE, NaN, 0.25);
        assert.equal(sq.s, BASE.s);
        assert.equal(sq.v, 0.75);
        assert.deepEqual(updateStateFromSquare(BASE, 0.2, Infinity), { ...BASE, s: 0.2 });
        assert.deepEqual(updateStateFromHue(BASE, NaN), BASE);
        assert.deepEqual(updateStateFromAlpha(BASE, undefined), BASE);
    });
    it('彩度・明度を0にしても色相は変わらない', () => {
        assert.equal(updateStateFromSquare(BASE, 0, 0.5).h, 120);
        assert.equal(updateStateFromSquare(BASE, 0.5, 1).h, 120);
    });
    it('引数を書き換えない', () => {
        const state = { ...BASE };
        updateStateFromSquare(state, 0, 0);
        updateStateFromHue(state, 0);
        updateStateFromAlpha(state, 0);
        assert.deepEqual(state, BASE);
    });
});

describe('ColorRules buildColorPickerView', () => {
    it('各項目の値', () => {
        const view = buildColorPickerView(pickerStateFromColor('#ff000080'), '#123456');
        assert.equal(view.hexText, '#ff0000');
        assert.equal(view.opacityText, '50');
        assert.equal(view.alphaStartColor, '#ff0000');
        assert.equal(view.alphaEndColor, '#ff000000');
        assert.equal(view.hueColor, '#ff0000');
        assert.equal(view.color, '#ff000080');
        assert.equal(view.originalColor, '#123456');
        assert.equal(view.squareX, 1);
        assert.equal(view.squareY, 0);
        assert.equal(view.hueY, 1);
        assert.equal(view.alphaY, 1 - 128 / 255);
    });
    it('色相の純色を hueColor に出す', () => {
        assert.equal(buildColorPickerView({ h: 120, s: 0.2, v: 0.3, a: 255 }, '#000000').hueColor, '#00ff00');
    });
});

describe('ColorRules buildHueGradientColors', () => {
    it('7色の並びで、呼ぶたびに別の配列', () => {
        const colors = buildHueGradientColors();
        assert.deepEqual(colors, ['#ff0000', '#ff00ff', '#0000ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000']);
        assert.notEqual(buildHueGradientColors(), colors);
    });
});
