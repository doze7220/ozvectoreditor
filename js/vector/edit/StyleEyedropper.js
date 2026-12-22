/**
 * 責務: スポイトの待ち受けの状態（待ち受け中か）の保持と変更の通知、手本の図形（複合パスの中の図形なら複合パスのスタイル）からスタイルを取り込んで反映する手順を担う。
 * DOM・操作モード・InputTracker・ボタンを知らない。状態は作業データ・履歴・VectorModelに入れない。
 */
import { findCompoundOf } from '../../common/core/CompoundPathRules.js';
import { sampleStyleFromShape } from './StylePanelRules.js';

/**
 * スポイト（クリックした図形のスタイルを取り込む操作）の待ち受けの持ち主と、取り込みの手順を担うクラス。
 *
 * 知らないこと:
 *   - DOM・ボタン・操作モード・InputTracker（待ち受け中のクリックの受け渡しはVectorEditorSetupが注入する関数が仲立ちする）。
 *   - 図形のスタイルの反映の仕方（注入された applyStyle へ取り込んだ値を渡すだけ。実体はShapeStyleEditor.applyStyle）。
 *
 * 取り込む項目:
 *   - 線の色・太さ・塗りの色（`isFillable()`が真の形。開いた線も含む）に加え、手本が閉じた図形なら線の位置も取り込む（開いた線は取り込まない。`sampleStyleFromShape`）。
 *   - 手本のグラデーション（`fillGradient`）。手本の種類と2色を、当てる図形ごとの初めの向き・範囲で置く（位置は写さない。`applyStyle`）。複合パスは`compound.style`の`fillGradient`。
 *   - 線の端・角は手本の種類（閉じた図形・開いた線）によらず常に取り込む（`sampleStyleFromShape`。`applyStyle`が反映先すべてへ当てる）。
 *   - 複合パスの中の図形は複合パスのスタイル（`compound.style`。端・角も含む）を取り込み、`strokePosition`が`null`（一番下が開いた線）なら`applyStyle`が線の位置を当てない。
 *
 * 状態:
 *   - 「待ち受け中か」の真偽値だけを持つ。作業データ・履歴のスナップショット・VectorModel・ブラウザの保存先には入れない。
 *   - 待ち受けの変化（start・stop・取り込み）のたびに、onChangeで登録された関数へ通知する。
 *
 * 依存の制約:
 *   - importは ../../common/core/CompoundPathRules.js の findCompoundOf（edit/ → core/ の状態を持たない規則）と、./StylePanelRules.js の sampleStyleFromShape（edit/内の例外）のみ。
 *   - modelはgetEditableShapes()だけ使う（隠れている図形・ロックされている図形は手本にならない）。複合パスは注入されたgetCompoundPathsで知る。
 *
 * 待ち受けを操作モードにしない理由:
 *   - 操作モードを切り替えると、選択を保つ持ち替え（正本はcore/SelectionKeepRules.keepsSelectionOnModeChange。塗りつぶしツールのモードへ入る・そこから選択・頂点の選択へ戻る持ち替えなど）を除き、InputTracker.setModeが選択集合を空にする。スポイトを操作モードにすると、取り込んだスタイルを選択中の図形へ反映できない。
 *   - 選択集合が空でない操作モードは限られ（選択集合に働く操作を受け付けるモードの正本は各規則・InputTracker.canDeleteSelection）、スポイトのために選択を保つ持ち替えを足すと、その前提が崩れる。
 *   待ち受けは選択モードのまま本クラスが持ち、InputTrackerは照会isPickingShapeと注入されたpickShapeの呼び出しで関わるだけ。
 *   選択集合・ホバーの強調は待ち受け中も保たれ、取り込み後は選択の状態のまま元の図形のツールへは戻らない。
 *
 * 呼び出し元:
 *   - wiring/ToolSwitchWiring：startEyedropper（I・ボタン。start）・applyMode（必ずstop）・syncToolPaletteの登録（onChange）。wiring/VectorShortcutActions：cancel（Esc。cancelPicking）。
 *   - InputTrackerへ注入する補助（isPickingShape・pickShape。pickShapeの実体がpickFrom）。
 *   - VectorEditorSetup：leave（モードの切り替えでベクターエディタを離れるとき。stop）。
 *
 * 待ち受けをやめる操作（stopかcancelPicking、または取り込み）:
 *   - Esc（待ち受けだけやめ、選択は残る）。取り込み（1回でやむ）。
 *   - applyModeを通る操作（V・H・P・数字キー・左のツールバーのほかのボタン・インポート・キャンバスの切り替え・選択の状態以外からの貼り付けなど）。
 *   - ?devの「JSONから復元」の成功（applyModeを通らないため、VectorEditorSetupのonImportがstopを直接呼ぶ。操作モードは変えない。復元に失敗したときは続く）。
 *   - モードの切り替えでベクターエディタを離れるとき（applyModeを通らないため、VectorEditorSetupのleaveがstopを直接呼ぶ。操作モードは変えない）。
 * 待ち受けが続く操作（applyModeを通らない）: 取り消し・やり直し・全選択・選択の反転・削除・D・表示の切り替え・複製（Ctrl+D）・選択の状態での貼り付け。
 *
 * 持たないもの: 連続の取り込み（1回取り込むと待ち受けがやむ）・取り込む項目を選ぶUI・画面の色からの取り込み・押している間だけ働く一時的なスポイト。
 */
export class StyleEyedropper {
    /**
     * 図形一式の読み取り元（getEditableShapesのみ使用）。
     * @type {{ getEditableShapes: () => Array<Object> }}
     */
    #model;

    /**
     * 取り込んだスタイルを反映する関数（実体はVectorEditorSetupが注入するshapeStyleEditor.applyStyleの呼び出し）。
     * @type {(style: Object) => boolean}
     */
    #applyStyle;

    /**
     * 効いている複合パスの一覧の取得関数（実体はVectorEditorSetupが注入するmodel.getCompoundPaths()の呼び出し）。
     * @type {() => Array<Object>}
     */
    #getCompoundPaths;

    /**
     * 待ち受け中か。
     * @type {boolean}
     */
    #picking = false;

    /**
     * 待ち受けの変化の通知先。
     * @type {Array<() => void>}
     */
    #listeners = [];

    /**
     * @param {Object} deps 依存
     * @param {{ getEditableShapes: () => Array<Object> }} deps.model 図形一式の読み取り元（getEditableShapesのみ使用。変えられる図形だけ）
     * @param {(style: Object) => boolean} deps.applyStyle 取り込んだスタイル（StyleApplication）を反映する関数
     * @param {() => Array<Object>} [deps.getCompoundPaths] 効いている複合パスの一覧を返す関数（省くと複合パスなし）
     * @throws {Error} applyStyleが関数でないとき
     */
    constructor({ model, applyStyle, getCompoundPaths = () => [] } = {}) {
        if (typeof applyStyle !== 'function') {
            throw new Error('StyleEyedropper: applyStyle は関数である必要があります');
        }
        this.#model = model;
        this.#applyStyle = applyStyle;
        this.#getCompoundPaths = getCompoundPaths;
    }

    /**
     * 待ち受け中かどうかを返す。
     * @returns {boolean} 待ち受け中ならtrue
     */
    isPicking() {
        return this.#picking;
    }

    /**
     * 待ち受けを始める。すでに待ち受け中なら何もしない。
     * @returns {boolean} 待ち受けを始めたらtrue（すでに待ち受け中ならfalse。通知もしない）
     */
    start() {
        if (this.#picking) {
            return false;
        }
        this.#picking = true;
        this.#notify();
        return true;
    }

    /**
     * 待ち受けをやめる。待ち受け中でなければ何もしない。
     * @returns {boolean} 待ち受けをやめたらtrue（待ち受け中でなければfalse。通知もしない）
     */
    stop() {
        if (!this.#picking) {
            return false;
        }
        this.#picking = false;
        this.#notify();
        return true;
    }

    /**
     * Escキー用。待ち受け中なら待ち受けだけをやめてtrueを返し、そうでなければfallbackを呼んでその戻り値を返す
     * （待ち受けかどうかの判定をmain.jsに置かないため）。
     * @param {() => boolean} fallback 待ち受け中でないときに呼ぶ関数
     * @returns {boolean} 待ち受け中だったときはtrue。そうでなければfallbackの戻り値
     */
    cancelPicking(fallback) {
        if (this.stop()) {
            return true;
        }
        return fallback();
    }

    /**
     * 待ち受け中にクリックされた図形のスタイルを取り込んで反映し、待ち受けをやめる。
     * 手本が複合パスの中の図形なら、その複合パスのスタイル（線の色・太さ・塗りの色の3つとも）を取り込む。
     * 待ち受けでなければ何もしない。idの図形が無い・変えられない図形（隠れている・ロックされている）なら何もせず待ち受けは続く（通知なし）。
     * @param {string} shapeId 手本にする図形のid
     * @returns {boolean} 取り込んだらtrue（待ち受けでない・図形が無いときはfalse）
     */
    pickFrom(shapeId) {
        if (!this.#picking) {
            return false;
        }
        const shape = this.#model.getEditableShapes().find((s) => s.id === shapeId);
        if (!shape) {
            return false;
        }
        const compound = findCompoundOf(this.#getCompoundPaths(), shape);
        this.#applyStyle(compound === null ? sampleStyleFromShape(shape) : { ...compound.style });
        this.stop();
        return true;
    }

    /**
     * 待ち受けの変化の通知先を登録する。関数でなければ無視する。
     * @param {() => void} callback 待ち受けが変わるたびに呼ばれる関数
     * @returns {void}
     */
    onChange(callback) {
        if (typeof callback !== 'function') {
            return;
        }
        this.#listeners.push(callback);
    }

    /**
     * 登録された通知先を呼ぶ。
     * @returns {void}
     */
    #notify() {
        for (const callback of this.#listeners) {
            callback();
        }
    }
}
