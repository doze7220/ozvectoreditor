/**
 * 責務: SavedDataEraser の消去の手順（受理・確認・消す順・失敗の扱い・読み込み直し）を、偽の依存だけを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SavedDataEraser } from '../../js/edit/SavedDataEraser.js';

/**
 * 偽の依存と呼び出しの記録を作る。
 * @param {Object} [options] 挙動の指定
 * @returns {{eraser: SavedDataEraser, calls: string[], flags: {afterBeginMicrotask: boolean}}} 組み立てた物
 */
function createHarness(options = {}) {
    const calls = [];
    const flags = { afterBeginMicrotask: false };
    const {
        state = { loading: false, busy: false },
        confirm = () => true,
        beginErase = true,
        canvasClear = () => Promise.resolve(),
        underlayClear = () => Promise.resolve(),
        pngClear = () => true,
        freehandClear = () => true,
        reloadPage = () => {},
        reportFailure = () => {}
    } = options;
    const eraser = new SavedDataEraser({
        getState: () => state,
        canvasLibrary: {
            beginErase: () => {
                calls.push('beginErase');
                Promise.resolve().then(() => { flags.afterBeginMicrotask = true; });
                return beginErase;
            },
            failErase: () => calls.push('failErase')
        },
        canvasStorage: {
            clearAll: () => {
                calls.push(flags.afterBeginMicrotask ? 'canvasClear:late' : 'canvasClear');
                return canvasClear();
            }
        },
        underlayStorage: { clearAll: () => { calls.push('underlayClear'); return underlayClear(); } },
        pngSizeStorage: { clear: () => { calls.push('pngClear'); return pngClear(); } },
        freehandToleranceStorage: { clear: () => { calls.push('freehandClear'); return freehandClear(); } },
        confirmErase: () => { calls.push('confirm'); return confirm(); },
        reloadPage: () => { calls.push('reload'); return reloadPage(); },
        reportFailure: () => { calls.push('report'); return reportFailure(); }
    });
    return { eraser, calls, flags };
}

describe('SavedDataEraser', () => {
    it('コンストラクタ：関数・オブジェクトでない依存はErrorを投げる', () => {
        assert.throws(() => new SavedDataEraser({}), /getState/);
        assert.throws(() => new SavedDataEraser(undefined), /getState/);
        const ok = {
            getState: () => ({}), canvasLibrary: {}, canvasStorage: {}, underlayStorage: {}, pngSizeStorage: {}, freehandToleranceStorage: {},
            confirmErase: () => true, reloadPage: () => {}, reportFailure: () => {}
        };
        assert.throws(() => new SavedDataEraser({ ...ok, reloadPage: null }), /reloadPage/);
        assert.throws(() => new SavedDataEraser({ ...ok, canvasStorage: null }), /canvasStorage/);
        assert.throws(() => new SavedDataEraser({ ...ok, freehandToleranceStorage: null }), /freehandToleranceStorage/);
        assert.doesNotThrow(() => new SavedDataEraser(ok));
    });

    it('読み込み中・処理中は確認も出さずfalse', async () => {
        for (const state of [{ loading: true, busy: false }, { loading: false, busy: true }]) {
            const h = createHarness({ state });
            assert.equal(await h.eraser.eraseAll(), false);
            assert.deepEqual(h.calls, []);
        }
    });

    it('確認のキャンセル・例外では何も呼ばずfalse', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const cancel = createHarness({ confirm: () => false });
        assert.equal(await cancel.eraser.eraseAll(), false);
        assert.deepEqual(cancel.calls, ['confirm']);
        const thrown = createHarness({ confirm: () => { throw new Error('x'); } });
        assert.equal(await thrown.eraser.eraseAll(), false);
        assert.deepEqual(thrown.calls, ['confirm']);
    });

    it('beginEraseが偽なら消さない', async () => {
        const h = createHarness({ beginErase: false });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase']);
    });

    it('beginEraseの直後に同期的にcanvasStorage.clearAllが呼ばれる', async () => {
        const h = createHarness();
        await h.eraser.eraseAll();
        assert.equal(h.calls.includes('canvasClear'), true);
        assert.equal(h.calls.includes('canvasClear:late'), false);
        assert.equal(h.calls.indexOf('beginErase') + 1, h.calls.indexOf('canvasClear'));
    });

    it('成功：4つとも消してreloadPageを1回。failErase・reportFailureは呼ばない', async () => {
        const h = createHarness();
        assert.equal(await h.eraser.eraseAll(), true);
        assert.deepEqual(h.calls, ['confirm', 'beginErase', 'canvasClear', 'underlayClear', 'pngClear', 'freehandClear', 'reload']);
    });

    it('reloadPageが例外を投げたらfailEraseを呼び、reportFailureを1回呼び、rejectせずfalse', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ reloadPage: () => { throw new Error('x'); } });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase', 'canvasClear', 'underlayClear', 'pngClear', 'freehandClear', 'reload', 'failErase', 'report']);
    });

    it('失敗時にreportFailureが例外を投げても、failEraseの2回目は何もしない呼び出しになり、reportFailureは1回だけ（二重に知らせない）でrejectしない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({
            pngClear: () => false,
            reportFailure: () => { throw new Error('x'); }
        });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls.filter((c) => c === 'report'), ['report']);
        assert.equal(h.calls.filter((c) => c === 'failErase').length, 2);
    });

    it('キャンバスの消去の失敗（reject）でも下絵・幅と高さは消しにいき、failErase→reportFailure、reloadしない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ canvasClear: () => Promise.reject(new Error('x')) });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase', 'canvasClear', 'underlayClear', 'pngClear', 'freehandClear', 'failErase', 'report']);
    });

    it('キャンバスの消去の呼び出しが同期の例外を投げても、下絵・幅と高さは消しにいって失敗', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ canvasClear: () => { throw new Error('x'); } });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase', 'canvasClear', 'underlayClear', 'pngClear', 'freehandClear', 'failErase', 'report']);
    });

    it('下絵の失敗でも幅と高さは消して失敗', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ underlayClear: () => Promise.reject(new Error('x')) });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase', 'canvasClear', 'underlayClear', 'pngClear', 'freehandClear', 'failErase', 'report']);
    });

    it('幅と高さの失敗（falseを返す）で失敗', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ pngClear: () => false });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase', 'canvasClear', 'underlayClear', 'pngClear', 'freehandClear', 'failErase', 'report']);
    });

    it('精度の消去の失敗（falseを返す）で失敗し、読み込み直さない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ freehandClear: () => false });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase', 'canvasClear', 'underlayClear', 'pngClear', 'freehandClear', 'failErase', 'report']);
    });

    it('どの失敗でもrejectしない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const cases = [
            { canvasClear: () => Promise.reject(new Error('x')) },
            { underlayClear: () => { throw new Error('x'); } },
            { pngClear: () => { throw new Error('x'); } },
            { freehandClear: () => { throw new Error('x'); } }
        ];
        for (const options of cases) {
            const h = createHarness(options);
            assert.equal(await h.eraser.eraseAll(), false);
            assert.equal(h.calls.filter((c) => c === 'failErase').length, 1);
            assert.equal(h.calls.filter((c) => c === 'report').length, 1);
            assert.equal(h.calls.includes('reload'), false);
        }
    });
});
