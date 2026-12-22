/**
 * 責務: 右の2つの一覧（キャンバス・図形）のアイコンの絵（asset/sprite/list-*.js）の、読むファイル名の一覧・一辺・文書の根へ書く名前と値の形を決める（状態・DOMを持たない規則）。
 * wiring/ListIconWiringが使い、名前の一覧とCSS・資料の突き合わせをnode --testで確かめるためcore/に置く。
 */

/**
 * 一覧のアイコンの正方形の一辺（CSSピクセル）。ワールド座標の (0, 0)〜(16, 16) が<canvas>の全体に重なる。
 * 元は index.html の `--list-icon-size`。値を変えるときは両方を直す（test/common/core/ListIconRules.list.test.js が突き合わせる）。
 * @type {number}
 */
export const LIST_ICON_SIZE = 16;

/**
 * 読みにいく一覧のアイコンのスプライトJSのファイル名（拡張子なし）の一覧。
 * どこに出るかは index.html の CSS の塊「一覧のアイコンの絵」が持つ（ここには書き写さない）。
 * 足すときに直す所：この一覧・index.html の CSS の塊・asset/sprite/ICONS.md の表（test/common/core/ListIconRules.list.test.js が突き合わせる）。
 * @type {ReadonlyArray<string>}
 */
export const LIST_ICON_NAMES = Object.freeze([
    'list-caret-open',
    'list-caret-closed',
    'list-add-folder',
    'list-add-canvas',
    'list-compound-toggle',
    'list-clip-toggle',
    'list-export',
    'list-delete',
    'list-visible',
    'list-hidden',
    'list-unlocked',
    'list-locked',
    'list-folder',
    'list-folder-compound',
    'list-folder-clip',
]);

/**
 * 文書の根へ付ける、絵が描けたことを示す印のクラス名を返す。
 * @param {string} name ファイル名（例: 'list-export'）
 * @returns {string} `has-<name>`（例: 'has-list-export'）
 */
export function toListIconClassName(name) {
    return `has-${name}`;
}

/**
 * 文書の根へ書く、絵の値のカスタムプロパティ名を返す。
 * @param {string} name ファイル名（例: 'list-export'）
 * @returns {string} `--sprite-<name>`（例: '--sprite-list-export'）
 */
export function toListIconPropertyName(name) {
    return `--sprite-${name}`;
}

/**
 * データURLを、CSSの `url("…")` の値にする。
 * @param {string} dataUrl 絵のデータURL
 * @returns {string} `url("<dataUrl>")`
 */
export function toListIconImageValue(dataUrl) {
    return `url("${dataUrl}")`;
}
