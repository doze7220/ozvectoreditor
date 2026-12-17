/**
 * 責務：キャラクターエディタとキャンバスの一覧をつなぐ照会と手順（置くキャンバスの並び・削除の確認に足す文・パーツのキャンバスを開く手順とその知らせ）を担う。
 * 一覧・開く処理は `canvasLibrary`、キャラクターの中身は `characterLibrary`、モードの切り替えは注入に任せ、DOM・`core/`・`io/` を import しない（import は `CharacterCanvasRules` だけ）。
 */
import {
    buildCanvasUsageNote,
    listCharacterNamesUsingCanvases,
    listNodeCanvases,
    listPlacementCanvases
} from './CharacterCanvasRules.js';

/**
 * 開けなかったときの知らせの種類。
 * @type {string}
 */
const NOTICE_CANVAS_OPEN_FAILED = 'canvasOpenFailed';

/**
 * キャラクターエディタとキャンバスの一覧のつなぎのクラス。`main.js` が1つだけ生成する。
 *
 * ■ 行の渡し方
 *   - 置く並び・使っているキャラクターの照会には、開いているプロジェクトの全部の行（`canvasLibrary.describeContainer(プロジェクトの識別子).rows`。閉じた印によらない）を
 *     `CharacterCanvasRules` へ渡す（閉じたフォルダの中・重なり順に一覧の行の並びが要るため）。
 *
 * ■ 知らせ
 *   - 知らせは最後の1つだけを持ち、次にパーツのキャンバスを開くときに消す。変わったら `onChange` で通知する。
 *
 * ■ パーツの形
 *   - 形の持ち主は `io/CharacterSerializer` の `CharacterPart`・`core/CharacterPartRules` の `PartHit`。表の都合で型参照せず、読む項目だけを書く。
 */
export class CharacterCanvasLink {
    /**
     * キャンバスの一覧の持ち主（`CanvasLibrary`）。
     * @type {{getState: () => {loading: boolean, rows: Array<Object>, project: ({id: string}|null), openCanvasId: (string|null)}, describeContainer: (id: string) => ({rows: Array<Object>}|null), openCanvas: (id: string) => Promise<boolean>}}
     */
    #canvasLibrary;

    /**
     * キャラクターの一覧・中身の持ち主（`CharacterLibrary`）。
     * @type {{listDocuments: () => Array<{id: string, name: string, document: Object}>}}
     */
    #characterLibrary;

    /**
     * ベクターエディタへ切り替える手順（`EditorModeWiring.switchTo` を包んだ物）。
     * @type {() => boolean}
     */
    #switchToVector;

    /**
     * 最後の知らせ。
     * @type {{kind: string, name: string}|null}
     */
    #notice = null;

    /**
     * キャンバスを開いている途中か。
     * @type {boolean}
     */
    #isOpening = false;

    /**
     * 変更通知のリスナー。
     * @type {Function[]}
     */
    #listeners = [];

    /**
     * @param {Object} deps - 注入する依存
     * @param {Object} deps.canvasLibrary - `CanvasLibrary`（`getState`・`describeContainer`・`openCanvas`）
     * @param {Object} deps.characterLibrary - `CharacterLibrary`（`listDocuments`）
     * @param {() => boolean} deps.switchToVector - ベクターエディタへ切り替える（切り替えたか）
     */
    constructor({ canvasLibrary, characterLibrary, switchToVector }) {
        this.#canvasLibrary = canvasLibrary;
        this.#characterLibrary = characterLibrary;
        this.#switchToVector = switchToVector;
    }

    /**
     * 「キャンバス」のパネルの描画に要る状態を返す。
     * @returns {{loading: boolean, rows: Array<Object>, notice: ({kind: string, name: string}|null)}}
     */
    getPaletteState() {
        const state = this.#canvasLibrary.getState();
        return { loading: state.loading, rows: state.rows, notice: this.#notice };
    }

    /**
     * 行を画面へ引いて置くときの、置くキャンバスの並び（置く順）を返す。
     * @param {string} nodeId - キャンバスかフォルダの識別子
     * @returns {Array<{id: string, name: string}>} 行が無い・プロジェクトが無いときは空の配列
     */
    listPlacementCanvases(nodeId) {
        return listPlacementCanvases(this.#listAllRows(), nodeId);
    }

    /**
     * キャンバス・フォルダを消すときの確認に足す、使っているキャラクターの文を返す（全プロジェクトのキャラクターを見る）。
     * @param {string} nodeId - キャンバスかフォルダの識別子
     * @returns {string} 使っていなければ `''`
     */
    describeCanvasUsage(nodeId) {
        const canvasIds = listNodeCanvases(this.#listAllRows(), nodeId).map((canvas) => canvas.id);
        return buildCanvasUsageNote(listCharacterNamesUsingCanvases(this.#characterLibrary.listDocuments(), canvasIds));
    }

    /**
     * パーツの元のキャンバスを開き、ベクターエディタへ切り替える。
     * `hit` が無い・`openable` が偽・開く途中のときは何もせず `false`。知らせは消す。
     * 開いているキャンバスなら切り替えるだけ（`openCanvas` を呼ばない）。ほかは `openCanvas` の後、開けたら切り替え、開けなければ知らせを出して通知する（キャラクターエディタのまま）。
     * @param {{canvasId: string, canvasName: string, openable: boolean}|null|undefined} hit - 当たり（形の持ち主は `core/CharacterPartRules` の `PartHit`。表の都合で型参照しない）
     * @returns {Promise<boolean>} 切り替えたか
     */
    async openFromPart(hit) {
        if (!hit || !hit.openable || this.#isOpening) {
            return false;
        }
        this.#setNotice(null);
        if (hit.canvasId === this.#canvasLibrary.getState().openCanvasId) {
            return this.#switchToVector();
        }
        this.#isOpening = true;
        let opened;
        try {
            opened = await this.#canvasLibrary.openCanvas(hit.canvasId);
        } catch (error) {
            console.warn('CharacterCanvasLink: キャンバスを開く処理で例外が発生しました。', error);
            opened = false;
        } finally {
            this.#isOpening = false;
        }
        if (!opened) {
            this.#setNotice({ kind: NOTICE_CANVAS_OPEN_FAILED, name: hit.canvasName });
            return false;
        }
        return this.#switchToVector();
    }

    /**
     * 知らせが変わったときの通知を登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 開いているプロジェクトの全部の行（閉じた印によらない）を返す。
     * @returns {Array<Object>} プロジェクトが無い・読み込み中のときは空の配列
     */
    #listAllRows() {
        const project = this.#canvasLibrary.getState().project;
        if (!project) {
            return [];
        }
        return this.#canvasLibrary.describeContainer(project.id)?.rows ?? [];
    }

    /**
     * 知らせを替える。変わったときだけ通知する。
     * @param {{kind: string, name: string}|null} notice - 新しい知らせ
     * @returns {void}
     */
    #setNotice(notice) {
        if (this.#notice === null && notice === null) {
            return;
        }
        this.#notice = notice;
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('CharacterCanvasLink: 変更通知のリスナーで例外が発生しました。', error);
            }
        }
    }
}
