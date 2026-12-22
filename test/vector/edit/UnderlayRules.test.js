/**
 * 責務: UnderlayRules（下絵の位置・倍率・不透明度の値の決まり）の振る舞いを検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { POSITION_AXIS } from '../../../js/vector/edit/PositionInputRules.js';
import {
    UNDERLAY_DEFAULTS,
    UNDERLAY_SCALE_RANGE,
    computeCenteredPlacement,
    isValidPlacement,
    isValidOpacity,
    resolvePositionInput,
    resolveScaleInput,
    resolveUnderlayDragPlacement,
    parseOpacityText,
    readUnderlayRecord,
    toUnderlayRecord,
    buildUnderlayFieldView,
    buildUnderlayDrawSource,
} from '../../../js/vector/edit/UnderlayRules.js';

/**
 * 偽の画像のBlobを作る。
 * @returns {{type: string}} 偽のBlob
 */
function fakeBlob() {
    return { type: 'image/png' };
}

/**
 * 下絵の状態を作る。
 * @param {object} [overrides] - 上書きする項目
 * @returns {object} 下絵の状態
 */
function makeUnderlay(overrides = {}) {
    return {
        blob: fakeBlob(), image: { id: 'img' }, imageWidth: 200, imageHeight: 100,
        x: 10, y: 20, scale: 100, opacity: 50, ...overrides,
    };
}

test('定数は初めの値と範囲を持ち凍結されている', () => {
    assert.deepEqual({ ...UNDERLAY_DEFAULTS }, { scale: 100, opacity: 50 });
    assert.deepEqual({ ...UNDERLAY_SCALE_RANGE }, { min: 1, max: 10000 });
    assert.ok(Object.isFrozen(UNDERLAY_DEFAULTS));
    assert.ok(Object.isFrozen(UNDERLAY_SCALE_RANGE));
});

test('computeCenteredPlacementは中心から左上を整数へ丸めて求める', () => {
    assert.deepEqual(computeCenteredPlacement({ x: 0, y: 0 }, 200, 100), { x: -100, y: -50, scale: 100 });
    assert.deepEqual(computeCenteredPlacement({ x: 10.3, y: 5 }, 101, 50), { x: -40, y: -20, scale: 100 });
});

test('computeCenteredPlacementは不正な引数でnull', () => {
    assert.equal(computeCenteredPlacement(null, 10, 10), null);
    assert.equal(computeCenteredPlacement({ x: NaN, y: 0 }, 10, 10), null);
    assert.equal(computeCenteredPlacement({ x: 0, y: Infinity }, 10, 10), null);
    assert.equal(computeCenteredPlacement({ x: 0, y: 0 }, 0, 10), null);
    assert.equal(computeCenteredPlacement({ x: 0, y: 0 }, 10, -1), null);
    assert.equal(computeCenteredPlacement({ x: 0, y: 0 }, NaN, 10), null);
});

test('isValidPlacementは範囲の境目を判定する', () => {
    assert.equal(isValidPlacement({ x: 0, y: 0, scale: 1 }), true);
    assert.equal(isValidPlacement({ x: 0, y: 0, scale: 10000 }), true);
    assert.equal(isValidPlacement({ x: 0, y: 0, scale: 0.5 }), false);
    assert.equal(isValidPlacement({ x: 0, y: 0, scale: 10001 }), false);
    assert.equal(isValidPlacement({ x: NaN, y: 0, scale: 100 }), false);
    assert.equal(isValidPlacement({ x: 0, y: 0 }), false);
    assert.equal(isValidPlacement(null), false);
    assert.equal(isValidPlacement('a'), false);
});

test('isValidOpacityは0〜100の整数だけ受理する', () => {
    assert.equal(isValidOpacity(0), true);
    assert.equal(isValidOpacity(100), true);
    assert.equal(isValidOpacity(50.5), false);
    assert.equal(isValidOpacity(-1), false);
    assert.equal(isValidOpacity(101), false);
    assert.equal(isValidOpacity('50'), false);
});

test('resolvePositionInputはX・Yの片方だけ変える', () => {
    const placement = { x: 10, y: 20, scale: 50 };
    assert.deepEqual(resolvePositionInput(POSITION_AXIS.X, '12.5', placement), { x: 12.5, y: 20, scale: 50 });
    assert.deepEqual(resolvePositionInput(POSITION_AXIS.Y, '-3', placement), { x: 10, y: -3, scale: 50 });
});

test('resolvePositionInputは受け付けない入力・同じ値・無効な位置でnull', () => {
    const placement = { x: 10, y: 20, scale: 50 };
    assert.equal(resolvePositionInput(POSITION_AXIS.X, '', placement), null);
    assert.equal(resolvePositionInput(POSITION_AXIS.X, 'abc', placement), null);
    assert.equal(resolvePositionInput(POSITION_AXIS.X, 'Infinity', placement), null);
    assert.equal(resolvePositionInput(POSITION_AXIS.X, '10', placement), null);
    assert.equal(resolvePositionInput(POSITION_AXIS.X, '5', null), null);
    assert.equal(resolvePositionInput(POSITION_AXIS.X, '5', { x: 1, y: 1, scale: 0 }), null);
});

test('resolveScaleInputは範囲へ収め、左上を動かさない', () => {
    const placement = { x: 10, y: 20, scale: 100 };
    assert.deepEqual(resolveScaleInput('37.5', placement), { x: 10, y: 20, scale: 37.5 });
    assert.deepEqual(resolveScaleInput('0.5', placement), { x: 10, y: 20, scale: 1 });
    assert.deepEqual(resolveScaleInput('20000', placement), { x: 10, y: 20, scale: 10000 });
    assert.deepEqual(resolveScaleInput('1', placement), { x: 10, y: 20, scale: 1 });
    assert.deepEqual(resolveScaleInput('10000', placement), { x: 10, y: 20, scale: 10000 });
});

test('resolveScaleInputは受け付けない入力・同じ値・無効な位置でnull', () => {
    const placement = { x: 10, y: 20, scale: 100 };
    assert.equal(resolveScaleInput('', placement), null);
    assert.equal(resolveScaleInput('  ', placement), null);
    assert.equal(resolveScaleInput('abc', placement), null);
    assert.equal(resolveScaleInput('Infinity', placement), null);
    assert.equal(resolveScaleInput('100', placement), null);
    assert.equal(resolveScaleInput(100, placement), null);
    assert.equal(resolveScaleInput('50', null), null);
    assert.equal(resolveScaleInput('0.5', { x: 0, y: 0, scale: 1 }), null);
});

test('parseOpacityTextは四捨五入して0〜100へ収める', () => {
    assert.equal(parseOpacityText('50.4'), 50);
    assert.equal(parseOpacityText('-3'), 0);
    assert.equal(parseOpacityText('101'), 100);
    assert.equal(parseOpacityText(''), null);
    assert.equal(parseOpacityText('abc'), null);
});

test('readUnderlayRecordは正しい記録を新しいオブジェクトで返す', () => {
    const blob = fakeBlob();
    const record = { canvasId: 'c1', blob, x: 1, y: 2, scale: 150, opacity: 30, extra: 'x' };
    const result = readUnderlayRecord(record, 'c1');
    assert.deepEqual(result, { blob, x: 1, y: 2, scale: 150, opacity: 30 });
    assert.notEqual(result, record);
});

test('readUnderlayRecordは受理できない記録でnull', () => {
    const base = { canvasId: 'c1', blob: fakeBlob(), x: 1, y: 2, scale: 150, opacity: 30 };
    assert.equal(readUnderlayRecord(null, 'c1'), null);
    assert.equal(readUnderlayRecord(undefined, 'c1'), null);
    assert.equal(readUnderlayRecord({ ...base, canvasId: 'c2' }, 'c1'), null);
    assert.equal(readUnderlayRecord({ ...base, blob: null }, 'c1'), null);
    assert.equal(readUnderlayRecord({ ...base, blob: undefined }, 'c1'), null);
    assert.equal(readUnderlayRecord({ ...base, scale: 0 }, 'c1'), null);
    assert.equal(readUnderlayRecord({ ...base, x: NaN }, 'c1'), null);
    assert.equal(readUnderlayRecord({ ...base, opacity: 50.5 }, 'c1'), null);
    assert.equal(readUnderlayRecord({ ...base, opacity: 101 }, 'c1'), null);
});

test('toUnderlayRecordは識別子と値を持つ記録を作る', () => {
    const underlay = makeUnderlay({ x: 3, y: 4, scale: 25, opacity: 70 });
    assert.deepEqual(toUnderlayRecord('c9', underlay), {
        canvasId: 'c9', blob: underlay.blob, x: 3, y: 4, scale: 25, opacity: 70,
    });
});

test('buildUnderlayFieldViewは下絵が無ければ空＋押せない', () => {
    const empty = { x: '', y: '', scale: '', opacity: '', disabled: true };
    assert.deepEqual(buildUnderlayFieldView(null), empty);
    assert.deepEqual(buildUnderlayFieldView(undefined), empty);
});

test('buildUnderlayFieldViewは欄に入れる文字列を作る', () => {
    assert.deepEqual(buildUnderlayFieldView(makeUnderlay({ x: 10.04, y: 20, scale: 37.5, opacity: 50 })),
        { x: '10.0', y: '20.0', scale: '37.5', opacity: '50', disabled: false });
    assert.equal(buildUnderlayFieldView(makeUnderlay({ scale: 100 })).scale, '100');
    assert.equal(buildUnderlayFieldView(makeUnderlay({ scale: 33.333 })).scale, '33.33');
});

test('buildUnderlayDrawSourceは下絵が無ければnull', () => {
    assert.equal(buildUnderlayDrawSource(null), null);
});

test('buildUnderlayDrawSourceは画像の大きさに倍率を掛けた大きさを返す', () => {
    const underlay = makeUnderlay({ imageWidth: 200, imageHeight: 80, scale: 50, x: 5, y: 6, opacity: 40 });
    assert.deepEqual(buildUnderlayDrawSource(underlay),
        { image: underlay.image, x: 5, y: 6, width: 100, height: 40, opacity: 40 });
});

test('resolveUnderlayDragPlacementは移動量を足す', () => {
    assert.deepEqual(
        resolveUnderlayDragPlacement({ x: 10, y: 20, scale: 100 }, { kind: 'move', dx: 5, dy: -3 }),
        { x: 15, y: 17, scale: 100 });
});

test('resolveUnderlayDragPlacementは動かない点から拡大縮小する', () => {
    assert.deepEqual(
        resolveUnderlayDragPlacement({ x: 0, y: 0, scale: 100 }, { kind: 'scale', factor: 2, originX: 0, originY: 0 }),
        { x: 0, y: 0, scale: 200 });
    assert.deepEqual(
        resolveUnderlayDragPlacement({ x: 10, y: 20, scale: 100 }, { kind: 'scale', factor: 0.5, originX: 110, originY: 70 }),
        { x: 60, y: 45, scale: 50 });
});

test('resolveUnderlayDragPlacementは上限で止まり動かない点は動かない', () => {
    const result = resolveUnderlayDragPlacement(
        { x: 10, y: 20, scale: 100 }, { kind: 'scale', factor: 1000, originX: 110, originY: 70 });
    assert.equal(result.scale, 10000);
    assert.equal(result.x, 110 + (10 - 110) * 100);
    assert.equal(result.y, 70 + (20 - 70) * 100);
});

test('resolveUnderlayDragPlacementは下限で止まり反転しない', () => {
    for (const factor of [0, -3, 0.0001]) {
        const result = resolveUnderlayDragPlacement(
            { x: 10, y: 20, scale: 100 }, { kind: 'scale', factor, originX: 110, originY: 70 });
        assert.equal(result.scale, 1);
        assert.equal(result.x, 110 + (10 - 110) * 0.01);
        assert.equal(result.y, 70 + (20 - 70) * 0.01);
    }
});

test('resolveUnderlayDragPlacementは受け付けない入力でnull', () => {
    const move = { kind: 'move', dx: 1, dy: 1 };
    assert.equal(resolveUnderlayDragPlacement({ x: 0, y: 0, scale: 0.5 }, move), null);
    assert.equal(resolveUnderlayDragPlacement({ x: 0, y: 0, scale: 20000 }, move), null);
    assert.equal(resolveUnderlayDragPlacement(null, move), null);
    const start = { x: 0, y: 0, scale: 100 };
    assert.equal(resolveUnderlayDragPlacement(start, null), null);
    assert.equal(resolveUnderlayDragPlacement(start, { kind: 'rotate' }), null);
    assert.equal(resolveUnderlayDragPlacement(start, { kind: 'move', dx: NaN, dy: 0 }), null);
    assert.equal(resolveUnderlayDragPlacement(start, { kind: 'move', dx: 0, dy: Infinity }), null);
    assert.equal(resolveUnderlayDragPlacement(start, { kind: 'scale', factor: NaN, originX: 0, originY: 0 }), null);
    assert.equal(resolveUnderlayDragPlacement(start, { kind: 'scale', factor: 1, originX: Infinity, originY: 0 }), null);
    assert.equal(resolveUnderlayDragPlacement(start, { kind: 'scale', factor: 1, originX: 0, originY: undefined }), null);
});

test('resolveUnderlayDragPlacementは引数を書き換えず新しいオブジェクトを返す', () => {
    const start = Object.freeze({ x: 10, y: 20, scale: 100 });
    const change = Object.freeze({ kind: 'scale', factor: 2, originX: 0, originY: 0 });
    const result = resolveUnderlayDragPlacement(start, change);
    assert.notEqual(result, start);
    assert.deepEqual(start, { x: 10, y: 20, scale: 100 });
    assert.deepEqual(change, { kind: 'scale', factor: 2, originX: 0, originY: 0 });
});
