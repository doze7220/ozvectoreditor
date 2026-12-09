/**
 * 責務: ペンで押してから離すまでの判定の表（待機の押下・閉じる・最後の点・つながる・点を打つの分け方と、ヒゲを引くか）を、状態を持たない関数として提供する。
 * 真偽値を受けて操作の種類を返すだけで、図形・座標・吸い付きの照会・モデルを知らない。importなし・DOMなし。
 */

/*
 * 押してから離すまでの判定の表（ペンの要件2〜4）。本表がこのファイルの規則の正本。
 * 「押した所」の照会は今の続けて引く線の仕組みのまま（待機は`findDrawStartSnap`、線を引いている途中は直前の`mousemove`の`findDrawnLinePointSnap`の結果）。
 * 「引いた」＝押した所から`DRAG_START_THRESHOLD`（3スクリーンpx）を超えて動かした。超えなければクリックとして今の`handleClick`の道筋のまま。
 *
 * | # | 状態 | 押した所 | 引いたか | 何をするか（行う操作） | ヒゲ（出る側＝引いた向き・入る側＝その反対） |
 * | 1 | 待機 | 吸い付きなし（吸い付くだけの頂点を含む） | クリック | 描き始め（始点P0を打つ。今と同じ） | なし |
 * | 2 | 待機 | 吸い付きなし | 引いた | 描き始め＋始点のヒゲ（`start`） | 出る側→最初の区間の`control1`。入る側→始点の外側のヒゲとして控え、閉じたときの閉じる区間の始点の側に使う |
 * | 3 | 待機 | 開いた線（直線・開いたパス）の端点 | クリック | 描き始め（描き足しの始まり。今と同じ） | なし |
 * | 4 | 待機 | 開いた線の端点 | 引いた | 描き始め＋その端点のヒゲ（`start`） | 出る側→描き進む側（最初の区間の`control1`）。入る側→始点の外側のヒゲとして控え、終えたときに相手の線のその端点の区間の、端点の側の引っ張る点にする（相手の区間は曲線になる） |
 * | 5 | 待機 | 弧の端点 | クリック／引いた | 3・4と同じ（描き足し） | 出る側は4と同じ。入る側は弧に当てない（弧の形を変えない） |
 * | 6 | 線を引いている途中 | 始点（閉じられる＝打った点3つ以上） | クリック | 閉じて終える（`close`） | 閉じる区間：最後の点の出る側のヒゲ（あれば）と、始点の外側のヒゲ（あれば）で曲線。どちらも無ければ直線 |
 * | 7 | 線を引いている途中 | 始点（閉じられる） | 引いた | 閉じて終える＋始点のヒゲ（`close`） | 出る側→最初の区間の`control1`（今の値を置き換える）。入る側→閉じる区間の`control2` |
 * | 8 | 線を引いている途中 | 最後の点の上（`isOnLastDrawnPoint`） | クリック／引いた | 開いたまま終える（`finish`。描き始めが端点なら描き足し）。終えた線はいつもパス。打った点が1つだけなら何も残さない | 引いてもヒゲは引かない。描き始めの線の側には、始点の外側のヒゲ（4の行で控えたもの）を当てる |
 * | 9 | 線を引いている途中 | ほかの線の端点・描き始めの線のもう一方の端点（結合する吸い付き） | クリック | つながって終える（`join`。今と同じ） | 押した端点の側はなし。描き始めの線の側には、始点の外側のヒゲ（4の行で控えたもの）を当てる（`handles = { start: 始点の外側のヒゲ, end: null }`） |
 * | 10 | 線を引いている途中 | ほかの線の端点など | 引いた | つながって終える＋その端点のヒゲ（`join`） | 出る側→相手の線のその端点の区間の、端点の側の引っ張る点。入る側→今引いてきた区間（付いてくる線の区間）の`control2`。描き始めの線の側は9と同じ（`handles = { start: 始点の外側のヒゲ, end: 出る側 }`） |
 * | 11 | 線を引いている途中 | 弧の端点 | クリック／引いた | 9・10と同じ | 出る側は弧に当てない。入る側は10と同じ |
 * | 12 | 線を引いている途中 | それ以外（吸い付くだけの頂点・閉じられない始点を含む） | クリック | 角の点を打つ（`addPoint`。前の区間は今の付いてくる線の区間のまま＝最後の点の出る側のヒゲが無ければ直線） | なし |
 * | 13 | 線を引いている途中 | それ以外 | 引いた | なめらかな点を打つ（`addPoint`） | 出る側→次の区間（付いてくる線の区間）の`control1`。入る側→前の区間の`control2`（前の区間は`control1`＝前の点の出る側のヒゲ、無ければ前の点＝長さ0、で曲線） |
 * （14〜19の行＝`Alt`・`Shift`・スナップ・`Esc`などは`PenHandleRules`・`InputTracker`の側の決まりで、このファイルの規則の外。）
 *
 * 判定の順（今の`clickDrawnLine`の順のまま）：待機の押下（`starting`）はいつも`START` ＞ 6・7（`closeTarget`）＞ 8（`onLastPoint`）＞ 9〜11（`joinTarget`）＞ 12・13（`ADD_POINT`）。
 * 判定の順はこの規則の側だけに置く。呼び出し側（`EndpointSnapper`）は4つの真偽値を先にすべて求めて渡し、`onLastPoint: !closeTarget && …`のように順を書かない。
 * `withHandles`（ヒゲを引くか）＝ `dragged && action !== FINISH`（8の行は引いてもヒゲを引かない）。
 *
 * 始点の外側のヒゲ（2・4・5の行で控えた入る側）は、終え方によらず次のように当てる：
 *   閉じる（6）なら閉じる区間の`control2`（7は始点で引いた入る側で置き換える）。
 *   閉じない終え方（8〜11・`Esc`・ツールの切り替え）は結合の計画の`handles.start`として渡し、描き始めの相手が結合できる線（弧でない）ならその端点の区間へ当て、相手が無い（2の行）・弧（5の行）なら当てない。
 *   描き始めが端点（3〜5の行）のときは始点への吸い付きが出ないので6・7の行に当たらない。
 */

/**
 * 押下で行う操作の種類の値。唯一の定義箇所。
 * @readonly
 * @enum {string}
 */
export const DRAWN_LINE_PRESS_ACTION = Object.freeze({
    /** 待機からの押下。描き始める */
    START: 'start',
    /** 始点を押して閉じて終える */
    CLOSE: 'close',
    /** 最後の点の上を押して開いたまま終える */
    FINISH: 'finish',
    /** ほかの線の端点（描き始めの線のもう一方の端点を含む）を押してつながって終える */
    JOIN: 'join',
    /** それ以外を押して点を打つ */
    ADD_POINT: 'addPoint'
});

/**
 * ペンの押下の判定の結果。
 * @typedef {Object} DrawnLinePressResolution
 * @property {string} action `DRAWN_LINE_PRESS_ACTION`の値
 * @property {boolean} withHandles 押したまま引いたときにヒゲを引くか（`dragged && action !== FINISH`）
 */

/**
 * ペンで押した所と引いたかから、行う操作とヒゲを引くかを求める（判定の表。順は先頭のブロックコメントのとおり）。
 * 引数を書き換えない。
 * @param {Object} params
 * @param {boolean} params.starting 待機からの押下か（線を引いている途中でない）
 * @param {boolean} params.closeTarget 押した所が始点で閉じられるか（6・7の行）
 * @param {boolean} params.onLastPoint 押した所が最後に打った点の上か（8の行）
 * @param {boolean} params.joinTarget 押した所が結合する吸い付き（ほかの線の端点など）か（9〜11の行）
 * @param {boolean} params.dragged 押した所から閾値を超えて動かしたか
 * @returns {DrawnLinePressResolution} 新しいオブジェクト
 */
export function resolveDrawnLinePress({ starting, closeTarget, onLastPoint, joinTarget, dragged }) {
    let action;
    if (starting) {
        action = DRAWN_LINE_PRESS_ACTION.START;
    } else if (closeTarget) {
        action = DRAWN_LINE_PRESS_ACTION.CLOSE;
    } else if (onLastPoint) {
        action = DRAWN_LINE_PRESS_ACTION.FINISH;
    } else if (joinTarget) {
        action = DRAWN_LINE_PRESS_ACTION.JOIN;
    } else {
        action = DRAWN_LINE_PRESS_ACTION.ADD_POINT;
    }
    return { action, withHandles: dragged === true && action !== DRAWN_LINE_PRESS_ACTION.FINISH };
}
