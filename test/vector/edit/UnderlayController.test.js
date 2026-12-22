/**
 * 責務: UnderlayController（下絵の状態の持ち主）の読み込み・合わせる・外す・キャンバスの切り替え・保存・消し方を、偽の依存で検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { UnderlayController } from '../../../js/vector/edit/UnderlayController.js';

/**
 * 非同期の処理が一巡するまで待つ。
 * @returns {Promise<void>}
 */
function flush() {
    return new Promise((resolve) => setImmediate(resolve));
}

/**
 * 外から解決できるPromiseを作る。
 * @returns {{promise: Promise<*>, resolve: (value: *) => void, reject: (error: *) => void}}
 */
function deferred() {
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

/**
 * 呼び出しを記録する偽の保存先を作る。
 * @param {Object} [options] - 差し替え
 * @param {*} [options.record] - `getRecord`の戻り値
 * @param {Error} [options.getError] - `getRecord`が投げる例外
 * @param {Error} [options.putError] - `putRecord`が投げる例外
 * @param {Error} [options.openError] - `open`が投げる例外
 * @returns {{calls: Array<Array<*>>, record: *, getError: *, putError: *, openError: *, open: Function, getRecord: Function, putRecord: Function, deleteRecord: Function, deleteRecordsExcept: Function}} 偽の保存先
 */
function createFakeStorage(options = {}) {
    const storage = {
        calls: [],
        record: options.record === undefined ? null : options.record,
        getError: options.getError ?? null,
        putError: options.putError ?? null,
        openError: options.openError ?? null,
        async open() {
            if (storage.openError) {
                throw storage.openError;
            }
        },
        async getRecord(id) {
            storage.calls.push(['get', id]);
            if (storage.getError) {
                throw storage.getError;
            }
            return storage.record;
        },
        async putRecord(record) {
            storage.calls.push(['put', record]);
            if (storage.putError) {
                throw storage.putError;
            }
        },
        async deleteRecord(id) {
            storage.calls.push(['delete', id]);
        },
        async deleteRecordsExcept(ids) {
            storage.calls.push(['deleteExcept', ids]);
            return 0;
        },
    };
    return storage;
}

/**
 * 偽の依存つきでコントローラーを作る。
 * @param {Object} [options] - 差し替え
 * @param {*} [options.storage] - 偽の保存先
 * @param {Function} [options.decodeImage] - 偽のデコード
 * @returns {{controller: UnderlayController, storage: *, notices: Array<*>, shown: {count: number}, changes: {count: number}}} 作ったもの
 */
function setup(options = {}) {
    const storage = options.storage ?? createFakeStorage();
    const notices = [];
    const shown = { count: 0 };
    const changes = { count: 0 };
    const controller = new UnderlayController({
        storage,
        decodeImage: options.decodeImage ?? (async () => ({ image: {}, width: 200, height: 100 })),
        getViewCenter: () => ({ x: 100, y: 50 }),
        showUnderlay: () => { shown.count++; },
        reportNotice: (kind) => { notices.push(kind); },
    });
    controller.onChange(() => { changes.count++; });
    return { controller, storage, notices, shown, changes };
}

/**
 * 一覧の状態を作る。
 * @param {string[]} ids - 一覧の識別子
 * @param {string|null} openId - 開いている識別子
 * @param {Object} [extra] - 上書きする項目
 * @returns {Object} 一覧の状態
 */
function libraryState(ids, openId, extra = {}) {
    return { loading: false, canManage: true, openCanvasId: openId, canvases: ids.map((id) => ({ id })), ...extra };
}

/**
 * キャンバスを開いた状態のコントローラーを作る。
 * @param {Object} [options] - `setup`の差し替え
 * @returns {Promise<ReturnType<typeof setup>>} 作ったもの
 */
async function setupOpened(options = {}) {
    const ctx = setup(options);
    ctx.controller.handleCanvasLibraryChange(libraryState(['a'], 'a'));
    await flush();
    ctx.storage.calls.length = 0;
    return ctx;
}

test('コンストラクタ: 依存が欠けるとErrorを投げる', () => {
    assert.throws(() => new UnderlayController({}), Error);
    assert.throws(() => new UnderlayController({
        storage: createFakeStorage(), decodeImage: () => {}, getViewCenter: () => {}, showUnderlay: () => {},
    }), Error);
});

test('loadImage: 開いているキャンバスが無いとfalseで何もしない', async () => {
    const { controller, storage, notices } = setup();
    assert.equal(await controller.loadImage({ type: 'image/png' }), false);
    assert.equal(controller.hasUnderlay(), false);
    assert.deepEqual(notices, []);
    assert.deepEqual(storage.calls, []);
});

test('loadImage: 画面の中心に倍率100・不透明度50で置き、表示・通知・保存を行う', async () => {
    const { controller, storage, notices, shown, changes } = await setupOpened();
    const blob = { type: 'image/png' };
    const before = changes.count;
    assert.equal(await controller.loadImage(blob), true);
    await flush();
    assert.deepEqual(notices, [null]);
    assert.equal(shown.count, 1);
    assert.equal(changes.count, before + 1);
    assert.deepEqual(controller.getFieldView(), { x: '0.0', y: '0.0', scale: '100', opacity: '50', disabled: false });
    const source = controller.getDrawSource();
    assert.equal(source.width, 200);
    assert.equal(source.height, 100);
    assert.deepEqual(storage.calls, [['put', { canvasId: 'a', blob, x: 0, y: 0, scale: 100, opacity: 50 }]]);
});

test('loadImage: デコード失敗では今の下絵が残り、読み込み失敗を通知する', async (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    let fail = false;
    const { controller, notices } = await setupOpened({
        decodeImage: async () => {
            if (fail) {
                throw new Error('bad');
            }
            return { image: {}, width: 200, height: 100 };
        },
    });
    await controller.loadImage({});
    notices.length = 0;
    fail = true;
    assert.equal(await controller.loadImage({}), false);
    assert.equal(controller.hasUnderlay(), true);
    assert.deepEqual(notices, [null, 'underlayReadFailed']);
    assert.equal(warn.mock.callCount(), 1);
});

test('loadImage: 読み込み中に別のキャンバスへ切り替わると捨てる', async () => {
    const pending = deferred();
    const { controller, storage } = await setupOpened({ decodeImage: () => pending.promise });
    const loading = controller.loadImage({});
    controller.handleCanvasLibraryChange(libraryState(['a', 'b'], 'b'));
    pending.resolve({ image: {}, width: 10, height: 10 });
    assert.equal(await loading, false);
    await flush();
    assert.equal(controller.hasUnderlay(), false);
    assert.equal(storage.calls.some(([kind]) => kind === 'put'), false);
});

test('loadImage: 2つ重なると後に始めた方だけが残る', async () => {
    const first = deferred();
    const second = deferred();
    const queue = [first, second];
    const { controller } = await setupOpened({ decodeImage: () => queue.shift().promise });
    const loadFirst = controller.loadImage({ name: 'first' });
    const loadSecond = controller.loadImage({ name: 'second' });
    second.resolve({ image: {}, width: 40, height: 20 });
    assert.equal(await loadSecond, true);
    first.resolve({ image: {}, width: 200, height: 100 });
    assert.equal(await loadFirst, false);
    assert.equal(controller.getDrawSource().width, 40);
});

test('handleCanvasLibraryChange: loadingの間は何もしない', async () => {
    const { controller, storage } = setup();
    controller.handleCanvasLibraryChange(libraryState(['a'], 'a', { loading: true }));
    controller.handleCanvasLibraryChange(null);
    await flush();
    assert.deepEqual(storage.calls, []);
});

test('handleCanvasLibraryChange: 最初の通知でcanManageが真なら一覧以外の記録を消す（1回だけ）', async () => {
    const { controller, storage } = setup();
    controller.handleCanvasLibraryChange(libraryState(['a', 'b'], 'a'));
    await flush();
    controller.handleCanvasLibraryChange(libraryState(['a', 'b'], 'a'));
    await flush();
    assert.deepEqual(storage.calls.filter(([kind]) => kind === 'deleteExcept'), [['deleteExcept', ['a', 'b']]]);
});

test('handleCanvasLibraryChange: canManageが偽なら起動時の掃除をしない', async () => {
    const { controller, storage } = setup();
    controller.handleCanvasLibraryChange(libraryState(['a'], 'a', { canManage: false }));
    await flush();
    assert.equal(storage.calls.some(([kind]) => kind === 'deleteExcept'), false);
});

test('handleCanvasLibraryChange: 一覧から消えた識別子の記録を消す', async () => {
    const { controller, storage } = await setupOpened();
    controller.handleCanvasLibraryChange(libraryState(['a', 'b'], 'a'));
    controller.handleCanvasLibraryChange(libraryState(['a'], 'a'));
    await flush();
    assert.deepEqual(storage.calls.filter(([kind]) => kind === 'delete'), [['delete', 'b']]);
});

test('handleCanvasLibraryChange: 開くキャンバスが変わると下絵が消え、保存された記録を読み直す', async () => {
    const { controller, storage, changes } = await setupOpened();
    await controller.loadImage({});
    storage.record = { canvasId: 'b', blob: { type: 'image/png' }, x: 5, y: 6, scale: 50, opacity: 30 };
    const before = changes.count;
    controller.handleCanvasLibraryChange(libraryState(['a', 'b'], 'b'));
    assert.equal(controller.hasUnderlay(), false);
    assert.equal(changes.count, before + 1);
    await flush();
    assert.deepEqual(controller.getFieldView(), { x: '5.0', y: '6.0', scale: '50', opacity: '30', disabled: false });
    assert.equal(storage.calls.some(([kind, value]) => kind === 'put' && value.canvasId === 'b'), false);
});

test('handleCanvasLibraryChange: 読み直しの途中で利用者が読み込んだら古い記録を当てない', async () => {
    const storage = createFakeStorage();
    const gate = deferred();
    storage.getRecord = async () => {
        await gate.promise;
        return { canvasId: 'a', blob: {}, x: 9, y: 9, scale: 10, opacity: 10 };
    };
    const { controller } = setup({ storage });
    controller.handleCanvasLibraryChange(libraryState(['a'], 'a'));
    await controller.loadImage({});
    gate.resolve();
    await flush();
    assert.deepEqual(controller.getFieldView(), { x: '0.0', y: '0.0', scale: '100', opacity: '50', disabled: false });
});

test('保存された記録: 壊れている・読み出し失敗・デコード失敗は下絵なしで続ける', async (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const broken = setup({ storage: createFakeStorage({ record: { canvasId: 'a', blob: {}, x: 0, y: 0, scale: 0, opacity: 50 } }) });
    broken.controller.handleCanvasLibraryChange(libraryState(['a'], 'a'));
    await flush();
    assert.equal(broken.controller.hasUnderlay(), false);
    assert.equal(warn.mock.callCount(), 1);

    const readFail = setup({ storage: createFakeStorage({ getError: new Error('read') }) });
    readFail.controller.handleCanvasLibraryChange(libraryState(['a'], 'a'));
    await flush();
    assert.equal(readFail.controller.hasUnderlay(), false);
    assert.equal(warn.mock.callCount(), 2);

    const decodeFail = setup({
        storage: createFakeStorage({ record: { canvasId: 'a', blob: {}, x: 0, y: 0, scale: 100, opacity: 50 } }),
        decodeImage: async () => { throw new Error('decode'); },
    });
    decodeFail.controller.handleCanvasLibraryChange(libraryState(['a'], 'a'));
    await flush();
    assert.equal(decodeFail.controller.hasUnderlay(), false);
    assert.equal(warn.mock.callCount(), 3);
    assert.deepEqual(decodeFail.notices, []);
});

test('setPosition・setScale・setOpacity・setPlacement: 受け付けた値で変わり記録を書く', async () => {
    const { controller, storage } = await setupOpened();
    await controller.loadImage({});
    await flush();
    storage.calls.length = 0;

    assert.equal(controller.setPosition('x', '12'), true);
    assert.equal(controller.setScale('50'), true);
    assert.equal(controller.setOpacity('80'), true);
    assert.equal(controller.setPlacement({ x: 1, y: 2, scale: 25 }), true);
    await flush();
    assert.deepEqual(controller.getFieldView(), { x: '1.0', y: '2.0', scale: '25', opacity: '80', disabled: false });
    const puts = storage.calls.filter(([kind]) => kind === 'put').map(([, record]) => record);
    assert.equal(puts.length, 4);
    assert.deepEqual(puts[0].x, 12);
    assert.deepEqual(puts[1].scale, 50);
    assert.deepEqual(puts[2].opacity, 80);
});

test('setScale: 左上は動かない', async () => {
    const { controller } = await setupOpened();
    await controller.loadImage({});
    controller.setPosition('x', '30');
    controller.setScale('200');
    assert.equal(controller.getFieldView().x, '30.0');
    assert.equal(controller.getFieldView().y, '0.0');
    assert.equal(controller.getDrawSource().width, 400);
});

test('setPosition・setScale・setOpacity・setPlacement: 受け付けない・同じ値・下絵なしはfalseで書かない', async () => {
    const { controller, storage } = await setupOpened();
    assert.equal(controller.setPosition('x', '1'), false);
    assert.equal(controller.setScale('10'), false);
    assert.equal(controller.setOpacity('10'), false);
    assert.equal(controller.setPlacement({ x: 0, y: 0, scale: 100 }), false);
    await controller.loadImage({});
    await flush();
    storage.calls.length = 0;
    assert.equal(controller.setPosition('x', ''), false);
    assert.equal(controller.setPosition('x', 'abc'), false);
    assert.equal(controller.setPosition('x', '0'), false);
    assert.equal(controller.setScale('100'), false);
    assert.equal(controller.setScale(''), false);
    assert.equal(controller.setOpacity('50'), false);
    assert.equal(controller.setOpacity(''), false);
    assert.equal(controller.setPlacement({ x: 0, y: 0, scale: 0 }), false);
    assert.equal(controller.setPlacement({ x: NaN, y: 0, scale: 100 }), false);
    await flush();
    assert.deepEqual(storage.calls, []);
});

test('remove: 下絵が消え記録も消す。下絵なしではfalse', async () => {
    const { controller, storage } = await setupOpened();
    assert.equal(controller.remove(), false);
    await controller.loadImage({});
    await flush();
    storage.calls.length = 0;
    assert.equal(controller.remove(), true);
    await flush();
    assert.equal(controller.hasUnderlay(), false);
    assert.equal(controller.getDrawSource(), null);
    assert.deepEqual(storage.calls, [['delete', 'a']]);
});

test('保存の失敗: putRecordまたはopenのrejectで保存失敗を通知する', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const putFail = await setupOpened({ storage: createFakeStorage({ putError: new Error('put') }) });
    await putFail.controller.loadImage({});
    await flush();
    assert.deepEqual(putFail.notices, [null, 'underlaySaveFailed']);
    assert.equal(putFail.controller.hasUnderlay(), true);

    const openFail = await setupOpened();
    await openFail.controller.loadImage({});
    await flush();
    openFail.storage.openError = new Error('open');
    openFail.notices.length = 0;
    openFail.controller.setOpacity('10');
    await flush();
    assert.deepEqual(openFail.notices, ['underlaySaveFailed']);
});

/**
 * 下絵を読み込んだ状態のコントローラーを作る（保存の記録は空にする）。
 * @returns {Promise<ReturnType<typeof setup>>} 作ったもの
 */
async function setupLoaded() {
    const ctx = await setupOpened();
    await ctx.controller.loadImage({ type: 'image/png' });
    await flush();
    ctx.storage.calls.length = 0;
    return ctx;
}

test('setPlacement: persistがfalseなら通知するが保存しない。省略時は保存する', async () => {
    const { controller, storage, changes } = await setupLoaded();
    const before = changes.count;
    assert.equal(controller.setPlacement({ x: 5, y: 6, scale: 100 }, { persist: false }), true);
    await flush();
    assert.equal(changes.count, before + 1);
    assert.deepEqual(storage.calls, []);
    assert.equal(controller.setPlacement({ x: 7, y: 6, scale: 100 }), true);
    await flush();
    assert.equal(storage.calls.length, 1);
    assert.equal(storage.calls[0][0], 'put');
});

test('beginPlacementDrag: 下絵が無ければfalse', async () => {
    const { controller } = await setupOpened();
    assert.equal(controller.beginPlacementDrag(), false);
});

test('下絵のドラッグ: 移動は表示だけ追従し、離したとき1回だけ覚える', async () => {
    const { controller, storage } = await setupLoaded();
    assert.equal(controller.beginPlacementDrag(), true);
    assert.equal(controller.previewPlacementDrag({ kind: 'move', dx: 10, dy: 20 }), true);
    assert.equal(controller.previewPlacementDrag({ kind: 'move', dx: 30, dy: 40 }), true);
    await flush();
    assert.deepEqual(controller.getFieldView(), { x: '30.0', y: '40.0', scale: '100', opacity: '50', disabled: false });
    assert.equal(controller.getDrawSource().x, 30);
    assert.deepEqual(storage.calls, []);
    assert.equal(controller.endPlacementDrag(false), true);
    await flush();
    assert.equal(storage.calls.length, 1);
    assert.equal(storage.calls[0][1].x, 30);
    assert.equal(storage.calls[0][1].y, 40);
    assert.equal(storage.calls[0][1].scale, 100);
});

test('下絵のドラッグ: 拡大縮小は引き始めから動かない点を保って求める', async () => {
    const { controller } = await setupLoaded();
    controller.beginPlacementDrag();
    assert.equal(controller.previewPlacementDrag({ kind: 'scale', factor: 2, originX: 200, originY: 100 }), true);
    const source = controller.getDrawSource();
    assert.equal(source.x, -200);
    assert.equal(source.y, -100);
    assert.deepEqual(controller.getFieldView(), { x: '-200.0', y: '-100.0', scale: '200', opacity: '50', disabled: false });
    assert.equal(controller.previewPlacementDrag({ kind: 'scale', factor: 0.5, originX: 0, originY: 0 }), true);
    assert.equal(controller.getFieldView().scale, '50');
});

test('下絵のドラッグ: 動かさずに離すと保存しない', async () => {
    const { controller, storage } = await setupLoaded();
    controller.beginPlacementDrag();
    assert.equal(controller.endPlacementDrag(false), true);
    await flush();
    assert.deepEqual(storage.calls, []);
});

test('下絵のドラッグ: 取りやめは引き始めに戻して保存しない', async () => {
    const { controller, storage } = await setupLoaded();
    controller.beginPlacementDrag();
    controller.previewPlacementDrag({ kind: 'move', dx: 10, dy: 20 });
    assert.equal(controller.endPlacementDrag(true), true);
    await flush();
    assert.deepEqual(controller.getFieldView(), { x: '0.0', y: '0.0', scale: '100', opacity: '50', disabled: false });
    assert.deepEqual(storage.calls, []);
});

test('下絵のドラッグ: beginせずのpreview・endはfalseで何も変えない', async () => {
    const { controller, storage, changes } = await setupLoaded();
    const before = changes.count;
    assert.equal(controller.previewPlacementDrag({ kind: 'move', dx: 10, dy: 20 }), false);
    assert.equal(controller.endPlacementDrag(false), false);
    assert.equal(controller.endPlacementDrag(true), false);
    await flush();
    assert.equal(changes.count, before);
    assert.equal(controller.getDrawSource().x, 0);
    assert.deepEqual(storage.calls, []);
});

test('下絵のドラッグ: 無効な変化はfalseで何も変えない', async () => {
    const { controller } = await setupLoaded();
    controller.beginPlacementDrag();
    assert.equal(controller.previewPlacementDrag(null), false);
    assert.equal(controller.previewPlacementDrag({ kind: 'move', dx: NaN, dy: 0 }), false);
    assert.equal(controller.getDrawSource().x, 0);
});

test('下絵のドラッグ: 外す・置き換え・キャンバスの切り替えで控えが消え、その後は何もしない', async () => {
    const cases = [
        ['remove', (c) => { c.remove(); }],
        ['loadImage', async (c) => { await c.loadImage({ type: 'image/jpeg' }); }],
        ['switch', (c) => { c.handleCanvasLibraryChange(libraryState(['a', 'b'], 'b')); }],
    ];
    for (const [name, disturb] of cases) {
        const { controller, storage } = await setupLoaded();
        controller.beginPlacementDrag();
        controller.previewPlacementDrag({ kind: 'move', dx: 10, dy: 20 });
        await disturb(controller);
        await flush();
        storage.calls.length = 0;
        const x = controller.getDrawSource()?.x ?? null;
        assert.equal(controller.previewPlacementDrag({ kind: 'move', dx: 50, dy: 50 }), false, name);
        assert.equal(controller.endPlacementDrag(false), false, name);
        assert.equal(controller.endPlacementDrag(true), false, name);
        await flush();
        assert.equal(controller.getDrawSource()?.x ?? null, x, name);
        assert.deepEqual(storage.calls.filter((call) => call[0] === 'put'), [], name);
    }
});
