/**
 * 責務：SoundLibrary の起動・追加と差し替え・削除・選択・プロジェクトの切り替え・受理・中身の読み出しを、公開APIだけを通して検証する。
 * メモリ上の偽の保存先と、偽の処理中の貸し出しを使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundLibrary } from '../../../js/sound/edit/SoundLibrary.js';

const PROJECTS = [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }];

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 音の軽い値を作る。
 * @param {string} id - 識別子
 * @param {string} name - ファイル名
 * @param {string} [projectId='p1'] - プロジェクト
 * @param {number} [revision=1] - 版
 * @returns {object}
 */
function snd(id, name, projectId = 'p1', revision = 1) {
    return { id, projectId, name, kind: 'wav', revision };
}

/**
 * メモリ上の偽の保存先を作る（`SoundStorage` と同じ公開操作）。
 * @param {object[]} [sounds] - 初期の軽い値（中身は `content-<id>`）
 * @returns {object} 偽の保存先（状態と失敗の指定は `state`）
 */
function createFakeStorage(sounds = []) {
    const state = {
        summaries: new Map(sounds.map((sound) => [sound.id, { ...sound }])),
        contents: new Map(sounds.map((sound) => [sound.id, `content-${sound.id}`])),
        failOpen: false, failGet: false, failPut: false, failDelete: false, deleteCalls: []
    };
    return {
        state,
        open: async () => {
            if (state.failOpen) throw new Error('open');
        },
        getAllSummaries: async () => {
            if (state.failGet) throw new Error('get');
            return [...state.summaries.values()].map((summary) => ({ ...summary }));
        },
        putSound: async (summary, content) => {
            if (state.failPut) throw new Error('put');
            state.summaries.set(summary.id, { ...summary });
            state.contents.set(summary.id, content);
        },
        getSoundWithContent: async (id) => (state.summaries.has(id)
            ? { summary: { ...state.summaries.get(id) }, content: state.contents.get(id) }
            : null),
        deleteSounds: async (ids) => {
            state.deleteCalls.push([...ids]);
            if (state.failDelete) throw new Error('delete');
            for (const id of ids) {
                state.summaries.delete(id);
                state.contents.delete(id);
            }
        }
    };
}

/**
 * `canvasFileOperations.getState()` の形の状態を作る。
 * @param {string|null} [projectId='p1'] - 開いているプロジェクト
 * @param {object} [override] - 上書きする値
 * @returns {object}
 */
function fs(projectId = 'p1', override = {}) {
    const project = PROJECTS.find((candidate) => candidate.id === projectId) ?? null;
    return { loading: false, busy: false, canManage: true, projects: PROJECTS, project, ...override };
}

/**
 * 起動済みの音の一覧を作る。処理中の貸し出しは、本物と同じく処理中を通知する。
 * @param {object} [options] - 初期状態
 * @param {object[]} [options.sounds] - 初期の音
 * @param {Function} [options.switchProject] - 注入の `switchProject`
 * @param {(storage: object) => void} [options.prepare] - 起動前の保存先の設定
 * @returns {Promise<{storage: object, library: SoundLibrary, switched: string[], tasks: object}>}
 */
async function setup({ sounds = [], switchProject, prepare } = {}) {
    const storage = createFakeStorage(sounds);
    if (prepare) prepare(storage);
    const switched = [];
    const tasks = { count: 0 };
    let nextId = 0;
    let library;
    library = new SoundLibrary({
        storage,
        runExclusiveTask: async (task) => {
            tasks.count += 1;
            library.handleFileStateChange(fs('p1', { busy: true }));
            try {
                return { accepted: true, value: await task() };
            } finally {
                library.handleFileStateChange(fs('p1'));
            }
        },
        switchProject: switchProject ?? (async (id) => { switched.push(id); return true; }),
        createId: () => `new-${++nextId}`
    });
    library.handleFileStateChange(fs());
    await library.start();
    return { storage, library, switched, tasks };
}

/**
 * 一覧の名前を返す。
 * @param {SoundLibrary} library - 音の一覧
 * @returns {string[]}
 */
function names(library) {
    return library.getState().sounds.map((sound) => sound.name);
}

describe('SoundLibrary 起動', () => {
    it('開いているプロジェクトの音を名前順で出す。無いプロジェクトの音は一番目に出る', async () => {
        const { library } = await setup({ sounds: [snd('a', 'b.wav'), snd('b', 'a.wav', 'gone'), snd('c', 'c.wav', 'p2')] });
        assert.deepEqual(names(library), ['a.wav', 'b.wav']);
        assert.equal(library.getState().loading, false);
        assert.equal(library.getState().selectedId, null);
    });

    it('開けない・読めないときは unavailable で空。読み込みは終わり、putSound は failed', async (t) => {
        silenceWarn(t);
        for (const key of ['failOpen', 'failGet']) {
            const { library } = await setup({ sounds: [snd('a', 'a.wav')], prepare: (storage) => { storage.state[key] = true; } });
            assert.equal(library.getState().loading, false);
            assert.equal(library.getState().issue, 'unavailable');
            assert.deepEqual(names(library), []);
            assert.equal(library.canImport(), true);
            assert.deepEqual(await library.putSound({ name: 'x.wav', kind: 'wav', content: 'x' }), { result: 'failed', id: null });
        }
    });

    it('形の崩れた値は一覧に出さず、保存先からは消さない', async (t) => {
        silenceWarn(t);
        const { library, storage } = await setup({ sounds: [snd('a', 'a.wav'), { id: 'bad', projectId: 'p1' }] });
        assert.deepEqual(names(library), ['a.wav']);
        assert.equal(storage.state.summaries.size, 2);
    });
});

describe('SoundLibrary 追加と差し替え', () => {
    it('追加は revision 1 で開いているプロジェクトに書く', async () => {
        const { library, storage } = await setup();
        assert.deepEqual(await library.putSound({ name: 'a.wav', kind: 'wav', content: 'A' }), { result: 'added', id: 'new-1' });
        assert.deepEqual(storage.state.summaries.get('new-1'), snd('new-1', 'a.wav'));
        assert.deepEqual(names(library), ['a.wav']);
    });

    it('同じ名前は識別子が同じで revision が増え、名前とプロジェクトが新しくなる', async () => {
        const { library, storage } = await setup({ sounds: [snd('a', 'shot.wav', 'gone', 3)] });
        assert.deepEqual(await library.putSound({ name: 'SHOT.wav', kind: 'wav', content: 'B' }), { result: 'replaced', id: 'a' });
        assert.deepEqual(storage.state.summaries.get('a'), snd('a', 'SHOT.wav', 'p1', 4));
        assert.equal(storage.state.contents.get('a'), 'B');
    });

    it('差し替えに失敗したら、前の軽い値と中身が残る', async (t) => {
        silenceWarn(t);
        const { library, storage } = await setup({ sounds: [snd('a', 'shot.wav')] });
        storage.state.failPut = true;
        assert.deepEqual(await library.putSound({ name: 'SHOT.wav', kind: 'wav', content: 'B' }), { result: 'failed', id: null });
        assert.deepEqual(names(library), ['shot.wav']);
        assert.equal(library.getState().sounds[0].revision, 1);
        assert.equal((await library.readContent('a')).content, 'content-a');
    });

    it('処理中でも putSound と finishImport は働き、知らせと選択が決まる', async () => {
        const { library } = await setup({ sounds: [snd('a', 'z.wav')] });
        library.handleFileStateChange(fs('p1', { busy: true }));
        const added = await library.putSound({ name: 'b.wav', kind: 'wav', content: 'B' });
        const replaced = await library.putSound({ name: 'z.wav', kind: 'wav', content: 'Z' });
        library.finishImport({ importedIds: [replaced.id, added.id], replacedCount: 1 });
        assert.equal(library.getState().selectedId, added.id);
        assert.deepEqual(library.getState().notice, { kind: 'imported', importedCount: 2, replacedCount: 1 });
    });

    it('選んでいる音は読み込みの後も残り、0件なら知らせを出さない', async () => {
        const { library } = await setup({ sounds: [snd('a', 'z.wav')] });
        library.select('a');
        library.finishImport({ importedIds: [], replacedCount: 0 });
        assert.equal(library.getState().selectedId, 'a');
        assert.equal(library.getState().notice, null);
    });

    it('canManage が偽なら受理するが、書かずに failed', async () => {
        const { library, storage } = await setup();
        library.handleFileStateChange(fs('p1', { canManage: false }));
        assert.equal(library.canImport(), true);
        assert.equal(library.getState().issue, 'unavailable');
        assert.equal((await library.putSound({ name: 'a.wav', kind: 'wav', content: 'A' })).result, 'failed');
        assert.equal(storage.state.summaries.size, 0);
    });
});

describe('SoundLibrary 削除と選択', () => {
    const SOUNDS = [snd('a', 'a.wav'), snd('b', 'b.wav'), snd('c', 'c.wav')];

    it('select と moveSelection', async () => {
        const { library } = await setup({ sounds: SOUNDS });
        assert.equal(library.select('none'), false);
        library.moveSelection(1);
        assert.equal(library.getState().selectedSound.name, 'a.wav');
        library.moveSelection(1);
        assert.equal(library.getState().selectedId, 'b');
    });

    it('選んでいる音を消すと次を選ぶ。確認には名前を渡し、処理中を借りる', async () => {
        const { library, storage, tasks } = await setup({ sounds: SOUNDS });
        library.select('b');
        const asked = [];
        assert.equal(await library.requestDelete('b', (name) => { asked.push(name); return true; }), true);
        assert.deepEqual(asked, ['b.wav']);
        assert.equal(tasks.count, 1);
        assert.equal(library.getState().selectedId, 'c');
        assert.equal(storage.state.summaries.has('b'), false);
    });

    it('削除に失敗したら残して知らせる', async (t) => {
        silenceWarn(t);
        const { library, storage } = await setup({ sounds: SOUNDS });
        library.select('a');
        storage.state.failDelete = true;
        assert.equal(await library.requestDelete('a', () => true), false);
        assert.deepEqual(names(library), ['a.wav', 'b.wav', 'c.wav']);
        assert.equal(library.getState().selectedId, 'a');
        assert.deepEqual(library.getState().notice, { kind: 'deleteFailed' });
    });

    it('受理できない間と一覧に無い識別子では確認を呼ばない。「いいえ」なら消さない', async () => {
        const { library, storage, tasks } = await setup({ sounds: SOUNDS });
        let asked = 0;
        /**
         * 呼ばれた回数を数えて「はい」を返す確認。
         * @returns {boolean}
         */
        const yes = () => { asked += 1; return true; };
        assert.equal(await library.requestDelete('none', yes), false);
        library.handleFileStateChange(fs('p1', { busy: true }));
        assert.equal(await library.requestDelete('a', yes), false);
        library.handleFileStateChange(fs('p1', { loading: true }));
        assert.equal(await library.requestDelete('a', yes), false);
        assert.equal(asked, 0);
        library.handleFileStateChange(fs());
        assert.equal(await library.requestDelete('a', () => false), false);
        assert.equal(tasks.count, 0);
        assert.equal(storage.state.deleteCalls.length, 0);
    });
});

describe('SoundLibrary プロジェクトと受理', () => {
    const SOUNDS = [snd('a', 'a.wav'), snd('c', 'c.wav', 'p2')];

    it('プロジェクトが変わると追いつき、選択が外れる。途中の null では外さない', async () => {
        const { library } = await setup({ sounds: SOUNDS });
        library.select('a');
        library.handleFileStateChange(fs(null));
        library.handleFileStateChange(fs('p1'));
        assert.equal(library.getState().selectedId, 'a');
        library.handleFileStateChange(fs('p2'));
        assert.deepEqual(names(library), ['c.wav']);
        assert.equal(library.getState().selectedId, null);
    });

    it('switchProject の受理と canSwitchProject は同じ答え', async () => {
        const { library, switched } = await setup({ sounds: SOUNDS });
        for (const override of [{ busy: true }, { loading: true }, { canManage: false }]) {
            library.handleFileStateChange(fs('p1', override));
            assert.equal(library.getState().canSwitchProject, false);
            assert.equal(await library.switchProject('p2'), false);
        }
        assert.deepEqual(switched, []);
        library.handleFileStateChange(fs());
        assert.equal(library.getState().canSwitchProject, true);
        assert.equal(await library.switchProject('p1'), false);
        assert.equal(await library.switchProject('p2'), true);
        assert.deepEqual(switched, ['p2']);
    });

    it('注入の switchProject が偽・例外なら一覧と選択は変わらない', async (t) => {
        silenceWarn(t);
        for (const switchProject of [async () => false, async () => { throw new Error('x'); }]) {
            const { library } = await setup({ sounds: SOUNDS, switchProject });
            library.select('a');
            assert.equal(await library.switchProject('p2'), false);
            assert.deepEqual(names(library), ['a.wav']);
            assert.equal(library.getState().selectedId, 'a');
        }
    });

    it('読み込み中・処理中は canImport が偽で、選べない', async () => {
        const { library } = await setup({ sounds: SOUNDS });
        for (const override of [{ busy: true }, { loading: true }]) {
            library.handleFileStateChange(fs('p1', override));
            assert.equal(library.canImport(), false);
            assert.equal(library.select('a'), false);
        }
        library.handleFileStateChange(fs());
        assert.equal(library.canImport(), true);
        const fresh = new SoundLibrary({ storage: createFakeStorage(), runExclusiveTask: async () => ({ accepted: false }), switchProject: async () => false });
        fresh.handleFileStateChange(fs());
        assert.equal(fresh.canImport(), false);
    });

    it('readContent は版と中身の組を返し、一覧に無ければ null', async () => {
        const { library } = await setup({ sounds: [snd('a', 'a.wav', 'p1', 5)] });
        assert.deepEqual(await library.readContent('a'), { id: 'a', revision: 5, kind: 'wav', content: 'content-a' });
        assert.equal(await library.readContent('none'), null);
    });

    it('リスナーの例外で残りを止めない', async (t) => {
        silenceWarn(t);
        const { library } = await setup();
        let called = 0;
        library.onChange(() => { throw new Error('x'); });
        library.onChange(() => { called += 1; });
        library.handleFileStateChange(fs());
        assert.equal(called, 1);
    });
});
