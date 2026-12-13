/**
 * 責務: 作業データ形式（キャンバス全体の版番号付きJSON表現。図形の名前・表示・ロックとフォルダの入れ子・折りたたみ・複合パス・切り抜きの値を含む）の
 * シリアライズ・デシリアライズと旧版からのマイグレーション、および変換関数つきの図形の並びの読み込み（複合パスの図形データの並びは複合パスのフォルダとして）を担う。
 * 図形単位の変換はShapeFactory・図形クラスへ委譲する。図形・フォルダの行の不透明度（版7）の読み書きと、描画要素`group`・`clip`からのフォルダの組み立てもここで担う。
 */
import { ShapeFactory } from '../core/ShapeFactory.js';
import { ITEM_KIND, listShapes } from '../core/ItemTreeRules.js';
import { resolveItems, OPACITY_FULL, isItemOpacity } from '../core/ItemAttributeRules.js';

/**
 * 作業データ形式の識別子。作業データ最上位の`format`に格納し、読み込み時に一致を検証する。
 * @type {string}
 */
const DOCUMENT_FORMAT = 'oz-vector-editor';

/**
 * 作業データ形式の現行版番号（現行版の唯一の定義箇所）。
 * シリアライズは常にこの版で出力し、デシリアライズは1〜この版までを受理する（旧版はMIGRATIONSで現行版へ変換する）。
 * 版6の図形の要素は線の位置と線の端・角を持つ（端・角は版を上げずに版6の中身に含めた。キーが無い版6のデータは切り落とし・とがった角）。
 * 版6の図形の要素は塗りのグラデーション`fillGradient`も持つ（版を上げずに版6の中身に含めた。キーが無い版6のデータは単色）。
 * 版7の図形の要素・フォルダの要素は不透明度`opacity`（0〜99の整数。100はキーを書かない。`locked`の直後）を持つ（同じ形・範囲・補い）。
 * 受理しない値は100%に補う（図形・フォルダを読み飛ばさない）。古い版の中の`opacity`は版6→7の変換で除く（古い版に意味は無い）。
 * 版7のフォルダの要素は切り抜き`clip`（`true`のときだけ書く。`compound`と同時には書かない）も持つ（版を上げずに足した）。
 * 受理しない値・`compound`との両方`true`はふつうのフォルダに補う（読み飛ばさない）。古い版の中の`clip`は版6→7の変換で除く。
 * 役割の意味（効き方）は`core/FolderRoleRules.js`・`core/ClipGroupRules.js`にある。
 * 版8は曲線をすべて、点から出るヒゲ（引っ張る点）で曲がり方を決める`'bezier'`の区間にそろえる（版7以前の`'smooth'`の区間・`corners`・`curve`は版7→8の変換で移す）。
 * 版9は開いた線（開いたパス・弧・直線）も`fillColor`が文字列なら塗る（始点と終点を結んだ形の内側）。版8以前の開いた線の`fillColor`は版8→9の変換で`null`にする（複合パスの一番下の図形は除く）。
 * 版を上げずに図形・フォルダの要素のキー・値を足す・変えるときも、`guide/OZVE_GUIDE.md`の説明と例を直す（例の`version`だけでなく、本文に直書きした版の数も直す。テストが見るのは例の`version`だけ）。
 * @type {number}
 */
const CURRENT_DOCUMENT_VERSION = 9;

/**
 * 作業データのフォルダの要素の`type`の値（作業データ上の識別子。エディタの中のアイテムの`kind`とは別）。
 * エディタの中のアイテムの`kind`は作業データの要素に出ない（`#itemToElement`はフォルダを`type`だけで表す）。
 * @type {string}
 */
const GROUP_TYPE = 'group';

/**
 * 版2→3の変換で、弧の開始角の制御点（points[3]）がすでに約束の位置（左端）にあるとみなす許容量の比。
 * エディタは左端を半径から`xc - rx`で求め、平行移動では全点に同じ量を足すため、保存された`points[3].x`と
 * `c.x - |右端.x - c.x|`は数ulpずれ得る。ちょうどの比較では、エディタが作った今あるデータの値を書き換えてしまうため、
 * この比（丸めの誤差より十分大きい）の範囲内なら値をそのまま写す。points[3]は版2・版3のどちらの読み方でも形に効かない。
 * @type {number}
 */
const ARC_START_POINT_TOLERANCE_RATIO = 1e-9;

/**
 * 版1の作業データを版2へ変換する（全図形を塗りなしにする）。
 * 版1に`fillColor`の意味はないため、`shapes`のプレーンオブジェクトの要素は`fillColor`を持っていても`null`にする。
 * `strokeColor`・`strokeWidth`には触れない（`strokeWidth`が無い要素は図形クラスの検証で2pxになる）。
 * そのため版1で不正だった`strokeColor: null`も版2の規則で線なしとして読まれる（エディタが書き出した版1には現れない値。許容）。
 * 版を上げた理由：上げないと、`strokeColor: null`の図形が古いエディタで黙って捨てられるため
 * （版2の作業データを版1までしか対応しない古いエディタで開くと「対応していない版」として全体が断られる）。
 * プレーンオブジェクトでない要素はそのまま残す（後段の図形単位の検証でスキップされる）。
 * `shapes`が配列でなければその値をそのまま入れる（後段の「shapesが配列ではありません」の全体失敗に任せる）。
 * 引数（doc・doc.shapes・各要素）を書き換えない。throwしない。
 * @param {Object} doc - 版1の作業データ（プレーンオブジェクト）
 * @returns {Object} 版2の作業データ（新しいオブジェクト）
 */
function migrateVersion1To2(doc) {
    const shapes = Array.isArray(doc.shapes)
        ? doc.shapes.map((item) => (
            typeof item === 'object' && item !== null && !Array.isArray(item)
                ? { ...item, fillColor: null }
                : item
        ))
        : doc.shapes;
    return { ...doc, version: 2, shapes };
}

/**
 * 値が有限の数値の`x`・`y`を持つプレーンオブジェクト（点）かを判定する。
 * @param {*} value - 判定対象
 * @returns {boolean} 点であればtrue
 */
function isFinitePoint(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        && Number.isFinite(value.x) && Number.isFinite(value.y);
}

/**
 * 版2の円・弧の図形データの5つの点を、版3の読み方に合う今の約束の位置へそろえる。
 * 約束の位置＝points[0]中心、[1]右端(xc + rx, yc)、[2]上端(xc, yc - ry)、[4]右端、[3]は円で右端・弧で左端(xc - rx, yc)。
 * rx = |p1.x - c.x|、ry = |p2.y - c.y|。すでに約束の位置にある右端・上端・弧のpoints[3]は値をそのまま写す（計算し直さない）。
 * `type`が'circle'・'arc'でない・pointsが長さ5の配列でない・いずれかの点がx・yが有限の数値のプレーンオブジェクトでない場合は、
 * そのまま返す（後段の図形単位の検証に任せる）。引数を書き換えない。throwしない。
 * @param {*} item - 版2の図形データ（`shapes`の要素。任意の値）
 * @returns {*} 版3へそろえた図形データ（新しいオブジェクト）。対象外なら引数そのもの
 */
function alignEllipsePointsForVersion3(item) {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return item;
    if (item.type !== 'circle' && item.type !== 'arc') return item;
    if (!Array.isArray(item.points) || item.points.length !== 5 || !item.points.every(isFinitePoint)) return item;

    const [c, p1, p2, p3] = item.points;
    const rx = Math.abs(p1.x - c.x);
    const ry = Math.abs(p2.y - c.y);

    const right = (p1.x >= c.x && p1.y === c.y)
        ? { x: p1.x, y: p1.y }
        : { x: c.x + rx, y: c.y };
    const top = (p2.y <= c.y && p2.x === c.x)
        ? { x: p2.x, y: p2.y }
        : { x: c.x, y: c.y - ry };

    let startControl;
    if (item.type === 'circle') {
        startControl = { x: right.x, y: right.y };
    } else {
        const tolerance = ARC_START_POINT_TOLERANCE_RATIO * Math.max(1, Math.abs(c.x), rx);
        const aligned = p3.y === c.y && p3.x <= c.x && Math.abs((c.x - p3.x) - rx) <= tolerance;
        startControl = aligned ? { x: p3.x, y: p3.y } : { x: c.x - rx, y: c.y };
    }

    return {
        ...item,
        points: [{ x: c.x, y: c.y }, right, top, startControl, { x: right.x, y: right.y }],
    };
}

/**
 * 版2の作業データを版3へ変換する（円・弧の5つの点を今の約束の位置へそろえる）。
 * 版3は円・弧の点を共役な半径として読む（回転・裏返しを表せる）ため、版2で見た目に効かなかった点の向きをそろえる。
 * 版2の円・弧は右端が横向き・上端が縦向きの形しか作れなかったため、そろえた後の描画・当たり・外枠・書き出しは版2の読み方と同じになる
 * （`points[3]`・`[4]`は版2・版3のどちらの読み方でも形に効かない）。
 * 版を上げた理由：回した・上下に裏返した円・弧は`u`・`w`が横・縦向きでなくなり、半径を右端・上端の座標から読む古いエディタでは形が変わって読まれるため。
 * `shapes`が配列なら各要素を`alignEllipsePointsForVersion3`で写し、配列でなければその値をそのまま入れる。
 * 引数（doc・doc.shapes・各要素）を書き換えない。throwしない。
 * @param {Object} doc - 版2の作業データ（プレーンオブジェクト）
 * @returns {Object} 版3の作業データ（新しいオブジェクト）
 */
function migrateVersion2To3(doc) {
    const shapes = Array.isArray(doc.shapes)
        ? doc.shapes.map(alignEllipsePointsForVersion3)
        : doc.shapes;
    return { ...doc, version: 3, shapes };
}

/**
 * 版3の作業データを版4へ変換する（図形の名前・表示・ロックを補う）。
 * `shapes`のプレーンオブジェクトの要素ごとに、新しいオブジェクトで`name: ''`（名前なし。読み込みの規則が自動の名前を付ける）・
 * `visible: true`・`locked: false`を入れる（版3以前に意味の無かったキーなので、値を持っていても置き換える）。
 * 版3以前の作業データにフォルダは無く、`type: 'group'`は版3の図形種別ではない。そうした要素を版4でフォルダとして受理しないよう
 * `children: null`を入れる（`deserialize`は「`children`が配列でないフォルダ」として1件の読み飛ばしにする）。
 * 版を上げた理由：版4の作業データはフォルダの要素を含み、古いエディタが読むと`type: 'group'`を未知の図形種別として
 * フォルダの中の図形ごと失うため（版を上げれば全体が断られる）。
 * プレーンオブジェクトでない要素・配列でない`shapes`はそのまま残す。引数を書き換えない。throwしない。
 * @param {Object} doc - 版3の作業データ（プレーンオブジェクト）
 * @returns {Object} 版4の作業データ（新しいオブジェクト）
 */
function migrateVersion3To4(doc) {
    const shapes = Array.isArray(doc.shapes)
        ? doc.shapes.map((item) => {
            if (typeof item !== 'object' || item === null || Array.isArray(item)) return item;
            const filled = { ...item, name: '', visible: true, locked: false };
            return item.type === GROUP_TYPE ? { ...filled, children: null } : filled;
        })
        : doc.shapes;
    return { ...doc, version: 4, shapes };
}

/**
 * 版4の作業データを版5へ変換する（フォルダの`compound`のキーを除く）。
 * 版4以前に複合パスの意味は無いため、`shapes`の要素を再帰でたどり、`type: 'group'`のプレーンオブジェクトから
 * `compound`のキーを除いた新しいオブジェクトにする（`children`が配列ならその中も同じく。配列でなければそのまま＝後段の読み飛ばしに任せる）。
 * ほかの要素・配列でない`shapes`はそのまま残す。引数を書き換えない。
 * 極端に深い・循環する入れ子は再帰の限界の例外をthrowし、呼び出し側で全体の読み込み失敗になる。
 * 版を上げた理由：古いエディタ（版4まで）が複合パスを未知のキーとして黙って普通のフォルダとして開くと見た目が変わるため
 * （版を上げれば全体が断られる。版5の作業データを古いエディタで開くと全体が断られる）。
 * @param {Object} doc - 版4の作業データ（プレーンオブジェクト）
 * @returns {Object} 版5の作業データ（新しいオブジェクト）
 */
function migrateVersion4To5(doc) {
    /**
     * 要素1つから、フォルダの`compound`を再帰で除く。
     * @param {*} item - `shapes`・`children`の要素
     * @returns {*} フォルダなら`compound`を除いた新しいオブジェクト、ほかはそのまま
     */
    const strip = (item) => {
        if (typeof item !== 'object' || item === null || Array.isArray(item) || item.type !== GROUP_TYPE) return item;
        const { compound, ...rest } = item;
        return Array.isArray(rest.children) ? { ...rest, children: rest.children.map(strip) } : rest;
    };
    const shapes = Array.isArray(doc.shapes) ? doc.shapes.map(strip) : doc.shapes;
    return { ...doc, version: 5, shapes };
}

/**
 * 版5の作業データを版6へ変換する（図形の要素から線の位置`strokePosition`のキーを除く）。
 * 版5以前に線の位置の意味は無く、キーが無い図形は中央（今までの見た目）として読まれる。`shapes`の要素を再帰でたどり、
 * `type: 'group'`のプレーンオブジェクトは`children`が配列ならその中を同じく写し（配列でなければそのまま＝後段の読み飛ばしに任せる）、
 * ほかのプレーンオブジェクト（図形の要素）は`strokePosition`のキーを除いた新しいオブジェクトにする（キーが無ければそのまま返す）。
 * プレーンオブジェクトでない要素・配列でない`shapes`はそのまま残す。引数を書き換えない。
 * 極端に深い・循環する入れ子は再帰の限界の例外をthrowし、呼び出し側で全体の読み込み失敗になる。
 * 版を上げた理由：古いエディタ（版5まで）が線の位置を未知のキーとして黙って捨てると、中央に描いて見た目が変わるため
 * （版を上げれば全体が断られる。版6の作業データを古いエディタで開くと全体が断られる）。
 * @param {Object} doc - 版5の作業データ（プレーンオブジェクト）
 * @returns {Object} 版6の作業データ（新しいオブジェクト）
 */
function migrateVersion5To6(doc) {
    /**
     * 要素1つから、図形の要素の`strokePosition`を再帰で除く。
     * @param {*} item - `shapes`・`children`の要素
     * @returns {*} フォルダなら`children`の中を写した新しいオブジェクト、図形の要素なら`strokePosition`を除いたもの、ほかはそのまま
     */
    const strip = (item) => {
        if (typeof item !== 'object' || item === null || Array.isArray(item)) return item;
        if (item.type === GROUP_TYPE) {
            return Array.isArray(item.children) ? { ...item, children: item.children.map(strip) } : item;
        }
        if (!Object.prototype.hasOwnProperty.call(item, 'strokePosition')) return item;
        const { strokePosition, ...rest } = item;
        return rest;
    };
    const shapes = Array.isArray(doc.shapes) ? doc.shapes.map(strip) : doc.shapes;
    return { ...doc, version: 6, shapes };
}

/**
 * 版6の作業データを版7へ変換する（図形・フォルダの要素から不透明度`opacity`のキーを除き、フォルダの要素から切り抜き`clip`のキーも除く）。
 * 版6以前に不透明度・切り抜きの意味は無く、キーが無い図形は100%（今までの見た目）、キーが無いフォルダは切り抜きなしとして読まれる。`shapes`の要素を再帰でたどり、
 * `type: 'group'`のプレーンオブジェクトは`opacity`・`clip`を除いたうえで`children`が配列ならその中を同じく写し（配列でなければそのまま＝後段の読み飛ばしに任せる）、
 * ほかのプレーンオブジェクト（図形の要素）は`opacity`のキーを除いた新しいオブジェクトにする（キーが無ければそのまま返す。値は足さない）。
 * プレーンオブジェクトでない要素・配列でない`shapes`はそのまま残す。引数を書き換えない。
 * 極端に深い・循環する入れ子は再帰の限界の例外をthrowし、呼び出し側で全体の読み込み失敗になる。
 * 版を上げた理由：古いエディタ（版6まで）が不透明度を未知のキーとして黙って捨てると、濃く描いて見た目が変わるため
 * （版を上げれば全体が断られる。版7の作業データを古いエディタで開くと全体が断られる）。
 * @param {Object} doc - 版6の作業データ（プレーンオブジェクト）
 * @returns {Object} 版7の作業データ（新しいオブジェクト）
 */
function migrateVersion6To7(doc) {
    /**
     * 要素1つから、`opacity`を再帰で除く。
     * @param {*} item - `shapes`・`children`の要素
     * @returns {*} フォルダなら`opacity`・`clip`を除き`children`の中を写した新しいオブジェクト、図形の要素なら`opacity`を除いたもの、ほかはそのまま
     */
    const strip = (item) => {
        if (typeof item !== 'object' || item === null || Array.isArray(item)) return item;
        const hasOpacity = Object.prototype.hasOwnProperty.call(item, 'opacity');
        const { opacity, ...rest } = item;
        if (item.type === GROUP_TYPE) {
            const hasClip = Object.prototype.hasOwnProperty.call(rest, 'clip');
            const { clip, ...groupRest } = rest;
            if (Array.isArray(groupRest.children)) return { ...groupRest, children: groupRest.children.map(strip) };
            return hasOpacity || hasClip ? groupRest : item;
        }
        return hasOpacity ? rest : item;
    };
    const shapes = Array.isArray(doc.shapes) ? doc.shapes.map(strip) : doc.shapes;
    return { ...doc, version: 7, shapes };
}

/**
 * 版7以前の「打った点の曲線の区間（`'smooth'`）」の引っ張る点を求める（旧版の知識。式は版7までの`Path`の式のまま変えない）。
 * 区間iは points[i] → points[(i+1) % n]。曲線の区間iの a = P[i]、b = P[(i+1) % n] について、
 * 前の区間（閉じたパスは (i−1+m) % m、開いたパスは i−1。無い・iと同じ区間・曲線の区間でない・点iが角の点ならなし）が曲線の区間なら Q0 = その区間の始点の頂点、
 * そうでなければ Q0 = 2a − b。次の区間（閉じたパスは (i+1) % m、開いたパスは i+1。点i+1が角の点ならなし）が曲線の区間なら Q3 = その区間の終点の頂点、
 * そうでなければ Q3 = 2b − a。control1 = a + (b − Q0) / 6、control2 = b − (Q3 − a) / 6。
 * 引数を書き換えず、戻り値は新しいオブジェクト。
 * @param {Array<{x: number, y: number}>} points - 頂点の並び（n個）
 * @param {boolean[]} smoothFlags - 区間ごとの「`'smooth'`の区間か」（開いたパスn−1・閉じたパスn個）
 * @param {boolean} closed - 閉じたパスか
 * @param {boolean[]} cornerFlags - 頂点ごとの「角の点か」（要素数n）
 * @returns {Array<{control1: {x: number, y: number}, control2: {x: number, y: number}}|null>} 区間ごとの引っ張る点（`'smooth'`でない区間は`null`）
 */
function computeLegacySmoothControls(points, smoothFlags, closed, cornerFlags) {
    const n = points.length;
    const m = smoothFlags.length;
    return smoothFlags.map((isSmooth, i) => {
        if (!isSmooth) return null;
        const a = points[i];
        const b = points[(i + 1) % n];

        const prevIndex = closed ? (i - 1 + m) % m : i - 1;
        const hasPrev = prevIndex >= 0 && prevIndex !== i && smoothFlags[prevIndex] && cornerFlags[i] !== true;
        const q0 = hasPrev ? points[prevIndex] : { x: 2 * a.x - b.x, y: 2 * a.y - b.y };

        const nextIndex = closed ? (i + 1) % m : i + 1;
        const hasNext = nextIndex < m && nextIndex !== i && smoothFlags[nextIndex] && cornerFlags[(i + 1) % n] !== true;
        const q3 = hasNext ? points[(nextIndex + 1) % n] : { x: 2 * b.x - a.x, y: 2 * b.y - a.y };

        return {
            control1: { x: a.x + (b.x - q0.x) / 6, y: a.y + (b.y - q0.y) / 6 },
            control2: { x: b.x - (q3.x - a.x) / 6, y: b.y - (q3.y - a.y) / 6 },
        };
    });
}

/**
 * 版7以前の2次ベジェ（曲線の図形`curve`）の始点・制御点・終点から、同じ形の3次ベジェの引っ張る点を求める（旧版の知識）。
 * `control1 = 始点 + (制御点 − 始点)·2/3`・`control2 = 終点 + (制御点 − 終点)·2/3`（差に2を掛けてから3で割る）。
 * @param {{x: number, y: number}} start - 始点
 * @param {{x: number, y: number}} control - 2次ベジェの制御点
 * @param {{x: number, y: number}} end - 終点
 * @returns {{control1: {x: number, y: number}, control2: {x: number, y: number}}} 3次ベジェの引っ張る点（新しいオブジェクト）
 */
function quadraticToCubicControls(start, control, end) {
    return {
        control1: { x: start.x + ((control.x - start.x) * 2) / 3, y: start.y + ((control.y - start.y) * 2) / 3 },
        control2: { x: end.x + ((control.x - end.x) * 2) / 3, y: end.y + ((control.y - end.y) * 2) / 3 },
    };
}

/**
 * 版7の`type: 'path'`の要素1つを版8へ移す。`'smooth'`の区間を、版7までの式（角の印`corners`・隣の区間の種類・閉じたパスの折り返しを含む）で求めた
 * 引っ張る点を持つ`{ kind: 'bezier', control1, control2 }`にし、`corners`のキーを除く。`'line'`・`'bezier'`の区間は値を写す。
 * `points`が有限の座標の配列でない・`segments`が配列でないか数が合わない・区間がオブジェクトでない・`corners`が点と同じ数の真偽値の配列でない
 * （キーが無いのは可）要素は、そのまま返す（読めないデータは今までどおり`fromJSON`が断る）。引数を書き換えない。
 * @param {Object} item - `type: 'path'`のプレーンオブジェクト
 * @returns {Object} 移した新しいオブジェクト、またはそのままの`item`
 */
function migratePathElementTo8(item) {
    const { points, segments } = item;
    const hasCorners = Object.prototype.hasOwnProperty.call(item, 'corners');
    if (!Array.isArray(points) || !points.every(isFinitePoint) || !Array.isArray(segments)) return item;
    const closed = item.closed === true;
    if (segments.length !== (closed ? points.length : points.length - 1)) return item;
    if (!segments.every((segment) => typeof segment === 'object' && segment !== null && !Array.isArray(segment))) return item;
    if (hasCorners && !(Array.isArray(item.corners) && item.corners.length === points.length && item.corners.every((flag) => typeof flag === 'boolean'))) return item;
    if (!hasCorners && !segments.some((segment) => segment.kind === 'smooth')) return item;
    const cornerFlags = hasCorners ? item.corners : [];
    const controls = computeLegacySmoothControls(points, segments.map((segment) => segment.kind === 'smooth'), closed, cornerFlags);
    const { corners, ...rest } = item;
    return {
        ...rest,
        segments: segments.map((segment, i) => (controls[i] === null ? segment : { kind: 'bezier', control1: controls[i].control1, control2: controls[i].control2 })),
    };
}

/**
 * 版7の`type: 'curve'`（曲線の図形。始点・制御点・終点の2次ベジェ）の要素を、頂点2つ・`'bezier'`の区間1つの開いたパスの要素へ移す。
 * `type`・`points`以外のキーはそのまま引き継ぐ。`points`が有限の座標3つでない要素はそのまま返す。引数を書き換えない。
 * @param {Object} item - `type: 'curve'`のプレーンオブジェクト
 * @returns {Object} パスの要素（新しいオブジェクト）、またはそのままの`item`
 */
function migrateCurveElementTo8(item) {
    const { type, points, ...rest } = item;
    if (!Array.isArray(points) || points.length !== 3 || !points.every(isFinitePoint)) return item;
    const [start, control, end] = points;
    const { control1, control2 } = quadraticToCubicControls(start, control, end);
    return {
        ...rest,
        type: 'path',
        points: [{ x: start.x, y: start.y }, { x: end.x, y: end.y }],
        closed: false,
        segments: [{ kind: 'bezier', control1, control2 }],
    };
}

/**
 * 版7の作業データを版8へ変換する（曲線をすべて、点から出るヒゲ＝引っ張る点で曲がり方を決める`'bezier'`の区間にそろえる）。
 * `shapes`の要素を再帰でたどり、`type: 'group'`で`children`が配列なら中も同じく写す（配列でなければそのまま＝後段の読み飛ばしに任せる）。
 * `type: 'path'`は`'smooth'`の区間を引っ張る点を持つ`'bezier'`にして`corners`のキーを除き、`type: 'curve'`は頂点2つ・`'bezier'`1つのパスにする
 * （詳細は`migratePathElementTo8`・`migrateCurveElementTo8`）。ほかの要素・オブジェクトでない要素・配列でない`shapes`はそのまま残す。引数を書き換えない。
 * 旧版の知識（点を通る曲線の式・2次→3次の式）はこのファイルの中だけに置く（図形クラス・規則には置かない）。
 * 版を上げた理由：点の種類（なめらか・角）の意味が、角の印`corners`からヒゲの向きへ変わるため（版を上げれば、版8の作業データを古いエディタで開くと全体が断られる）。
 * @param {Object} doc - 版7の作業データ（プレーンオブジェクト）
 * @returns {Object} 版8の作業データ（新しいオブジェクト）
 */
function migrateVersion7To8(doc) {
    /**
     * 要素1つを版8へ再帰で移す。
     * @param {*} item - `shapes`・`children`の要素
     * @returns {*} 移した要素（変わらないものは元の値）
     */
    const convert = (item) => {
        if (typeof item !== 'object' || item === null || Array.isArray(item)) return item;
        if (item.type === GROUP_TYPE) {
            return Array.isArray(item.children) ? { ...item, children: item.children.map(convert) } : item;
        }
        if (item.type === 'path') return migratePathElementTo8(item);
        if (item.type === 'curve') return migrateCurveElementTo8(item);
        return item;
    };
    const shapes = Array.isArray(doc.shapes) ? doc.shapes.map(convert) : doc.shapes;
    return { ...doc, version: 8, shapes };
}

/**
 * 版8の図形の要素が開いた線（開いたパス・弧・直線）で、`fillColor`が文字列（塗りあり）か。
 * 開いたパスは`type: 'path'`で`closed`が`true`でないもの、弧は`type: 'arc'`、直線は`type: 'line'`。
 * @param {*} item - 図形の要素（`type: 'group'`でないもの）
 * @returns {boolean} 開いた線で塗りがあれば true
 */
function isFilledOpenLineElement(item) {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return false;
    if (typeof item.fillColor !== 'string') return false;
    return (item.type === 'path' && item.closed !== true) || item.type === 'arc' || item.type === 'line';
}

/**
 * 版8の作業データを版9へ変換する（開いた線の塗りを塗りなしにする）。
 * 版9から開いた線（開いたパス・弧・直線）も`fillColor`が文字列なら塗る（始点と終点を結んだ形の内側）。版8以前は開いた線を塗らなかったため、
 * 今の見た目を保つよう、`shapes`の要素を再帰でたどり、開いた線の要素の`fillColor`が文字列なら`null`にした新しいオブジェクトにする。
 * `fillGradient`は残す（塗りの有無は`fillColor`だけで決まるので見た目は変わらない）。`fillColor`が文字列でない値はそのまま
 * （受理しない値の要素は今までどおり読み飛ばされる）。閉じた図形（四角・円・閉じたパス）・フォルダ以外のほかの要素は変えない。
 * 例外：効いている複合パスのフォルダ（`type: 'group'`で`compound === true`かつ`clip !== true`、かつ上に効いている複合パスが無い。
 * `FolderRoleRules.readFolderRole`と同じ決まり）の中では、子孫の図形を描画順（`children`の順、フォルダは中を展開）に並べ、
 * 「隠れていない最初の図形」（その図形と複合パスのフォルダの間のフォルダ・図形自身の`visible`がどれも`false`でない）までは変えない。
 * 複合パスの塗りは、見えている最初の図形（一番下の図形）の`fillColor`で決まり、開いた図形も結んだ形として今も塗っているため、
 * 一番下の図形の値を消すと複合パスの塗りが消えるから。それより前の隠れた図形は、表示を戻すと一番下になるので残す。
 * それより後の開いた線は上の規則で`null`にする。複合パスの中の入れ子のフォルダ（内側の複合パス・切り抜きの役割は効かない）もこの並びに含める。
 * 複合パスのフォルダ自身とその上のフォルダの表示は中の図形すべてに同じく効くので見ない。
 * 版を上げた理由：版8までしか知らない古いエディタが版9のデータ（開いた線の塗りを描く前提）を開くと見た目が変わるため
 * （版を上げれば、版9の作業データを古いエディタで開くと全体が断られる）。旧版の知識（複合パスの一番下の決まり）はこの関数の中だけに置く。
 * 引数を書き換えない（変わらない要素は元の値のまま）。極端に深い・循環する入れ子は再帰の限界の例外になる（全体の読み込み失敗）。
 * @param {Object} doc - 版8の作業データ（プレーンオブジェクト）
 * @returns {Object} 版9の作業データ（新しいオブジェクト）
 */
function migrateVersion8To9(doc) {
    /**
     * 開いた線の塗りを`null`にした要素を返す（塗りのある開いた線でなければ元の値）。
     * @param {*} item - 図形の要素
     * @returns {*} 移した要素
     */
    const clearOpenFill = (item) => (isFilledOpenLineElement(item) ? { ...item, fillColor: null } : item);
    /**
     * 要素1つを、複合パスの外の規則で再帰して移す。
     * @param {*} item - `shapes`・`children`の要素
     * @returns {*} 移した要素
     */
    const convert = (item) => {
        if (typeof item !== 'object' || item === null || Array.isArray(item)) return item;
        if (item.type !== GROUP_TYPE) return clearOpenFill(item);
        if (!Array.isArray(item.children)) return item;
        if (item.compound === true && item.clip !== true) return { ...item, children: convertCompoundChildren(item.children) };
        return { ...item, children: item.children.map(convert) };
    };
    /**
     * 効いている複合パスのフォルダの`children`を、一番下の図形（隠れていない最初の図形）までは残して移す。
     * @param {Array} children - 複合パスのフォルダの`children`
     * @returns {Array} 移した`children`
     */
    const convertCompoundChildren = (children) => {
        let foundBottom = false;
        /**
         * 並びを描画順にたどる。
         * @param {Array} list - 要素の配列
         * @param {boolean} hiddenAbove - 複合パスのフォルダより下のフォルダのどれかが`visible: false`か
         * @returns {Array} 移した配列
         */
        const walk = (list, hiddenAbove) => list.map((item) => {
            if (typeof item !== 'object' || item === null || Array.isArray(item)) return item;
            if (item.type === GROUP_TYPE) {
                if (!Array.isArray(item.children)) return item;
                return { ...item, children: walk(item.children, hiddenAbove || item.visible === false) };
            }
            if (foundBottom) return clearOpenFill(item);
            if (!hiddenAbove && item.visible !== false) foundBottom = true;
            return item;
        });
        return walk(children, false);
    };
    const shapes = Array.isArray(doc.shapes) ? doc.shapes.map(convert) : doc.shapes;
    return { ...doc, version: 9, shapes };
}

/**
 * 作業データ形式のマイグレーション表。
 * キー＝変換元の版n、値＝「版nの作業データ（プレーンオブジェクト）を受け取り、版n+1の作業データを新しいオブジェクトとして返す関数」。
 * 関数は引数を書き換えてはならない（旧版の入力は、`deserialize`の呼び出し元の作業データそのものが渡るため）。
 * 変換できない場合はErrorをthrowしてよい（全体の読み込み失敗として扱う）。
 * 現行版の入力はマイグレーションを通らず、コピーもせずそのまま読む。履歴のスナップショットは凍結されている（現行版なのでマイグレーションには渡らない）。
 *
 * 版を追加する手順:
 *   1. このMIGRATIONSへ `[旧版]: (doc) => 新版のdoc` を追加する
 *   2. CURRENT_DOCUMENT_VERSIONを+1する
 *   3. 図形クラスのtoJSON/fromJSONを新版の図形データへ更新する
 *      （図形クラスは常に現行版のみを扱い、旧版の知識はこのMIGRATIONSに閉じる）
 *   4. test/io/へマイグレーションのテストを追加する（旧版の作業データが現行版として読めること、
 *      マイグレーションが引数を書き換えないこと等）
 *   5. 外のAIに渡す書き方の資料 `guide/OZVE_GUIDE.md` の版の値・変わったキーの説明と例を直す
 *      （例の`version`だけでなく、資料の本文に直書きした版の数も直す。例の`version`が現行版と違うと
 *      `test/io/FileContentReader.guide.test.js`が落ちるが、本文の版の数はテストで見つからない）
 *
 * 旧版の作業データは、読み込むときに戻り値の上で現行版へ移行するだけで、入力のデータ・ブラウザ内の記録は書き換えない
 * （記録が現行版になるのは次に保存されたとき。保存は常に現行版で書く）。
 *
 * 現時点の登録: 版1→版2（migrateVersion1To2。全図形のfillColorをnullにする）、
 * 版2→版3（migrateVersion2To3。円・弧の5つの点を今の約束の位置へそろえる）、
 * 版3→版4（migrateVersion3To4。図形に名前なし・表示・ロックなしを補う）、
 * 版4→版5（migrateVersion4To5。フォルダの`compound`のキーを除く。版4以前に複合パスの意味は無い）、
 * 版5→版6（migrateVersion5To6。図形の要素から`strokePosition`のキーを除く＝中央。版5以前に線の位置の意味は無い）。
 * 版6→版7（migrateVersion6To7。図形・フォルダの要素から`opacity`のキーを除く＝100%、フォルダの要素から`clip`のキーも除く＝切り抜きなし。版6以前に不透明度・切り抜きの意味は無い）、
 * 版7→版8（migrateVersion7To8。パスの`'smooth'`の区間を引っ張る点を持つ`'bezier'`にし`corners`を除く・曲線の図形`curve`を頂点2つの`'bezier'`1つのパスにする。フォルダの中も）。
 * 版8→版9（migrateVersion8To9。開いた線（開いたパス・弧・直線）の文字列の`fillColor`を`null`にする。効いている複合パスの一番下の図形（と、それより前の隠れた図形）は除く。フォルダの中も）。
 * 線の端・角は移行を持たない（版5以前の作業データにはキーが無く、読むと初期値になる）。
 * @type {Readonly<Object<number, (doc: Object) => Object>>}
 */
const MIGRATIONS = Object.freeze({ 1: migrateVersion1To2, 2: migrateVersion2To3, 3: migrateVersion3To4, 4: migrateVersion4To5, 5: migrateVersion5To6, 6: migrateVersion6To7, 7: migrateVersion7To8, 8: migrateVersion8To9 });

/**
 * 作業データ形式（現行版9）の最上位の形。知らないキーは最上位・図形の要素・フォルダの要素とも読まない。
 * 要素に`kind`は出ない（図形は`type`で、フォルダは`type: 'group'`で表す）。
 * 図形の要素は`{ type, id, points, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient), name, visible, locked, (opacity) }`（pathは`closed`・`segments`が加わる）。
 * `strokeCap`（線の端）・`strokeJoin`（線の角）は全図形が持ち（効かない形でも値を保つ）、`strokeCap`が`'round'`・`'square'`、`strokeJoin`が`'round'`・`'bevel'`のときだけ書く（初期値の`'butt'`・`'miter'`はキーを書かず、キーが無ければ切り落とし・とがった角）。読むときは`'butt'`・`'miter'`も受理し、受理しない値（`null`を含む）はその図形をエラー（読み飛ばし）にする。版は6のまま上げない。
 * `fillGradient`（塗りのグラデーション。正本の形は`shapes/FillGradient.js`）は値が`null`でないときだけ書く（塗りなし・塗れない形でも値があれば書く）。値は`{ type: 'linear'|'radial', stops: [{ offset: 0, color }, { offset: 1, color }], origin: {x, y}, unitX: {x, y}, unitY: {x, y} }`（キー順もこの順。`origin`・`unitX`・`unitY`はグラデーションの空間の原点と2つの軸の先の絵の上の位置）。塗りの有無は今までどおり`fillColor`だけで表し、`fillGradient`があって塗りありならグラデーションで塗る（`fillColor`の色は描かない）。グラデーションの間の`fillColor`の色はグラデーションの色と結び付けない。読むときはキーなし・`null`を単色とし、受理しない形はその図形をエラー（読み飛ばし）にする。版は6のまま上げない（`MIGRATIONS`は変えない）。
 * `opacity`（不透明度）は図形の要素・フォルダの要素が持ち、`locked`の直後（フォルダでは`collapsed`・`compound`の前）に0〜99の整数のときだけ書く（100はキーを書かず、キーが無ければ100%）。値は行の属性で、図形データ（`toJSON`）には入らない。読むときは要素の値をそのまま行へ写し、`resolveItems`が受理しない値（範囲外・整数でない・数でない）を100%に補う（その図形・フォルダを読み飛ばさない）。古い版の中の`opacity`は版6→7の変換で除く。効く値・欄の対象の規則は`core/ShapeOpacityRules.js`、描き方は`core/OpacityLayerRenderer.js`。
 * `strokePosition`（線の位置）は閉じた図形（四角・円・閉じたパス）で`'inside'`・`'outside'`のときだけ書き、キーが無ければ中央。読むときは`'center'`も受理し、3つ以外の値はその図形をエラー（読み飛ばし）にする。開いた線（直線・曲線・弧・開いたパス）は値を読んでも中央（図形の値は`null`）。
 * フォルダの要素は`{ type: 'group', id, name, visible, locked, (opacity), (collapsed), (compound), (clip), children }`（`collapsed: true`は閉じているときだけ書く。無ければ開いている。`compound: true`は複合パスのときだけ、`clip: true`は切り抜きのときだけ書く（同時には書かない）。どちらも無ければ普通のフォルダ。役割の意味は`core/FolderRoleRules.js`・`core/ClipGroupRules.js`。`children`は図形・フォルダの要素の配列。空でもよい）。
 * strokeColorは色の文字列またはnull（線なし）、fillColorは色の文字列またはnull（塗りなし。キーが無ければnullとして読む）。開いた線（開いたパス・弧・直線）も`fillColor`が文字列なら塗る（版9）。
 * @typedef {Object} DocumentData
 * @property {string} format 作業データ形式の識別子（'oz-vector-editor'）
 * @property {number} version 作業データ形式の版番号（1以上の整数。シリアライズは常に現行版の9）
 * @property {Array<Object>} shapes 図形の要素・フォルダの要素の配列（描画順。フォルダは自身の次にその中身が並ぶ順で重なる）
 */

/**
 * 読み込めずにスキップした図形の記録。
 * @typedef {Object} SkippedShape
 * @property {number} index 最上位の`shapes`配列内での位置（0始まり。入れ子の中なら、それを含む最上位の要素の位置。`deserializeShapeElements`では`elements`内の位置）
 * @property {Array<number>} path 最上位からの位置の並び（例: [1, 2]＝`shapes[1].children[2]`。最上位なら[index]。`deserializeShapeElements`では[index]）
 * @property {string|null} type 要素が文字列の`type`を持てばその値、なければnull
 * @property {string} reason スキップした理由（捕捉したErrorのmessage）
 */

/**
 * デシリアライズの結果オブジェクト（`deserialize`・`deserializeShapeElements`が返す）。
 * @typedef {Object} DeserializeResult
 * @property {boolean} ok 全体の読み込みに成功したか（全図形がスキップされた場合・図形0個の場合もtrue）
 * @property {Array<Object>} items 復元できたアイテムの入れ子（名前・表示・ロック補い済み。ok=falseなら空配列）
 * @property {Array<Object>} shapes `items`から取り出した図形インスタンスの平らな配列（描画順。ok=falseなら空配列）
 * @property {Array<SkippedShape>} skipped スキップした図形（ok=falseなら空配列）
 * @property {string|null} error 全体の読み込み失敗の理由（ok=trueならnull）
 */

/**
 * 作業データ形式との相互変換を行う静的メソッド群。インスタンス状態を持たず、DOMにも依存しない。
 * 保存対象は図形データ・図形の名前・表示・ロック・フォルダの入れ子のみ（選択集合・ホバー・作成中の図形・選択矩形・ビュー変換は含めない）。
 * 文字列層（serializeToString / deserializeFromString）とオブジェクト層（serialize / deserialize）の両方を提供する。
 * 作業データの内容にキャンバス名は含まれない。保存しないもの：選んでいるフォルダ・描き込む先・頂点の選択・吸い付きの表示・
 * 新しく描く図形のスタイル（直前に使った値）・表示の状態（アウトライン・背景・グリッド・左右のパネルの表示）・スナップの設定（ON/OFF・単位）。
 * DOM・図形種別の分岐・図形固有のプロパティ名を知らない（マイグレーション表の中だけは旧版の変換のために知る）。
 * デシリアライズ系のメソッドは例外をthrowせず、すべての失敗をDeserializeResultで返す。
 * `deserializeShapeElements`は、作業データではなく「図形データへ変換できる要素の並び」と変換関数を受け取って同じ結果を返す
 * （変換元の形式は知らない。名前・表示・ロックは持たない図形が読み込みの規則で自動の名前・既定の表示・ロックなしになる。
 * 第3引数が図形データの配列を返した要素は複合パスのフォルダとして、第5引数がオブジェクトを返した要素は不透明度を持つフォルダとして、第6引数がオブジェクトを返した要素は切り抜きのフォルダとして読む。
 * フォルダの語彙を知るのは`DocumentSerializer`だけ）。
 */
export class DocumentSerializer {
    /**
     * アイテムの並びを作業データ（現行版）へ変換する。図形はtoJSON()（図形データ）に名前・表示・ロックを足した要素、
     * フォルダは`type: 'group'`の要素へ再帰して変換する。入力は検証しない。引数を書き換えない。
     * 名前・表示・ロック・フォルダを保つには、`model.getItems()`または`deserialize`の`items`を渡すこと。
     * 素の図形インスタンスを渡した場合は名前の無い図形のアイテムとして扱い、自動の名前が付く（フォルダは失われる）。
     * `toJSON`を持たない要素が混ざると例外になる（検証しないため）。アイテムまたは図形インスタンスの配列のみを渡すこと。
     * @param {Array<Object>} values - アイテム（入れ子）または素の図形インスタンスの配列（描画順）
     * @returns {DocumentData} 新しい作業データオブジェクト（図形インスタンスを共有しない）
     */
    static serialize(values) {
        return {
            format: DOCUMENT_FORMAT,
            version: CURRENT_DOCUMENT_VERSION,
            shapes: resolveItems(values).map((item) => DocumentSerializer.#itemToElement(item)),
        };
    }

    /**
     * アイテムの並びを作業データ（現行版）のJSON文字列へ変換する（字下げ2）。引数の扱いは`serialize`と同じ。
     * @param {Array<Object>} values - アイテム（入れ子）または素の図形インスタンスの配列（描画順）
     * @returns {string} 作業データのJSON文字列
     */
    static serializeToString(values) {
        return JSON.stringify(DocumentSerializer.serialize(values), null, 2);
    }

    /**
     * 作業データ（オブジェクト）からアイテムの入れ子と図形インスタンスを復元する。例外をthrowしない。
     *
     * 全体の読み込み失敗（ok=false。図形は1つも返さない）となる条件:
     *   - 最上位がプレーンオブジェクト（null・配列以外のobject）でない
     *   - formatが'oz-vector-editor'でない
     *   - versionが整数でない／1未満／現行版より大きい
     *   - 必要なマイグレーション関数が未定義、例外をthrowした、またはプレーンオブジェクトを返さなかった
     *   - マイグレーション後のshapesが配列でない
     *   - 入れ子が実行環境の再帰の限界を超えた（RangeErrorなど。深さの制限は設けない）
     *   - 要素の読み取り・resolveItems・listShapesが図形単位の捕捉の外で例外を投げた（種類によらず全体失敗にし、例外は外へ出さない）
     *
     * 図形単位では、ShapeFactory.fromJSONが投げたError（未知の図形種別・不正な図形データ）をここで捕捉し、
     * その要素をスキップとして記録して残りを続行する（図形単位の例外捕捉の唯一の箇所）。
     * `children`が配列でないフォルダも1件のスキップ（type: 'group'。中身は読まない）。
     * この捕捉は図形クラスの実装不具合による例外も吸収する（RangeError以外）。スキップの理由に検証メッセージ以外が出たときは、
     * データ不正ではなく実装不具合を疑う。
     * スキップ1件ごと、および全体の読み込み失敗時にconsole.warnを出す。
     * 読めた要素にはresolveItemsを1回通し（ファイルの中だけで自動の名前の番号を決める）、`items`とする。
     * 名前の無いファイルをインポートすると、ファイルの中の名前のまま入るため、キャンバスにある番号と重なる名前が付くことがある。
     * フォルダのidは検証せずそのまま持つ（VectorModel.replaceAllShapesが正規化する）。
     * 引数のオブジェクトは書き換えない。
     * @param {*} documentData - 作業データ（JSON.parse済みのオブジェクト）
     * @returns {DeserializeResult} 結果オブジェクト
     */
    static deserialize(documentData) {
        if (!DocumentSerializer.#isPlainObject(documentData)) {
            return DocumentSerializer.#failure('作業データがオブジェクトではありません');
        }
        if (documentData.format !== DOCUMENT_FORMAT) {
            return DocumentSerializer.#failure(`作業データ形式が一致しません: ${String(documentData.format)}`);
        }
        const version = documentData.version;
        if (!Number.isInteger(version) || version < 1 || version > CURRENT_DOCUMENT_VERSION) {
            return DocumentSerializer.#failure(
                `対応していない版番号です: ${String(version)}（対応範囲: 1〜${CURRENT_DOCUMENT_VERSION}）`
            );
        }

        let migrated = documentData;
        for (let v = version; v < CURRENT_DOCUMENT_VERSION; v++) {
            const migrate = Object.prototype.hasOwnProperty.call(MIGRATIONS, v) ? MIGRATIONS[v] : undefined;
            if (typeof migrate !== 'function') {
                return DocumentSerializer.#failure(`版${v}から版${v + 1}へのマイグレーションが定義されていません`);
            }
            try {
                migrated = migrate(migrated);
            } catch (error) {
                return DocumentSerializer.#failure(
                    `版${v}から版${v + 1}へのマイグレーションに失敗しました: ${DocumentSerializer.#messageOf(error)}`
                );
            }
            if (!DocumentSerializer.#isPlainObject(migrated)) {
                return DocumentSerializer.#failure(`版${v}から版${v + 1}へのマイグレーション結果がオブジェクトではありません`);
            }
        }

        if (!Array.isArray(migrated.shapes)) {
            return DocumentSerializer.#failure('shapesが配列ではありません');
        }

        return DocumentSerializer.#buildResult((skipped) => DocumentSerializer.#readElements(migrated.shapes, [], skipped));
    }

    /**
     * 「図形データへ変換できる要素の並び」から図形を作り、結果オブジェクトを返す。例外をthrowしない。引数を書き換えない。
     * `elements`の要素ごとに`toShapeData(element)`で図形データを得て`ShapeFactory.fromJSON`で図形にし、
     * 名前・表示・ロックのキーを持たない図形のアイテムとして集める（名前は読み込みの規則が自動で付け、表示・ロックは既定になる）。
     * 第3引数`toCompoundShapeData`が図形データの配列を返した要素は、複合パスのフォルダ（`type: 'group'`・`compound: true`・id・名前・表示・ロックなしの要素。ここで組み立てる）として読む
     * （中の不正な図形データは`path`が`[index, j]`の1件ずつの読み飛ばし）。
     * フォルダの語彙（`type: 'group'`・`compound`）を知るのは`DocumentSerializer`だけで、変換関数側は図形データの配列を返すだけにする。
     * 組み立てた複合パスのフォルダは、`children`が図形データの配列なので平らに1つの中へ並ぶ（内側のフォルダは戻らず、要素にあった隠す指定も戻らない）。
     * 組み立てた図形の`id`は`undefined`のままで、`VectorModel`が付ける（読み込みの時点では無い）。
     * `toShapeData`が投げたError・`ShapeFactory.fromJSON`が投げたErrorは図形単位で捕捉し、その要素だけをスキップとして記録して続行する
     * （`index`は`elements`内の位置、`path`は`[index]`。RangeErrorは全体失敗）。スキップ1件ごと・全体失敗時にconsole.warnを出す。
     * `toCompoundShapeData`がErrorを投げた・配列でも`null`でもない値を返したときも、元の要素の`[index]`の1件の読み飛ばし。
     * 第5引数`toGroupLayer`が`{ opacity, elements }`を返した要素は、不透明度を持つフォルダ（`kind: 'group'`・`opacity`・id・名前・表示・ロックなし。ここで組み立てる）として読み、
     * 中の`elements`を同じ変換関数で再帰に読む（入れ子の`group`・中の`compoundPath`は中のフォルダとして戻る）。中の要素が全部読み飛ばされても空のフォルダとして残す。
     * `toGroupLayer`がErrorを投げた・オブジェクトでも`null`でもない値（`elements`が配列でない値を含む）を返したときは、その要素の1件の読み飛ばし。
     * 第6引数`toClipGroup`が`{ base, elements }`を返した要素は、`[base, ...elements]`を中身とする切り抜きのフォルダ（`kind: 'group'`・`clip: true`・id・名前・表示・ロックなし。ここで組み立てる）として、同じ変換関数で再帰に読む。
     * 一番下（`base`）が中に`compoundPath`1つだけを持つ`group`なら、不透明度のある複合パスのフォルダ1つとして読む（2段のフォルダにすると一番下がふつうのフォルダになり形を貸せなくなるため）。
     * 一番下が読み飛ばされたときは`clip`を付けず、ふつうのフォルダとして`elements`を読む（上のアイテムが一番下に繰り上がって形を貸すのを避けるため）。
     * 外の`group`（不透明度のある切り抜きのフォルダ）は、不透明度のフォルダの中に切り抜きのフォルダが入った2段で戻る（見た目は同じ）。
     * `toClipGroup`がErrorを投げた・オブジェクトでも`null`でもない値（`elements`が配列でない値を含む）を返したときは、その要素の1件の読み飛ばし。
     * 読み飛ばしの`path`は入れ子の位置の並び（`[index, j, …]`。`index`は最上位の位置。切り抜きのフォルダの中は`[base, ...elements]`を1つの並びとみなした位置＝`base`が`[…, 0]`、`elements[j]`が`[…, j + 1]`）。
     * `elements`が配列でない等、図形単位の捕捉の外で例外が出た場合は全体の読み込み失敗（ok=false）にする。
     * @param {*} elements - 図形データへ変換できる要素の並び（配列でなければ全体失敗）
     * @param {function(*): Object} toShapeData - 要素1つを図形データ（`ShapeFactory.fromJSON`が受ける形）へ変換する関数。変換できなければErrorを投げる
     * @param {?function(*): ?Array<Object>} [toCompoundShapeData=null] - 要素1つを、複合パスのフォルダにまとめる図形データの配列へ変換する関数。対象外なら`null`を返し、変換できなければErrorを投げる。省くと使わない
     * @param {?function(*): number} [toOpacity=null] - 図形1つの要素から作るアイテムの不透明度（0〜100の整数）を返す関数。省くと100%（キーなし）。複合パスのフォルダにまとめた要素には使わない。投げたErrorは`toShapeData`と同じ図形単位の読み飛ばし。受理しない値は`resolveItems`が100%に補う
     * @param {?function(*): ?{opacity: number, elements: Array}} [toGroupLayer=null] - 要素1つを、不透明度を持つフォルダ（不透明度と中の要素の並び）へ変換する関数。対象外なら`null`を返し、変換できなければErrorを投げる。省くと使わない
     * @param {?function(*): ?{base: Object, elements: Array}} [toClipGroup=null] - 要素1つを、切り抜きのフォルダ（一番下の要素と、切り抜かれる要素の並び）へ変換する関数。対象外なら`null`を返し、変換できなければErrorを投げる。省くと使わない
     * @returns {DeserializeResult} 結果オブジェクト
     */
    static deserializeShapeElements(elements, toShapeData, toCompoundShapeData = null, toOpacity = null, toGroupLayer = null, toClipGroup = null) {
        const converters = { toShapeData, toCompoundShapeData, toOpacity, toGroupLayer, toClipGroup };
        return DocumentSerializer.#buildResult((skipped) => DocumentSerializer.#readShapeElements(elements, [], converters, skipped));
    }

    /**
     * `deserializeShapeElements`の要素の並びの読み取り（フォルダの中身は再帰）。要素ごとに`#readShapeElement`で、フォルダ（第5引数）・切り抜きのフォルダ（第6引数）・複合パスのフォルダ（第3引数）・図形（第2・4引数）の順に試す。
     * 読めない要素は`parentPath`に位置を足した`path`で読み飛ばして記録する（RangeErrorは再送出）。
     * @param {Array<*>} elements - 要素の並び
     * @param {Array<number>} parentPath - この並びの最上位からの位置の並び（最上位なら空）
     * @param {{toShapeData: function(*): Object, toCompoundShapeData: ?function(*): ?Array<Object>, toOpacity: ?function(*): number, toGroupLayer: ?function(*): ?{opacity: number, elements: Array}, toClipGroup: ?function(*): ?{base: Object, elements: Array}}} converters - `deserializeShapeElements`の変換関数
     * @param {Array<SkippedShape>} skipped - 読み飛ばしの記録の追加先
     * @returns {Array<Object>} 読めたアイテムの並び
     */
    static #readShapeElements(elements, parentPath, converters, skipped) {
        const items = [];
        elements.forEach((element, index) => {
            const item = DocumentSerializer.#readShapeElement(element, [...parentPath, index], converters, skipped);
            if (item !== null) {
                items.push(item);
            }
        });
        return items;
    }

    /**
     * `deserializeShapeElements`の要素1つの読み取り。フォルダ（第5引数）・切り抜きのフォルダ（第6引数）・複合パスのフォルダ（第3引数）・図形（第2・4引数）の順に試す。
     * 切り抜きのフォルダは`[base, ...elements]`を中身とするフォルダ（`clip: true`）に組み立てる（読み飛ばしの`path`は`[base, ...elements]`を1つの並びとみなした位置）。
     * 一番下（`base`）は、中に`compoundPath`1つだけを持つ`group`なら、不透明度のある複合パスのフォルダ1つ（`compound: true`・`opacity`）として読む
     * （2段のフォルダにすると一番下がふつうのフォルダになり、形を貸せなくなるため。書き出しでこの形の`base`になるのは不透明度のある複合パスのフォルダだけ）。
     * 一番下が読み飛ばされたとき（アイテムにならなかったとき）は`clip`を付けない（上のアイテムが一番下に繰り上がって形を貸すのを避け、ふつうのフォルダとして読む）。
     * 外の`group`（不透明度のある切り抜きのフォルダ）は、今の`group`の読み方どおり不透明度のフォルダの中に切り抜きのフォルダが入った2段で戻る（見た目は同じ）。
     * @param {*} element - 要素
     * @param {Array<number>} path - この要素の最上位からの位置の並び
     * @param {{toShapeData: function(*): Object, toCompoundShapeData: ?function(*): ?Array<Object>, toOpacity: ?function(*): number, toGroupLayer: ?function(*): ?{opacity: number, elements: Array}, toClipGroup: ?function(*): ?{base: Object, elements: Array}}} converters - `deserializeShapeElements`の変換関数
     * @param {Array<SkippedShape>} skipped - 読み飛ばしの記録の追加先
     * @returns {Object|null} 読めたアイテム、読み飛ばしたなら`null`
     */
    static #readShapeElement(element, path, converters, skipped) {
        const { toShapeData, toCompoundShapeData, toOpacity, toGroupLayer, toClipGroup } = converters;
        let groupLayer = null;
        if (typeof toGroupLayer === 'function') {
            try {
                groupLayer = toGroupLayer(element);
                if (groupLayer !== null && (!DocumentSerializer.#isPlainObject(groupLayer) || !Array.isArray(groupLayer.elements))) {
                    throw new Error('フォルダの読み取りの結果が不正です');
                }
            } catch (error) {
                if (error instanceof RangeError) throw error;
                DocumentSerializer.#recordSkip(skipped, path, element, DocumentSerializer.#messageOf(error));
                return null;
            }
        }
        if (groupLayer !== null) {
            return {
                kind: ITEM_KIND.GROUP,
                opacity: groupLayer.opacity,
                children: DocumentSerializer.#readShapeElements(groupLayer.elements, path, converters, skipped),
            };
        }
        let clipGroup = null;
        if (typeof toClipGroup === 'function') {
            try {
                clipGroup = toClipGroup(element);
                if (clipGroup !== null && (!DocumentSerializer.#isPlainObject(clipGroup) || !Array.isArray(clipGroup.elements))) {
                    throw new Error('切り抜きのフォルダの読み取りの結果が不正です');
                }
            } catch (error) {
                if (error instanceof RangeError) throw error;
                DocumentSerializer.#recordSkip(skipped, path, element, DocumentSerializer.#messageOf(error));
                return null;
            }
        }
        if (clipGroup !== null) {
            const baseItem = DocumentSerializer.#readClipBase(clipGroup.base, [...path, 0], converters, skipped);
            const children = baseItem === null ? [] : [baseItem];
            clipGroup.elements.forEach((upper, j) => {
                const item = DocumentSerializer.#readShapeElement(upper, [...path, j + 1], converters, skipped);
                if (item !== null) {
                    children.push(item);
                }
            });
            return {
                kind: ITEM_KIND.GROUP,
                ...(baseItem !== null ? { clip: true } : {}),
                children,
            };
        }
        let compoundData = null;
        if (typeof toCompoundShapeData === 'function') {
            try {
                compoundData = toCompoundShapeData(element);
                if (compoundData !== null && !Array.isArray(compoundData)) {
                    throw new Error('複合パスの図形データが配列ではありません');
                }
            } catch (error) {
                if (error instanceof RangeError) throw error;
                DocumentSerializer.#recordSkip(skipped, path, element, DocumentSerializer.#messageOf(error));
                return null;
            }
        }
        if (compoundData !== null) {
            const folder = { type: GROUP_TYPE, compound: true, children: compoundData };
            return DocumentSerializer.#readElement(folder, path, skipped);
        }
        try {
            const item = { kind: ITEM_KIND.SHAPE, shape: ShapeFactory.fromJSON(toShapeData(element)) };
            if (typeof toOpacity === 'function') {
                item.opacity = toOpacity(element);
            }
            return item;
        } catch (error) {
            if (error instanceof RangeError) throw error;
            DocumentSerializer.#recordSkip(skipped, path, element, DocumentSerializer.#messageOf(error));
            return null;
        }
    }

    /**
     * 切り抜きのフォルダの一番下（`base`）の描画要素を読み、アイテムを返す（`#readShapeElement`の特例。理由は`#readShapeElement`のJSDoc）。
     * `toGroupLayer(base)`が中に要素1つだけを持ち、その要素の`toCompoundShapeData`が配列を返すときは、不透明度のある複合パスのフォルダ1つとして読む。
     * そうでなければ（変換関数が無い・投げた・当てはまらない）ふつうの要素と同じ読み方（読み飛ばしの記録もそちら）。
     * @param {*} base - 一番下の描画要素
     * @param {Array<number>} path - 一番下の最上位からの位置の並び
     * @param {{toShapeData: function(*): Object, toCompoundShapeData: ?function(*): ?Array<Object>, toOpacity: ?function(*): number, toGroupLayer: ?function(*): ?{opacity: number, elements: Array}, toClipGroup: ?function(*): ?{base: Object, elements: Array}}} converters - `deserializeShapeElements`の変換関数
     * @param {Array<SkippedShape>} skipped - 読み飛ばしの記録の追加先
     * @returns {Object|null} 読めたアイテム、読み飛ばしたなら`null`
     */
    static #readClipBase(base, path, converters, skipped) {
        const { toCompoundShapeData, toGroupLayer } = converters;
        if (typeof toGroupLayer === 'function' && typeof toCompoundShapeData === 'function') {
            try {
                const groupLayer = toGroupLayer(base);
                if (DocumentSerializer.#isPlainObject(groupLayer) && Array.isArray(groupLayer.elements) && groupLayer.elements.length === 1) {
                    const compoundData = toCompoundShapeData(groupLayer.elements[0]);
                    if (Array.isArray(compoundData)) {
                        const folder = { type: GROUP_TYPE, compound: true, opacity: groupLayer.opacity, children: compoundData };
                        return DocumentSerializer.#readElement(folder, path, skipped);
                    }
                }
            } catch (error) {
                if (error instanceof RangeError) throw error;
            }
        }
        return DocumentSerializer.#readShapeElement(base, path, converters, skipped);
    }

    /**
     * 読めたアイテムの集め方を受け取り、名前の補い・図形の取り出しをして結果オブジェクトを作る（`deserialize`と`deserializeShapeElements`の共通の後段）。
     * 集める処理・`resolveItems`・`listShapes`が投げた例外は外へ出さず、全体の読み込み失敗にする（RangeErrorは「入れ子が深すぎて」の文言）。
     * @param {function(Array<SkippedShape>): Array<Object>} collect - 読み飛ばしの記録の追加先を受け取り、読めたアイテムの配列（名前・表示・ロックの補い前）を返す関数
     * @returns {DeserializeResult} 結果オブジェクト
     */
    static #buildResult(collect) {
        const skipped = [];
        let items;
        let shapes;
        try {
            items = resolveItems(collect(skipped));
            shapes = listShapes(items);
        } catch (error) {
            if (error instanceof RangeError) {
                return DocumentSerializer.#failure(`入れ子が深すぎて読み込めません: ${DocumentSerializer.#messageOf(error)}`);
            }
            return DocumentSerializer.#failure(`図形を読み込めません: ${DocumentSerializer.#messageOf(error)}`);
        }

        return { ok: true, items, shapes, skipped, error: null };
    }

    /**
     * 作業データのJSON文字列から図形インスタンスを復元する。例外をthrowしない。
     * JSON.parseに失敗した場合は全体の読み込み失敗の結果を返し、成功した場合はdeserializeへ委ねる。
     * @param {string} text - 作業データのJSON文字列
     * @returns {DeserializeResult} 結果オブジェクト
     */
    static deserializeFromString(text) {
        let documentData;
        try {
            documentData = JSON.parse(text);
        } catch (error) {
            return DocumentSerializer.#failure(`JSONとして解析できません: ${DocumentSerializer.#messageOf(error)}`);
        }
        return DocumentSerializer.deserialize(documentData);
    }

    /**
     * 全体の読み込み失敗の結果オブジェクトを生成し、console.warnで報告する。
     * @param {string} reason - 失敗の理由
     * @returns {DeserializeResult} ok=false・items/shapes/skippedが空配列の結果オブジェクト
     */
    static #failure(reason) {
        console.warn(`DocumentSerializer: 作業データを読み込めませんでした: ${reason}`);
        return { ok: false, items: [], shapes: [], skipped: [], error: reason };
    }

    /**
     * アイテムを作業データの要素へ変換する（フォルダは再帰）。
     * 図形クラスは`name`・`visible`・`locked`・フォルダを知らないので、要素の組み立て（と`#readElement`での読み取り）はここで行う。
     * `collapsed`は閉じているときだけ書き、開いているときはキー自体を書かない（`collapsed`を持たない作業データ・テストの形を変えないため）。
     * @param {Object} item - resolveItemsを通したアイテム
     * @returns {Object} 図形の要素（図形データ＋name・visible・locked。行の不透明度が0〜99のときだけ`locked`の直後にopacity）またはフォルダの要素（行の不透明度が0〜99のときだけ`locked`の直後にopacity、閉じているときだけcollapsed、複合パスのときだけcompound、切り抜きのときだけclipを持つ。`clip`は`compound`の後・`children`の前）
     */
    static #itemToElement(item) {
        if (item.kind === ITEM_KIND.GROUP) {
            const element = {
                type: GROUP_TYPE,
                id: item.id,
                name: item.name,
                visible: item.visible,
                locked: item.locked,
            };
            if (isItemOpacity(item.opacity) && item.opacity < OPACITY_FULL) {
                element.opacity = item.opacity;
            }
            if (item.collapsed === true) {
                element.collapsed = true;
            }
            if (item.compound === true) {
                element.compound = true;
            }
            if (item.clip === true) {
                element.clip = true;
            }
            element.children = item.children.map((child) => DocumentSerializer.#itemToElement(child));
            return element;
        }
        const element = { ...item.shape.toJSON(), name: item.name, visible: item.visible, locked: item.locked };
        if (isItemOpacity(item.opacity) && item.opacity < OPACITY_FULL) {
            element.opacity = item.opacity;
        }
        return element;
    }

    /**
     * 作業データの要素の配列を再帰で読み、アイテムの配列（名前・表示・ロック・フォルダのcollapsed・compound・clipは要素の値のまま。補い・整えは呼び出し側＝`resolveItems`）を返す。
     * 読めない要素は読み飛ばして`skipped`へ記録する。図形単位ではRangeErrorを再送出し、呼び出し側（deserialize）が全体の失敗にする。
     * @param {Array<*>} elements - 要素の配列
     * @param {Array<number>} parentPath - この配列の最上位からの位置の並び（最上位なら空）
     * @param {Array<SkippedShape>} skipped - 読み飛ばしの記録の追加先
     * @returns {Array<Object>} 読めたアイテムの配列
     */
    static #readElements(elements, parentPath, skipped) {
        const items = [];
        elements.forEach((element, position) => {
            const item = DocumentSerializer.#readElement(element, [...parentPath, position], skipped);
            if (item !== null) {
                items.push(item);
            }
        });
        return items;
    }

    /**
     * 作業データの要素1つを読み、アイテムを返す。読めない要素は読み飛ばして`skipped`へ記録し`null`を返す（RangeErrorは再送出）。
     * @param {*} element - 要素（図形データまたはフォルダの要素）
     * @param {Array<number>} path - この要素の最上位からの位置の並び
     * @param {Array<SkippedShape>} skipped - 読み飛ばしの記録の追加先
     * @returns {Object|null} 読めたアイテム、読み飛ばしたなら`null`
     */
    static #readElement(element, path, skipped) {
        if (DocumentSerializer.#isPlainObject(element) && element.type === GROUP_TYPE) {
            if (!Array.isArray(element.children)) {
                DocumentSerializer.#recordSkip(skipped, path, element, 'フォルダのchildrenが配列ではありません');
                return null;
            }
            return {
                kind: ITEM_KIND.GROUP,
                id: element.id,
                name: element.name,
                visible: element.visible,
                locked: element.locked,
                opacity: element.opacity,
                collapsed: element.collapsed,
                compound: element.compound,
                clip: element.clip,
                children: DocumentSerializer.#readElements(element.children, path, skipped),
            };
        }
        try {
            const plain = DocumentSerializer.#isPlainObject(element);
            return {
                kind: ITEM_KIND.SHAPE,
                shape: ShapeFactory.fromJSON(element),
                name: plain ? element.name : undefined,
                visible: plain ? element.visible : undefined,
                locked: plain ? element.locked : undefined,
                opacity: plain ? element.opacity : undefined,
            };
        } catch (error) {
            if (error instanceof RangeError) throw error;
            DocumentSerializer.#recordSkip(skipped, path, element, DocumentSerializer.#messageOf(error));
            return null;
        }
    }

    /**
     * 読み飛ばしを記録しconsole.warnを1回出す（読み飛ばしの記録の唯一の箇所）。
     * @param {Array<SkippedShape>} skipped - 記録の追加先
     * @param {Array<number>} path - 最上位からの位置の並び
     * @param {*} element - 読み飛ばした要素
     * @param {string} reason - 読み飛ばした理由
     * @returns {void}
     */
    static #recordSkip(skipped, path, element, reason) {
        const type = DocumentSerializer.#isPlainObject(element) && typeof element.type === 'string' ? element.type : null;
        skipped.push({ index: path[0], path, type, reason });
        console.warn(`DocumentSerializer: 図形 #${path.join('/')}（${type ?? '種別不明'}）を読み飛ばしました: ${reason}`);
    }

    /**
     * 値がプレーンオブジェクト（null・配列以外のobject）かを判定する。
     * @param {*} value - 判定対象
     * @returns {boolean} プレーンオブジェクトであればtrue
     */
    static #isPlainObject(value) {
        return typeof value === 'object' && value !== null && !Array.isArray(value);
    }

    /**
     * 捕捉した例外から理由の文字列を取り出す（Error以外がthrowされた場合も文字列化する）。
     * @param {*} error - 捕捉した例外
     * @returns {string} 理由の文字列
     */
    static #messageOf(error) {
        return error instanceof Error ? error.message : String(error);
    }
}
