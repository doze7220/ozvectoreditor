/**
 * 責務：音の読み込みの手順（受理の問い合わせ・処理中を借りる・フォルダを読む・1件ずつ読んで書く・選択と知らせを決める・小窓）を進める。
 * 読む順と区分は `SoundImportRules`、受理と保存は `SoundLibrary` が決める。DOM・ファイルの読み方・小窓の実体を知らない（注入で受ける）。
 */
import {
    planSoundImport,
    countSoundImport,
    createEmptySoundImportReport,
    isSoundImportReportEmpty
} from './SoundImportRules.js';

/** @typedef {import('./SoundImportRules.js').SoundImportReport} SoundImportReport */
/** @typedef {import('./SoundImportRules.js').SoundImportItem} SoundImportItem */
/** @typedef {import('./SoundImportRules.js').SoundDroppedFolder} SoundDroppedFolder */

/**
 * 落とした物（ドロップの受け口が取り出した形。フォルダの中身は未読）。
 * @typedef {Object} SoundCapturedDrop
 * @property {Object[]} files - バラのファイル
 * @property {Array<{ name: string }>} folders - 落としたフォルダ（中を見ずに `readDroppedFolder` へ渡す）
 */

/**
 * `SoundLibrary` の口のうち、本クラスが使うもの。
 * @typedef {Object} SoundImportLibrary
 * @property {() => boolean} canImport - 読み込みを受理できるか
 * @property {(sound: {name: string, kind: string, content: (string|Blob)}) => Promise<{result: ('added'|'replaced'|'failed'), id: (string|null)}>} putSound - 1件書く
 * @property {(result: {importedIds: string[], replacedCount: number}) => void} finishImport - 選択と知らせを決める
 */

/**
 * 音の読み込みの手順。`SoundEditorSetup` が1つだけ生成する。
 *
 * ■ 順序
 *   1. `soundLibrary.canImport()` が偽なら何も読まない。真なら `await` を挟まずに `runExclusiveTask` を借りる（受理されなければ何も読まない）。
 *   2. 処理中を借りている間に、フォルダを読み、`planSoundImport` の順に1件ずつ「読み切る → 書く」を行う（次を読む前に書き終える）。
 *   3. 同じく処理中の間に `finishImport`。
 *   4. 処理中を返した後で、報告が空でなければ小窓を出す。
 *
 * どの公開メソッドも reject しない。
 */
export class SoundImporter {
    /** @type {SoundImportLibrary} 音の一覧の持ち主 */
    #soundLibrary;

    /** @type {(task: () => Promise<*>) => Promise<{accepted: boolean, value: *}>} 処理中を借りる口 */
    #runExclusiveTask;

    /** @type {(folder: {name: string}) => Promise<SoundDroppedFolder>} フォルダの中身の読み取り */
    #readDroppedFolder;

    /** @type {(file: Object, kind: string) => Promise<{status: ('ok'|'empty'|'failed'), content?: (string|Blob)}>} 中身の読み切り */
    #readSoundContent;

    /** @type {(file: Object) => string} ファイルの名前 */
    #getFileName;

    /** @type {(report: SoundImportReport) => Promise<*>} 一覧の小窓 */
    #showReport;

    /**
     * @param {Object} deps - 注入する依存
     * @param {SoundImportLibrary} deps.soundLibrary - 音の一覧の持ち主
     * @param {(task: () => Promise<*>) => Promise<{accepted: boolean, value: *}>} deps.runExclusiveTask - 処理中を借りる口（`canvasFileOperations.runExclusiveTask`）
     * @param {(folder: {name: string}) => Promise<SoundDroppedFolder>} deps.readDroppedFolder - 落としたフォルダの中身の読み取り
     * @param {(file: Object, kind: string) => Promise<{status: ('ok'|'empty'|'failed'), content?: (string|Blob)}>} deps.readSoundContent - 中身の読み切り（`readSoundContent`）
     * @param {(file: Object) => string} deps.getFileName - ファイルの名前を返す関数
     * @param {(report: SoundImportReport) => Promise<*>} deps.showReport - 一覧の小窓
     */
    constructor({ soundLibrary, runExclusiveTask, readDroppedFolder, readSoundContent, getFileName, showReport }) {
        this.#soundLibrary = soundLibrary;
        this.#runExclusiveTask = runExclusiveTask;
        this.#readDroppedFolder = readDroppedFolder;
        this.#readSoundContent = readSoundContent;
        this.#getFileName = getFileName;
        this.#showReport = showReport;
    }

    /**
     * 落とした物を読み込む。
     * @param {SoundCapturedDrop} captured - 落とした物
     * @returns {Promise<void>} 小窓を出したときは閉じられてから解決する
     */
    importDrop(captured) {
        return this.#run(captured?.files ?? [], captured?.folders ?? []);
    }

    /**
     * 選んだファイルを読み込む（`importDrop` と同じ手順）。
     * @param {ArrayLike<Object>} files - 選んだファイル
     * @returns {Promise<void>} 小窓を出したときは閉じられてから解決する
     */
    importFiles(files) {
        return this.#run(Array.from(files ?? []), []);
    }

    /**
     * 読み込みの手順の全体。
     * @param {Object[]} files - バラのファイル
     * @param {Array<{ name: string }>} folders - 落としたフォルダ
     * @returns {Promise<void>}
     */
    async #run(files, folders) {
        if (!this.#soundLibrary.canImport()) {
            return;
        }
        const report = createEmptySoundImportReport();
        try {
            /**
             * 処理中を借りている間に行う読み込み。
             * @returns {Promise<void>}
             */
            const task = () => this.#importWhileBusy(files, folders, report);
            const { accepted } = await this.#runExclusiveTask(task);
            if (accepted && !isSoundImportReportEmpty(report)) {
                await this.#showReport(report);
            }
        } catch (error) {
            console.warn('SoundImporter: 音を読み込む処理で予期しないエラーが発生しました。', error);
        }
    }

    /**
     * フォルダを読み、1件ずつ読み込んで、選択と知らせを決める。reject しない。
     * @param {Object[]} files - バラのファイル
     * @param {Array<{ name: string }>} folders - 落としたフォルダ
     * @param {SoundImportReport} report - 書き足す報告
     * @returns {Promise<void>}
     */
    async #importWhileBusy(files, folders, report) {
        const importedIds = [];
        const results = [];
        try {
            const readFolders = [];
            for (const folder of folders) {
                readFolders.push(await this.#readFolder(folder));
            }
            const plan = planSoundImport({ files, folders: readFolders, getFileName: this.#getFileName });
            for (const key of Object.keys(plan.report)) {
                report[key].push(...plan.report[key]);
            }
            for (const item of plan.items) {
                const written = await this.#importItem(item, report);
                if (written !== null) {
                    importedIds.push(written.id);
                    results.push(written.result);
                }
            }
        } catch (error) {
            console.warn('SoundImporter: 読み込みの途中で例外が起きました。', error);
        }
        try {
            this.#soundLibrary.finishImport({ importedIds, replacedCount: countSoundImport(results).replacedCount });
        } catch (error) {
            console.warn('SoundImporter: 読み込みの結果を反映できませんでした。', error);
        }
    }

    /**
     * 落としたフォルダ1つの中身を読む。例外は、最後まで読めなかった空のフォルダとして返す。
     * @param {{ name: string }} folder - 落としたフォルダ
     * @returns {Promise<SoundDroppedFolder>}
     */
    async #readFolder(folder) {
        try {
            return await this.#readDroppedFolder(folder);
        } catch (error) {
            console.warn('SoundImporter: フォルダの中身を読めませんでした。', error);
            return { name: folder?.name ?? '', folders: [], files: [], incomplete: true };
        }
    }

    /**
     * ファイル1件を読み切って書く。書けなかったら報告に足す。reject しない。
     * @param {SoundImportItem} item - 読むファイル
     * @param {SoundImportReport} report - 書き足す報告
     * @returns {Promise<({result: ('added'|'replaced'), id: string}|null)>} 書けなければ `null`
     */
    async #importItem({ name, kind, file, label }, report) {
        let content;
        try {
            const read = await this.#readSoundContent(file, kind);
            if (read.status !== 'ok') {
                report.soundUnreadable.push(label);
                return null;
            }
            content = read.content;
        } catch (error) {
            console.warn('SoundImporter: ファイルを読み取れませんでした。', error);
            report.soundUnreadable.push(label);
            return null;
        }
        try {
            const { result, id } = await this.#soundLibrary.putSound({ name, kind, content });
            if (result !== 'failed') {
                return { result, id };
            }
        } catch (error) {
            console.warn('SoundImporter: 音を保存できませんでした。', error);
        }
        report.soundSaveFailed.push(label);
        return null;
    }
}
