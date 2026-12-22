/**
 * 責務: 選択・頂点の選択（区間を押して点を入れるを含む）・グラデーションのモードと、図形作成のモードのペンの押下で、何の操作を始めるかを当たり分類の結果から決める判定表を、状態を持たない関数として提供する。
 * 外枠のハンドルは第3引数、回転の範囲・頂点の選択のヒゲの先は第4引数、区間を押して点を入れる照会は第6引数、グラデーションのモードの置く先の図形は第2引数で受ける。引数を書き換えない。
 * 何もimportしない。DOMなし。
 */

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
 * 押下時の分岐の表を変えるときは、本ファイルの`resolvePressAction`・`resolveVertexPressAction`・`resolveGradientPressAction`・`resolvePenPressAction`だけを変える。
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
 * @param {import('../../common/core/PointHitRules.js').PointHit} hit 押下点の当たり分類の結果（書き換えない）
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
 * - `{ type: 'dragBezierHandle', target }`：曲線のヒゲの先を引くドラッグを始める。`target`は`bezierHandle`そのもの（`BezierHandleRules.hitTestBezierHandle`の結果）。頂点の選択は変えない。`Alt`は追従のたびに読む。
 * - `{ type: 'convertAnchor', target, selects }`：点の切り替え（ヒゲをしまう・引き出す）を始める。`target`は`hit.handle`そのもの。`selects`が真なら、操作した図形・点を選ぶ（ペンの`Alt`の入口は偽。点を切り替えるだけで選択を変えないため）。
 * - `{ type: 'insertVertex', shapeId, location }`：選んでいる図形の区間を押して、そこに点を入れる操作（入れてから引いて動かすドラッグ）を始める。`location`は`insertion.locate`の結果そのもの。
 * - `{ type: 'marquee' }`：範囲選択を始める。
 * - `null`：何もしない（離した後のclickで選択へ追加・解除する）。
 * @typedef {({type: 'dragSelectedVertices', target: {shapeId: string, handle: string}} | {type: 'selectVertexAndDrag', target: {shapeId: string, handle: string}} | {type: 'dragBezierHandle', target: Object} | {type: 'convertAnchor', target: {shapeId: string, handle: string}, selects: boolean} | {type: 'insertVertex', shapeId: string, location: InsertionLocation} | {type: 'marquee'} | null)} VertexPressAction
 */

/**
 * 点が入る位置とその位置の区間の接線の向き。作るのは補助（実体は`PathVertexEditor.locateInsertionAt`）で、このファイルは計算しない。
 * - `point`：点が入る位置（ワールド座標）。
 * - `tangent`：その位置の区間の接線の向き（長さ1）。決まらなければ`null`。
 * @typedef {{point: {x: number, y: number}, tangent: ({x: number, y: number}|null)}} InsertionLocation
 */

/**
 * 区間を押して点を入れるかを決める材料。`InputTracker`が押下と mousemove で同じものを渡す。
 * - `isSelected(shapeId)`：その図形が選択集合に入っているか。
 * - `locate(shapeId)`：その図形の押した位置に点が入るなら`InsertionLocation`、入らないなら`null`（純粋な照会）。
 * @typedef {{isSelected: (shapeId: string) => boolean, locate: (shapeId: string) => (InsertionLocation|null)}} VertexInsertionQuery
 */

/**
 * 頂点の選択モードで、押下点の当たり分類の結果から、始める操作を決める。以下の順に判定する。
 * ・ヒゲの先あり（bezierHandleがnullでない）            → dragBezierHandle（ヒゲの先は点より優先。hit・isVertexSelected・additive・convertは見ない。`Alt`で引いた側だけが動いて角になるのは追従のたびの`Alt`が決める）
 * ・ハンドルあり・convertが真（`Alt`）                   → convertAnchor（selects: true。点の切り替えと同じ。isVertexSelected・additiveは見ない。`Alt`＋クリックの入口）
 * ・ハンドルあり・その頂点が選ばれている                 → dragSelectedVertices（選んでいる頂点すべてのドラッグ）
 * ・ハンドルあり・選ばれていない・additiveが偽            → selectVertexAndDrag（その頂点だけを選び直してドラッグ）
 * ・ハンドルあり・選ばれていない・additiveが真            → null（何も始めない。離した後のclickで追加・解除する）
 * ・ハンドルなし・insertionあり・additiveが偽・hit.bodyIdあり・insertion.isSelected(hit.bodyId)が真・insertion.locate(hit.bodyId)がnullでない → insertVertex（選んでいる図形の区間を押して点を入れる。`Alt`（convert）は見ない。locateの結果をlocationにそのまま入れる）
 * ・それ以外（本体の上・空白・`Shift`・選んでいない図形の区間・塗りの内側・円と弧の輪郭・区間の端）  → marquee（範囲選択）
 * isVertexSelectedを呼ぶのはhit.handleがあり、ヒゲの先が無く、convertが偽のときだけで1回（引数はhit.handle.shapeId・hit.handle.handle）。
 * insertion.isSelectedを呼ぶのは、ハンドルなし・ヒゲの先なし・insertionあり・additiveが偽・hit.bodyIdありがそろったときだけで1回。insertion.locateを呼ぶのはisSelectedが真のときだけで1回。insertionの省略・nullは今のふるまい（marquee）。
 * 点が入る位置の印（`VertexEditRules.resolveInsertionMarker`）を出す条件は「押したときに点が入る条件と同じ」なので、本関数の結果（insertVertex）から決まる。印の条件をほかで書き写さない。
 * 区間・空白に`Alt`は効かない（今のまま。convertを見ない）。パスでない点に`Alt`で押したときの「何もしない」は編集の手順（`canConvertAnchor`）の側で決まり、本関数は図形の種類を見ない。
 * 頂点のハンドルだけに絞り込むのはPointHitRules（hit.handleは頂点のハンドルだけ。ヒゲの先は当たり分類に入れず、第4引数で別に受ける）。
 * @param {import('../../common/core/PointHitRules.js').PointHit} hit 押下点の当たり分類の結果（書き換えない）
 * @param {(shapeId: string, handle: string) => boolean} isVertexSelected その頂点が選ばれているかの照会
 * @param {boolean} additive 足す・外すの修飾キー（`Shift`）が押されているか（真偽値として読むだけ）
 * @param {Object|null} [bezierHandle] 押下点のヒゲの先の当たり（`BezierHandleRules.hitTestBezierHandle`の結果）。省略・nullはヒゲの先なし
 * @param {boolean} [convert] `Alt`が押されているか（真偽値として読むだけ）。省略は偽（今のふるまい）
 * @param {VertexInsertionQuery|null} [insertion] 区間を押して点を入れるかの材料。省略・nullは区間に点を入れない（今のふるまい）
 * @returns {VertexPressAction} 始める操作（新しいオブジェクト。targetだけはhit.handleまたはbezierHandleそのもの、locationはinsertion.locateの結果そのもの）
 */
export function resolveVertexPressAction(hit, isVertexSelected, additive, bezierHandle = null, convert = false, insertion = null) {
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

    if (insertion && !additive && hit.bodyId && insertion.isSelected(hit.bodyId)) {
        const location = insertion.locate(hit.bodyId);
        if (location !== null && location !== undefined) {
            return { type: 'insertVertex', shapeId: hit.bodyId, location };
        }
    }

    return { type: 'marquee' };
}

/**
 * グラデーションのモードで押下したときに始める操作の指示。`InputTracker`が今の非公開メソッドへ振り分けるために使う。
 * - `{ type: 'dragGradientHandle', handle }`：グラデーションのハンドルを引くドラッグを始める。`handle`は`'start'`・`'end'`。
 * - `{ type: 'redrawGradient', targetId }`：グラデーションの引き直しのドラッグを始める。`targetId`は置く先の図形のid（押した所の図形の本体）。図形の無い所から引くときは`null`（今の選択を引き直す）。
 * @typedef {({type: 'dragGradientHandle', handle: 'start'|'end'} | {type: 'redrawGradient', targetId: (string|null)})} GradientPressAction
 */

/**
 * グラデーションのモードで、押下点のグラデーションのハンドルの当たりと図形の本体の当たりから、始める操作を決める。
 * ・ハンドルあり（`'start'`・`'end'`） → dragGradientHandle（`bodyId`は見ない。ハンドルは図形より先に当たる）
 * ・ハンドルなし・`bodyId`が空でない文字列 → `{ type: 'redrawGradient', targetId: bodyId }`（その図形に置く）
 * ・ハンドルなし・`bodyId`が`null`・省略など → `{ type: 'redrawGradient', targetId: null }`（図形の無い所から今の選択を引き直す）
 * 置く先を押した時点の当たりで決める理由：引き直しは閾値を超えた時点でその図形を選んで置く。閾値以内で離したときの選択は離した後のclick（`InputTracker.handleClick`）が受け持つため、ここでは決めない。
 * `bodyId`は`InputTracker.#classifyPoint`の本体の当たり（押下の時点の選択で求めたもの。ホバー・クリックで選ばれる図形と同じ）で、ハンドルの当たりより後に見る。
 * 範囲選択・本体の移動は始めない。`Shift`・`Ctrl`・`Alt`は見ない（追従のたびのイベントで読む）。
 * 選択・頂点の選択の表との違い：ハンドルを押して閾値以内で放しても選ぶ対象が無く何もしない。図形の上を引いても移動せず引き直す。範囲選択をしない。
 * @param {'start'|'end'|null|undefined} gradientHandle 押下点のグラデーションのハンドル名（`GradientToolRules.hitTestGradientHandle`の結果）
 * @param {string|null} [bodyId] 押下点の図形の本体のid（`classifyPointHit`の`bodyId`。省略・nullは図形の無い所）
 * @returns {GradientPressAction} 始める操作（新しいオブジェクト。`null`は返さない）
 */
export function resolveGradientPressAction(gradientHandle, bodyId = null) {
    if (gradientHandle === 'start' || gradientHandle === 'end') {
        return { type: 'dragGradientHandle', handle: gradientHandle };
    }
    if (typeof bodyId === 'string' && bodyId !== '') {
        return { type: 'redrawGradient', targetId: bodyId };
    }
    return { type: 'redrawGradient', targetId: null };
}

/**
 * ペン（図形作成モード）の押下で、線を引いていない間の`Alt`の入口に入るかを決める（判定表の正本の1つ）。
 * ・`altKey`と`idle`がどちらも真で、`hit.handle`があり、`canConvert(hit.handle.shapeId, hit.handle.handle)`が真 → convertAnchor（`selects: false`。ペンの`Alt`の入口は点を切り替えるだけで選択を変えないので、図形も点も選ばない。ペン・曲線ツール・フリーハンドで描いたパスを選んでいるときも選択は変えない。当たりは`InputTracker`が選んでいないとみなして`classifyPenAltPointHit`で分類する）
 * ・それ以外（パスでない点・パスの点に当たらない所・`Alt`なし・線を引いている途中を含む） → `{ type: 'penPress' }`（今のペンの押下。描き始め、または線を引いている途中の続き）
 * `canConvert`は「その点が変えられるパスの点か」の照会。`PointHitRules`の`isSelected`と同じく関数で受け、このファイルは図形の種類を知らない。呼ぶのは`altKey`・`idle`が真で`hit.handle`があるときだけで1回。
 * 線を引いている途中（`idle`が偽）の`Alt`の働きは変えない。
 * @param {boolean} altKey `Alt`が押されているか（真偽値として読むだけ）
 * @param {boolean} idle 線を引いていない間か（入力状態がIDLEか）
 * @param {import('../../common/core/PointHitRules.js').PointHit} hit 押下点の当たり分類の結果（`classifyPenAltPointHit`。書き換えない）
 * @param {(shapeId: string, handle: string) => boolean} canConvert その点が変えられるパスの点かの照会
 * @returns {({type: 'convertAnchor', target: {shapeId: string, handle: string}, selects: boolean} | {type: 'penPress'})} 始める操作（新しいオブジェクト。targetだけはhit.handleそのもの）
 */
export function resolvePenPressAction(altKey, idle, hit, canConvert) {
    if (altKey && idle && hit.handle && canConvert(hit.handle.shapeId, hit.handle.handle)) {
        return { type: 'convertAnchor', target: hit.handle, selects: false };
    }
    return { type: 'penPress' };
}
