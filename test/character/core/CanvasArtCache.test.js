/**
 * 責務: CanvasArtCache（一覧の状態に応じた絵の控え・開いているキャンバスの扱い・読み出し1回・世代による結果の破棄・通知）を、偽の読み出しと実物の図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasArtCache } from '../../../js/character/core/CanvasArtCache.js';
import { CANVAS_ART_STATUS } from '../../../js/character/core/CanvasArtRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 塗った四角のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} [extra] アイテムに足す項目
 * @returns {Object} アイテム
 */
function rect(id, extra = {}) {
    const shape = new Rect(0, 0, 10, 10, '#000000', 2, '#00ff00');
    shape.id = id;
    return { kind: 'shape', shape, ...extra };
}

/**
 * 外から解決できる Promise を作る。
 * @returns {{promise: Promise<*>, resolve: function(*): void}}
 */
function deferred() {
    let resolve;
    const promise = new Promise((r) => {
        resolve = r;
    });
    return { promise, resolve };
}

/**
 * 控えと、呼ばれた記録を持つ偽の依存を作る。
 * @param {Object} [options] `documents`（識別子 → 読み出しの結果。関数も可）・`openItems`
 * @returns {{cache: CanvasArtCache, reads: Array<string>, notices: {count: number}, openCalls: {count: number}}}
 */
function setup({ documents = {}, openItems = [rect('open')] } = {}) {
    const reads = [];
    const notices = { count: 0 };
    const openCalls = { count: 0 };
    const cache = new CanvasArtCache({
        readCanvasDocument: (id) => {
            reads.push(id);
            const value = documents[id];
            return typeof value === 'function' ? value() : Promise.resolve(value ?? null);
        },
        getOpenItems: () => {
            openCalls.count += 1;
            return openItems;
        },
        measureShapesBounds: () => ({ minX: 0, minY: 0, maxX: 10, maxY: 10 }),
        measureShapesGeometryBounds: () => ({ minX: 1, minY: 1, maxX: 9, maxY: 9 }),
    });
    cache.onChange(() => {
        notices.count += 1;
    });
    return { cache, reads, notices, openCalls };
}

/**
 * 一覧の状態を作る。
 * @param {Array<string>} ids キャンバスの識別子
 * @param {string|null} openCanvasId 開いているキャンバス
 * @param {boolean} [loading=false] 読み込み中か
 * @returns {Object} 一覧の状態
 */
function state(ids, openCanvasId, loading = false) {
    return { loading, openCanvasId, canvases: ids.map((id) => ({ id })) };
}

/**
 * 待っている読み出しを進める。
 * @returns {Promise<void>}
 */
async function flush() {
    await new Promise((resolve) => setImmediate(resolve));
}

describe('CanvasArtCache.resolve', () => {
    it('一覧が読み込み中なら loading で、控えない（読み出しも始めない）', () => {
        const { cache, reads } = setup();
        cache.syncCanvases(state(['a'], null, true));
        assert.equal(cache.resolve('a').status, CANVAS_ART_STATUS.LOADING);
        assert.deepEqual(reads, []);
        cache.syncCanvases(state(['a'], 'a'));
        assert.equal(cache.resolve('a').status, CANVAS_ART_STATUS.READY);
    });

    it('開いているキャンバスの控えは、線を含まない外枠を注入の結果で持つ（loading・missing は null）', () => {
        const { cache } = setup();
        cache.syncCanvases(state(['a'], 'a'));
        assert.deepEqual(cache.resolve('a').geometryBounds, { minX: 1, minY: 1, maxX: 9, maxY: 9 });
        assert.equal(cache.resolve('zzz').geometryBounds, null);
        cache.syncCanvases(state(['a'], 'a', true));
        assert.equal(cache.resolve('a').geometryBounds, null);
    });

    it('一覧に無いキャンバスは missing', () => {
        const { cache, reads } = setup();
        cache.syncCanvases(state(['a'], 'a'));
        assert.equal(cache.resolve('zzz').status, CANVAS_ART_STATUS.MISSING);
        assert.deepEqual(reads, []);
    });

    it('開いているキャンバスは readCanvasDocument を呼ばず getOpenItems から作る', () => {
        const { cache, reads, openCalls } = setup();
        cache.syncCanvases(state(['a', 'b'], 'a'));
        const art = cache.resolve('a');
        assert.equal(art.status, CANVAS_ART_STATUS.READY);
        assert.equal(art.shapes.length, 1);
        assert.deepEqual(reads, []);
        assert.equal(openCalls.count, 1);
        assert.equal(cache.resolve('a'), art);
        assert.equal(openCalls.count, 1);
    });

    it('ほかのキャンバスは loading を返し、読めたら ready で通知する', async () => {
        const { cache, reads, notices } = setup({ documents: { b: { ok: true, items: [rect('x'), rect('y')] } } });
        cache.syncCanvases(state(['a', 'b'], 'a'));
        const before = notices.count;
        assert.equal(cache.resolve('b').status, CANVAS_ART_STATUS.LOADING);
        await flush();
        const art = cache.resolve('b');
        assert.equal(art.status, CANVAS_ART_STATUS.READY);
        assert.equal(art.shapes.length, 2);
        assert.equal(notices.count, before + 1);
        assert.deepEqual(reads, ['b']);
    });

    it('読み出しが null・ok が偽・失敗なら missing', async () => {
        const { cache } = setup({
            documents: {
                n: null,
                f: { ok: false, items: [] },
                r: () => Promise.reject(new Error('x')),
            },
        });
        cache.syncCanvases(state(['n', 'f', 'r'], null));
        cache.resolve('n');
        cache.resolve('f');
        cache.resolve('r');
        await flush();
        assert.equal(cache.resolve('n').status, CANVAS_ART_STATUS.MISSING);
        assert.equal(cache.resolve('f').status, CANVAS_ART_STATUS.MISSING);
        assert.equal(cache.resolve('r').status, CANVAS_ART_STATUS.MISSING);
    });

    it('見えている図形が0個なら empty', async () => {
        const { cache } = setup({ documents: { b: { ok: true, items: [rect('x', { visible: false })] } } });
        cache.syncCanvases(state(['b'], null));
        cache.resolve('b');
        await flush();
        assert.equal(cache.resolve('b').status, CANVAS_ART_STATUS.EMPTY);
    });

    it('同じ識別子を何回引いても読み出しは1回', async () => {
        const { cache, reads } = setup({ documents: { b: { ok: true, items: [rect('x')] } } });
        cache.syncCanvases(state(['b'], null));
        cache.resolve('b');
        cache.resolve('b');
        await flush();
        cache.resolve('b');
        assert.deepEqual(reads, ['b']);
    });
});

describe('CanvasArtCache.handleModeChange', () => {
    it('真なら控えを捨てて読み直し、通知する', async () => {
        const { cache, reads, notices } = setup({ documents: { b: { ok: true, items: [rect('x')] } } });
        cache.syncCanvases(state(['b'], null));
        cache.resolve('b');
        await flush();
        const before = notices.count;
        cache.handleModeChange(true);
        assert.equal(notices.count, before + 1);
        assert.equal(cache.resolve('b').status, CANVAS_ART_STATUS.LOADING);
        await flush();
        assert.deepEqual(reads, ['b', 'b']);
    });

    it('偽では何もしない', async () => {
        const { cache, reads, notices } = setup({ documents: { b: { ok: true, items: [rect('x')] } } });
        cache.syncCanvases(state(['b'], null));
        cache.resolve('b');
        await flush();
        const before = notices.count;
        cache.handleModeChange(false);
        assert.equal(notices.count, before);
        assert.equal(cache.resolve('b').status, CANVAS_ART_STATUS.READY);
        assert.deepEqual(reads, ['b']);
    });

    it('作り直しの前に始めた読み出しの結果は捨てる', async () => {
        const first = deferred();
        const second = deferred();
        const queue = [first, second];
        const { cache } = setup({ documents: { b: () => queue.shift().promise } });
        cache.syncCanvases(state(['b'], null));
        cache.resolve('b');
        cache.handleModeChange(true);
        cache.resolve('b');
        first.resolve({ ok: true, items: [rect('old1'), rect('old2')] });
        await flush();
        assert.equal(cache.resolve('b').status, CANVAS_ART_STATUS.LOADING);
        second.resolve({ ok: true, items: [rect('new')] });
        await flush();
        const art = cache.resolve('b');
        assert.equal(art.status, CANVAS_ART_STATUS.READY);
        assert.equal(art.shapes.length, 1);
    });
});

describe('CanvasArtCache.syncCanvases', () => {
    it('一覧から消えた控えは捨てて、次の resolve で missing', async () => {
        const { cache, notices } = setup({ documents: { b: { ok: true, items: [rect('x')] } } });
        cache.syncCanvases(state(['b'], null));
        cache.resolve('b');
        await flush();
        const before = notices.count;
        cache.syncCanvases(state([], null));
        assert.ok(notices.count > before);
        assert.equal(cache.resolve('b').status, CANVAS_ART_STATUS.MISSING);
    });

    it('読み出し中に一覧から消えたら結果を捨てる', async () => {
        const pending = deferred();
        const { cache } = setup({ documents: { b: () => pending.promise } });
        cache.syncCanvases(state(['b'], null));
        cache.resolve('b');
        cache.syncCanvases(state([], null));
        pending.resolve({ ok: true, items: [rect('x')] });
        await flush();
        assert.equal(cache.resolve('b').status, CANVAS_ART_STATUS.MISSING);
    });

    it('読み込み中かどうかが変わったら通知する・同じなら通知しない', () => {
        const { cache, notices } = setup();
        cache.syncCanvases(state([], null, true));
        const before = notices.count;
        cache.syncCanvases(state([], null, true));
        assert.equal(notices.count, before);
        cache.syncCanvases(state(['a'], 'a'));
        assert.equal(notices.count, before + 1);
    });
});

describe('CanvasArtCache.onChange', () => {
    it('リスナーが例外を投げても、ほかのリスナーへ通知する', (t) => {
        const { cache } = setup();
        t.mock.method(console, 'warn', () => {});
        let called = false;
        cache.onChange(() => {
            throw new Error('boom');
        });
        cache.onChange(() => {
            called = true;
        });
        cache.handleModeChange(true);
        assert.equal(called, true);
    });
});
