/**
 * 責務: キャラクターエディタのオプションバーの「アンカーの欄」の配線（購読・生成・注入と、規則の結果を部品・`CharacterAnchorEditor` へ渡す橋渡し）を担う。
 * 判定・計算の規則は持たず、各規則のモジュールへ渡すだけ。状態を持たない。
 */
import {
    buildCharacterAnchorFieldView,
    resolveCharacterAnchorFieldInput
} from '../core/CharacterAnchorFieldRules.js';
import { isCharacterAnchorFieldGroupVisible } from '../core/CharacterPartFieldRules.js';
import { CharacterAnchorFieldGroup } from '../palette/CharacterAnchorFieldGroup.js';

/**
 * 「アンカーの欄」の配線。生成時に部品（`CharacterAnchorFieldGroup`）を作り、購読を登録して最初の同期を行う。公開するのはコンストラクタだけ。
 * 状態は持たない。`CharacterPartFieldWiring` と同じ形の別の配線。
 * 表示の購読（`characterAnchorEditor`・`partEditor`・`selection`・入力のツールの切り替え）をここで持つ（表示を同期する配線が担当の購読を持つ形）。
 * 同期は`buildCharacterAnchorFieldView(選んでいるアンカー, パーツの並び)`と`isCharacterAnchorFieldGroupVisible(ツール, アンカーを選んでいるか)`を部品へ当てるだけ。
 * 欄の確定は`resolveCharacterAnchorFieldInput`→`characterAnchorEditor.updateCharacterAnchor`（1件の取り消し）。
 */
export class CharacterAnchorFieldWiring {
    /** @type {CharacterAnchorFieldGroup} 欄のUI部品 */
    #group;
    /** @type {{getSelectedCharacterAnchor: () => (Object|null), updateCharacterAnchor: (characterAnchorId: string, values: Object) => boolean}} アンカーの手順（`CharacterAnchorEditor`） */
    #characterAnchorEditor;
    /** @type {{getParts: () => Array<Object>}} パーツの照会（`CharacterPartEditor`） */
    #partEditor;
    /** @type {{getSelectedCharacterAnchorId: () => (string|null)}} 選択の表示の状態（`CharacterPartSelection`） */
    #selection;
    /** @type {() => string} 操作モードの照会 */
    #getMode;

    /**
     * 部品を生成し、`characterAnchorEditor`・`partEditor`・`selection`・ツールの切り替えで表示を同期する購読を登録し、最初の同期を行う。
     * @param {Object} deps
     * @param {{getSelectedCharacterAnchor: () => (Object|null), updateCharacterAnchor: (characterAnchorId: string, values: Object) => boolean, onChange: (listener: Function) => void}} deps.characterAnchorEditor - アンカーの手順
     * @param {{getParts: () => Array<Object>, onChange: (listener: Function) => void}} deps.partEditor - パーツの照会・変更の購読
     * @param {{getSelectedCharacterAnchorId: () => (string|null), onChange: (listener: Function) => void}} deps.selection - 選択の表示の状態
     * @param {() => string} deps.getMode - 操作モードの照会
     * @param {(listener: Function) => void} deps.onModeChange - ツールの切り替えの購読
     */
    constructor({ characterAnchorEditor, partEditor, selection, getMode, onModeChange }) {
        this.#characterAnchorEditor = characterAnchorEditor;
        this.#partEditor = partEditor;
        this.#selection = selection;
        this.#getMode = getMode;
        this.#group = new CharacterAnchorFieldGroup(document.getElementById('character-anchor-field-group'), {
            onFieldChange: (field, text) => this.#handleFieldChange(field, text)
        });
        characterAnchorEditor.onChange(() => this.#sync());
        partEditor.onChange(() => this.#sync());
        selection.onChange(() => this.#sync());
        onModeChange(() => this.#sync());
        this.#sync();
    }

    /**
     * 欄の確定。規則でアンカーの後の値を求め、`characterAnchorEditor`へ1件として当てる。
     * @param {string} field 欄の名前
     * @param {string} text 欄の文字列
     * @returns {boolean} 受理して値が変わったか（偽なら部品が元の表示へ書き戻す）
     */
    #handleFieldChange(field, text) {
        const anchor = this.#characterAnchorEditor.getSelectedCharacterAnchor();
        const values = resolveCharacterAnchorFieldInput({
            field,
            text,
            anchor,
            parts: this.#partEditor.getParts()
        });
        if (values === null) return false;
        return this.#characterAnchorEditor.updateCharacterAnchor(anchor.id, values) === true;
    }

    /**
     * 表示を今のアンカー・パーツ・選択・ツールに合わせる（部品へ表示の内容と出す・隠すを当てる）。
     * @returns {void}
     */
    #sync() {
        this.#group.render(buildCharacterAnchorFieldView({
            anchor: this.#characterAnchorEditor.getSelectedCharacterAnchor(),
            parts: this.#partEditor.getParts()
        }));
        this.#group.setVisible(isCharacterAnchorFieldGroupVisible(
            this.#getMode(),
            this.#selection.getSelectedCharacterAnchorId() !== null
        ));
    }
}
