/**
 * 責務：CharacterCanvasLink の一覧の照会（listProjectCanvases）と、絵が無いパーツを後からつなぐ手順（linkMissingParts）を、偽の依存で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterCanvasLink } from '../../../js/character/edit/CharacterCanvasLink.js';

const ROWS = [
    { id: 'f1', kind: 'folder', name: 'Folder', ancestorIds: ['p1'] },
    { id: 'c1', kind: 'canvas', name: 'Alpha', ancestorIds: ['p1', 'f1'] },
    { id: 'c3', kind: 'canvas', name: 'Gamma', ancestorIds: ['p1'] }
];

/**
 * テスト対象と偽の依存を作る。
 * @param {object} [options] - 上書きする値（`omit` に省く依存の名前、`linked` に `partEditor.linkMissingParts` の結果、`shown`・`loaded`）
 * @returns {object}
 */
function setup(options = {}) {
    const calls = { link: [], keep: [] };
    const canvasLibrary = {
        getState: () => ({ loading: false, rows: [], project: options.noProject ? null : { id: 'p1' }, openCanvasId: null }),
        describeContainer: (id) => (id === 'p1' ? { rows: ROWS } : null),
        openCanvas: () => Promise.resolve(true)
    };
    const characterLibrary = {
        listDocuments: () => [],
        getState: () => ({ openCharacterName: 'hero' })
    };
    const deps = {
        canvasLibrary,
        characterLibrary,
        switchToVector: () => true,
        partEditor: {
            linkMissingParts: (args) => {
                calls.link.push(args);
                if (options.onLink) options.onLink(args);
                return options.linked === undefined ? null : options.linked;
            }
        },
        marks: {
            isLoaded: () => options.loaded !== false,
            keepMarks: (changes) => {
                calls.keep.push(changes);
                if (options.keepThrows) throw new Error('keep failed');
                return true;
            }
        },
        toNameKey: (name) => String(name).toLowerCase(),
        isShown: () => options.shown !== false
    };
    for (const key of options.omit ?? []) {
        delete deps[key];
    }
    return { link: new CharacterCanvasLink(deps), calls };
}

describe('CharacterCanvasLink.listProjectCanvases', () => {
    it('開いているプロジェクトの全部のキャンバスを行の並びで返す', () => {
        const { link } = setup();
        assert.deepEqual(link.listProjectCanvases(), [
            { id: 'c1', name: 'Alpha' },
            { id: 'c3', name: 'Gamma' }
        ]);
    });

    it('プロジェクトが無ければ空の配列', () => {
        const { link } = setup({ noProject: true });
        assert.deepEqual(link.listProjectCanvases(), []);
    });
});

describe('CharacterCanvasLink.linkMissingParts', () => {
    const LINKED = { characterId: 'ch1', before: { parts: [1] }, after: { parts: [2] } };

    it('つないだら keepMarks に前後の中身と開いているキャラクターの名前を渡す', () => {
        const { link, calls } = setup({ linked: LINKED });
        assert.equal(link.linkMissingParts(), true);
        assert.deepEqual(calls.keep, [[{ id: 'ch1', name: 'hero', before: LINKED.before, after: LINKED.after }]]);
        const args = calls.link[0];
        assert.deepEqual(args.projectCanvases().map((canvas) => canvas.id), ['c1', 'c3']);
        assert.equal(args.toNameKey('ABC'), 'abc');
    });

    it('keepMarks が例外を出しても true を返し、console.warn する', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const { link, calls } = setup({ linked: LINKED, keepThrows: true });
        assert.equal(link.linkMissingParts(), true);
        assert.equal(calls.keep.length, 1);
        assert.equal(warn.mock.callCount(), 1);
    });

    it('変わらなければ keepMarks を呼ばず false', () => {
        const { link, calls } = setup({ linked: null });
        assert.equal(link.linkMissingParts(), false);
        assert.equal(calls.keep.length, 0);
    });

    it('キャラクターエディタを出していないときは何もしない', () => {
        const { link, calls } = setup({ linked: LINKED, shown: false });
        assert.equal(link.linkMissingParts(), false);
        assert.equal(calls.link.length, 0);
        assert.equal(calls.keep.length, 0);
    });

    it('印の控えを読み終えていないときは何もしない', () => {
        const { link, calls } = setup({ linked: LINKED, loaded: false });
        assert.equal(link.linkMissingParts(), false);
        assert.equal(calls.link.length, 0);
    });

    it('依存が1つでも無ければ何もしない', () => {
        for (const key of ['partEditor', 'marks', 'toNameKey', 'isShown']) {
            const { link } = setup({ linked: LINKED, omit: [key] });
            assert.equal(link.linkMissingParts(), false, key);
        }
    });

    it('つないでいる途中の入れ子の呼び出しは何もしない', () => {
        let nested;
        const holder = {};
        const { link, calls } = setup({
            linked: LINKED,
            onLink: () => {
                nested = holder.link.linkMissingParts();
            }
        });
        holder.link = link;
        assert.equal(link.linkMissingParts(), true);
        assert.equal(nested, false);
        assert.equal(calls.link.length, 1);
        assert.equal(link.linkMissingParts(), true);
        assert.equal(calls.link.length, 2);
    });
});
