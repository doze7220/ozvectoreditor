/**
 * 責務: SavedDataEraser の消去の手順（3つの側の受理・確認・消す順・失敗の扱い・読み込み直し）を、偽の依存だけを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SavedDataEraser } from '../../../js/common/edit/SavedDataEraser.js';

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
        characterState = { loading: false, busy: false },
        soundState = { loading: false, busy: false },
        confirm = () => true,
        beginErase = true,
        characterBeginErase = () => {},
        characterFailErase = () => {},
        canvasFailErase = () => {},
        soundFailErase = () => {},
        canvasClear = () => Promise.resolve(),
        underlayClear = () => Promise.resolve(),
        characterClear = () => Promise.resolve(),
        soundClear = () => Promise.resolve(),
        pngClear = () => true,
        freehandClear = () => true,
        modeClear = () => true,
        volumeClear = () => true,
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
            failErase: () => { calls.push('failErase'); return canvasFailErase(); }
        },
        characterLibrary: {
            getState: () => characterState,
            beginErase: () => {
                calls.push('characterBeginErase');
                Promise.resolve().then(() => { flags.afterBeginMicrotask = true; });
                return characterBeginErase();
            },
            failErase: () => { calls.push('characterFailErase'); return characterFailErase(); }
        },
        soundLibrary: {
            /**
             * 音の側の状態を返す。
             * @returns {{loading: boolean, busy: boolean}}
             */
            getState: () => soundState,
            /**
             * 呼び出しを記録し、次のマイクロタスクで印を立てる。
             * @returns {void}
             */
            beginErase: () => {
                calls.push('soundBeginErase');
                /**
                 * awaitを挟んだかの印を立てる。
                 * @returns {void}
                 */
                const markLate = () => { flags.afterBeginMicrotask = true; };
                Promise.resolve().then(markLate);
            },
            /**
             * 呼び出しを記録して、指定の挙動を行う。
             * @returns {*}
             */
            failErase: () => { calls.push('soundFailErase'); return soundFailErase(); }
        },
        canvasStorage: {
            clearAll: () => {
                calls.push(flags.afterBeginMicrotask ? 'canvasClear:late' : 'canvasClear');
                return canvasClear();
            }
        },
        underlayStorage: { clearAll: () => { calls.push('underlayClear'); return underlayClear(); } },
        characterStorage: { clearAll: () => { calls.push(flags.afterBeginMicrotask ? 'characterClear:late' : 'characterClear'); return characterClear(); } },
        soundStorage: {
            /**
             * 呼び出し（awaitの後なら:late付き）を記録して、指定の挙動を行う。
             * @returns {Promise<void>}
             */
            clearAll: () => { calls.push(flags.afterBeginMicrotask ? 'soundClear:late' : 'soundClear'); return soundClear(); }
        },
        pngSizeStorage: { clear: () => { calls.push('pngClear'); return pngClear(); } },
        freehandToleranceStorage: { clear: () => { calls.push('freehandClear'); return freehandClear(); } },
        editorModeStorage: { clear: () => { calls.push('modeClear'); return modeClear(); } },
        soundVolumeStorage: {
            /**
             * 呼び出しを記録して、指定の挙動を行う。
             * @returns {boolean}
             */
            clear: () => { calls.push('volumeClear'); return volumeClear(); }
        },
        confirmErase: () => { calls.push('confirm'); return confirm(); },
        reloadPage: () => { calls.push('reload'); return reloadPage(); },
        reportFailure: () => { calls.push('report'); return reportFailure(); }
    });
    return { eraser, calls, flags };
}

const OK_SEQUENCE = ['confirm', 'beginErase', 'characterBeginErase', 'soundBeginErase', 'canvasClear', 'underlayClear', 'characterClear', 'soundClear', 'pngClear', 'freehandClear', 'modeClear', 'volumeClear'];
const FAIL_TAIL = ['failErase', 'characterFailErase', 'soundFailErase', 'report'];

describe('SavedDataEraser', () => {
    it('コンストラクタ：関数・オブジェクトでない依存はErrorを投げる', () => {
        assert.throws(() => new SavedDataEraser({}), /getState/);
        assert.throws(() => new SavedDataEraser(undefined), /getState/);
        const ok = {
            getState: () => ({}), canvasLibrary: {}, characterLibrary: {}, soundLibrary: {}, canvasStorage: {}, underlayStorage: {}, characterStorage: {}, soundStorage: {},
            pngSizeStorage: {}, freehandToleranceStorage: {}, editorModeStorage: {}, soundVolumeStorage: {},
            confirmErase: () => true, reloadPage: () => {}, reportFailure: () => {}
        };
        assert.throws(() => new SavedDataEraser({ ...ok, reloadPage: null }), /reloadPage/);
        assert.throws(() => new SavedDataEraser({ ...ok, canvasStorage: null }), /canvasStorage/);
        assert.throws(() => new SavedDataEraser({ ...ok, freehandToleranceStorage: null }), /freehandToleranceStorage/);
        assert.throws(() => new SavedDataEraser({ ...ok, characterLibrary: null }), /characterLibrary/);
        assert.throws(() => new SavedDataEraser({ ...ok, characterStorage: null }), /characterStorage/);
        assert.throws(() => new SavedDataEraser({ ...ok, soundLibrary: null }), /soundLibrary/);
        assert.throws(() => new SavedDataEraser({ ...ok, soundStorage: null }), /soundStorage/);
        assert.throws(() => new SavedDataEraser({ ...ok, editorModeStorage: null }), /editorModeStorage/);
        assert.throws(() => new SavedDataEraser({ ...ok, soundVolumeStorage: null }), /soundVolumeStorage/);
        assert.doesNotThrow(() => new SavedDataEraser(ok));
    });

    it('キャンバスの側が読み込み中・処理中なら確認も出さずfalse', async () => {
        for (const state of [{ loading: true, busy: false }, { loading: false, busy: true }]) {
            const h = createHarness({ state });
            assert.equal(await h.eraser.eraseAll(), false);
            assert.deepEqual(h.calls, []);
        }
    });

    it('キャラクターの側だけが読み込み中・処理中でも、確認も beginErase も clearAll も1つも呼ばずfalse。後でもう一度消去できる', async () => {
        for (const characterState of [{ loading: true, busy: false }, { loading: false, busy: true }]) {
            const states = { characterState };
            const h = createHarness(states);
            assert.equal(await h.eraser.eraseAll(), false);
            assert.deepEqual(h.calls, []);
        }
        const characterState = { loading: true, busy: false };
        const h = createHarness({ characterState });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, []);
        characterState.loading = false;
        assert.equal(await h.eraser.eraseAll(), true);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, 'reload']);
    });

    it('音の側だけが読み込み中・処理中でも、確認も出さず何も呼ばずfalse', async () => {
        for (const soundState of [{ loading: true, busy: false }, { loading: false, busy: true }]) {
            const h = createHarness({ soundState });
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

    it('canvasLibrary.beginEraseが偽ならキャラクターと音の側を呼ばず、何も消さない', async () => {
        const h = createHarness({ beginErase: false });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase']);
    });

    it('3つのbeginEraseから最初のclearAllまで同じ同期区間（awaitを挟まない）で、続けて呼ばれる', async () => {
        const h = createHarness();
        await h.eraser.eraseAll();
        assert.equal(h.calls.includes('canvasClear'), true);
        assert.equal(h.calls.includes('canvasClear:late'), false);
        assert.equal(h.calls.includes('characterClear:late'), false);
        assert.equal(h.calls.indexOf('beginErase') + 1, h.calls.indexOf('characterBeginErase'));
        assert.equal(h.calls.includes('soundClear:late'), false);
        assert.equal(h.calls.indexOf('characterBeginErase') + 1, h.calls.indexOf('soundBeginErase'));
        assert.equal(h.calls.indexOf('soundBeginErase') + 1, h.calls.indexOf('canvasClear'));
    });

    it('成功：消す順は キャンバス→下絵→キャラクター→音→幅と高さ→精度→モード→音量。reloadPageを1回。failErase・reportFailureは呼ばない', async () => {
        const h = createHarness();
        assert.equal(await h.eraser.eraseAll(), true);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, 'reload']);
    });

    it('reloadPageが例外を投げたら3つのfailEraseを呼び、reportFailureを1回呼び、rejectせずfalse', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ reloadPage: () => { throw new Error('x'); } });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, 'reload', ...FAIL_TAIL]);
    });

    it('失敗時にreportFailureが例外を投げても、reportFailureは1回だけ・3つのfailEraseも1回ずつでrejectしない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({
            pngClear: () => false,
            reportFailure: () => { throw new Error('x'); }
        });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls.filter((c) => c === 'report'), ['report']);
        assert.equal(h.calls.filter((c) => c === 'failErase').length, 1);
        assert.equal(h.calls.filter((c) => c === 'characterFailErase').length, 1);
        assert.equal(h.calls.filter((c) => c === 'soundFailErase').length, 1);
    });

    it('failErase：キャンバスの側が例外を投げても、キャラクターと音の側とreportFailureを呼ぶ', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ pngClear: () => false, canvasFailErase: () => { throw new Error('x'); } });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls.slice(-4), FAIL_TAIL);
    });

    it('failErase：キャラクターの側が例外を投げても、音の側とreportFailureを呼ぶ（キャンバスの側は先に呼ばれている）', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ pngClear: () => false, characterFailErase: () => { throw new Error('x'); } });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls.slice(-4), FAIL_TAIL);
    });

    it('failErase：音の側が例外を投げても、reportFailureを呼ぶ', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ pngClear: () => false, soundFailErase: () => { throw new Error('x'); } });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls.slice(-4), FAIL_TAIL);
    });

    it('音の保存先の失敗（reject）でも残り（幅と高さ・精度・モード）は消して失敗し、3つのfailEraseとreportFailureを呼んで読み込み直さない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ soundClear: () => Promise.reject(new Error('x')) });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('予期しない例外（characterLibrary.beginEraseの例外）でも、3つのfailEraseとreportFailureを呼びrejectせずfalse。何も消さない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ characterBeginErase: () => { throw new Error('x'); } });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, ['confirm', 'beginErase', 'characterBeginErase', ...FAIL_TAIL]);
    });

    it('キャンバスの消去の失敗（reject）でも残りは消しにいき、3つのfailErase→reportFailure、reloadしない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ canvasClear: () => Promise.reject(new Error('x')) });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('キャンバスの消去の呼び出しが同期の例外を投げても、残りは消しにいって失敗', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ canvasClear: () => { throw new Error('x'); } });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('下絵の失敗でも残りは消して失敗', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ underlayClear: () => Promise.reject(new Error('x')) });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('キャラクターの保存先の失敗（reject）でも残り（幅と高さ・精度・モード）は消して失敗し、読み込み直さない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ characterClear: () => Promise.reject(new Error('x')) });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('幅と高さの失敗（falseを返す）で失敗', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ pngClear: () => false });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('精度の消去の失敗（falseを返す）で失敗し、読み込み直さない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ freehandClear: () => false });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('モードの消去の失敗（falseを返す）で失敗し、読み込み直さない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ modeClear: () => false });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('音量の消去の失敗（falseを返す）で失敗し、読み込み直さない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const h = createHarness({ volumeClear: () => false });
        assert.equal(await h.eraser.eraseAll(), false);
        assert.deepEqual(h.calls, [...OK_SEQUENCE, ...FAIL_TAIL]);
    });

    it('どの失敗でもrejectしない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const cases = [
            { canvasClear: () => Promise.reject(new Error('x')) },
            { underlayClear: () => { throw new Error('x'); } },
            { characterClear: () => { throw new Error('x'); } },
            { soundClear: () => { throw new Error('x'); } },
            { pngClear: () => { throw new Error('x'); } },
            { freehandClear: () => { throw new Error('x'); } },
            { modeClear: () => { throw new Error('x'); } },
            { volumeClear: () => { throw new Error('x'); } }
        ];
        for (const options of cases) {
            const h = createHarness(options);
            assert.equal(await h.eraser.eraseAll(), false);
            assert.equal(h.calls.filter((c) => c === 'failErase').length, 1);
            assert.equal(h.calls.filter((c) => c === 'characterFailErase').length, 1);
            assert.equal(h.calls.filter((c) => c === 'soundFailErase').length, 1);
            assert.equal(h.calls.filter((c) => c === 'report').length, 1);
            assert.equal(h.calls.includes('reload'), false);
        }
    });
});
