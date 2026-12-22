/**
 * 責務: CharacterPartFieldRules（パーツの欄の表示・入力の受け付け・パーツ／アンカーのまとまりの出す判定）の振る舞いを検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import {
    PART_FIELD,
    isPartFieldGroupVisible,
    isCharacterAnchorFieldGroupVisible,
    parsePartFieldNumber,
    formatPartFieldNumber,
    buildPartFieldView,
    resolvePartFieldInput,
} from '../../../js/character/core/CharacterPartFieldRules.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';

/**
 * テスト用のパーツを作る。
 * @param {string} id 識別子
 * @param {Object} [overrides] 上書きする値
 * @returns {Object}
 */
function makePart(id, overrides = {}) {
    return {
        id, x: 10, y: 20, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, visible: true, ...overrides,
    };
}

describe('isPartFieldGroupVisible', () => {
    test('選択のツールのときだけ真', () => {
        assert.equal(isPartFieldGroupVisible(OperationMode.SELECT), true);
        assert.equal(isPartFieldGroupVisible(OperationMode.PAN), false);
        assert.equal(isPartFieldGroupVisible(OperationMode.CREATE), false);
    });

    test('アンカーを選んでいるときは偽（第2引数を省けば偽の扱い）', () => {
        assert.equal(isPartFieldGroupVisible(OperationMode.SELECT, true), false);
        assert.equal(isPartFieldGroupVisible(OperationMode.SELECT, false), true);
        assert.equal(isPartFieldGroupVisible(OperationMode.PAN, true), false);
    });
});

describe('isCharacterAnchorFieldGroupVisible', () => {
    test('選択のツールでアンカーを選んでいるときだけ真', () => {
        assert.equal(isCharacterAnchorFieldGroupVisible(OperationMode.SELECT, true), true);
        assert.equal(isCharacterAnchorFieldGroupVisible(OperationMode.SELECT, false), false);
        assert.equal(isCharacterAnchorFieldGroupVisible(OperationMode.PAN, true), false);
        assert.equal(isCharacterAnchorFieldGroupVisible(OperationMode.CREATE, true), false);
    });

    test('パーツのまとまりとはどの組でも同時に真にならず、選択のツールでは必ずどちらか', () => {
        for (const mode of [OperationMode.SELECT, OperationMode.PAN, OperationMode.CREATE]) {
            for (const selected of [true, false]) {
                const part = isPartFieldGroupVisible(mode, selected);
                const anchor = isCharacterAnchorFieldGroupVisible(mode, selected);
                assert.equal(part && anchor, false);
                assert.equal(part || anchor, mode === OperationMode.SELECT);
            }
        }
    });
});

describe('parsePartFieldNumber', () => {
    test('有限の数だけ数にし、空・数でない・有限でないは null', () => {
        assert.equal(parsePartFieldNumber('1.5'), 1.5);
        assert.equal(parsePartFieldNumber(' -2 '), -2);
        for (const text of ['', '  ', 'abc', 'Infinity', 'NaN', null, undefined, 5]) {
            assert.equal(parsePartFieldNumber(text), null);
        }
    });
});

describe('formatPartFieldNumber', () => {
    test('小数第2位まで・末尾の0なし・-0は0', () => {
        assert.equal(formatPartFieldNumber(12), '12');
        assert.equal(formatPartFieldNumber(1.5), '1.5');
        assert.equal(formatPartFieldNumber(1.234), '1.23');
        assert.equal(formatPartFieldNumber(-0), '0');
        assert.equal(formatPartFieldNumber(-0.001), '0');
    });
});

describe('buildPartFieldView', () => {
    test('0枚は全部空・押せない', () => {
        const view = buildPartFieldView([], true);
        assert.equal(view.disabled, true);
        assert.equal(view.flipDisabled, true);
        for (const key of ['x', 'y', 'rotation', 'scaleX', 'scaleY']) {
            assert.deepEqual(view[key], { text: '', mixed: false });
        }
        assert.equal(view.aspectLocked, true);
    });

    test('1枚は今の値を出す（倍率は%）', () => {
        const view = buildPartFieldView([makePart('a', { x: 5, y: -3.456, rotation: 30, scaleX: 2, scaleY: 0.5 })], false);
        assert.equal(view.disabled, false);
        assert.deepEqual(view.x, { text: '5', mixed: false });
        assert.deepEqual(view.y, { text: '-3.46', mixed: false });
        assert.deepEqual(view.rotation, { text: '30', mixed: false });
        assert.deepEqual(view.scaleX, { text: '200', mixed: false });
        assert.deepEqual(view.scaleY, { text: '50', mixed: false });
        assert.equal(view.aspectLocked, false);
        assert.equal(view.flipDisabled, false);
    });

    test('複数で同じ値ならその値、違えば混在', () => {
        const view = buildPartFieldView([makePart('a', { x: 1 }), makePart('b', { x: 2 })], true);
        assert.deepEqual(view.x, { text: '', mixed: true });
        assert.deepEqual(view.y, { text: '20', mixed: false });
    });

    test('隠したパーツだけのとき欄は押せるが反転のボタンは押せない', () => {
        const view = buildPartFieldView([makePart('a', { visible: false })], true);
        assert.equal(view.disabled, false);
        assert.equal(view.flipDisabled, true);
        assert.deepEqual(view.x, { text: '10', mixed: false });
    });

    test('隠したパーツと表示しているパーツがあれば反転のボタンは押せる', () => {
        const view = buildPartFieldView([makePart('a', { visible: false }), makePart('b')], true);
        assert.equal(view.flipDisabled, false);
    });
});

describe('resolvePartFieldInput', () => {
    const parts = [makePart('a'), makePart('b', { x: 30 })];

    test('空・数でない・有限でない・知らない欄は null', () => {
        for (const text of ['', '  ', 'abc', 'Infinity', 'NaN']) {
            assert.equal(resolvePartFieldInput({ field: PART_FIELD.X, text, parts, aspectLocked: false }), null);
        }
        assert.equal(resolvePartFieldInput({ field: 'unknown', text: '1', parts, aspectLocked: false }), null);
        assert.equal(resolvePartFieldInput({ field: PART_FIELD.X, text: '1', parts: [], aspectLocked: false }), null);
    });

    test('Xは全部のパーツへその値を当て、ほかの値は変えない', () => {
        const changes = resolvePartFieldInput({ field: PART_FIELD.X, text: '7', parts, aspectLocked: true });
        assert.deepEqual(changes.map((c) => c.id), ['a', 'b']);
        assert.equal(changes[0].values.x, 7);
        assert.equal(changes[1].values.x, 7);
        assert.equal(changes[1].values.y, 20);
        assert.equal(changes[0].values.scaleX, 1);
    });

    test('-0 は 0 にする', () => {
        const changes = resolvePartFieldInput({ field: PART_FIELD.Y, text: '-0', parts, aspectLocked: false });
        assert.ok(Object.is(changes[0].values.y, 0));
    });

    test('角度は -180 より大きく 180 以下にそろえる', () => {
        const at = (text) => resolvePartFieldInput({ field: PART_FIELD.ROTATION, text, parts, aspectLocked: false })[0].values.rotation;
        assert.equal(at('180'), 180);
        assert.equal(at('-180'), 180);
        assert.equal(at('190'), -170);
        assert.equal(at('540'), 180);
    });

    test('鍵が外れていると倍率は変えた軸だけ。%を比へ直し、端へ収める', () => {
        const x = resolvePartFieldInput({ field: PART_FIELD.SCALE_X, text: '250', parts, aspectLocked: false });
        assert.equal(x[0].values.scaleX, 2.5);
        assert.equal(x[0].values.scaleY, 1);
        const low = resolvePartFieldInput({ field: PART_FIELD.SCALE_X, text: '0', parts, aspectLocked: false });
        assert.equal(low[0].values.scaleX, 0.01);
        const high = resolvePartFieldInput({ field: PART_FIELD.SCALE_Y, text: '999999', parts, aspectLocked: false });
        assert.equal(high[0].values.scaleY, 100);
    });

    test('鍵が掛かっていると、もう片方へ割合を掛ける（パーツごと）', () => {
        const two = [makePart('a', { scaleX: 1, scaleY: 2 }), makePart('b', { scaleX: 2, scaleY: 1 })];
        const changes = resolvePartFieldInput({ field: PART_FIELD.SCALE_X, text: '200', parts: two, aspectLocked: true });
        assert.equal(changes[0].values.scaleX, 2);
        assert.equal(changes[0].values.scaleY, 4);
        assert.equal(changes[1].values.scaleX, 2);
        assert.equal(changes[1].values.scaleY, 1);
    });

    test('鍵が掛かっていて、もう片方が端に着くときは端で止める', () => {
        const one = [makePart('a', { scaleX: 1, scaleY: 50 })];
        const changes = resolvePartFieldInput({ field: PART_FIELD.SCALE_X, text: '1000', parts: one, aspectLocked: true });
        assert.equal(changes[0].values.scaleX, 10);
        assert.equal(changes[0].values.scaleY, 100);
    });

    test('どのパーツも変わらないときは null', () => {
        assert.equal(resolvePartFieldInput({ field: PART_FIELD.X, text: '10', parts: [makePart('a')], aspectLocked: true }), null);
        assert.equal(resolvePartFieldInput({ field: PART_FIELD.SCALE_X, text: '100', parts: [makePart('a')], aspectLocked: true }), null);
    });

    test('1枚だけ違うなら変更の並びは全パーツ分', () => {
        const changes = resolvePartFieldInput({ field: PART_FIELD.X, text: '10', parts: [makePart('a'), makePart('b', { x: 1 })], aspectLocked: true });
        assert.equal(changes.length, 2);
    });
});
