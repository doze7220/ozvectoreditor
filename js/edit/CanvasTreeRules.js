/**
 * 責務：キャンバスの一覧の木（プロジェクト → 入れ子のフォルダ → キャンバス）の規則（構成の読み取り・実際の親とみなし・子孫・並び・一覧の行・プロジェクトの一覧・開くキャンバスの候補・落とし先・構成の変更）を、状態を持たない関数として提供する。
 * DOM・保存先・名前の比べ方を知らず、何も import しない。構成の状態の持ち主は `CanvasLibrary`。
 * キャラクターエディタの置く並び・削除の確認は、重なり順のため `describeContainer` の行を `CharacterCanvasRules` で読む（`listSubtree` は並びを持たない）。
 */

/**
 * 木の項目の種類。
 * @readonly
 * @enum {string}
 */
export const NODE_KIND = Object.freeze({
    PROJECT: 'project',
    FOLDER: 'folder',
    CANVAS: 'canvas'
});

/**
 * キャンバスの一覧の構成（保存の形の正本。`meta` ストアの `canvasTree` に書かれる）。
 * キャンバスの置き場所（親）はキャンバスの記録に持たず、ここの `canvasParents` にだけ持つ。
 * そのため自動保存（記録だけを書く）は置き場所に触れず、構成を変える操作と取り合わない。
 * 親が見つからないもの（`canvasParents` に無いキャンバス・親が無い、または入れ子が輪になったフォルダ）は、
 * 消さずに「一番目のプロジェクト（名前順の先頭）」の直下にあるとみなす（`resolveParentId` の1か所）。
 * @typedef {Object} CanvasTree
 * @property {Array<{id: string, name: string}>} projects - プロジェクト（識別子は `project-…`。採番は `CanvasLibrary`）
 * @property {Array<{id: string, name: string, parentId: string}>} folders - フォルダ（`parentId` はプロジェクトかフォルダの識別子）
 * @property {Object<string, string>} canvasParents - キャンバスの識別子 → 親（プロジェクトかフォルダ）の識別子
 */

/**
 * キャンバスの要約（行の組み立てに使う）。
 * @typedef {Object} CanvasTreeCanvas
 * @property {string} id - キャンバスの識別子
 * @property {string} name - キャンバス名
 */

/**
 * 一覧の1行。
 * @typedef {Object} CanvasTreeRow
 * @property {string} id - 項目の識別子
 * @property {'folder'|'canvas'} kind - `NODE_KIND` の値（一覧の行にプロジェクトは来ないので `FOLDER`・`CANVAS` だけ）
 * @property {string} name - 名前
 * @property {number} depth - 深さ（開いているプロジェクトの直下が0）
 * @property {string[]} ancestorIds - 上の入れ物の識別子（直接の親が先頭、プロジェクトが最後）
 * @property {boolean} collapsed - 入れ物が閉じているか（キャンバスは偽）
 * @property {boolean} isEmpty - 中に何も無いか（キャンバスは真）
 * @property {boolean} isOpen - 開いているキャンバスか
 * @property {boolean} draggable - ドラッグで移せるか（フォルダ・キャンバスとも真）
 * @property {boolean} deletable - 消せるか（フォルダ・キャンバスは常に真）
 * @property {boolean} unexported - 書き出していない変更の印があるか（`buildCanvasTreeRows` の `unexportedIds` にあるキャンバスだけ真。フォルダは偽）
 */

/**
 * プロジェクトの一覧の1項目（▾ の一覧・プロジェクトの行に使う）。
 * @typedef {Object} CanvasProjectItem
 * @property {string} id - プロジェクトの識別子
 * @property {string} name - プロジェクト名
 * @property {boolean} isOpen - 開いているプロジェクトか
 * @property {boolean} deletable - 消せるか（`canDeleteContainer`）
 */

/** 名前の並びの比べ方。数字は数として比べ、大文字と小文字は区別しない。1回だけ作って使う。 */
const NAME_COLLATOR = new Intl.Collator('ja', { numeric: true, sensitivity: 'accent' });

/**
 * 文字列かつ空でないか。
 * @param {*} value - 調べる値
 * @returns {boolean}
 */
function isNonEmptyString(value) {
    return typeof value === 'string' && value !== '';
}

/**
 * 構成を新しい値として複製する（引数を書き換えないための浅い複製。配列・オブジェクトは新しくし、項目は新しくする）。
 * @param {CanvasTree} tree - 構成
 * @returns {CanvasTree}
 */
function cloneTree(tree) {
    return {
        projects: tree.projects.map((project) => ({ ...project })),
        folders: tree.folders.map((folder) => ({ ...folder })),
        canvasParents: { ...tree.canvasParents }
    };
}

/**
 * 保存先から読んだ値を検証して `CanvasTree` にする。
 * オブジェクトでない・有効なプロジェクトが1つも無いなら `null`。
 * `id`・`name` が文字列でない項目・空の `id`・プロジェクトとフォルダを通して重複した `id`（先のものを残す）は除く。
 * `parentId` が文字列でないフォルダは除く。`canvasParents` は値が文字列の自分のキーだけ残す。
 * @param {*} raw - 保存先から読んだ値
 * @returns {CanvasTree|null}
 */
export function readCanvasTree(raw) {
    if (raw === null || typeof raw !== 'object') return null;
    const seenIds = new Set();
    const projects = [];
    const folders = [];
    const rawProjects = Array.isArray(raw.projects) ? raw.projects : [];
    for (const item of rawProjects) {
        if (item === null || typeof item !== 'object') continue;
        if (!isNonEmptyString(item.id) || typeof item.name !== 'string') continue;
        if (seenIds.has(item.id)) continue;
        seenIds.add(item.id);
        projects.push({ id: item.id, name: item.name });
    }
    if (projects.length === 0) return null;
    const rawFolders = Array.isArray(raw.folders) ? raw.folders : [];
    for (const item of rawFolders) {
        if (item === null || typeof item !== 'object') continue;
        if (!isNonEmptyString(item.id) || typeof item.name !== 'string') continue;
        if (typeof item.parentId !== 'string') continue;
        if (seenIds.has(item.id)) continue;
        seenIds.add(item.id);
        folders.push({ id: item.id, name: item.name, parentId: item.parentId });
    }
    const rawParents = raw.canvasParents;
    const canvasParents = {};
    if (rawParents !== null && typeof rawParents === 'object' && !Array.isArray(rawParents)) {
        for (const key of Object.keys(rawParents)) {
            if (typeof rawParents[key] !== 'string') continue;
            Object.defineProperty(canvasParents, key, {
                value: rawParents[key], enumerable: true, writable: true, configurable: true
            });
        }
    }
    return { projects, folders, canvasParents };
}

/**
 * 最初の構成（プロジェクト1つと、その直下に `canvasIds` をすべて入れたもの）を作る。
 * @param {string} projectId - プロジェクトの識別子
 * @param {string} projectName - プロジェクト名
 * @param {string[]} canvasIds - 直下に入れるキャンバスの識別子
 * @returns {CanvasTree}
 */
export function createInitialTree(projectId, projectName, canvasIds) {
    const canvasParents = {};
    for (const canvasId of canvasIds) {
        Object.defineProperty(canvasParents, canvasId, {
            value: projectId, enumerable: true, writable: true, configurable: true
        });
    }
    return { projects: [{ id: projectId, name: projectName }], folders: [], canvasParents };
}

/**
 * 名前の並び（人の感覚に合う順）で2項目を比べる。`Array.prototype.sort` の比べ関数に使える。
 * 数字は数として比べ（「無題 2」は「無題 10」より前）、大文字と小文字は区別しない。名前が同じなら識別子の順。
 * @param {{id: string, name: string}} a - 項目
 * @param {{id: string, name: string}} b - 項目
 * @returns {number}
 */
export function compareNodeNames(a, b) {
    const byName = NAME_COLLATOR.compare(a.name, b.name);
    if (byName !== 0) return byName;
    if (a.id < b.id) return -1;
    if (a.id > b.id) return 1;
    return 0;
}

/**
 * 一番目のプロジェクト（名前順、同じなら識別子順の先頭）の識別子。
 * @param {CanvasTree} tree - 構成
 * @returns {string|null} プロジェクトが無ければ `null`
 */
export function resolveFirstProjectId(tree) {
    if (tree.projects.length === 0) return null;
    return [...tree.projects].sort(compareNodeNames)[0].id;
}

/**
 * 識別子がプロジェクトかフォルダか（キャンバスはここでは見ない）。
 * @param {CanvasTree} tree - 構成
 * @param {string} id - 識別子
 * @returns {string|null} `NODE_KIND.PROJECT`・`NODE_KIND.FOLDER`・どちらでもなければ `null`
 */
export function getContainerKind(tree, id) {
    if (tree.projects.some((project) => project.id === id)) return NODE_KIND.PROJECT;
    if (tree.folders.some((folder) => folder.id === id)) return NODE_KIND.FOLDER;
    return null;
}

/**
 * プロジェクト・フォルダを消せるか（「最後のプロジェクトは消せない」の判定の1か所。一覧の🗑と削除の受理の両方がここを呼ぶ）。
 * プロジェクトは2つ以上あるときだけ真、フォルダは一覧にあれば真、それ以外（キャンバス・無い識別子）は偽。
 * @param {CanvasTree} tree - 構成
 * @param {string} id - プロジェクトかフォルダの識別子
 * @returns {boolean}
 */
export function canDeleteContainer(tree, id) {
    const kind = getContainerKind(tree, id);
    if (kind === NODE_KIND.PROJECT) return tree.projects.length >= 2;
    return kind === NODE_KIND.FOLDER;
}

/**
 * フォルダ・キャンバスの実際の親（みなしを含む）。
 * フォルダは「親が今あるプロジェクトかフォルダで、親をたどって自分へ戻らない」ならその親、そうでなければ一番目のプロジェクト。
 * キャンバスは `canvasParents` の値が今あるプロジェクトかフォルダならそれ、そうでなければ一番目のプロジェクト。
 * プロジェクトは `null`。たどる回数はフォルダの数で打ち切る（輪で止まらない）。
 * @param {CanvasTree} tree - 構成
 * @param {string} id - フォルダかキャンバスの識別子
 * @returns {string|null} 親の識別子。プロジェクト・一番目のプロジェクトが無いときは `null`
 */
export function resolveParentId(tree, id) {
    if (getContainerKind(tree, id) === NODE_KIND.PROJECT) return null;
    const fallback = resolveFirstProjectId(tree);
    const folder = tree.folders.find((item) => item.id === id);
    if (folder) {
        const parentId = folder.parentId;
        if (getContainerKind(tree, parentId) === null) return fallback;
        let current = parentId;
        for (let step = 0; step <= tree.folders.length; step += 1) {
            if (current === id) return fallback;
            const currentFolder = tree.folders.find((item) => item.id === current);
            if (!currentFolder) break;
            current = currentFolder.parentId;
        }
        return parentId;
    }
    const canvasParentId = Object.hasOwn(tree.canvasParents, id) ? tree.canvasParents[id] : null;
    if (canvasParentId !== null && getContainerKind(tree, canvasParentId) !== null) return canvasParentId;
    return fallback;
}

/**
 * 属するプロジェクトの識別子（プロジェクトは自分）。
 * @param {CanvasTree} tree - 構成
 * @param {string} id - プロジェクト・フォルダ・キャンバスの識別子
 * @returns {string|null} プロジェクトが1つも無ければ `null`
 */
export function resolveProjectId(tree, id) {
    let current = id;
    for (let step = 0; step <= tree.folders.length + 1; step += 1) {
        if (getContainerKind(tree, current) === NODE_KIND.PROJECT) return current;
        const parentId = resolveParentId(tree, current);
        if (parentId === null) return null;
        current = parentId;
    }
    return null;
}

/**
 * 入れ物とその上の連なり（`[自分, 親, …, プロジェクト]`）。作った物を見えるように開くときに使う。
 * @param {CanvasTree} tree - 構成
 * @param {string} containerId - プロジェクトかフォルダの識別子
 * @returns {string[]} 入れ物でなければ空
 */
export function listContainerChainIds(tree, containerId) {
    if (getContainerKind(tree, containerId) === null) return [];
    const chain = [containerId];
    let current = containerId;
    for (let step = 0; step <= tree.folders.length; step += 1) {
        const parentId = resolveParentId(tree, current);
        if (parentId === null) break;
        chain.push(parentId);
        current = parentId;
    }
    return chain;
}

/**
 * `id` が `containerId` 自身か、その中（実際の親をたどって）か。
 * @param {CanvasTree} tree - 構成
 * @param {string} id - 調べる項目（プロジェクト・フォルダ・キャンバス）の識別子
 * @param {string} containerId - 入れ物の識別子
 * @returns {boolean}
 */
export function isSameOrInside(tree, id, containerId) {
    let current = id;
    for (let step = 0; step <= tree.folders.length + 1; step += 1) {
        if (current === containerId) return true;
        const parentId = resolveParentId(tree, current);
        if (parentId === null) return false;
        current = parentId;
    }
    return false;
}

/**
 * 入れ物の中（子孫）のフォルダとキャンバスの識別子。自分は含めない。
 * 並びを持たない。キャラクターエディタの置く並び・削除の確認は、重なり順のため `describeContainer` の行を `CharacterCanvasRules` で読む。
 * @param {CanvasTree} tree - 構成
 * @param {string[]} canvasIds - 存在するキャンバスの識別子
 * @param {string} containerId - 入れ物（プロジェクトかフォルダ）の識別子
 * @returns {{folderIds: string[], canvasIds: string[]}}
 */
export function listSubtree(tree, canvasIds, containerId) {
    const folderIds = tree.folders
        .filter((folder) => folder.id !== containerId && isSameOrInside(tree, folder.id, containerId))
        .map((folder) => folder.id);
    const insideCanvasIds = canvasIds
        .filter((canvasId) => canvasId !== containerId && isSameOrInside(tree, canvasId, containerId));
    return { folderIds, canvasIds: insideCanvasIds };
}

/**
 * 一覧の行を組み立てる（開いているプロジェクトの中身だけ）。
 * `projectId` のプロジェクトの直下のフォルダ・キャンバスを一番上（深さ0）として並べる。プロジェクトの行は出さず、ほかのプロジェクトの中身も出さない。
 * `projectId` が構成のプロジェクトでなければ空。
 * 並び：各階層ではフォルダを上にまとめて名前順、その下にキャンバスを名前順（`compareNodeNames`）。
 * 閉じたフォルダの中の行は出さない。閉じた印を見るのはフォルダだけで、`projectId` 自身が `collapsedIds` にあっても無視して直下を出す
 * （前から残る印はありうるが、プロジェクトの行が無く開き直せないため）。親は `resolveParentId` のみなしを含む実際の親。
 * `canvases` に無いキャンバス（`canvasParents` だけに残った識別子）は行にしない。
 * @param {Object} params - 材料
 * @param {CanvasTree} params.tree - 構成
 * @param {CanvasTreeCanvas[]} params.canvases - 存在するキャンバス
 * @param {Iterable<string>} params.collapsedIds - 閉じているフォルダの識別子（プロジェクトの印は無視する）
 * @param {string|null} params.openCanvasId - 開いているキャンバスの識別子
 * @param {string|null} params.projectId - 開いているプロジェクトの識別子
 * @param {Iterable<string>} [params.unexportedIds] - 書き出していない変更の印のあるキャンバスの識別子（省略時は空。キャンバスの行の `unexported` になり、フォルダの行は常に偽）
 * @returns {CanvasTreeRow[]}
 */
export function buildCanvasTreeRows({ tree, canvases, collapsedIds, openCanvasId, projectId, unexportedIds = [] }) {
    const collapsed = new Set(collapsedIds);
    const unexported = new Set(unexportedIds);
    const childFolders = new Map();
    const childCanvases = new Map();
    const push = (map, parentId, item) => {
        if (!map.has(parentId)) map.set(parentId, []);
        map.get(parentId).push(item);
    };
    for (const folder of tree.folders) push(childFolders, resolveParentId(tree, folder.id), folder);
    for (const canvas of canvases) push(childCanvases, resolveParentId(tree, canvas.id), canvas);
    const rows = [];
    /** 入れ物の直下（フォルダ→キャンバス）の行を出す。入れ物自身の行は出さない。 */
    const emitChildren = (container, depth, ancestorIds) => {
        const folders = (childFolders.get(container.id) || []).slice().sort(compareNodeNames);
        const members = (childCanvases.get(container.id) || []).slice().sort(compareNodeNames);
        const childAncestors = [container.id, ...ancestorIds];
        for (const folder of folders) emitFolder(folder, depth, childAncestors);
        for (const canvas of members) {
            rows.push({
                id: canvas.id,
                kind: NODE_KIND.CANVAS,
                name: canvas.name,
                depth,
                ancestorIds: childAncestors,
                collapsed: false,
                isEmpty: true,
                isOpen: canvas.id === openCanvasId,
                draggable: true,
                deletable: true,
                unexported: unexported.has(canvas.id)
            });
        }
    };
    /** フォルダの行を出し、閉じていなければ中身を出す。 */
    const emitFolder = (folder, depth, ancestorIds) => {
        const isCollapsed = collapsed.has(folder.id);
        rows.push({
            id: folder.id,
            kind: NODE_KIND.FOLDER,
            name: folder.name,
            depth,
            ancestorIds,
            collapsed: isCollapsed,
            isEmpty: (childFolders.get(folder.id) || []).length === 0 && (childCanvases.get(folder.id) || []).length === 0,
            isOpen: false,
            draggable: true,
            deletable: true,
            unexported: false
        });
        if (!isCollapsed) emitChildren(folder, depth + 1, ancestorIds);
    };
    const project = tree.projects.find((candidate) => candidate.id === projectId);
    if (project === undefined) return [];
    emitChildren(project, 0, []);
    return rows;
}

/**
 * プロジェクトの一覧を作る（▾ の一覧・プロジェクトの行のプロジェクトの並びの1か所）。
 * `compareNodeNames` の順（名前順、同じなら識別子順）。引数は書き換えない。
 * @param {Object} params - 材料
 * @param {CanvasTree} params.tree - 構成
 * @param {string|null} params.openProjectId - 開いているプロジェクトの識別子
 * @returns {CanvasProjectItem[]}
 */
export function listProjects({ tree, openProjectId }) {
    return [...tree.projects].sort(compareNodeNames).map((project) => ({
        id: project.id,
        name: project.name,
        isOpen: project.id === openProjectId,
        deletable: canDeleteContainer(tree, project.id)
    }));
}

/**
 * 起動時・プロジェクトを切り替えたとき・削除の後に開くキャンバスの候補の並べ方の1か所（起動時は `projectId: null`）。
 * `canvasIds` は試す順（呼ぶ側が最終更新日時の新しい順に並べる。その並べ方は `CanvasLibrary.#sortedSummaries`）。
 * `projectId` が文字列なら、`resolveProjectId(tree, id) === projectId` のものだけを順のまま残す（`null` なら絞らない）。
 * `preferredId`（文字列でなければ無視）が残した中にあれば先頭へ出す。
 * 一覧（`canvasIds`）に無い `preferredId`（消したキャンバス）や別のプロジェクトのものは候補にならない。引数は書き換えない。
 * @param {Object} params - 材料
 * @param {CanvasTree} params.tree - 構成
 * @param {string[]} params.canvasIds - 試す順のキャンバスの識別子
 * @param {string|null} params.projectId - 絞るプロジェクトの識別子（`null` なら絞らない）
 * @param {string|null} params.preferredId - 先頭へ出すキャンバスの識別子
 * @returns {string[]}
 */
export function orderOpenCandidates({ tree, canvasIds, projectId, preferredId }) {
    const kept = typeof projectId === 'string'
        ? canvasIds.filter((id) => resolveProjectId(tree, id) === projectId)
        : [...canvasIds];
    if (typeof preferredId === 'string' && kept.includes(preferredId)) {
        return [preferredId, ...kept.filter((id) => id !== preferredId)];
    }
    return kept;
}

/**
 * ドラッグの落とし先（入れ物の識別子）を求める。
 * ポインターの下の行がプロジェクト・フォルダなら その中（直下）、キャンバスの行ならそのキャンバスの実際の親。
 * 動かす物がフォルダ・キャンバス（`canvasIds` にある）でない・`targetId` が `null`・一覧に無い・自分自身・自分の中・今の実際の親と同じ・
 * 落とし先の属するプロジェクトが動かす物の属するプロジェクトと違う（別のプロジェクトへは移せない）なら `null`。
 * @param {Object} params - 材料
 * @param {CanvasTree} params.tree - 構成
 * @param {string[]} params.canvasIds - 存在するキャンバスの識別子
 * @param {string} params.draggedId - 動かす物の識別子
 * @param {string|null} params.targetId - ポインターの下の行の識別子
 * @returns {string|null}
 */
export function resolveDropParent({ tree, canvasIds, draggedId, targetId }) {
    const draggedKind = getContainerKind(tree, draggedId);
    const isDraggedFolder = draggedKind === NODE_KIND.FOLDER;
    const isDraggedCanvas = draggedKind === null && canvasIds.includes(draggedId);
    if (!isDraggedFolder && !isDraggedCanvas) return null;
    if (targetId === null || targetId === undefined) return null;
    if (targetId === draggedId) return null;
    const targetKind = getContainerKind(tree, targetId);
    if (targetKind === null && !canvasIds.includes(targetId)) return null;
    if (isSameOrInside(tree, targetId, draggedId)) return null;
    const destination = targetKind !== null ? targetId : resolveParentId(tree, targetId);
    if (destination === null) return null;
    if (destination === resolveParentId(tree, draggedId)) return null;
    if (resolveProjectId(tree, destination) !== resolveProjectId(tree, draggedId)) return null;
    return destination;
}

/**
 * 一覧の行のドラッグを始めてよいか。
 * `isDragging` はほかのドラッグ（キャンバスの左ドラッグ・パン、図形の一覧の行のドラッグ、右のパネルの列の境目のドラッグ）の最中か。
 * @param {Object} params - 材料
 * @param {number} params.button - 押したボタン
 * @param {boolean} params.hasModifier - 修飾キーが押されているか
 * @param {boolean} params.isDragging - ほかのドラッグの最中か
 * @param {boolean} params.isLocked - 一覧の操作がロック中か
 * @param {boolean} params.draggable - 押した行がドラッグできる行か
 * @returns {boolean}
 */
export function canStartNodeDrag({ button, hasModifier, isDragging, isLocked, draggable }) {
    return button === 0 && !hasModifier && !isDragging && !isLocked && draggable === true;
}

/**
 * 置き場所がまだ書かれていないキャンバスの記録を書くときの構成の更新。
 * `readCanvasTree(raw)` が `null` なら `null`（書かない）、`canvasParents` に `canvasId` が既にあれば `null`（書かない）、
 * 無ければ `canvasParents[canvasId] = parentId` を足した新しい構成を返す。
 * 「無ければ足すだけ」にする理由：構成を変えるほかの操作（作る・移す・消す）はメモリの構成から作った構成全体を書くので、
 * このキャンバスの置き場所も一緒に書く。それが先に書かれていれば、その値（同じか、より新しい置き場所）を残し、古い置き場所で上書きしない。
 * 保存されている構成が読めないときは、構成を変える操作が1つも成功していないので、再読み込みで同じ移行がやり直され、同じ所に出る。
 * @param {*} raw - 保存先から読んだ構成の値（`null` もありうる）
 * @param {string} canvasId - キャンバスの識別子
 * @param {string} parentId - 呼んだ時点のメモリの構成での実際の親
 * @returns {CanvasTree|null} 書くべき構成。書かないなら `null`
 */
export function placeCanvasIfMissing(raw, canvasId, parentId) {
    const tree = readCanvasTree(raw);
    if (tree === null) return null;
    if (Object.hasOwn(tree.canvasParents, canvasId)) return null;
    return moveNode(tree, canvasId, parentId);
}

/**
 * プロジェクトを足した新しい構成を返す。
 * @param {CanvasTree} tree - 構成
 * @param {{id: string, name: string}} project - 足すプロジェクト
 * @returns {CanvasTree}
 */
export function addProject(tree, { id, name }) {
    const next = cloneTree(tree);
    next.projects.push({ id, name });
    return next;
}

/**
 * フォルダを足した新しい構成を返す。
 * @param {CanvasTree} tree - 構成
 * @param {{id: string, name: string, parentId: string}} folder - 足すフォルダ
 * @returns {CanvasTree}
 */
export function addFolder(tree, { id, name, parentId }) {
    const next = cloneTree(tree);
    next.folders.push({ id, name, parentId });
    return next;
}

/**
 * プロジェクト・フォルダの名前を変えた新しい構成を返す（該当が無ければ同じ内容の複製）。
 * @param {CanvasTree} tree - 構成
 * @param {string} id - プロジェクトかフォルダの識別子
 * @param {string} name - 新しい名前
 * @returns {CanvasTree}
 */
export function renameContainer(tree, id, name) {
    const next = cloneTree(tree);
    for (const item of [...next.projects, ...next.folders]) {
        if (item.id === id) item.name = name;
    }
    return next;
}

/**
 * 項目の親を変えた新しい構成を返す。フォルダなら `parentId`、それ以外はキャンバスとして `canvasParents[id]` を書く。
 * @param {CanvasTree} tree - 構成
 * @param {string} id - フォルダかキャンバスの識別子
 * @param {string} parentId - 新しい親（プロジェクトかフォルダ）の識別子
 * @returns {CanvasTree}
 */
export function moveNode(tree, id, parentId) {
    const next = cloneTree(tree);
    const folder = next.folders.find((item) => item.id === id);
    if (folder) {
        folder.parentId = parentId;
    } else {
        Object.defineProperty(next.canvasParents, id, {
            value: parentId, enumerable: true, writable: true, configurable: true
        });
    }
    return next;
}

/**
 * キャンバスを構成（`canvasParents`）から除いた新しい構成を返す。
 * @param {CanvasTree} tree - 構成
 * @param {string[]} canvasIds - 除くキャンバスの識別子
 * @returns {CanvasTree}
 */
export function removeCanvases(tree, canvasIds) {
    const next = cloneTree(tree);
    for (const canvasId of canvasIds) delete next.canvasParents[canvasId];
    return next;
}

/**
 * プロジェクトかフォルダを、中身（中のフォルダ・中のキャンバスの置き場所）ごと除いた新しい構成を返す。
 * 中の判定は、この関数に渡す前の構成の実際の親（みなしを含む）による。
 * @param {CanvasTree} tree - 構成
 * @param {string} containerId - 除くプロジェクトかフォルダの識別子
 * @param {string[]} canvasIds - 存在するキャンバスの識別子（中のものを求めるために使う）
 * @returns {CanvasTree}
 */
export function removeContainer(tree, containerId, canvasIds) {
    const inside = listSubtree(tree, canvasIds, containerId);
    const removedFolderIds = new Set(inside.folderIds);
    const next = cloneTree(tree);
    next.projects = next.projects.filter((project) => project.id !== containerId);
    next.folders = next.folders.filter((folder) => folder.id !== containerId && !removedFolderIds.has(folder.id));
    for (const canvasId of inside.canvasIds) delete next.canvasParents[canvasId];
    return next;
}
