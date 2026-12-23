/**
 * 責務: `.chip.json` の文字列から覚え書き（一番外側の `memo`）を取り出す規則を提供する。
 * 覚え書きのほかの値は見ない（音のデータの検査はしない）。
 */

/**
 * 覚え書きを取り出す。
 * @param {*} text - `.chip.json` の中身
 * @returns {string|null} JSON として読めない・一番外側が普通のオブジェクトでない・`memo` が文字列でなければ `null`
 */
export function extractSoundMemo(text) {
    if (typeof text !== 'string') return null;
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        return null;
    }
    if (data === null || typeof data !== 'object' || Array.isArray(data)) return null;
    return typeof data.memo === 'string' ? data.memo : null;
}
