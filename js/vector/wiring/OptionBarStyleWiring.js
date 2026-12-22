/**
 * 責務: オプションバーのスタイルのまとまりと、線の設定・塗りの設定の小パネル・色の小窓のつなぎ
 * （UI部品の生成・コールバックの注入・表示の同期の購読）。判定・計算の規則は持たない。
 */
/**
 * 持たないもの: 編集の部品（`ShapeStyleEditor`）と色の小窓の配線（`ColorPickerWiring`）の生成（受け取って使うだけ）、
 * まとまりの出す・隠す（組み立て側が戻り値の`setVisible`を呼ぶ）。
 * 守る順: 呼び出し元は`colorPickerWiring`を本関数の直前に作る（`document`の`keydown`の登録を、色の小窓 → 線の設定の小パネル →
 * 塗りの設定の小パネルの順にするため）。
 */
import { OptionBarStyleGroup } from '../palette/OptionBarStyleGroup.js';
import { StrokeSettingsPanel } from '../palette/StrokeSettingsPanel.js';
import { FillSettingsPanel } from '../palette/FillSettingsPanel.js';

/**
 * @typedef {Object} OptionBarStyleGroupDeps
 * @property {import('../../common/core/VectorModel.js').VectorModel} model
 * @property {import('../edit/ShapeStyleEditor.js').ShapeStyleEditor} shapeStyleEditor
 * @property {{open: (request: Object) => boolean}} colorPickerWiring 色の小窓の配線
 */

/**
 * @typedef {Object} OptionBarStyleGroupWired
 * @property {OptionBarStyleGroup} optionBarStyleGroup
 * @property {StrokeSettingsPanel} strokeSettingsPanel
 * @property {FillSettingsPanel} fillSettingsPanel
 * @property {() => void} syncOptionBarStyleGroup 表示の同期（起動時にも1回呼ぶ）
 */

/**
 * スタイルのまとまりと2つの小パネルを生成し、色の小窓とつないで、`model.onChange`へ表示の同期を登録する。
 * @param {OptionBarStyleGroupDeps} deps
 * @returns {OptionBarStyleGroupWired}
 */
export function wireOptionBarStyleGroup({ model, shapeStyleEditor, colorPickerWiring }) {
    // 表示（描き分け・入力値の受け取り）はOptionBarStyleGroup（palette/）が、変更の手順（選択中の図形または
    // 直前に使った値への適用・履歴への記録・カラーピッカーの開いた記録）はShapeStyleEditor（edit/）が持ち、ここは生成・注入・同期のみを行う。
    // 表示の同期はmodel.onChangeのみで行う（機能専用の同期経路は足さない）。
    // コールバックはshapeStyleEditorのメソッドを呼ぶだけで、判定を持たない。
    // inputTracker.isDragging()は見ない（ここでは判定しない）。見ると、太さの欄に打ち込んで`Enter`を押さずにキャンバスを押したときに入力が失われる（理由の詳細はShapeStyleEditorのクラスのJSDoc）。

    /**
     * 線・塗りの色の欄が押されたとき、カラーピッカーの小窓を開く。開いた記録は`shapeStyleEditor`が持ち、
     * 小窓へは初めの色・押した欄の要素・反映／確定／取り消しの3つの知らせ先を渡すだけ。開けなかったとき（`false`）は開いた記録を閉じる。
     * @param {'stroke'|'fill'|'gradientStart'|'gradientEnd'} target 色の項目（`'gradientStart'`・`'gradientEnd'`は塗りの設定の小パネルのグラデーションの色の欄）
     * @param {HTMLElement} anchorElement 押した色の欄（小窓を出す位置の手がかり）
     * @returns {void}
     */
    function openStyleColorPicker(target, anchorElement) {
        const opened = colorPickerWiring.open({
            color: shapeStyleEditor.beginColorEdit(target),
            anchorElement,
            onChange: (color) => shapeStyleEditor.previewColorEdit(color),
            onCommit: (color) => shapeStyleEditor.commitColorEdit(color),
            onCancel: () => shapeStyleEditor.cancelColorEdit()
        });
        if (!opened) {
            shapeStyleEditor.cancelColorEdit();
        }
    }

    const optionBarStyleGroup = new OptionBarStyleGroup(document.getElementById('option-style-group'), {
        onStrokeToggle: () => shapeStyleEditor.toggleStrokeEnabled(),
        onFillToggle: () => shapeStyleEditor.toggleFillEnabled(),
        onStrokeWidthChange: (text) => shapeStyleEditor.setStrokeWidth(text),
        onColorOpen: (target, anchorElement) => openStyleColorPicker(target, anchorElement),
        // 塗りの色の欄が小パネルを開く場合（グラデーションの図形がある）。fillSettingsPanelは下で生成する（押されるのは生成後）。2つの小パネルは同時に開かないので線の設定の小パネルを先に閉じる
        onFillSettingsOpen: () => {
            strokeSettingsPanel.close();
            fillSettingsPanel.open();
        }
    });

    // 「線の設定」の小パネル（スタイルのまとまりの中。開閉・選択の欄の表示はStrokeSettingsPanel（palette/）が持つ）。
    // 選択の欄の押下は欄の名前ごとにshapeStyleEditorの変更メソッドへつなぐ（欄を足すときはここへ1行足す。手順はindex.htmlの小パネルの欄の直前のコメント）。
    const strokeSettingsPanel = new StrokeSettingsPanel(document.getElementById('toolbar'), {
        onOptionSelect: {
            position: (value) => shapeStyleEditor.setStrokePosition(value),
            cap: (value) => shapeStyleEditor.setStrokeCap(value),
            join: (value) => shapeStyleEditor.setStrokeJoin(value)
        }
    });

    // 「塗りの設定」の小パネル（スタイルのまとまりの中。開閉・種類のボタン・グラデーションの色の欄の表示はFillSettingsPanel（palette/）が持つ）。
    // 種類のボタンはshapeStyleEditor.setFillTypeへ、グラデーションの色の欄はカラーピッカー（openStyleColorPicker）へつなぐだけ。
    const fillSettingsPanel = new FillSettingsPanel(document.getElementById('toolbar'), {
        onTypeSelect: (type) => shapeStyleEditor.setFillType(type),
        onColorOpen: (target, anchorElement) => openStyleColorPicker(target, anchorElement)
    });

    /**
     * オプションバーのスタイルのまとまりの表示を、`shapeStyleEditor.getPanelView()`（選択中の図形、
     * 選択がなければ直前に使った値）に同期する（`optionBarStyleGroup.render`）。
     * 線の設定の小パネルの選択の欄も同じ`view`の`strokeOptions`で描く（`strokeSettingsPanel.render`。`getPanelView()`は1回だけ呼ぶ）。
     * 塗りの設定の小パネル・塗りの色の欄の見本と押下も同じ`view`の`fillSettings`で描く（`fillSettingsPanel.render`。塗りの色の欄の分は`optionBarStyleGroup.render`が`view.fillSettings`から読む）。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。
     * DOMの更新はOptionBarStyleGroup・StrokeSettingsPanel・FillSettingsPanelが担い、ここは橋渡しのみ。
     */
    function syncOptionBarStyleGroup() {
        const view = shapeStyleEditor.getPanelView();
        optionBarStyleGroup.render(view);
        strokeSettingsPanel.render(view.strokeOptions);
        fillSettingsPanel.render(view.fillSettings);
    }

    model.onChange(syncOptionBarStyleGroup);

    return { optionBarStyleGroup, strokeSettingsPanel, fillSettingsPanel, syncOptionBarStyleGroup };
}
