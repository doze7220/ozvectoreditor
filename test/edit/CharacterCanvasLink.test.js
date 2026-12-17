/**
 * 責務：CharacterCanvasLink の置くキャンバスの並び・削除の確認の文・パーツのキャンバスを開く手順と知らせを、偽の canvasLibrary・characterLibrary で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterCanvasLink } from '../../js/edit/CharacterCanvasLink.js';

const ROWS = [
    { id: 'f1', kind: 'folder', name: 'Folder', ancestorIds: ['p1'] },
    { id: 'c1', kind: 'canvas', name: 'Alpha', ancestorIds: ['p1', 'f1'] },
    { id: 'c2', kind: 'canvas', name: 'Beta', ancestorIds: ['p1', 'f1'] },
    { id: 'c3', kind: 'canvas', name: 'Gamma', ancestorIds: ['p1'] }
];

/**
 * 偽の canvasLibrary を作る。
 * @param {object} [options] - 上書きする値
 * @returns {object}
 */
function createFakeCanvasLibrary(options = {}) {
    const state = {
        loading: false,
        rows: [{ id: 'shown' }],
        project: { id: 'p1' },
        openCanvasId: 'c3',
        ...options.state
    };
    const fake = {
        openCalls: [],
        getState: () => state,
        describeContainer: (id) => (id === 'p1' ? { rows: ROWS } : null),
        openCanvas: (id) => {
            fake.openCalls.push(id);
            return options.openCanvas ? options.openCanvas(id) : Promise.resolve(true);
        }
    };
    return fake;
}

/**
 * 偽の characterLibrary を作る。
 * @param {object[]} documents - 一覧
 * @returns {object}
 */
function createFakeCharacterLibrary(documents = []) {
    return { listDocuments: () => documents };
}

/**
 * テスト対象と偽の依存を作る。
 * @param {object} [options] - 上書きする値
 * @returns {{link: CharacterCanvasLink, canvasLibrary: object, switchCalls: number[], changes: number[]}}
 */
function setup(options = {}) {
    const canvasLibrary = createFakeCanvasLibrary(options);
    const switchCalls = [];
    const link = new CharacterCanvasLink({
        canvasLibrary,
        characterLibrary: createFakeCharacterLibrary(options.documents),
        switchToVector: () => {
            switchCalls.push(1);
            return true;
        }
    });
    const changes = [];
    link.onChange(() => changes.push(1));
    return { link, canvasLibrary, switchCalls, changes };
}

describe('CharacterCanvasLink', () => {
    describe('getPaletteState / listPlacementCanvases', () => {
        it('一覧の読み込み中・行と、知らせ(最初は null)を返す', () => {
            const { link } = setup({ state: { loading: true } });
            assert.deepEqual(link.getPaletteState(), { loading: true, rows: [{ id: 'shown' }], notice: null });
        });

        it('キャンバスは自分だけ、フォルダは中のキャンバスの逆順(置く順)', () => {
            const { link } = setup();
            assert.deepEqual(link.listPlacementCanvases('c3'), [{ id: 'c3', name: 'Gamma' }]);
            assert.deepEqual(link.listPlacementCanvases('f1'), [{ id: 'c2', name: 'Beta' }, { id: 'c1', name: 'Alpha' }]);
        });

        it('プロジェクトが無い・行に無い識別子は空', () => {
            assert.deepEqual(setup({ state: { project: null } }).link.listPlacementCanvases('c1'), []);
            assert.deepEqual(setup().link.listPlacementCanvases('none'), []);
        });
    });

    describe('describeCanvasUsage', () => {
        const documents = [
            { id: 'k1', name: 'Hero', document: { parts: [{ canvasId: 'c1' }] } },
            { id: 'k2', name: 'Enemy', document: { parts: [{ canvasId: 'c3' }] } }
        ];

        it('使っていれば名前を出した文を返す', () => {
            const { link } = setup({ documents });
            assert.equal(link.describeCanvasUsage('c1'), 'キャラクター「Hero」で使っています。');
            assert.equal(link.describeCanvasUsage('f1'), 'キャラクター「Hero」で使っています。');
        });

        it('使っていなければ空の文字列', () => {
            const { link } = setup({ documents });
            assert.equal(link.describeCanvasUsage('c2'), '');
            assert.equal(setup({ state: { project: null }, documents }).link.describeCanvasUsage('c1'), '');
        });
    });

    describe('openFromPart', () => {
        const hit = { canvasId: 'c1', canvasName: 'Alpha', openable: true };

        it('開いているキャンバスは openCanvas を呼ばず切り替えるだけ', async () => {
            const { link, canvasLibrary, switchCalls } = setup({ state: { openCanvasId: 'c1' } });
            assert.equal(await link.openFromPart(hit), true);
            assert.deepEqual(canvasLibrary.openCalls, []);
            assert.equal(switchCalls.length, 1);
        });

        it('別のキャンバスは openCanvas の後に切り替える', async () => {
            const { link, canvasLibrary, switchCalls } = setup();
            assert.equal(await link.openFromPart(hit), true);
            assert.deepEqual(canvasLibrary.openCalls, ['c1']);
            assert.equal(switchCalls.length, 1);
        });

        it('開けなければ切り替えず、知らせを出して通知する。次に開くと消える', async () => {
            const { link, switchCalls, changes } = setup({ openCanvas: () => Promise.resolve(false) });
            assert.equal(await link.openFromPart(hit), false);
            assert.equal(switchCalls.length, 0);
            assert.deepEqual(link.getPaletteState().notice, { kind: 'canvasOpenFailed', name: 'Alpha' });
            assert.equal(changes.length, 1);
            await link.openFromPart(hit);
            assert.deepEqual(link.getPaletteState().notice, { kind: 'canvasOpenFailed', name: 'Alpha' });
        });

        it('次に開くとき、成功すれば知らせを消して通知する', async () => {
            let result = false;
            const { link, changes } = setup({ openCanvas: () => Promise.resolve(result) });
            await link.openFromPart(hit);
            result = true;
            await link.openFromPart(hit);
            assert.equal(link.getPaletteState().notice, null);
            assert.equal(changes.length, 2);
        });

        it('openable が偽・hit が無いときは何もしない', async () => {
            const { link, canvasLibrary, switchCalls } = setup();
            assert.equal(await link.openFromPart({ ...hit, openable: false }), false);
            assert.equal(await link.openFromPart(null), false);
            assert.deepEqual(canvasLibrary.openCalls, []);
            assert.equal(switchCalls.length, 0);
        });

        it('開く途中の2回目は何もしない', async () => {
            let release;
            const { link, canvasLibrary, switchCalls } = setup({
                openCanvas: () => new Promise((resolve) => { release = resolve; })
            });
            const first = link.openFromPart(hit);
            assert.equal(await link.openFromPart(hit), false);
            release(true);
            assert.equal(await first, true);
            assert.deepEqual(canvasLibrary.openCalls, ['c1']);
            assert.equal(switchCalls.length, 1);
        });

        it('openCanvas が例外でも開く途中の印は戻り、知らせを出す', async () => {
            const { link } = setup({ openCanvas: () => Promise.reject(new Error('x')) });
            const originalWarn = console.warn;
            console.warn = () => {};
            try {
                assert.equal(await link.openFromPart(hit), false);
            } finally {
                console.warn = originalWarn;
            }
            assert.deepEqual(link.getPaletteState().notice, { kind: 'canvasOpenFailed', name: 'Alpha' });
        });
    });
});
