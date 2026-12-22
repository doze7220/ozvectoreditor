/**
 * 責務: CanvasFileOperationsの開く（ファイル）で名前がぶつかったときの流れ（確かめ・小窓・上書き・リネーム・キャンセル・結果の扱い）を、
 * 注入する依存の偽物と公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { Line } from '../../../js/common/shapes/Line.js';

/** 空でない正しい、`source`入りのスプライトのJSの中身。 */
const VALID_TEXT = makeSourceText(DocumentSerializer.serialize([new Line(0, 0, 10, 10, '#000000', 2)]));

/**
 * `source` を差し替えたスプライトのJSのテキストを作る。
 * @param {object} source - `source` に入れる値
 * @returns {string} JSのテキスト
 */
function makeSourceText(source) {
    return CodeExporter.toModuleText({ ...SpriteSerializer.serialize([]), source });
}

/**
 * 注入する依存の偽物一式と、呼び出しの記録を新しく作る。
 * @param {Object} [options] - 振る舞いの指定
 * @param {Function} [options.check] - `(name) => checkNewCanvasName の結果`（既定はぶつからない）
 * @param {string[]} [options.answers] - 小窓の答えを順に返す
 * @param {Array<string|null>} [options.prompts] - リネームの欄の結果を順に返す
 * @param {boolean} [options.overwriteResult] - 上書きの戻り値
 * @param {boolean} [options.createResult] - 作成の戻り値
 * @param {string|null} [options.issue] - `getState().issue`
 * @returns {Object} 偽物を注入した CanvasFileOperations と記録
 */
function createHarness({ check, answers = [], prompts = [], overwriteResult = true, createResult = true, issue = null } = {}) {
    const log = { created: [], overwritten: [], asked: [], promptInitials: [], busyDuringAsk: [] };
    const fileIO = {
        getFileName: (file) => file.name,
        readText: (file) => Promise.resolve(file.text),
        toCanvasName: (name) => name.replace(/\.[^.]+$/, ''),
    };
    const canvasLibrary = {
        getState: () => ({
            loading: false, busy: false, canManage: true, openCanvasId: 'c', openCanvasName: 'C',
            canvases: [], issue, hasSaveProblem: false,
        }),
        onChange: () => {},
        checkNewCanvasName: check ?? ((name) => ({ name, conflict: null, projectName: 'P', suggestion: null })),
        createCanvasFromShapes: (name, items, options) => {
            log.created.push({ name, items, options });
            return Promise.resolve(createResult);
        },
        overwriteCanvasFromShapes: (id, items) => {
            log.overwritten.push({ id, items });
            return Promise.resolve(overwriteResult);
        },
    };
    let ops = null;
    const askNameConflict = (info) => {
        log.asked.push(info);
        log.busyDuringAsk.push(ops.getState().busy);
        return Promise.resolve(answers.shift());
    };
    const promptCanvasName = (initial) => {
        log.promptInitials.push(initial);
        return prompts.shift();
    };
    ops = new CanvasFileOperations({
        fileIO, canvasLibrary, inserter: {}, model: { getItems: () => [] },
        prepareInsert: () => {}, askNameConflict, promptCanvasName,
    });
    return { ops, log };
}

/**
 * ぶつかる結果を返す `checkNewCanvasName` の偽物を作る（名前が `taken` のときだけぶつかる）。
 * @param {string} taken - ぶつかる名前
 * @returns {Function} 偽物
 */
function conflictOn(taken) {
    return (name) => (name === taken
        ? { name, conflict: { id: 'id-hero', name: 'hero' }, projectName: 'P', suggestion: `${name} 2` }
        : { name, conflict: null, projectName: 'P', suggestion: null });
}

const FILE = { name: 'Hero.js', text: VALID_TEXT };

describe('CanvasFileOperations 開く（ファイル）で名前がぶつかったとき', () => {
    it('ぶつからなければ小窓を出さず確かめた名前で作成する', async () => {
        const { ops, log } = createHarness();
        assert.equal(await ops.openFile({ name: 'a.js', text: VALID_TEXT }), true);
        assert.equal(log.asked.length, 0);
        assert.equal(log.created.length, 1);
        assert.equal(log.created[0].name, 'a');
        assert.equal(log.overwritten.length, 0);
    });

    it('［上書き］：overwriteCanvasFromShapes に識別子と図形が渡り、小窓の文言の元が渡る', async () => {
        const { ops, log } = createHarness({ check: conflictOn('Hero'), answers: ['overwrite'] });
        assert.equal(await ops.openFile(FILE), true);
        assert.deepEqual(log.asked, [{ projectName: 'P', canvasName: 'hero' }]);
        assert.equal(log.overwritten.length, 1);
        assert.equal(log.overwritten[0].id, 'id-hero');
        assert.equal(log.overwritten[0].items.length, 1);
        assert.equal(log.created.length, 0);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('［上書き］で一部の図形が読めなければ partialRead', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const partial = makeSourceText({
            ...DocumentSerializer.serialize([new Line(0, 0, 10, 10, '#000000', 2)]),
            shapes: [...DocumentSerializer.serialize([new Line(0, 0, 10, 10, '#000000', 2)]).shapes, { type: 'unknown-kind' }],
        });
        const { ops } = createHarness({ check: conflictOn('Hero'), answers: ['overwrite'] });
        assert.equal(await ops.openFile({ name: 'Hero.js', text: partial }), true);
        const notice = ops.getState().fileNotice;
        assert.equal(notice?.kind, 'partialRead');
        assert.equal(notice?.skippedCount, 1);
    });

    it('上書きが true なら issue が writeFailed でも readFailed を出さない', async () => {
        const { ops } = createHarness({ check: conflictOn('Hero'), answers: ['overwrite'], overwriteResult: true, issue: 'writeFailed' });
        assert.equal(await ops.openFile(FILE), true);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('上書きが false：issue が writeFailed なら通知なし、それ以外は readFailed', async () => {
        const failed = createHarness({ check: conflictOn('Hero'), answers: ['overwrite'], overwriteResult: false, issue: 'writeFailed' });
        assert.equal(await failed.ops.openFile(FILE), false);
        assert.equal(failed.ops.getState().fileNotice, null);
        const rejected = createHarness({ check: conflictOn('Hero'), answers: ['overwrite'], overwriteResult: false });
        assert.equal(await rejected.ops.openFile(FILE), false);
        assert.equal(rejected.ops.getState().fileNotice?.kind, 'readFailed');
    });

    it('［リネーム］：欄の初めの値は suggestion、確定した名前もぶつかれば小窓がもう一度出て、ぶつからなければその名前で作成', async () => {
        const check = (name) => {
            if (name === 'Hero') {
                return { name, conflict: { id: 'id-hero', name: 'hero' }, projectName: 'P', suggestion: 'Hero 2' };
            }
            if (name === 'taken') {
                return { name, conflict: { id: 'id-taken', name: 'taken' }, projectName: 'P', suggestion: 'taken 2' };
            }
            return { name, conflict: null, projectName: 'P', suggestion: null };
        };
        const { ops, log } = createHarness({ check, answers: ['rename', 'rename'], prompts: ['taken', 'fresh'] });
        assert.equal(await ops.openFile(FILE), true);
        assert.deepEqual(log.promptInitials, ['Hero 2', 'taken 2']);
        assert.deepEqual(log.asked, [
            { projectName: 'P', canvasName: 'hero' },
            { projectName: 'P', canvasName: 'taken' },
        ]);
        assert.equal(log.created.length, 1);
        assert.equal(log.created[0].name, 'fresh');
        assert.equal(log.overwritten.length, 0);
    });

    it('欄のキャンセルで何も作らず通知なし', async () => {
        const { ops, log } = createHarness({ check: conflictOn('Hero'), answers: ['rename'], prompts: [null] });
        assert.equal(await ops.openFile(FILE), false);
        assert.equal(log.created.length, 0);
        assert.equal(log.overwritten.length, 0);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('小窓のキャンセルで何も作らず通知なし', async () => {
        const { ops, log } = createHarness({ check: conflictOn('Hero'), answers: ['cancel'] });
        assert.equal(await ops.openFile(FILE), false);
        assert.equal(log.created.length, 0);
        assert.equal(log.overwritten.length, 0);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('小窓を待つ間は getState().busy が真で、終われば偽に戻る', async () => {
        const { ops, log } = createHarness({ check: conflictOn('Hero'), answers: ['cancel'] });
        await ops.openFile(FILE);
        assert.deepEqual(log.busyDuringAsk, [true]);
        assert.equal(ops.getState().busy, false);
    });

    it('作成の第3引数は { fileCanvasName: ファイル名から求めた名前 }（リネームの後も同じ値）', async () => {
        const plain = createHarness();
        assert.equal(await plain.ops.openFile({ name: 'a.js', text: VALID_TEXT }), true);
        assert.deepEqual(plain.log.created[0].options, { fileCanvasName: 'a' });
        const check = (name) => (name === 'Hero'
            ? { name, conflict: { id: 'id-hero', name: 'hero' }, projectName: 'P', suggestion: 'Hero 2' }
            : { name, conflict: null, projectName: 'P', suggestion: null });
        const renamed = createHarness({ check, answers: ['rename'], prompts: ['fresh'] });
        assert.equal(await renamed.ops.openFile(FILE), true);
        assert.equal(renamed.log.created[0].name, 'fresh');
        assert.deepEqual(renamed.log.created[0].options, { fileCanvasName: 'Hero' });
    });
});
