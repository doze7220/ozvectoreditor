/**
 * 責務：キャラクターエディタのオプションバーの「パーツの欄」の配線（購読・生成・注入と、規則の結果を部品・`CharacterPartEditor`・入力の口へ渡す橋渡し）を担う。
 * 判定・計算の規則は持たず、各規則のモジュールへ渡すだけ。状態を持たない。
 */
import {
    buildPartFieldView,
    isPartFieldGroupVisible,
    resolvePartFieldInput
} from '../core/CharacterPartFieldRules.js';
import { pickSelectedParts } from '../core/CharacterPartSelectRules.js';
import { CharacterPartTransformGroup } from '../palette/CharacterPartTransformGroup.js';

/**
 * 「パーツの欄」の配線。生成時に部品（`CharacterPartTransformGroup`）を作り、購読を登録して最初の同期を行う。公開するのはコンストラクタだけ。
 * 状態は持たない。比率の鍵は注入された`fieldSettings`を読む・切り替えるだけで、鍵の状態の持ち主は`CharacterPartFieldSettings`。
 * 表示の購読（`partEditor`・`selection`・`fieldSettings`・入力のツールの切り替え）をここで持つ。キャラクターエディタの再描画のきっかけは`CharacterViewWiring`が持つが、
 * 欄の表示の同期だけはこの配線が担当する（表示を同期する配線が担当の購読を持つ形）。
 * 同期は`buildPartFieldView(選んでいるパーツ, 鍵)`と`isPartFieldGroupVisible(ツール, アンカーを選んでいるか)`を部品へ当てるだけ（アンカーを選んでいる間は隠す）。
 * 欄の確定は`resolvePartFieldInput`→`partEditor.applyTransformValues`、反転のボタンは`flipSelection(軸)`（キーと同じ経路）。
 */
export class CharacterPartFieldWiring {
    /** @type {CharacterPartTransformGroup} 欄のUI部品 */
    #group;
    /** @type {{getParts: () => Array<Object>, applyTransformValues: (changes: Array<Object>) => boolean}} パーツの照会と値の変更の手順（`CharacterPartEditor`） */
    #partEditor;
    /** @type {{isSelected: (id: string) => boolean, getSelectedCharacterAnchorId: () => (string|null)}} パーツ・アンカーの選択の表示の状態（`CharacterPartSelection`） */
    #selection;
    /** @type {() => string} 操作モードの照会 */
    #getMode;
    /** @type {(axis: string) => boolean} 選んでいるパーツの反転（キーと同じ経路） */
    #flipSelection;
    /** @type {{isAspectLocked: () => boolean, toggleAspectLock: () => void}} 比率の鍵の設定（`CharacterPartFieldSettings`） */
    #fieldSettings;

    /**
     * 部品を生成し、`partEditor`・`selection`・`fieldSettings`・ツールの切り替えで表示を同期する購読を登録し、最初の同期を行う。
     * @param {Object} deps
     * @param {{getParts: () => Array<Object>, applyTransformValues: (changes: Array<Object>) => boolean, onChange: (listener: Function) => void}} deps.partEditor - パーツの照会・値の変更の手順・変更の購読
     * @param {{isSelected: (id: string) => boolean, getSelectedCharacterAnchorId: () => (string|null), onChange: (listener: Function) => void}} deps.selection - パーツ・アンカーの選択の表示の状態
     * @param {() => string} deps.getMode - 操作モードの照会
     * @param {(listener: Function) => void} deps.onModeChange - ツールの切り替えの購読
     * @param {(axis: string) => boolean} deps.flipSelection - 選んでいるパーツの反転（`CharacterInputTracker.flipSelection`）
     * @param {{isAspectLocked: () => boolean, toggleAspectLock: () => void, onChange: (listener: Function) => void}} deps.fieldSettings - 比率の鍵の設定
     */
    constructor({ partEditor, selection, getMode, onModeChange, flipSelection, fieldSettings }) {
        this.#partEditor = partEditor;
        this.#selection = selection;
        this.#getMode = getMode;
        this.#flipSelection = flipSelection;
        this.#fieldSettings = fieldSettings;
        this.#group = new CharacterPartTransformGroup(document.getElementById('character-part-transform-group'), {
            onFieldChange: (field, text) => this.#handleFieldChange(field, text),
            onAspectLockToggle: () => this.#fieldSettings.toggleAspectLock(),
            onFlip: (axis) => { this.#flipSelection(axis); }
        });
        partEditor.onChange(() => this.#sync());
        selection.onChange(() => this.#sync());
        fieldSettings.onChange(() => this.#sync());
        onModeChange(() => this.#sync());
        this.#sync();
    }

    /**
     * 選んでいるパーツ（隠したものも含む）を並びの順に返す。
     * @returns {Array<Object>}
     */
    #pickSelectedParts() {
        return pickSelectedParts(this.#partEditor.getParts(), (id) => this.#selection.isSelected(id));
    }

    /**
     * 欄の確定。規則で全パーツ分の後の値を求め、`partEditor`へ1件として当てる。
     * @param {string} field 欄の名前
     * @param {string} text 欄の文字列
     * @returns {boolean} 受理して値が変わったか（偽なら部品が元の表示へ書き戻す）
     */
    #handleFieldChange(field, text) {
        const changes = resolvePartFieldInput({
            field,
            text,
            parts: this.#pickSelectedParts(),
            aspectLocked: this.#fieldSettings.isAspectLocked()
        });
        if (changes === null) return false;
        return this.#partEditor.applyTransformValues(changes) === true;
    }

    /**
     * 表示を今のパーツ・選択・鍵・ツールに合わせる（部品へ表示の内容と出す・隠すを当てる）。
     * @returns {void}
     */
    #sync() {
        this.#group.render(buildPartFieldView(this.#pickSelectedParts(), this.#fieldSettings.isAspectLocked()));
        this.#group.setVisible(isPartFieldGroupVisible(this.#getMode(), this.#selection.getSelectedCharacterAnchorId() !== null));
    }
}
