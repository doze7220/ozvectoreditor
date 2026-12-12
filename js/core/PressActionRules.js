/**
 * 責務: 選択・頂点の選択（点のツールを含む）・グラデーションのモードと、図形作成のモードのペンの押下で、何の操作を始めるかを当たり分類の結果から決める判定表を、状態を持たない関数として提供する。
 * 外枠のハンドルは第3引数、回転の範囲は第4引数、頂点の選択のヒゲの先は第4引数で受け、判定表の先頭の行として扱う。引数を書き換えない。
 * importは`InputModes`の値だけ。DOMなし。
 */

import { AnchorTool } from './InputModes.js';

/**
 * 押下で始める操作の指示。`InputTracker`が今の非公開メソッドへ振り分けるために使う。
 * - `{ type: 'scaleSelection', handle }`：外枠のハンドルでの拡大縮小を始める。`handle`は外枠のハンドル名（`scaleHandle`をそのまま返す）。
 * - `{ type: 'rotateSelection', corner }`：回転の範囲での回転を始める。`corner`は押した角の名前（`rotationCorner`をそのまま返す）。
 * - `{ type: 'moveSelection' }`：選択集合の平行移動を始める。
 * - `{ type: 'marquee' }`：範囲選択を始める。
 * - `null`：何もしない（離した後のclickで判定する）。
 * @typedef {({type: 'scaleSelection', handle: string} | {type: 'rotateSelection', corner: string} | {type: 'moveSelection'} | {type: 'marquee'} | null)} PressAction
 */

/**
 * 押下点の当たり分類の結果から、始める操作を決める。以下の順に判定する。
 * 分岐の表を状態のない規則に置くのは、`node --test`で確かめるため（`InputTracker`は`DragTracker`・DOMに依存し、ソースを書き換えないテストでは非公開メソッドを確かめられない）。
 * 押下時の分岐の表を変えるときは、本ファイルの`resolvePressAction`・`resolveVertexPressAction`・`resolveGradientPressAction`・`resolveAnchorToolPressAction`・`resolvePenPressAction`だけを変える。
 * ・外枠のハンドルあり（scaleHandleが空でない文字列） → scaleSelection（図形の本体より優先。hit・isSelectedは見ない）
 * ・回転の範囲あり（rotationCornerが空でない文字列） → rotateSelection（外枠のハンドルの次。図形の本体より優先。hit・isSelectedは見ない）
 * ・本体（bodyId）が選択集合内       → moveSelection（本体ドラッグ。単一選択でも有効）
 * ・本体（bodyId）が選択集合外       → null（何も始めない。離した後のclickで判定する。選択集合外の図形を押してそのままドラッグして動かすことはできず、先にクリックで選ぶ）
 * ・空白（bodyIdがnull）             → marquee（範囲選択）
 * isSelectedを呼ぶのは本体の判定のときだけ（外枠のハンドルがあるとき・回転の範囲があるとき・空白のときは呼ばない）。isSelectedを呼ぶときの引数はhit.bodyId。
 * scaleHandle・rotationCornerを省いた（またはnull・空文字の）ときは、その行を飛ばして本体・空白の判定へ進む。
 * この関数はAlt・Shiftを読まない。Alt+ドラッグ（複製）かどうかは、moveSelectionを始めた押下の時点のAltで決まる（`InputTracker`が押下時に記憶する）。
 * 注：この関数は選択モード用で、頂点の選択モードの外枠のハンドルは呼び出し側が渡さない（規則が出さない）。
 * hit.handleは読まない（選択モードの当たり分類はハンドルを調べないため、常にnull）。
 * @param {import('./PointHitRules.js').PointHit} hit 押下点の当たり分類の結果（書き換えない）
 * @param {(id: string) => boolean} isSelected 図形が選択集合に入っているかの照会
 * @param {string|null} [scaleHandle] 押下点の外枠のハンドル名（ScaleHandleRulesのhitTestScaleHandleの結果）。省略・nullは外枠のハンドルなし
 * @param {string|null} [rotationCorner] 押下点の回転の範囲の角の名前（RotationRulesのhitTestRotationZoneの結果）。省略・nullは回転の範囲なし
 * @returns {PressAction} 始める操作（新しいオブジェクト）
 */
export function resolvePressAction(hit, isSelected, scaleHandle = null, rotationCorner = null) {
    if (typeof scaleHandle === 'string' && scaleHandle !== '') {
        return { type: 'scaleSelection', handle: scaleHandle };
    }

    if (typeof rotationCorner === 'string' && rotationCorner !== '') {
        return { type: 'rotateSelection', corner: rotationCorner };
    }

    if (hit.bodyId && isSelected(hit.bodyId)) {
        return { type: 'moveSelection' };
    }

    if (hit.bodyId === null) {
        return { type: 'marquee' };
    }

    return null;
}

/**
 * 頂点の選択モードで押下したときに始める操作の指示。`InputTracker`が今の非公開メソッドへ振り分けるために使う。
 * - `{ type: 'dragSelectedVertices', target }`：選んでいる頂点すべてのドラッグを始める。`target`は`hit.handle`そのもの。
 * - `{ type: 'selectVertexAndDrag', target }`：その頂点だけを選び直してドラッグを始める。`target`は`hit.handle`そのもの。
 * - `{ type: 'dragBezierHandle', target, breakSmooth? }`：曲線のヒゲの先を引くドラッグを始める。`target`は`bezierHandle`そのもの（`BezierHandleRules.hitTestBezierHandle`の結果）。頂点の選択は変えない。`breakSmooth`は点のツールの「点の切り替え」だけが真で付ける（`Alt`なしでも、その側だけを動かして角にする）。頂点の選択（`A`）の関数は付けない（`Alt`は追従のたびに読む）。
 * - `{ type: 'convertAnchor', target, selects }`：点の切り替え（ヒゲをしまう・引き出す）を始める。`target`は`hit.handle`そのもの。`selects`が真なら、操作した図形・点を選ぶ（ペンの`Alt`の入口は偽。点を切り替えるだけで選択を変えないため）。
 * - `{ type: 'insertAnchor', shapeId }`：点の追加。`shapeId`は押した区間（輪郭）の図形のid。押した時点で足す。
 * - `{ type: 'removeAnchor', target }`：点の削除。`target`は`hit.handle`そのもの。押した時点で消す。
 * - `{ type: 'marquee' }`：範囲選択を始める。
 * - `null`：何もしない（離した後のclickで選択へ追加・解除する。点のツールでは`click`も何もしない）。
 * @typedef {({type: 'dragSelectedVertices', target: {shapeId: string, handle: string}} | {type: 'selectVertexAndDrag', target: {shapeId: string, handle: string}} | {type: 'dragBezierHandle', target: Object, breakSmooth?: boolean} | {type: 'convertAnchor', target: {shapeId: string, handle: string}, selects: boolean} | {type: 'insertAnchor', shapeId: string} | {type: 'removeAnchor', target: {shapeId: string, handle: string}} | {type: 'marquee'} | null)} VertexPressAction
 */

/**
 * 頂点の選択モードで、押下点の当たり分類の結果から、始める操作を決める。以下の順に判定する。
 * ・ヒゲの先あり（bezierHandleがnullでない）            → dragBezierHandle（ヒゲの先は点より優先。hit・isVertexSelected・additive・convertは見ない。`Alt`で引いた側だけが動いて角になるのは追従のたびの`Alt`が決める）
 * ・ハンドルあり・convertが真（`Alt`）                   → convertAnchor（selects: true。点の切り替えと同じ。isVertexSelected・additiveは見ない。`Alt`＋クリックの入口）
 * ・ハンドルあり・その頂点が選ばれている                 → dragSelectedVertices（選んでいる頂点すべてのドラッグ）
 * ・ハンドルあり・選ばれていない・additiveが偽            → selectVertexAndDrag（その頂点だけを選び直してドラッグ）
 * ・ハンドルあり・選ばれていない・additiveが真            → null（何も始めない。離した後のclickで追加・解除する）
 * ・ハンドルなし（本体の上・空白のどちらでも）            → marquee（範囲選択）
 * isVertexSelectedを呼ぶのはhit.handleがあり、ヒゲの先が無く、convertが偽のときだけで1回（引数はhit.handle.shapeId・hit.handle.handle）。
 * 区間・空白に`Alt`は効かない（今のまま。convertを見ない）。パスでない点に`Alt`で押したときの「何もしない」は編集の手順（`canConvertAnchor`）の側で決まり、本関数は図形の種類を見ない。
 * 頂点のハンドルだけに絞り込むのはPointHitRules（hit.handleは頂点のハンドルだけ。ヒゲの先は当たり分類に入れず、第4引数で別に受ける）。
 * @param {import('./PointHitRules.js').PointHit} hit 押下点の当たり分類の結果（書き換えない）
 * @param {(shapeId: string, handle: string) => boolean} isVertexSelected その頂点が選ばれているかの照会
 * @param {boolean} additive Ctrl（⌘）が押されているか（真偽値として読むだけ）
 * @param {Object|null} [bezierHandle] 押下点のヒゲの先の当たり（`BezierHandleRules.hitTestBezierHandle`の結果）。省略・nullはヒゲの先なし
 * @param {boolean} [convert] `Alt`が押されているか（真偽値として読むだけ）。省略は偽（今のふるまい）
 * @returns {VertexPressAction} 始める操作（新しいオブジェクト。targetだけはhit.handleまたはbezierHandleそのもの）
 */
export function resolveVertexPressAction(hit, isVertexSelected, additive, bezierHandle = null, convert = false) {
    if (bezierHandle) {
        return { type: 'dragBezierHandle', target: bezierHandle };
    }

    if (hit.handle && convert) {
        return { type: 'convertAnchor', target: hit.handle, selects: true };
    }

    if (hit.handle) {
        if (isVertexSelected(hit.handle.shapeId, hit.handle.handle)) {
            return { type: 'dragSelectedVertices', target: hit.handle };
        }
        if (!additive) {
            return { type: 'selectVertexAndDrag', target: hit.handle };
        }
        return null;
    }

    return { type: 'marquee' };
}

/**
 * グラデーションのモードで押下したときに始める操作の指示。`InputTracker`が今の非公開メソッドへ振り分けるために使う。
 * - `{ type: 'dragGradientHandle', handle }`：グラデーションのハンドルを引くドラッグを始める。`handle`は`'start'`・`'end'`。
 * - `{ type: 'redrawGradient' }`：グラデーションの引き直しのドラッグを始める。
 * @typedef {({type: 'dragGradientHandle', handle: 'start'|'end'} | {type: 'redrawGradient'})} GradientPressAction
 */

/**
 * グラデーションのモードで、押下点のグラデーションのハンドルの当たりから、始める操作を決める（ハンドルの当たりだけを見る）。
 * ・ハンドルあり（`'start'`・`'end'`） → dragGradientHandle
 * ・ハンドルなし（図形の上・何も無い所。`null`など） → redrawGradient
 * 図形の上と何も無い所を分けない理由：引き直しの反映先は押した図形ではなく今の選択で、閾値以内で離したときの選択は離した後のclick（`InputTracker.handleClick`）が受け持つため。
 * 範囲選択・本体の移動は始めない。`Shift`・`Ctrl`・`Alt`は見ない（追従のたびのイベントで読む）。
 * 選択・頂点の選択の表との違い：ハンドルを押して閾値以内で放しても選ぶ対象が無く何もしない。図形の上を引いても移動せず引き直す。範囲選択をしない。
 * @param {'start'|'end'|null|undefined} gradientHandle 押下点のグラデーションのハンドル名（`GradientToolRules.hitTestGradientHandle`の結果）
 * @returns {GradientPressAction} 始める操作（新しいオブジェクト。`null`は返さない）
 */
export function resolveGradientPressAction(gradientHandle) {
    if (gradientHandle === 'start' || gradientHandle === 'end') {
        return { type: 'dragGradientHandle', handle: gradientHandle };
    }
    return { type: 'redrawGradient' };
}

/**
 * 点のツール（`AnchorTool`）で押下したときに始める操作を、押下点の当たりから決める（判定表の正本の1つ。`resolveVertexPressAction`・`resolvePenPressAction`と並ぶ）。
 * 当たりは`PointHitRules.classifyAnchorToolPointHit`の結果（`hit.handle`＝点、`hit.bodyId`＝区間＝輪郭）と、ヒゲの先（`bezierHandle`。画面に出ているヒゲだけ）。
 * 共通の約束：隠れた図形・ロックされた図形には効かない（当たりが変えられる図形だけから取る）。どの操作も1回が取り消し1件で、何も変わらなければ記録しない。
 * 点のツールでは`click`（離した後のクリック）もダブルクリックの点の追加も何もしない（`InputTracker`・`VertexEditRules`が見る）。
 * 図形の種類（直線の図形・パス・四角・円・弧）は見ない。点・区間に当たれば種類を見ずに指示を返し、「何もしない」は編集の手順の側で決まる
 * （点の追加・削除は`PathVertexEditor`の`isAnchorToolShape`、点の切り替えは`canConvertAnchor`）。
 * | ツール | 押した所 | 返す指示 |
 * | 点の切り替え | ヒゲの先（点と重なっていても優先） | `dragBezierHandle`（`breakSmooth: true`。引かずに離すと何もしない・記録しない） |
 * | 点の切り替え | 点 | `convertAnchor`（`selects: true`。引かずに離す＝ヒゲをしまう、引いて離す＝一直線のヒゲを引き出す） |
 * | 点の切り替え | 区間・空白 | `null`（範囲選択も始めない） |
 * | 点の追加 | 区間 | `insertAnchor`（`shapeId: hit.bodyId`。押した時点で足し、引いても何もしない） |
 * | 点の追加 | 点・ヒゲの先・空白 | `null` |
 * | 点の削除 | 点 | `removeAnchor`（押した時点で消し、引いても何もしない） |
 * | 点の削除 | ヒゲの先・区間・空白 | `null` |
 * 未知のツールは`null`。
 * @param {string} tool 点のツール（`AnchorTool`の値）
 * @param {import('./PointHitRules.js').PointHit} hit 押下点の当たり分類の結果（書き換えない）
 * @param {Object|null} bezierHandle 押下点のヒゲの先の当たり（`BezierHandleRules.hitTestBezierHandle`の結果）。nullはなし
 * @returns {VertexPressAction} 始める操作（新しいオブジェクト。targetだけはhit.handleまたはbezierHandleそのもの）
 */
export function resolveAnchorToolPressAction(tool, hit, bezierHandle) {
    if (tool === AnchorTool.CONVERT) {
        if (bezierHandle) {
            return { type: 'dragBezierHandle', target: bezierHandle, breakSmooth: true };
        }
        if (hit.handle) {
            return { type: 'convertAnchor', target: hit.handle, selects: true };
        }
        return null;
    }

    if (tool === AnchorTool.ADD) {
        if (bezierHandle || hit.handle) {
            return null;
        }
        if (hit.bodyId) {
            return { type: 'insertAnchor', shapeId: hit.bodyId };
        }
        return null;
    }

    if (tool === AnchorTool.DELETE) {
        if (hit.handle) {
            return { type: 'removeAnchor', target: hit.handle };
        }
        return null;
    }

    return null;
}

/**
 * ペン（図形作成モード）の押下で、線を引いていない間の`Alt`の入口に入るかを決める（判定表の正本の1つ）。
 * ・`altKey`と`idle`がどちらも真で、`hit.handle`があり、`canConvert(hit.handle.shapeId, hit.handle.handle)`が真 → convertAnchor（`selects: false`。ペンの`Alt`の入口は点を切り替えるだけで選択を変えないので、図形も点も選ばない。ペン・曲線ツール・フリーハンドで描いたパスを選んでいるときも選択は変えない。当たりは`InputTracker`が選んでいないとみなして`classifyAnchorToolPointHit`で分類する）
 * ・それ以外（パスでない点・パスの点に当たらない所・`Alt`なし・線を引いている途中を含む） → `{ type: 'penPress' }`（今のペンの押下。描き始め、または線を引いている途中の続き）
 * `canConvert`は「その点が変えられるパスの点か」の照会。`PointHitRules`の`isSelected`と同じく関数で受け、このファイルは図形の種類を知らない。呼ぶのは`altKey`・`idle`が真で`hit.handle`があるときだけで1回。
 * 線を引いている途中（`idle`が偽）の`Alt`の働きは変えない。
 * @param {boolean} altKey `Alt`が押されているか（真偽値として読むだけ）
 * @param {boolean} idle 線を引いていない間か（入力状態がIDLEか）
 * @param {import('./PointHitRules.js').PointHit} hit 押下点の当たり分類の結果（`classifyAnchorToolPointHit`。書き換えない）
 * @param {(shapeId: string, handle: string) => boolean} canConvert その点が変えられるパスの点かの照会
 * @returns {({type: 'convertAnchor', target: {shapeId: string, handle: string}, selects: boolean} | {type: 'penPress'})} 始める操作（新しいオブジェクト。targetだけはhit.handleそのもの）
 */
export function resolvePenPressAction(altKey, idle, hit, canConvert) {
    if (altKey && idle && hit.handle && canConvert(hit.handle.shapeId, hit.handle.handle)) {
        return { type: 'convertAnchor', target: hit.handle, selects: false };
    }
    return { type: 'penPress' };
}
