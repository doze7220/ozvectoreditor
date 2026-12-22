/**
 * 責務: オプションバーの位置・整列・大きさ・変形・分割・下絵・フリーハンドのまとまりと不透明度の欄のつなぎ
 * （UI部品の生成・コールバックの注入・表示の同期の購読）。1つのまとまりに1つの関数。判定・計算の規則は持たない。
 */
/**
 * まとまりを足すときは、本ファイルにそのまとまりの関数を1つ足す（既存のまとまりの関数は変えない）。
 * ほかに足す所は`index.html`の`.toolbar-group`の直前のCSSのコメント。
 * 持たないもの: 編集の部品・状態の持ち主の生成（受け取って使うだけ）、まとまりの出す・隠す（組み立て側が戻り値の`setVisible`を呼ぶ）。
 * 守る順: 呼び出し元は`model.onChange`の購読の順（スタイル → 位置 → 整列 → 不透明度 → 大きさ → 変形 → 図形の一覧 → 分割）を
 * 保って各関数を呼ぶ（`transformInputSettings.onChange`は位置 → 大きさ → 変形）。まとめて1か所で呼ばない。
 */
import { OptionBarPositionGroup } from '../palette/OptionBarPositionGroup.js';
import { OptionBarAlignGroup } from '../palette/OptionBarAlignGroup.js';
import { ShapeOpacityField } from '../palette/ShapeOpacityField.js';
import { OptionBarSizeGroup } from '../palette/OptionBarSizeGroup.js';
import { OptionBarTransformGroup } from '../palette/OptionBarTransformGroup.js';
import { OptionBarSplitGroup } from '../palette/OptionBarSplitGroup.js';
import { OptionBarUnderlayGroup } from '../palette/OptionBarUnderlayGroup.js';
import { OptionBarFreehandGroup } from '../palette/OptionBarFreehandGroup.js';
import { FREEHAND_TOLERANCE_MIN, FREEHAND_TOLERANCE_MAX, FREEHAND_TOLERANCE_STEP } from '../core/FreehandToleranceRules.js';

/**
 * 位置のまとまりを生成し、表示の同期を`model.onChange`・`transformInputSettings.onChange`へ登録する。
 * @param {Object} deps
 * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model
 * @param {import('../edit/PositionInputEditor.js').PositionInputEditor} deps.positionInputEditor
 * @param {import('../core/TransformInputSettings.js').TransformInputSettings} deps.transformInputSettings
 * @returns {{optionBarPositionGroup: OptionBarPositionGroup, syncOptionBarPositionGroup: () => void}}
 */
export function wireOptionBarPositionGroup({ model, positionInputEditor, transformInputSettings }) {
    // 表示（X・Yの数値の欄）はOptionBarPositionGroup（palette/）が、欄の内容と移動量の規則はPositionInputRules（edit/）が、
    // 手順はPositionInputEditor（edit/）が、移動と記録はNudgeEditor（微調整の矢印キーと同じインスタンス）が持つ。
    // ここは生成・注入・同期のみを行う（判定・計算を書かない）。表示の同期はmodel.onChangeと、基準点の変化のtransformInputSettings.onChangeで行う（ほかの同期経路は足さない）。

    // 欄の文字列をそのまま渡し、戻り値をそのまま返すだけ（isDragging()は見ない。見ると打ち込んだ値が失われる）
    const optionBarPositionGroup = new OptionBarPositionGroup(document.getElementById('option-position-group'), {
        onPositionChange: (axis, text) => positionInputEditor.setPosition(axis, text)
    });

    /**
     * オプションバーの位置のまとまりのX・Yの欄の表示を、現在の選択・操作モードの実値（positionInputEditor.getPositionView()）に
     * 同期する（optionBarPositionGroup.render）。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarPositionGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarPositionGroup() {
        optionBarPositionGroup.render(positionInputEditor.getPositionView());
    }

    model.onChange(syncOptionBarPositionGroup);
    // 基準点のボタンを押したとき、図形が変わらなくても（model.onChangeが来なくても）位置の欄を基準点の位置に直す
    transformInputSettings.onChange(syncOptionBarPositionGroup);

    return { optionBarPositionGroup, syncOptionBarPositionGroup };
}

/**
 * 整列・分布のまとまりを生成し、表示の同期を`model.onChange`へ登録する。
 * @param {Object} deps
 * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model
 * @param {import('../core/InputTracker.js').InputTracker} deps.inputTracker
 * @param {import('../edit/ShapeAlignEditor.js').ShapeAlignEditor} deps.shapeAlignEditor
 * @returns {{optionBarAlignGroup: OptionBarAlignGroup, syncOptionBarAlignGroup: () => void}}
 */
export function wireOptionBarAlignGroup({ model, inputTracker, shapeAlignEditor }) {
    // 表示（8ボタンの押せる/押せない）はOptionBarAlignGroup（palette/）が、変更の手順（1件の編集操作と各操作で動くかの照会）は
    // ShapeAlignEditor（edit/）が、移動量の規則はShapeAlignRules（edit/）が、外枠の照会は組み立て側が注入したshapeExtentReaderが持つ。
    // ここは生成・注入・同期のみを行う（判定・計算を書かない）。表示の同期はmodel.onChangeのみで行う（機能専用の同期経路は足さない）。
    // キーボードショートカットは割り当てない（ボタンのみ）。

    /**
     * 選択中の図形を整列・分布する。オプションバーの整列・分布のボタンの経路（キーは割り当てない）。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。メニューの項目はショートカット以外の
     *     呼び出し元のため、中ボタンのパン中に左クリックで押される場合に備えてここで判定する。
     *     ドラッグが開いている編集操作とbeginEdit／commitEditの対を崩さないため（重なり順のキーの経路と同じ。
     *     位置の欄・スタイルの欄は打ち込んだ値を失わないためisDragging()を見ず、拒まない）。
     * (2) それ以外はshapeAlignEditor.apply(operation)の結果を返す。
     * @param {string} operation - ShapeAlignOperationの値
     * @returns {boolean} 図形を動かした場合のみtrue（不受理・動かない操作ではfalse）
     */
    function performShapeAlign(operation) {
        if (inputTracker.isDragging()) {
            return false;
        }
        return shapeAlignEditor.apply(operation);
    }

    // 操作の文字列をそのまま渡し、戻り値をそのまま返すだけ
    const optionBarAlignGroup = new OptionBarAlignGroup(document.getElementById('option-align-group'), {
        onAlign: (operation) => performShapeAlign(operation)
    });

    /**
     * オプションバーの整列・分布のまとまりの8ボタンの押せる/押せない状態を、現在の選択と図形の外枠で各操作により
     * 図形が動くか（shapeAlignEditor.getAvailability()）に同期する（optionBarAlignGroup.render）。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarAlignGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarAlignGroup() {
        optionBarAlignGroup.render(shapeAlignEditor.getAvailability());
    }

    model.onChange(syncOptionBarAlignGroup);

    return { optionBarAlignGroup, syncOptionBarAlignGroup };
}

/**
 * 不透明度の欄を生成し、表示の同期を`model.onChange`へ登録する。
 * @param {Object} deps
 * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model
 * @param {import('../edit/ShapeOpacityEditor.js').ShapeOpacityEditor} deps.shapeOpacityEditor
 * @returns {{syncShapeOpacityField: () => void}}
 */
export function wireShapeOpacityField({ model, shapeOpacityEditor }) {
    // 図形のパネルの不透明度の欄の配線
    // 表示（スライダー・数字の欄）はShapeOpacityField（palette/）が、欄の判定・入力の受理はOpacityFieldRules（edit/）が、
    // 手順（スライダーの途中の見た目・確定を1件の編集操作として記録）はShapeOpacityEditor（edit/）が持つ。ここは生成・注入・同期のみを行う（判定・計算を書かない）。
    const shapeOpacityField = new ShapeOpacityField({
        rootElement: document.getElementById('shape-opacity-field'),
        onPreview: (text) => shapeOpacityEditor.previewOpacity(text),
        onPreviewEnd: () => shapeOpacityEditor.commitPreview(),
        onCommit: (text) => shapeOpacityEditor.setOpacity(text)
    });

    /**
     * 不透明度の欄の表示を、現在の選択・図形の値に同期する（shapeOpacityField.render（shapeOpacityEditor.getView()））。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はShapeOpacityFieldが担い、ここは橋渡しのみ。
     */
    function syncShapeOpacityField() {
        shapeOpacityField.render(shapeOpacityEditor.getView());
    }

    model.onChange(syncShapeOpacityField);

    return { syncShapeOpacityField };
}

/**
 * 大きさのまとまりを生成し、表示の同期を`model.onChange`・`transformInputSettings.onChange`へ登録する。
 * @param {Object} deps
 * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model
 * @param {import('../edit/TransformInputEditor.js').TransformInputEditor} deps.transformInputEditor
 * @param {import('../core/TransformInputSettings.js').TransformInputSettings} deps.transformInputSettings
 * @returns {{optionBarSizeGroup: OptionBarSizeGroup, syncOptionBarSizeGroup: () => void}}
 */
export function wireOptionBarSizeGroup({ model, transformInputEditor, transformInputSettings }) {
    // 表示（幅・高さの欄・比率の鍵）はOptionBarSizeGroup（palette/）が、欄の内容・変換・押せる条件の規則はTransformInputRules（edit/）が、
    // 手順（1件の編集操作と表示内容の照会）はTransformInputEditor（edit/）が持つ。基準点・鍵の状態はtransformInputSettingsが持つ。
    // ここは生成・注入・同期のみを行う（判定・計算を書かない）。外枠の照会はTransformInputEditorへ注入したshapeExtentReaderを使う。
    // 表示の同期はmodel.onChangeに加え、基準点・鍵のボタンが図形を変えない（model.onChangeが来ない）ためtransformInputSettings.onChangeでも行う。

    // 欄の文字列をそのまま渡し、戻り値をそのまま返すだけ（isDragging()は見ない。見ると打ち込んだ値が失われる＝位置の欄と同じ）
    const optionBarSizeGroup = new OptionBarSizeGroup(document.getElementById('option-size-group'), {
        onSizeChange: (axis, text) => transformInputEditor.setSize(axis, text),
        onAspectLockToggle: () => { transformInputSettings.toggleAspectLock(); }
    });

    /**
     * オプションバーの大きさのまとまりの幅・高さの欄と比率の鍵の表示を、現在の選択・操作モード・外枠・鍵の実値
     * （transformInputEditor.getSizeView()）に同期する（optionBarSizeGroup.render）。
     * model.onChangeとtransformInputSettings.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarSizeGroupが担い、ここは橋渡しのみ。
     * 基準点・鍵のボタンは設定を変えるだけで図形を変えず、model.onChangeが来ないため、同期はボタンのコールバックから本関数を直接呼ばず、
     * 設定の持ち主のtransformInputSettings.onChangeに登録する（設定に依存する表示が増えても配線を直さずに済む）。
     * unitSnapSettings.onChange（DisplayWiring）と同じ形で、この通知ではキャンバスを再描画しない（基準点の印はキャンバスに出さない）。
     */
    function syncOptionBarSizeGroup() {
        optionBarSizeGroup.render(transformInputEditor.getSizeView());
    }

    model.onChange(syncOptionBarSizeGroup);
    transformInputSettings.onChange(syncOptionBarSizeGroup);

    return { optionBarSizeGroup, syncOptionBarSizeGroup };
}

/**
 * 変形のまとまりを生成し、表示の同期を`model.onChange`・`transformInputSettings.onChange`へ登録する。
 * 戻り値の`performFlip`は反転のキーにも使う。
 * @param {Object} deps
 * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model
 * @param {import('../core/InputTracker.js').InputTracker} deps.inputTracker
 * @param {import('../edit/TransformInputEditor.js').TransformInputEditor} deps.transformInputEditor
 * @param {import('../core/TransformInputSettings.js').TransformInputSettings} deps.transformInputSettings
 * @returns {{optionBarTransformGroup: OptionBarTransformGroup, syncOptionBarTransformGroup: () => void, performFlip: (axis: string) => boolean}}
 */
export function wireOptionBarTransformGroup({ model, inputTracker, transformInputEditor, transformInputSettings }) {
    // 表示（角度の欄・基準点の3×3・反転の2ボタン）はOptionBarTransformGroup（palette/）が、手順はTransformInputEditor（大きさのまとまりと同じインスタンス）が持つ。
    // ここは生成・注入・同期とドラッグ中の受理判定のみを行う（判定・計算を書かない）。同期はmodel.onChangeとtransformInputSettings.onChangeで行う。
    /**
     * 選んでいる図形を基準点を通る縦（横）の線を軸に反転する。オプションバーの反転のボタンと反転のキーの同じ経路。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。ドラッグが開いている編集操作と
     *     beginEdit／commitEditの対を崩さないため。
     * (2) それ以外はtransformInputEditor.flip(axis)の結果を返す。
     * @param {string} axis - FLIP_AXISの値
     * @returns {boolean} 図形を反転した場合のみtrue（不受理・押せない状態ではfalse）
     */
    function performFlip(axis) {
        if (inputTracker.isDragging()) {
            return false;
        }
        return transformInputEditor.flip(axis);
    }

    // 角度の文字列・基準点の名前・反転の軸をそのまま渡すだけ
    const optionBarTransformGroup = new OptionBarTransformGroup(document.getElementById('option-transform-group'), {
        onAngleChange: (text) => transformInputEditor.rotateBy(text),
        onReferencePointSelect: (referencePoint) => { transformInputSettings.setReferencePoint(referencePoint); },
        onFlip: (axis) => performFlip(axis)
    });

    /**
     * オプションバーの変形のまとまりの角度の欄・基準点の3×3・反転の2ボタンの表示を、現在の選択・操作モード・基準点の実値
     * （transformInputEditor.getTransformView()）に同期する（optionBarTransformGroup.render）。
     * model.onChangeとtransformInputSettings.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarTransformGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarTransformGroup() {
        optionBarTransformGroup.render(transformInputEditor.getTransformView());
    }

    model.onChange(syncOptionBarTransformGroup);
    transformInputSettings.onChange(syncOptionBarTransformGroup);

    return { optionBarTransformGroup, syncOptionBarTransformGroup, performFlip };
}

/**
 * 分割のまとまりを生成し、表示の同期を`model.onChange`へ登録する。戻り値の`performPathSplit`はメニューの項目にも使う。
 * @param {Object} deps
 * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model
 * @param {import('../core/InputTracker.js').InputTracker} deps.inputTracker
 * @param {import('../edit/PathSplitEditor.js').PathSplitEditor} deps.pathSplitEditor
 * @returns {{optionBarSplitGroup: OptionBarSplitGroup, syncOptionBarSplitGroup: () => void, performPathSplit: (applySplit: () => boolean) => boolean}}
 */
export function wireOptionBarSplitGroup({ model, inputTracker, pathSplitEditor }) {
    // 表示（「分割」「区間を消す」の押せる・押せない）はOptionBarSplitGroup（palette/）が、変更の手順（1件の編集操作と押せるかの照会）は
    // PathSplitEditor（edit/）が、切れる点・ピースの組み立て・押せるかの判定はPathSplitRules（shapes/）が持つ。
    // ここは生成・注入・同期とドラッグ中の受理判定のみを行う（判定・計算・操作モードの判定を書かない）。表示の同期はmodel.onChangeのみで行う
    // （モードの切り替えは選択の解除の通知で追従する。機能専用の同期経路は足さない）。キーボードショートカットは割り当てない（ボタンのみ）。

    /**
     * 頂点の選択で選んだ点での分割・選んでいる区間の削除を行う。オプションバーの「分割」「区間を消す」ボタンの経路（キーは割り当てない）。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。ドラッグが開いている編集操作と
     *     beginEdit／commitEditの対を崩さないため。
     * (2) それ以外はapplySplit()の結果を返す。
     * @param {() => boolean} applySplit pathSplitEditorの操作のメソッド（splitAtSelectedVertices／deleteSelectedSegments）を呼ぶ関数
     * @returns {boolean} 図形を変えた場合のみtrue（不受理・変わらない操作ではfalse）
     */
    function performPathSplit(applySplit) {
        if (inputTracker.isDragging()) {
            return false;
        }
        return applySplit();
    }

    // 戻り値をそのまま返すだけ
    const optionBarSplitGroup = new OptionBarSplitGroup(document.getElementById('option-split-group'), {
        onSplit: () => performPathSplit(() => pathSplitEditor.splitAtSelectedVertices()),
        onDeleteSegments: () => performPathSplit(() => pathSplitEditor.deleteSelectedSegments())
    });

    /**
     * オプションバーの分割のまとまりの2つのボタンの押せる・押せない表示を、現在の選択・頂点の選択・図形の状態に同期する
     * （optionBarSplitGroup.render（pathSplitEditor.getAvailability()））。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarSplitGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarSplitGroup() {
        optionBarSplitGroup.render(pathSplitEditor.getAvailability());
    }

    model.onChange(syncOptionBarSplitGroup);

    return { optionBarSplitGroup, syncOptionBarSplitGroup, performPathSplit };
}

/**
 * 下絵のまとまりを生成し、表示の同期を`underlayController.onChange`へ登録する。
 * @param {Object} deps
 * @param {import('../edit/UnderlayController.js').UnderlayController} deps.underlayController
 * @returns {{optionBarUnderlayGroup: OptionBarUnderlayGroup, syncOptionBarUnderlayGroup: () => void}}
 */
export function wireOptionBarUnderlayGroup({ underlayController }) {
    // 表示（X・Y・倍率・不透明度の欄と［外す］）はOptionBarUnderlayGroup（palette/）が、状態と手順はunderlayController（edit/）が、
    // 欄の受け付けの判定はUnderlayRules（edit/）が持つ。ここは生成・注入・同期のみを行う（判定・計算を書かない）。
    const optionBarUnderlayGroup = new OptionBarUnderlayGroup(document.getElementById('option-underlay-group'), {
        onPositionChange: (axis, text) => underlayController.setPosition(axis, text),
        onScaleChange: (text) => underlayController.setScale(text),
        onOpacityChange: (text) => underlayController.setOpacity(text),
        onRemove: () => {
            underlayController.remove();
        }
    });

    /**
     * オプションバーの下絵のまとまりの欄・［外す］を、下絵の実値に同期する
     * （optionBarUnderlayGroup.render（underlayController.getFieldView()））。
     * underlayController.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarUnderlayGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarUnderlayGroup() {
        optionBarUnderlayGroup.render(underlayController.getFieldView());
    }

    underlayController.onChange(syncOptionBarUnderlayGroup);

    return { optionBarUnderlayGroup, syncOptionBarUnderlayGroup };
}

/**
 * フリーハンドのまとまりを生成し、`freehandToleranceSettings.onChange`へ保存と表示の同期（1つの関数）を登録する。
 * @param {Object} deps
 * @param {import('../core/FreehandToleranceSettings.js').FreehandToleranceSettings} deps.freehandToleranceSettings
 * @param {{save: (value: number) => void}} deps.freehandToleranceStorage 精度を覚える先
 * @returns {{optionBarFreehandGroup: OptionBarFreehandGroup, syncOptionBarFreehandGroup: () => void}}
 */
export function wireOptionBarFreehandGroup({ freehandToleranceSettings, freehandToleranceStorage }) {
    // 表示（精度の欄）はOptionBarFreehandGroup（palette/）が、今の値はfreehandToleranceSettings（core/）が、値の決まり（範囲・刻み・直し方）はFreehandToleranceRules（core/）が、
    // 覚える先はfreehandToleranceStorage（io/）が持つ。ここは生成・注入・同期のみを行う（判定・計算を書かない）。精度の変更は履歴に記録しない（beginEdit・commitEditを呼ばない）。
    const optionBarFreehandGroup = new OptionBarFreehandGroup(document.getElementById('option-freehand-group'), {
        // 範囲外を直した値・数でないときに戻した値を欄に出すため、値が変わらなくても描き直す
        onToleranceChange: (text) => {
            freehandToleranceSettings.applyInput(text);
            syncOptionBarFreehandGroup();
        }
    });

    /**
     * オプションバーのフリーハンドのまとまりの精度の欄を、今の精度に同期する
     * （optionBarFreehandGroup.render（今の値・範囲・刻み））。範囲・刻みの数は規則の定数を渡す（index.htmlに書かない）。
     * freehandToleranceSettings.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarFreehandGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarFreehandGroup() {
        optionBarFreehandGroup.render({
            value: freehandToleranceSettings.getTolerance(),
            min: FREEHAND_TOLERANCE_MIN,
            max: FREEHAND_TOLERANCE_MAX,
            step: FREEHAND_TOLERANCE_STEP
        });
    }

    freehandToleranceSettings.onChange(() => {
        freehandToleranceStorage.save(freehandToleranceSettings.getTolerance());
        syncOptionBarFreehandGroup();
    });

    return { optionBarFreehandGroup, syncOptionBarFreehandGroup };
}
