/**
 * 責務：CharacterExportMarks の印の付け外し・保存先の控えの読み書きと絞り込み・読み込み前と失敗・消去の確認の並びを、公開APIだけで検証する。
 * 保存先と一覧は素のオブジェクトの偽物を使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterExportMarks } from '../../../js/character/edit/CharacterExportMarks.js';
import { toExportFingerprint } from '../../../js/character/edit/CharacterMarkRules.js';

/**
 * 記録を作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {string} [canvasName] - パーツの元のキャンバスの名前
 * @returns {{id: string, name: string, document: object}}
 */
function rec(id, name, canvasName = 'arm') {
    return { id, name, document: { parts: [{ canvasName }] } };
}

/**
 * 偽の保存先と一覧を作る。
 * @param {object} [options] - 初期の控え・失敗の指定
 * @returns {object}
 */
function createFixture({ stored = {}, failRead = false, failWrite = false } = {}) {
    const state = { stored, writes: [], docs: [rec('c1', 'hero'), rec('c2', 'mage')], opened: 0 };
    const storage = {
        open: () => { state.opened += 1; return Promise.resolve(); },
        getExportedCharacterMarks: () => (failRead ? Promise.reject(new Error('read')) : Promise.resolve(state.stored)),
        setExportedCharacterMarks: (marks) => {
            if (failWrite) return Promise.reject(new Error('write'));
            state.writes.push(structuredClone(marks));
            state.stored = marks;
            return Promise.resolve();
        }
    };
    const characterLibrary = {
        listDocuments: () => state.docs,
        listProjectDocuments: (projectId) => (projectId === 'p1' ? state.docs : []),
        getState: () => ({ projects: [{ id: 'p1', name: 'Game' }, { id: 'p2', name: 'Empty' }] })
    };
    const marks = new CharacterExportMarks({ storage, characterLibrary });
    return { state, marks };
}

describe('CharacterExportMarks 読み込み', () => {
    it('読み込み前は全部に印、通知は読み込みの終わり', async () => {
        const { marks } = createFixture();
        let notified = 0;
        marks.onChange(() => { notified += 1; });
        assert.deepEqual([...marks.listUnexportedIds()].sort(), ['c1', 'c2']);
        await marks.start();
        assert.equal(notified, 1);
    });

    it('控えが一致するキャラクターは印なし、違う・無いものは印あり', async () => {
        const { marks } = createFixture({ stored: { c1: toExportFingerprint(rec('c1', 'hero')), c2: 'old' } });
        await marks.start();
        assert.deepEqual([...marks.listUnexportedIds()], ['c2']);
    });

    it('読み込みの失敗は console.warn で控え無し（全部に印）。reject しない', async (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const { marks } = createFixture({ failRead: true });
        await marks.start();
        assert.equal(warn.mock.callCount(), 1);
        assert.deepEqual([...marks.listUnexportedIds()].sort(), ['c1', 'c2']);
    });
});

describe('CharacterExportMarks 印の付け外し', () => {
    it('書き出すと印が外れ、名前を変える・中身が変わると付き、戻すと外れる', async () => {
        const { marks, state } = createFixture();
        await marks.start();
        marks.markExported([state.docs[0]]);
        assert.deepEqual([...marks.listUnexportedIds()], ['c2']);
        state.docs[0] = rec('c1', 'hero2');
        assert.equal(marks.listUnexportedIds().has('c1'), true);
        state.docs[0] = rec('c1', 'hero', 'arm-renamed');
        assert.equal(marks.listUnexportedIds().has('c1'), true);
        state.docs[0] = rec('c1', 'hero');
        assert.equal(marks.listUnexportedIds().has('c1'), false);
    });

    it('書き出した後にアンカーを変えると印が付き、書き出した時点の中身に戻すと外れる', async () => {
        const { marks, state } = createFixture();
        await marks.start();
        const exported = state.docs[0];
        marks.markExported([exported]);
        assert.equal(marks.listUnexportedIds().has('c1'), false);
        const anchor = { id: 'anchor-1', name: 'vulcan_l', parentId: null, x: 1, y: 2, angle: 0 };
        state.docs[0] = { ...exported, document: { ...exported.document, anchors: [anchor] } };
        assert.equal(marks.listUnexportedIds().has('c1'), true);
        state.docs[0] = { ...exported, document: { ...exported.document, anchors: [{ ...anchor, x: 9 }] } };
        assert.equal(marks.listUnexportedIds().has('c1'), true);
        state.docs[0] = exported;
        assert.equal(marks.listUnexportedIds().has('c1'), false);
    });

    it('書き出した後の変更は押した時点の控えと比べる', async () => {
        const { marks, state } = createFixture();
        await marks.start();
        const pressed = state.docs[0];
        state.docs[0] = rec('c1', 'hero', 'changed-during-export');
        marks.markExported([pressed]);
        assert.equal(marks.listUnexportedIds().has('c1'), true);
    });

    it('markExported は通知する', async () => {
        const { marks, state } = createFixture();
        await marks.start();
        let notified = 0;
        marks.onChange(() => { notified += 1; });
        marks.markExported([state.docs[0]]);
        assert.equal(notified, 1);
    });

    it('空の並びは何もしない', async () => {
        const { marks, state } = createFixture();
        await marks.start();
        marks.markExported([]);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(state.writes.length, 0);
    });
});

describe('CharacterExportMarks 保存先の控え', () => {
    it('全体を書き、今ある記録の識別子だけに絞る', async () => {
        const { marks, state } = createFixture({ stored: { gone: 'x', c2: 'old' } });
        await marks.start();
        marks.markExported([state.docs[0]]);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(state.writes.length, 1);
        assert.deepEqual(Object.keys(state.writes[0]).sort(), ['c1', 'c2']);
        assert.equal(state.writes[0].c1, toExportFingerprint(state.docs[0]));
    });

    it('書き込みの失敗は console.warn だけで、メモリの印は外れたまま', async (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const { marks, state } = createFixture({ failWrite: true });
        await marks.start();
        marks.markExported([state.docs[0]]);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(warn.mock.callCount(), 1);
        assert.equal(marks.listUnexportedIds().has('c1'), false);
    });

    it('読み込みの前に書いても、保存先の控えを消さない', async () => {
        const { marks, state } = createFixture({ stored: { c2: toExportFingerprint(rec('c2', 'mage')) } });
        marks.markExported([state.docs[0]]);
        await marks.start();
        await new Promise((resolve) => setImmediate(resolve));
        assert.deepEqual([...marks.listUnexportedIds()], []);
        assert.deepEqual(Object.keys(state.writes[state.writes.length - 1]).sort(), ['c1', 'c2']);
    });
});

describe('CharacterExportMarks 消去の確認', () => {
    it('プロジェクトの順に、印のあるキャラクターを並べる', async () => {
        const { marks, state } = createFixture();
        await marks.start();
        marks.markExported([state.docs[0]]);
        assert.deepEqual(marks.listUnexportedCharacters(), [{ projectName: 'Game', characterName: 'mage' }]);
    });
});

describe('CharacterExportMarks 自動の書き直し（keepMarks）', () => {
    const before = { parts: [{ canvasName: 'arm', canvasId: 'old' }] };
    const after = { parts: [{ canvasName: 'arm', canvasId: 'new' }] };
    const change = { id: 'c1', name: 'hero', before, after };

    it('読み終える前は何もせず false、isLoaded は偽', async () => {
        const { marks } = createFixture();
        assert.equal(marks.isLoaded(), false);
        assert.equal(marks.keepMarks([change]), false);
        await marks.start();
        assert.equal(marks.isLoaded(), true);
    });

    it('印が無かったものは、書き直した後も印が無い（書き込み・通知）', async () => {
        const { marks, state } = createFixture({ stored: { c1: toExportFingerprint({ name: 'hero', document: before }) } });
        await marks.start();
        state.docs[0] = { id: 'c1', name: 'hero', document: after };
        let notified = 0;
        marks.onChange(() => { notified += 1; });
        assert.equal(marks.keepMarks([change]), true);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(notified, 1);
        assert.deepEqual([...marks.listUnexportedIds()], ['c2']);
        assert.equal(state.writes[state.writes.length - 1].c1, toExportFingerprint({ name: 'hero', document: after }));
    });

    it('印があったものは、書き直した後も印がある（控えが後と同じになる場合も）', async () => {
        const fixture = createFixture({ stored: { c1: toExportFingerprint({ name: 'hero', document: after }) } });
        await fixture.marks.start();
        fixture.state.docs[0] = { id: 'c1', name: 'hero', document: after };
        assert.equal(fixture.marks.keepMarks([change]), true);
        assert.ok(fixture.marks.listUnexportedIds().has('c1'));
    });

    it('アンカーのある中身でも、印の有無を保つ', async () => {
        const anchors = [{ id: 'anchor-1', name: 'a', parentId: null, x: 1, y: 2, angle: 0 }];
        const anchoredBefore = { ...before, anchors };
        const anchoredAfter = { ...after, anchors };
        const { marks, state } = createFixture({ stored: { c1: toExportFingerprint({ name: 'hero', document: anchoredBefore }) } });
        await marks.start();
        state.docs[0] = { id: 'c1', name: 'hero', document: anchoredAfter };
        assert.equal(marks.keepMarks([{ id: 'c1', name: 'hero', before: anchoredBefore, after: anchoredAfter }]), true);
        assert.equal(marks.listUnexportedIds().has('c1'), false);
    });

    it('控えが無いものは変えず false（書き込まず通知しない）', async () => {
        const { marks, state } = createFixture();
        await marks.start();
        const writes = state.writes.length;
        let notified = 0;
        marks.onChange(() => { notified += 1; });
        assert.equal(marks.keepMarks([change]), false);
        assert.equal(notified, 0);
        assert.equal(state.writes.length, writes);
    });

    it('控えを今ある記録に絞り込まない', async () => {
        const { marks, state } = createFixture({ stored: { gone: 'x', c1: toExportFingerprint({ name: 'hero', document: before }) } });
        await marks.start();
        marks.keepMarks([change]);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(state.writes[state.writes.length - 1].gone, 'x');
    });
});
