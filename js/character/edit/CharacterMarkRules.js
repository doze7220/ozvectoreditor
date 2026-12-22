/**
 * 責務：キャラクターの書き出していない変更の印の決め方（書き出したときの名前と中身の控え＝指紋との比べ方）と、保存先から読んだ控えの検証と、消去の確認に並べる印のあるキャラクターの並べ方を、状態を持たない関数として提供する。
 * DOM・保存先を知らず、何も import しない。印と控えの状態の持ち主は `CharacterExportMarks`。
 */

/**
 * 印を決めるキャラクターの記録（`CharacterLibrary.listDocuments`・`listProjectDocuments` の要素と同じ形）。
 * @typedef {Object} MarkedCharacterRecord
 * @property {string} id - 識別子
 * @property {string} name - 名前
 * @property {Object} document - キャラクターの中身（`parts`・`anchors` だけを見る）
 */

/**
 * 消去の確認に並べる印のあるキャラクター1つ。
 * @typedef {Object} UnexportedCharacterItem
 * @property {string} projectName - プロジェクト名
 * @property {string} characterName - キャラクター名
 */

/**
 * 書き出したときの「名前と中身の `parts`・`anchors`」の控え（指紋）を求める。
 *
 * アンカー（`document.anchors`。配列でなければ空）が空のときは、指紋の文字列を `JSON.stringify([name, parts])` のまま変えない。
 * アンカーの無いキャラクターは、アンカーを指紋に入れる前と同じ文字列になり、アップデートだけで印が付かないようにするため。
 * 空でないときは `JSON.stringify([name, parts, characterAnchors])` で、アンカーを置く・動かす・回す・名前を変える・付け直す・複製する・消すのどれでも指紋が変わり印が付く。
 *
 * 指紋で比べる理由（履歴の識別で比べない理由）：キャラクターの中身は小さく、開いていないキャラクターの中身もキャンバスの名前の合わせ（`CharacterLibrary.reviseDocuments`）で替わる。
 * 中身で比べると、名前を変える・中身が変わる・キャンバスの名前を変える（使っているキャラクターの `canvasName` が替わる）・取り消して書き出した時点に戻る、のすべてが1つの比べ方で決まる。
 * キャンバスの絵を直しただけでは中身は替わらないので印は付かない。
 * @param {Object} params - 材料
 * @param {string} params.name - キャラクターの名前
 * @param {Object} params.document - キャラクターの中身。`parts`・`anchors` が配列でなければ空の並びとして扱う
 * @returns {string}
 */
export function toExportFingerprint({ name, document }) {
    const parts = document && Array.isArray(document.parts) ? document.parts : [];
    const characterAnchors = document && Array.isArray(document.anchors) ? document.anchors : [];
    if (characterAnchors.length === 0) return JSON.stringify([name, parts]);
    return JSON.stringify([name, parts, characterAnchors]);
}

/**
 * 保存先から読んだ控えを検証して、キャラクターの識別子 → 指紋の `Map` にする（引数は書き換えない）。
 * プレーンなオブジェクトでなければ空。値が文字列の項目だけを残す。
 * @param {*} raw - 保存先から読んだ値（無い・壊れているときもある）
 * @returns {Map<string, string>}
 */
export function readExportedFingerprints(raw) {
    const result = new Map();
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return result;
    for (const [id, fingerprint] of Object.entries(raw)) {
        if (typeof fingerprint === 'string') result.set(id, fingerprint);
    }
    return result;
}

/**
 * キャラクターに印を付けるかを決める。
 * | 控えの読み込み `loaded` | 控え | 結果 |
 * | --- | --- | --- |
 * | 済んでいない | | 付ける（読み込み前は付けた形で出す） |
 * | 済み | 無い（この作業の前に作った・新しく作った・名前を変えて控えと別になった） | 付ける |
 * | 済み | 今の名前と中身の指紋と違う | 付ける |
 * | 済み | 今の名前と中身の指紋と同じ | 付けない |
 * @param {Object} params - 材料
 * @param {MarkedCharacterRecord} params.record - 調べる記録
 * @param {Map<string, string>} params.fingerprints - 書き出したときの指紋（識別子 → 指紋）
 * @param {boolean} params.loaded - 控えを保存先から読み終えたか
 * @returns {boolean} 印を付けるなら真
 */
export function isCharacterUnexported({ record, fingerprints, loaded }) {
    if (!loaded) return true;
    const exported = fingerprints.get(record.id);
    if (exported === undefined) return true;
    return exported !== toExportFingerprint({ name: record.name, document: record.document });
}

/**
 * 自動の書き直し（絵が無いパーツのつなぎ直しなど、利用者の操作ではない中身の書き換え）の前後で、印の有無を変えない新しい控えを求める。
 * 指紋の比べ方（`toExportFingerprint`・`isCharacterUnexported`）は変えずに、控えのほうを付け直して印の有無を保つ。
 * | 今の控え `exported` | 新しい控え |
 * | --- | --- |
 * | 無い（印がある） | `undefined`（控えを置かない。印のまま） |
 * | 書き直す前の指紋 `before` と同じ（印が無かった） | `after`（書き直した後も印が無い） |
 * | `before` と違い、`after` と同じ（印があったが、書き直しで控えと同じになる） | `undefined`（控えを消して印を残す） |
 * | `before` とも `after` とも違う（印があった） | `exported` のまま（印のまま） |
 * @param {Object} params - 材料
 * @param {string|undefined} params.exported - 今の控え（無ければ `undefined`）
 * @param {string} params.before - 書き直す前の名前と中身の指紋
 * @param {string} params.after - 書き直した後の名前と中身の指紋
 * @returns {string|undefined} 新しい控え。`undefined` は控えを消す（置かない）
 */
export function carryExportedFingerprint({ exported, before, after }) {
    if (exported === undefined) return undefined;
    if (exported === before) return after;
    if (exported === after) return undefined;
    return exported;
}

/**
 * 消去の確認に並べる、印のあるキャラクターを求める（引数は書き換えない）。
 * 並びは、プロジェクトの順 → 各プロジェクトの中は `listProjectDocuments` が返した並びのまま
 * （並べ直さない。キャラクターの並びの持ち主は `CharacterListRules`。名前順はそれが決める）。
 * @param {Object} params - 材料
 * @param {Array<{id: string, name: string}>} params.projects - プロジェクトの一覧（表示の順）
 * @param {(projectId: string) => MarkedCharacterRecord[]} params.listProjectDocuments - プロジェクトに属するキャラクターの記録の照会
 * @param {(record: MarkedCharacterRecord) => boolean} params.isUnexported - 印を付けるかの判定
 * @returns {UnexportedCharacterItem[]}
 */
export function listUnexportedCharacters({ projects, listProjectDocuments, isUnexported }) {
    const items = [];
    for (const project of projects) {
        for (const record of listProjectDocuments(project.id)) {
            if (isUnexported(record)) items.push({ projectName: project.name, characterName: record.name });
        }
    }
    return items;
}
