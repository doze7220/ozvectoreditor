/**
 * 責務：入力の状態（InputState）・操作モード（OperationMode）・キャラクターエディタだけの操作モード（CharacterOperationMode）の値の定義だけを持つ。
 * import・DOM・判定を持たない。
 */
/*
 * 置き場所の理由: 値だけを使う側（`ToolRules`・`CharacterToolRules`・`KeyboardShortcuts`・`CursorSceneRules`・`InputTracker`・`CharacterInputTracker`・`OptionBarGroupRules`・`CharacterPartListRules`）が、`DragTracker`・DOMに依存する`InputTracker.js`をimportしないで済むよう、値を本ファイルに置く。
 * `CursorSceneRules`は両方の値を使うため、`CursorSceneRules`から`InputTracker`へのimportを避ける理由もある。
 * `CharacterOperationMode`（キャラクターエディタだけの操作モード）を使う側は、`CharacterToolRules`・`KeyboardShortcuts`・`CursorSceneRules`・`CharacterInputTracker`・`CharacterPartListRules`。
 * `OperationMode`に入れず別の組にした理由：入れるとベクターエディタの`InputTracker.setMode`がその値を受けるようになり、`ToolRules`などのテスト（全部の`OperationMode`を回す）も変わるため。
 * 本ファイルはimportもDOMも持たない値の定義のため、`node --test`でimportできる（最上位でDOMに触れる変更をするとテストが壊れる）。
 */

/**
 * InputTrackerが取りうる内部状態。
 * IDLE: 待機状態（ホバー判定・クリックによる新規作成/選択待ち）。
 * DRAWING: 作成中の図形の終点をカーソルに追従させている（始点確定済み）。
 * DRAGGING_HANDLE: 選択集合内の1図形の頂点ハンドルを押下・ドラッグ中（閾値以前を含む。閾値を超えたかはDragTrackerが保持する）。
 * MOVING_SELECTION: 選択中の変えられる図形を平行移動するドラッグを押下・ドラッグ中（本体ドラッグ。閾値以前を含む）。
 * MARQUEE_SELECTING: 範囲選択を押下・ドラッグ中（閾値以前を含む）。
 * SCALING_SELECTION: 選択モードで外枠のハンドルを押下・ドラッグし、選んでいる図形をまとめて拡大縮小している状態（閾値以前を含む）。
 * ROTATING_SELECTION: 選択モードで外枠の角の外側の回転の範囲を押下・ドラッグし、選んでいる図形をまとめて回転している状態（閾値以前を含む）。
 * DRAGGING_GRADIENT_HANDLE: グラデーションのモードでグラデーションのハンドルを押下・ドラッグ中（閾値以前を含む）。
 * REDRAWING_GRADIENT: グラデーションのモードでハンドル以外を押下・ドラッグし、グラデーションを引き直している状態（閾値以前を含む）。
 * DRAGGING_UNDERLAY: 下絵のモードで下絵の本体・角のハンドルを押下・ドラッグ中（閾値以前を含む。移動か拡大縮小かは押下の当たりで決まり、状態は分けない）。
 * DRAGGING_BEZIER_HANDLE: 頂点の選択のモードで曲線のヒゲの先を押下・ドラッグ中（閾値以前を含む）。頂点の選択は変えず、`Esc`・中断で戻さない（`CANCELABLE_DRAG_STATES`に入れない。頂点のドラッグのDRAGGING_HANDLEと同じく、変化が残れば記録する）。
 * PULLING_ANCHOR_HANDLES: 頂点の選択の`Alt`・ペンの`Alt`の入口で点を押してから離すまで（閾値以前を含む）。ヒゲを引き出す・しまう。`CANCELABLE_DRAG_STATES`に入れない（DRAGGING_BEZIER_HANDLEと同じく、`Esc`・中断で戻さない）。
 * DRAWING_FREEHAND: 図形作成モードのフリーハンドで押してから離す・中断するまで（閾値以前を含む）。跡は`InputTracker`の作業用フィールドだけが持つ。作成途中の図形を持たない（DRAWINGと分けたのはこのため）。
 * 下絵のドラッグを拡大縮小・グラデーションの状態に載せない理由：図形の変形・編集操作の記録・端点への吸い付きと混ざるため。
 * 拡大縮小・回転をDRAGGING_HANDLEに載せない理由：頂点のハンドルの扱い（端点への吸い付き・'move'のカーソル・頂点の押下時の位置の記憶）と混ざるため。
 * グラデーションのハンドルをDRAGGING_HANDLEに載せない理由も同じ（端点への吸い付き・頂点の位置の控えと混ざるため）。
 * 回転をSCALING_SELECTIONの控えを広げずに別の状態にした理由：カーソルの判定（引いているハンドル名で向きの形を返す）・倍率の計算と混ざるため。
 * @readonly
 * @enum {string}
 */
export const InputState = {
    IDLE: 'IDLE',
    DRAWING: 'DRAWING',
    DRAGGING_HANDLE: 'DRAGGING_HANDLE',
    MOVING_SELECTION: 'MOVING_SELECTION',
    MARQUEE_SELECTING: 'MARQUEE_SELECTING',
    SCALING_SELECTION: 'SCALING_SELECTION',
    ROTATING_SELECTION: 'ROTATING_SELECTION',
    DRAGGING_GRADIENT_HANDLE: 'DRAGGING_GRADIENT_HANDLE',
    REDRAWING_GRADIENT: 'REDRAWING_GRADIENT',
    DRAGGING_UNDERLAY: 'DRAGGING_UNDERLAY',
    DRAGGING_BEZIER_HANDLE: 'DRAGGING_BEZIER_HANDLE',
    PULLING_ANCHOR_HANDLES: 'PULLING_ANCHOR_HANDLES',
    DRAWING_FREEHAND: 'DRAWING_FREEHAND',
};

/**
 * `Esc`で中断して引き始めの形に戻す（フリーハンドは跡を捨てる）ドラッグの入力状態の一覧（値の定義。判定は`InputTracker.isScalingSelection()`が行う）。
 * 一覧を値として本ファイルに置くのは、対象の状態の一覧だけをここに置いてテストで確かめられるようにするため。
 * 中断できるドラッグの状態を足すときは、ここへ1エントリを足す。
 * @type {ReadonlyArray<string>}
 */
export const CANCELABLE_DRAG_STATES = Object.freeze([
    InputState.SCALING_SELECTION,
    InputState.ROTATING_SELECTION,
    InputState.DRAGGING_GRADIENT_HANDLE,
    InputState.REDRAWING_GRADIENT,
    InputState.DRAGGING_UNDERLAY,
    InputState.DRAWING_FREEHAND,
]);

/**
 * 操作モード。ツールパレットの「選択」「頂点の選択」「キャンバス移動」「グラデーション」のボタンはSELECT・VERTEX・PAN・GRADIENTに、図形のボタンはCREATE（と図形種別）に対応する（対応の規則は`ToolRules.js`）。
 * SELECT: 選択モード（ホバー判定・選択・範囲選択・本体ドラッグ・外枠のハンドルでの拡大縮小・外枠の角の外側での回転・一括削除）。
 * CREATE: 図形作成モード（currentShapeTypeの図形を新規作成）。
 * PAN: キャンバス移動モード（左ドラッグでパン）。
 * VERTEX: 頂点の選択モード（選択中の図形の頂点を選んで動かす）。
 * 頂点の選択モードでも、選択集合に対して働く操作（コピー・複製・結合・重なり順・スタイルの変更）は働く。
 * GRADIENT: グラデーションのモード（反映先のグラデーションのハンドルを引く・ハンドル以外を引いて引き直す・クリックで選ぶ。外枠・回転の範囲・頂点のハンドルは出さない）。
 * グラデーションのモードでも、選択集合に対して働く操作（コピー・複製・結合・重なり順・スタイルの変更・削除・矢印キーの微調整・フォルダにまとめる）は働く。
 * FILL: 塗りつぶしツールのモード（図形をクリックして今の塗りで塗る・Shiftで線の色を変える・Altで拾う。選択を変えない。外枠・回転の範囲・頂点のハンドルは出さない）。
 * 塗りつぶしツールのモードでも、選択集合に対して働く操作はグラデーションのモードと同じく働く。ツールパレットの「塗りつぶし」のボタンに対応する。
 * UNDERLAY: 下絵のモード（下絵の本体を引いて移動・四隅の角を引いて縦横の比を保って拡大縮小する。図形を選ばない・動かさない・描かない。`Space`＋ドラッグ・中ボタンのパン・ホイールのズームは働く。下絵の数値の欄はオプションバーに出る）。
 * ツールパレットの「下絵」のボタンに対応する。
 * モードを追加する際は、ここへ1エントリを追加する（InputTracker.setMode()のバリデーションは本定義の値を正とする）。
 * @readonly
 * @enum {string}
 */
export const OperationMode = Object.freeze({
    SELECT: 'select',
    CREATE: 'create',
    PAN: 'pan',
    VERTEX: 'vertex',
    GRADIENT: 'gradient',
    FILL: 'fill',
    UNDERLAY: 'underlay',
});

/**
 * キャラクターエディタだけの操作モード（`OperationMode`には入れない。理由は本ファイル先頭の置き場所の理由）。
 * CHARACTER_ANCHOR: アンカーのツール（左のツールバーの「アンカー」のボタンに対応する。画面をクリックした所にアンカーを置く）。
 * 受けるのは`CharacterInputTracker`だけで、ベクターエディタの`InputTracker`は受けない。
 * @readonly
 * @enum {string}
 */
export const CharacterOperationMode = Object.freeze({
    CHARACTER_ANCHOR: 'characterAnchor',
});
