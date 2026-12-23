/**
 * 責務: SoundPlayRules（鳴らす操作の規則）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    LOOP_SEAM_LEAD_MS,
    isSameSoundKey,
    resolveInspectedAction,
    resolveSoundActivation,
    resolveSoundPlayButtons,
    resolveSoundPlayView,
    resolveSoundRowMark
} from '../../../js/sound/edit/SoundPlayRules.js';

const ALL = { once: true, loop: true, seam: true };
const ONCE = { once: true, loop: false, seam: false };
const NONE = { once: false, loop: false, seam: false };

const SE = { status: 'ok', chipKind: 'se' };
const SONG = { status: 'ok', chipKind: 'song' };
const ERROR = { status: 'error', reason: 'bad' };
const UNREADABLE = { status: 'unreadable' };
const OUTDATED = { status: 'outdated' };

/**
 * 偽物の音を作る。
 * @param {string} kind - 音のファイルの種類
 * @param {string} [id='a'] - 識別子
 * @param {number} [revision=1] - 版
 * @returns {Object}
 */
function sound(kind, id = 'a', revision = 1) {
    return { id, revision, kind, name: `${id}.${kind}` };
}

/**
 * 鳴らす側の状態を作る。
 * @param {Object} [overrides={}] - 上書きする値
 * @returns {Object}
 */
function player(overrides = {}) {
    return { loopingSound: null, isLoading: false, unreadableSound: null, ...overrides };
}

/**
 * 一覧の状態を作る。
 * @param {Object|null} selectedSound - 選んでいる音
 * @param {Object} [overrides={}] - 上書きする値
 * @returns {Object}
 */
function state(selectedSound, overrides = {}) {
    return { loading: false, busy: false, selectedSound, ...overrides };
}

/** 種類と調べた結果の組ごとの期待値（処理中でないとき）。 */
const CASES = [
    { label: 'mp3', kind: 'mp3', inspection: null, buttons: ALL, action: 'once' },
    { label: 'wav', kind: 'wav', inspection: null, buttons: ALL, action: 'once' },
    { label: '効果音', kind: 'chip', inspection: SE, buttons: ONCE, action: 'once' },
    { label: '曲', kind: 'chip', inspection: SONG, buttons: ALL, action: 'loop' },
    { label: '調べ中', kind: 'chip', inspection: null, buttons: NONE, action: 'inspect' },
    { label: '誤り', kind: 'chip', inspection: ERROR, buttons: NONE, action: 'none' },
    { label: '取り出せない', kind: 'chip', inspection: UNREADABLE, buttons: NONE, action: 'inspect' },
    { label: 'outdated', kind: 'chip', inspection: OUTDATED, buttons: NONE, action: 'inspect' },
    { label: '知らない chipKind', kind: 'chip', inspection: { status: 'ok', chipKind: 'voice' }, buttons: ONCE, action: 'once' },
    { label: '知らない kind', kind: 'ogg', inspection: null, buttons: ONCE, action: 'once' }
];

test('LOOP_SEAM_LEAD_MS は3秒', () => {
    assert.equal(LOOP_SEAM_LEAD_MS, 3000);
});

test('isSameSoundKey: id と revision が同じときだけ真', () => {
    const key = { id: 'a', revision: 1 };
    assert.equal(isSameSoundKey(key, { id: 'a', revision: 1 }), true);
    assert.equal(isSameSoundKey(key, { id: 'a', revision: 2 }), false);
    assert.equal(isSameSoundKey(key, { id: 'b', revision: 1 }), false);
    assert.equal(isSameSoundKey(key, null), false);
    assert.equal(isSameSoundKey(null, key), false);
    assert.equal(isSameSoundKey(null, null), false);
});

test('resolveSoundPlayButtons: 種類×処理中か', () => {
    for (const { label, kind, inspection, buttons } of CASES) {
        assert.deepEqual(resolveSoundPlayButtons({ sound: sound(kind), inspection, isLocked: false }), buttons, label);
        assert.deepEqual(resolveSoundPlayButtons({ sound: sound(kind), inspection, isLocked: true }), NONE, label);
    }
    assert.deepEqual(resolveSoundPlayButtons({ sound: null, inspection: null, isLocked: false }), NONE);
});

test('resolveSoundActivation: 種類×処理中か×ループ中か', () => {
    for (const { label, kind, inspection, action } of CASES) {
        const target = sound(kind);
        const resolve = (isLooping, isLocked) =>
            resolveSoundActivation({ sound: target, inspection, isLooping, isLocked });
        assert.equal(resolve(false, false), action, label);
        assert.equal(resolve(false, true), 'none', label);
        assert.equal(resolve(true, false), 'stop', label);
        assert.equal(resolve(true, true), 'stop', label);
    }
    assert.equal(resolveSoundActivation({ sound: null, inspection: null, isLooping: false, isLocked: false }), 'none');
});

test('resolveInspectedAction: 鳴らせる結果だけ鳴らし方を返す', () => {
    assert.equal(resolveInspectedAction(SE), 'once');
    assert.equal(resolveInspectedAction(SONG), 'loop');
    assert.equal(resolveInspectedAction(ERROR), null);
    assert.equal(resolveInspectedAction(UNREADABLE), null);
    assert.equal(resolveInspectedAction(OUTDATED), null);
    assert.equal(resolveInspectedAction(null), null);
});

test('resolveSoundRowMark: 札の種類・誤り・流れている印', () => {
    const chip = sound('chip');
    const mark = (target, inspection, loopingSound = null) =>
        resolveSoundRowMark({ sound: target, inspection, loopingSound });
    assert.deepEqual(mark(chip, SONG), { displayKind: 'song', hasError: false, isLooping: false });
    assert.deepEqual(mark(chip, SE), { displayKind: 'se', hasError: false, isLooping: false });
    assert.deepEqual(mark(chip, ERROR), { displayKind: 'chip', hasError: true, isLooping: false });
    for (const inspection of [null, UNREADABLE, OUTDATED]) {
        assert.deepEqual(mark(chip, inspection), { displayKind: 'chip', hasError: false, isLooping: false });
    }
    assert.deepEqual(mark(sound('mp3'), null), { displayKind: 'mp3', hasError: false, isLooping: false });
    assert.equal(mark(chip, SONG, { id: 'a', revision: 1 }).isLooping, true);
    assert.equal(mark(chip, SONG, { id: 'a', revision: 2 }).isLooping, false);
    assert.equal(mark(chip, SONG, { id: 'b', revision: 1 }).isLooping, false);
});

test('resolveSoundPlayView: 選んでいなければ種類も理由も出さない', () => {
    assert.deepEqual(resolveSoundPlayView({ state: state(null), inspection: null, player: player() }), {
        buttons: NONE, isLoopPressed: false, displayKind: null, errorReason: null, status: null
    });
});

test('resolveSoundPlayView: 流れている音を選んでいるときだけ押し込む', () => {
    const chip = sound('chip');
    const view = (loopingSound) =>
        resolveSoundPlayView({ state: state(chip), inspection: SONG, player: player({ loopingSound }) });
    assert.deepEqual(view({ id: 'a', revision: 1 }), {
        buttons: ALL, isLoopPressed: true, displayKind: 'song', errorReason: null, status: null
    });
    assert.equal(view({ id: 'b', revision: 1 }).isLoopPressed, false);
});

test('resolveSoundPlayView: 誤りは理由を出す', () => {
    assert.deepEqual(resolveSoundPlayView({ state: state(sound('chip')), inspection: ERROR, player: player() }), {
        buttons: NONE, isLoopPressed: false, displayKind: 'chip', errorReason: 'bad', status: null
    });
});

test('resolveSoundPlayView: 処理中はボタンを押せない', () => {
    for (const overrides of [{ loading: true }, { busy: true }]) {
        const view = resolveSoundPlayView({ state: state(sound('wav'), overrides), inspection: null, player: player() });
        assert.deepEqual(view.buttons, NONE);
    }
});

test('resolveSoundPlayView: 状況の1行', () => {
    const chip = sound('chip');
    const status = (selected, inspection, overrides) =>
        resolveSoundPlayView({ state: state(selected), inspection, player: player(overrides) }).status;
    const key = { id: 'a', revision: 1 };
    assert.equal(status(chip, null, { isLoading: true }), 'loading');
    assert.equal(status(null, null, { isLoading: true }), 'loading');
    assert.equal(status(chip, UNREADABLE, { isLoading: true, unreadableSound: key }), 'loading');
    assert.equal(status(chip, null, { unreadableSound: key }), 'unreadable');
    assert.equal(status(chip, UNREADABLE, {}), 'unreadable');
    assert.equal(status(chip, null, { unreadableSound: { id: 'a', revision: 2 } }), null);
    assert.equal(status(null, null, { unreadableSound: key }), null);
    assert.equal(status(chip, OUTDATED, {}), null);
});
