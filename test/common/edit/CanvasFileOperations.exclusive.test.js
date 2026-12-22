/**
 * 責務: CanvasFileOperationsの`buildSpriteModule`（スプライトのJSと外枠の組み立て）と`runExclusiveTask`（キャラクターの書き出しに貸す処理中）を、
 * 注入する依存の偽物と公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { toItems } from '../../../js/common/core/ItemTreeRules.js';

/**
 * 線を1つ作る。
 * @param {string} id - 図形のid
 * @returns {object} 図形インスタンス
 */
function makeLine(id) {
    const shape = new Line(10, 20, 60, 80);
    shape.updateDraftEnd(60, 80);
    shape.id = id;
    return shape;
}

/**
 * 偽物の依存を注入した CanvasFileOperations を作る。
 * @param {object} [libraryState] - getState の上書き値
 * @returns {{operations: CanvasFileOperations, changes: {count: number}}} 対象と通知の回数
 */
function createHarness(libraryState = {}) {
    const state = {
        loading: false,
        busy: false,
        canManage: true,
        openCanvasId: 'canvas-a',
        openCanvasName: 'ship',
        canvases: [],
        issue: null,
        hasSaveProblem: false,
        project: { id: 'project-1', name: 'P' },
        ...libraryState,
    };
    const canvasLibrary = {
        getState: () => ({ ...state }),
        onChange: () => {},
    };
    const operations = new CanvasFileOperations({
        fileIO: {},
        canvasLibrary,
        inserter: {},
        model: { getItems: () => [] },
        prepareInsert: () => {},
    });
    const changes = { count: 0, busyAtChange: [] };
    operations.onChange(() => {
        changes.count += 1;
        changes.busyAtChange.push(operations.getState().busy);
    });
    return { operations, changes };
}

describe('CanvasFileOperations.buildSpriteModule', () => {
    it('serialize と toModuleText の結果と bounds を返す', () => {
        const { operations } = createHarness();
        const items = toItems([makeLine('a')]);
        const sprite = SpriteSerializer.serialize(items);
        const result = operations.buildSpriteModule(items);
        assert.equal(result.text, CodeExporter.toModuleText(sprite));
        assert.deepEqual(result.bounds, sprite.bounds);
        assert.notEqual(result.bounds, null);
    });

    it('図形0個では bounds が null で、text は空のスプライトのJS', () => {
        const { operations } = createHarness();
        const result = operations.buildSpriteModule([]);
        assert.equal(result.bounds, null);
        assert.equal(typeof result.text, 'string');
        assert.equal(result.text, CodeExporter.toModuleText(SpriteSerializer.serialize([])));
    });

    it('状態・通知に触れない', () => {
        const { operations, changes } = createHarness();
        operations.buildSpriteModule(toItems([makeLine('a')]));
        assert.equal(changes.count, 0);
        assert.equal(operations.getState().busy, false);
        assert.equal(operations.getState().fileNotice, null);
    });
});

describe('CanvasFileOperations.runExclusiveTask', () => {
    it('受理すると task を呼び、その間 busy が真で、終わると偽に戻り、通知は開始と終了の2回', async () => {
        const { operations, changes } = createHarness();
        let busyInTask = null;
        const result = await operations.runExclusiveTask(async () => {
            busyInTask = operations.getState().busy;
            await Promise.resolve();
            return 42;
        });
        assert.deepEqual(result, { accepted: true, value: 42 });
        assert.equal(busyInTask, true);
        assert.equal(operations.getState().busy, false);
        assert.equal(changes.count, 2);
        assert.deepEqual(changes.busyAtChange, [true, false]);
    });

    it('task は呼び出しと同じ同期区間で呼ばれる', async () => {
        const { operations } = createHarness();
        let called = false;
        const promise = operations.runExclusiveTask(() => {
            called = true;
        });
        assert.equal(called, true);
        await promise;
    });

    it('同期の task の戻り値も value になる', async () => {
        const { operations } = createHarness();
        const result = await operations.runExclusiveTask(() => 'x');
        assert.deepEqual(result, { accepted: true, value: 'x' });
    });

    it('処理中に重ねて呼ぶと不受理で task を呼ばない', async () => {
        const { operations } = createHarness();
        let release = null;
        const first = operations.runExclusiveTask(() => new Promise((resolve) => { release = resolve; }));
        let called = false;
        const second = await operations.runExclusiveTask(() => {
            called = true;
        });
        assert.equal(second.accepted, false);
        assert.equal(called, false);
        assert.equal(operations.getState().busy, true);
        release('done');
        assert.deepEqual(await first, { accepted: true, value: 'done' });
        assert.equal(operations.getState().busy, false);
    });

    it('loading・busy が真のとき（CanvasLibrary 側）は不受理で通知もしない', async () => {
        for (const libraryState of [{ loading: true }, { busy: true }]) {
            const { operations, changes } = createHarness(libraryState);
            let called = false;
            const result = await operations.runExclusiveTask(() => {
                called = true;
            });
            assert.equal(result.accepted, false);
            assert.equal(called, false);
            assert.equal(changes.count, 0);
        }
    });

    it('知らせ（fileNotice）を変えない', async () => {
        const { operations } = createHarness();
        operations.reportSavedDataEraseFailed();
        const before = operations.getState().fileNotice;
        await operations.runExclusiveTask(() => {});
        assert.equal(operations.getState().fileNotice, before);
    });

    it('task が reject したら投げ直し、処理中は戻る', async () => {
        const { operations, changes } = createHarness();
        await assert.rejects(
            operations.runExclusiveTask(async () => {
                throw new Error('boom');
            }),
            /boom/
        );
        assert.equal(operations.getState().busy, false);
        assert.equal(changes.count, 2);
    });
});
