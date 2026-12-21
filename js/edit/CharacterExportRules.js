/**
 * 責務：キャラクターの書き出しの規則（使うキャンバスの選び方・同じファイル名になる物の判定・パーツごとの書き出す値の組み立て・アンカーの書き出す値の組み立て・プロジェクトのzipに入れるキャラクターの振り分け）を、状態を持たない関数として提供する。
 * DOM・保存先・ファイル名の決まりを知らず、何も import しない（名前の比べ方・ファイル名は引数で受ける）。手順は `CharacterExporter`。
 */

/**
 * 書き出しの計画のためのキャンバスの一覧の要素（`CanvasLibrary.getState().canvases` の要素の、ここで読む項目）。
 * @typedef {Object} ExportCanvasInfo
 * @property {string} id - キャンバスの識別子
 * @property {string} name - キャンバスの今の名前
 */

/**
 * 書き出しの計画が読むパーツの項目（形の持ち主は `io/CharacterSerializer` の `CharacterPart`）。
 * @typedef {Object} ExportPartInfo
 * @property {string} canvasId - 元のキャンバスの識別子
 * @property {string} canvasName - 元のキャンバスの名前の控え
 * @property {string|null} name - パーツの名前（`null` は元のキャンバスの名前で出す）
 * @property {boolean} visible - 表示するか
 */

/**
 * 使うキャンバスの計画。
 * @typedef {Object} CharacterCanvasPlan
 * @property {string[]} canvasIds - 使うキャンバス（一覧にある物）の識別子。パーツの並びの順で重ならない
 * @property {string[]} blockedCanvasNames - 書き出すファイル名が同じになるキャンバスの名前（`canvasIds` の順。空なら書き出せる）
 */

/**
 * キャラクターが使うキャンバスと、書き出すファイル名が同じになって書き出せないキャンバスを決める。
 *
 * 対象のパーツは、表示するパーツ（`includeHidden` が真なら隠したパーツも）。元のキャンバスが `canvases` に無いパーツは対象のキャンバスに入れない
 * （絵が無いパーツとして `assembleCharacterModuleParts` が扱う）。`toNameKey(name)` が同じで識別子が違うキャンバスが2つ以上あるとき、
 * その全部の名前を `blockedCanvasNames` に返す（同じフォルダに同じ名前のファイルを置けないため。名前の比べ方の持ち主は呼ぶ側が渡す）。
 * 引数は書き換えない。
 * @param {Object} params - 材料
 * @param {ExportPartInfo[]} params.parts - キャラクターのパーツの並び
 * @param {ExportCanvasInfo[]} params.canvases - キャンバスの一覧
 * @param {boolean} params.includeHidden - 隠したパーツの元のキャンバスも使うか
 * @param {function(string): string} params.toNameKey - キャンバスの名前を、書き出すファイル名の比べ方の鍵にする関数
 * @returns {CharacterCanvasPlan}
 */
export function planCharacterCanvases({ parts, canvases, includeHidden, toNameKey }) {
    const nameById = new Map();
    for (const canvas of canvases) {
        nameById.set(canvas.id, canvas.name);
    }
    const canvasIds = [];
    const seen = new Set();
    for (const part of parts) {
        if (!includeHidden && part.visible !== true) {
            continue;
        }
        if (!nameById.has(part.canvasId) || seen.has(part.canvasId)) {
            continue;
        }
        seen.add(part.canvasId);
        canvasIds.push(part.canvasId);
    }
    const countByKey = new Map();
    for (const id of canvasIds) {
        const key = toNameKey(nameById.get(id));
        countByKey.set(key, (countByKey.get(key) || 0) + 1);
    }
    const blockedCanvasNames = [];
    for (const id of canvasIds) {
        const name = nameById.get(id);
        if (countByKey.get(toNameKey(name)) >= 2) {
            blockedCanvasNames.push(name);
        }
    }
    return { canvasIds, blockedCanvasNames };
}

/**
 * パーツごとの組み立て結果。
 * @typedef {Object} AssembledCharacterParts
 * @property {Array<{part: Object, canvasName: string, spriteFileName: string|null, spriteBounds: (Object|null)}>} moduleParts - `io/CharacterModuleExporter` の `CharacterModulePart` の並び（全パーツ。並びのまま）
 * @property {string[]} missingPartNames - 表示するのに絵を読めなかったパーツの名前（並び順。名前が `null` なら元のキャンバスの名前）
 */

/**
 * 全パーツを、キャラクターファイルに書く形（`CharacterModulePart`）にする。
 *
 * 表示するパーツで、元のキャンバスの絵が `sprites` にあれば、`spriteFileName` はキャンバスの一覧の今の名前を `toSpriteFileName` に当てた物、
 * `spriteBounds` はその絵の `bounds`（無ければ `null`）。ほか（隠した・元のキャンバスが無い・読めなかった）は両方 `null`。
 * `canvasName` は、元のキャンバスが一覧にあれば一覧の今の名前、無ければパーツの控え。
 * `missingPartNames` は、表示するパーツで絵が `sprites` に無い物の名前（`name` が `null` なら `canvasName`）。
 * 引数は書き換えない（`moduleParts` の `part` はパーツの参照）。
 * @param {Object} params - 材料
 * @param {Array<Object>} params.parts - キャラクターのパーツの並び（`io/CharacterSerializer` の `CharacterPart`）
 * @param {ExportCanvasInfo[]} params.canvases - キャンバスの一覧
 * @param {Map<string, {bounds: (Object|null)}>} params.sprites - 読めたキャンバスの識別子 → スプライト（`bounds` を持つ）
 * @param {function(string): string} params.toSpriteFileName - キャンバスの名前からスプライトのJSのファイル名を求める関数
 * @returns {AssembledCharacterParts}
 */
export function assembleCharacterModuleParts({ parts, canvases, sprites, toSpriteFileName }) {
    const nameById = new Map();
    for (const canvas of canvases) {
        nameById.set(canvas.id, canvas.name);
    }
    const moduleParts = [];
    const missingPartNames = [];
    for (const part of parts) {
        const canvasName = nameById.has(part.canvasId) ? nameById.get(part.canvasId) : part.canvasName;
        const sprite = part.visible === true ? sprites.get(part.canvasId) : undefined;
        if (sprite !== undefined && nameById.has(part.canvasId)) {
            moduleParts.push({
                part,
                canvasName,
                spriteFileName: toSpriteFileName(canvasName),
                spriteBounds: sprite.bounds === undefined ? null : sprite.bounds
            });
            continue;
        }
        moduleParts.push({ part, canvasName, spriteFileName: null, spriteBounds: null });
        if (part.visible === true) {
            missingPartNames.push(part.name === null || part.name === undefined ? canvasName : part.name);
        }
    }
    return { moduleParts, missingPartNames };
}

/**
 * アンカー1件の書き出す値（形の持ち主は `io/CharacterModuleExporter` の `CharacterModuleCharacterAnchor`。ここでは型参照しない）。
 * @typedef {Object} AssembledModuleCharacterAnchor
 * @property {string} name - アンカーの名前
 * @property {{x: number, y: number, angle: number}} world - キャラ全体の位置・角度
 * @property {(number|null)} parentPartIndex - 親のパーツの `parts` の番号（原点の子は `null`）
 * @property {{x: number, y: number, angle: number}} local - 親からの相対の位置・角度（原点の子は `world` と同じ値）
 */

/**
 * キャラクターのアンカーを、キャラクターファイルに書く形（`CharacterModuleCharacterAnchor`）にする。並びのまま。
 *
 * キャラ全体の位置・角度は、引数で受けた `core/CharacterAnchorRules` の `findCharacterAnchorParentPart`（親が今のパーツに無いアンカーは原点の子として扱う判定）と
 * `toCharacterAnchorWorldPose`（キャラ全体の位置・角度の口）で求める。エディタの画面の印・オプションバーの全体の欄と同じ口
 * （`resolveCharacterAnchorPose` は `toCharacterAnchorWorldPose(findCharacterAnchorParentPart(parts, parentId), anchor)` そのもの）で、式を書き写さない。
 * `edit/ → core/` の import は表で許されないので、2つの関数は呼ぶ側が注入で渡す。
 * `parts` は記録の全パーツ（隠した・絵が無いパーツを含む）の並びで、`assembleCharacterModuleParts` の `moduleParts` と同じ順なので、
 * `parts.indexOf(親のパーツ)` が書き出すデータの `parts` の番号になる。隠したパーツ・絵が無いパーツに付けたアンカーも、パーツの値から求めて書く。
 * 親が無いアンカーは原点の子として書く（`parentPartIndex` は `null`、`local` は `world` と同じ値）。
 * 名前の検査はしない（書く所 `CharacterModuleExporter.toModuleText` の組み立てが持つ）。引数は書き換えない。
 * アンカーの形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（`CharacterPart`）。表の都合で型参照しない。
 * @param {Object} params - 材料
 * @param {Array<Object>} params.parts - キャラクターのパーツの全部の並び（読む項目はパーツの変換の値）
 * @param {Array<{name: string, parentId: (string|null), x: number, y: number, angle: number}>} params.characterAnchors - アンカーの並び
 * @param {function(Array<Object>, (string|null|undefined)): (Object|null)} params.findCharacterAnchorParentPart - `core/CharacterAnchorRules.findCharacterAnchorParentPart`
 * @param {function((Object|null), {x: number, y: number, angle: number}): {x: number, y: number, angle: number}} params.toCharacterAnchorWorldPose - `core/CharacterAnchorRules.toCharacterAnchorWorldPose`
 * @returns {AssembledModuleCharacterAnchor[]}
 */
export function assembleModuleCharacterAnchors({ parts, characterAnchors, findCharacterAnchorParentPart, toCharacterAnchorWorldPose }) {
    return characterAnchors.map((characterAnchor) => {
        const parent = findCharacterAnchorParentPart(parts, characterAnchor.parentId);
        const world = toCharacterAnchorWorldPose(parent, characterAnchor);
        if (parent === null) {
            return { name: characterAnchor.name, world, parentPartIndex: null, local: { x: world.x, y: world.y, angle: world.angle } };
        }
        return {
            name: characterAnchor.name,
            world,
            parentPartIndex: parts.indexOf(parent),
            local: { x: characterAnchor.x, y: characterAnchor.y, angle: characterAnchor.angle }
        };
    });
}

/**
 * プロジェクトのzipに入れるキャラクターと、同じ名前のキャンバスがあって入れないキャラクターの振り分け。
 * @typedef {Object} ProjectCharacterPlan
 * @property {Array<Object>} included - 入れる記録（`records` の並びのまま）
 * @property {Array<{characterName: string, canvasNames: string[]}>} blocked - 入れない記録の名前と、ファイル名が同じになるキャンバスの名前
 */

/**
 * プロジェクトのキャラクターの記録を、zip に入れる物と入れない物に分ける。
 * 記録ごとに表示するパーツだけで `planCharacterCanvases` を当て、`blockedCanvasNames` が空でない記録を `blocked` にする（ほかは `included`）。
 * 引数は書き換えない。
 * @param {Object} params - 材料
 * @param {Array<{id: string, name: string, document: {parts: Array<Object>}}>} params.records - プロジェクトのキャラクターの記録
 * @param {ExportCanvasInfo[]} params.canvases - キャンバスの一覧
 * @param {function(string): string} params.toNameKey - キャンバスの名前を、書き出すファイル名の比べ方の鍵にする関数
 * @returns {ProjectCharacterPlan}
 */
export function planProjectCharacters({ records, canvases, toNameKey }) {
    const included = [];
    const blocked = [];
    for (const record of records) {
        const parts = record.document && Array.isArray(record.document.parts) ? record.document.parts : [];
        const plan = planCharacterCanvases({ parts, canvases, includeHidden: false, toNameKey });
        if (plan.blockedCanvasNames.length > 0) {
            blocked.push({ characterName: record.name, canvasNames: plan.blockedCanvasNames });
        } else {
            included.push(record);
        }
    }
    return { included, blocked };
}
