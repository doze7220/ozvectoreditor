/**
 * 責務：CanvasTreeRules（キャンバスの一覧の木の規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    NODE_KIND,
    readCanvasTree,
    createInitialTree,
    compareNodeNames,
    resolveFirstProjectId,
    getContainerKind,
    canDeleteContainer,
    resolveParentId,
    resolveProjectId,
    listContainerChainIds,
    isSameOrInside,
    listSubtree,
    buildCanvasTreeRows,
    listProjects,
    orderOpenCandidates,
    resolveDropParent,
    canStartNodeDrag,
    placeCanvasIfMissing,
    addProject,
    addFolder,
    renameContainer,
    moveNode,
    removeCanvases,
    removeContainer
} from '../../../js/common/edit/CanvasTreeRules.js';

/** p1(A) / p2(B)。p1 の中に f1(zeta) > f2(inner)、p1 直下に f3(alpha)、p2 に f4。 */
function sampleTree() {
    return {
        projects: [{ id: 'p2', name: 'B' }, { id: 'p1', name: 'A' }],
        folders: [
            { id: 'f1', name: 'zeta', parentId: 'p1' },
            { id: 'f2', name: 'inner', parentId: 'f1' },
            { id: 'f3', name: 'alpha', parentId: 'p1' },
            { id: 'f4', name: 'other', parentId: 'p2' }
        ],
        canvasParents: { c1: 'p1', c2: 'f1', c3: 'f2', c4: 'p2' }
    };
}

describe('readCanvasTree', () => {
    it('正しい値はそのまま読める', () => {
        assert.deepEqual(readCanvasTree(sampleTree()), sampleTree());
    });
    it('オブジェクトでない・プロジェクトが0個なら null', () => {
        assert.equal(readCanvasTree(null), null);
        assert.equal(readCanvasTree('x'), null);
        assert.equal(readCanvasTree({}), null);
        assert.equal(readCanvasTree({ projects: [], folders: [], canvasParents: {} }), null);
        assert.equal(readCanvasTree({ projects: [{ id: '', name: 'a' }] }), null);
    });
    it('不正な項目を除く', () => {
        const tree = readCanvasTree({
            projects: [{ id: 'p1', name: 'A' }, { id: 5, name: 'x' }, { id: 'p3' }, null],
            folders: [
                { id: 'f1', name: 'a', parentId: 'p1' },
                { id: 'f2', name: 'b' },
                { id: '', name: 'c', parentId: 'p1' },
                { id: 'f3', name: 7, parentId: 'p1' }
            ],
            canvasParents: { c1: 'p1', c2: 3, c3: null }
        });
        assert.deepEqual(tree, {
            projects: [{ id: 'p1', name: 'A' }],
            folders: [{ id: 'f1', name: 'a', parentId: 'p1' }],
            canvasParents: { c1: 'p1' }
        });
    });
    it('プロジェクトとフォルダを通した重複idは先のものを残す', () => {
        const tree = readCanvasTree({
            projects: [{ id: 'p1', name: 'A' }, { id: 'p1', name: 'dup' }],
            folders: [{ id: 'p1', name: 'f', parentId: 'p1' }, { id: 'f1', name: 'x', parentId: 'p1' }],
            canvasParents: []
        });
        assert.deepEqual(tree.projects, [{ id: 'p1', name: 'A' }]);
        assert.deepEqual(tree.folders, [{ id: 'f1', name: 'x', parentId: 'p1' }]);
        assert.deepEqual(tree.canvasParents, {});
    });
});

describe('createInitialTree', () => {
    it('プロジェクト1つと全キャンバスを直下に入れる', () => {
        assert.deepEqual(createInitialTree('p1', 'プロジェクト 1', ['a', 'b']), {
            projects: [{ id: 'p1', name: 'プロジェクト 1' }],
            folders: [],
            canvasParents: { a: 'p1', b: 'p1' }
        });
    });
});

describe('compareNodeNames', () => {
    const items = (names) => names.map((name, index) => ({ id: `i${index}`, name }));
    it('数字は数として比べる', () => {
        const sorted = items(['無題 10', '無題 2', '無題 1']).sort(compareNodeNames).map((i) => i.name);
        assert.deepEqual(sorted, ['無題 1', '無題 2', '無題 10']);
    });
    it('大文字と小文字は区別しない（同じならid順）', () => {
        assert.equal(compareNodeNames({ id: 'a', name: 'Hero' }, { id: 'b', name: 'hero' }), -1);
        assert.equal(compareNodeNames({ id: 'b', name: 'Hero' }, { id: 'a', name: 'hero' }), 1);
        assert.equal(compareNodeNames({ id: 'a', name: 'x' }, { id: 'a', name: 'x' }), 0);
    });
});

describe('resolveFirstProjectId / getContainerKind', () => {
    it('名前順の先頭のプロジェクト', () => {
        assert.equal(resolveFirstProjectId(sampleTree()), 'p1');
    });
    it('名前が同じならid順', () => {
        const tree = { projects: [{ id: 'b', name: 'X' }, { id: 'a', name: 'x' }], folders: [], canvasParents: {} };
        assert.equal(resolveFirstProjectId(tree), 'a');
    });
    it('プロジェクトが無ければ null', () => {
        assert.equal(resolveFirstProjectId({ projects: [], folders: [], canvasParents: {} }), null);
    });
    it('入れ物の種類', () => {
        const tree = sampleTree();
        assert.equal(getContainerKind(tree, 'p1'), 'project');
        assert.equal(getContainerKind(tree, 'f1'), 'folder');
        assert.equal(getContainerKind(tree, 'c1'), null);
    });
});

describe('resolveParentId（みなしを含む）', () => {
    it('ふつうの親', () => {
        const tree = sampleTree();
        assert.equal(resolveParentId(tree, 'f2'), 'f1');
        assert.equal(resolveParentId(tree, 'c3'), 'f2');
        assert.equal(resolveParentId(tree, 'c4'), 'p2');
    });
    it('プロジェクトは null', () => {
        assert.equal(resolveParentId(sampleTree(), 'p1'), null);
    });
    it('canvasParents に無い・親が無いものは一番目のプロジェクト', () => {
        const tree = sampleTree();
        tree.canvasParents.c5 = 'gone';
        tree.folders.push({ id: 'f9', name: 'x', parentId: 'gone' });
        assert.equal(resolveParentId(tree, 'unknown'), 'p1');
        assert.equal(resolveParentId(tree, 'c5'), 'p1');
        assert.equal(resolveParentId(tree, 'f9'), 'p1');
    });
    it('輪になったフォルダは一番目のプロジェクト', () => {
        const tree = {
            projects: [{ id: 'p1', name: 'A' }],
            folders: [
                { id: 'a', name: 'a', parentId: 'b' },
                { id: 'b', name: 'b', parentId: 'a' },
                { id: 'c', name: 'c', parentId: 'c' },
                { id: 'd', name: 'd', parentId: 'a' }
            ],
            canvasParents: {}
        };
        assert.equal(resolveParentId(tree, 'a'), 'p1');
        assert.equal(resolveParentId(tree, 'b'), 'p1');
        assert.equal(resolveParentId(tree, 'c'), 'p1');
        assert.equal(resolveParentId(tree, 'd'), 'a');
        assert.equal(resolveProjectId(tree, 'd'), 'p1');
    });
});

describe('resolveProjectId / listContainerChainIds / isSameOrInside', () => {
    it('属するプロジェクト', () => {
        const tree = sampleTree();
        assert.equal(resolveProjectId(tree, 'c3'), 'p1');
        assert.equal(resolveProjectId(tree, 'c4'), 'p2');
        assert.equal(resolveProjectId(tree, 'p2'), 'p2');
    });
    it('上の連なり', () => {
        const tree = sampleTree();
        assert.deepEqual(listContainerChainIds(tree, 'f2'), ['f2', 'f1', 'p1']);
        assert.deepEqual(listContainerChainIds(tree, 'p1'), ['p1']);
        assert.deepEqual(listContainerChainIds(tree, 'c1'), []);
    });
    it('自身か中か', () => {
        const tree = sampleTree();
        assert.equal(isSameOrInside(tree, 'f1', 'f1'), true);
        assert.equal(isSameOrInside(tree, 'c3', 'f1'), true);
        assert.equal(isSameOrInside(tree, 'c3', 'p1'), true);
        assert.equal(isSameOrInside(tree, 'c3', 'p2'), false);
        assert.equal(isSameOrInside(tree, 'f1', 'f2'), false);
        assert.equal(isSameOrInside(tree, 'p1', 'f1'), false);
    });
});

describe('listSubtree', () => {
    it('中のフォルダとキャンバス（自分は含めない）', () => {
        const tree = sampleTree();
        const ids = ['c1', 'c2', 'c3', 'c4'];
        assert.deepEqual(listSubtree(tree, ids, 'f1'), { folderIds: ['f2'], canvasIds: ['c2', 'c3'] });
        assert.deepEqual(listSubtree(tree, ids, 'p1'), { folderIds: ['f1', 'f2', 'f3'], canvasIds: ['c1', 'c2', 'c3'] });
        assert.deepEqual(listSubtree(tree, ids, 'f3'), { folderIds: [], canvasIds: [] });
    });
    it('canvasIds に無いものは含めない', () => {
        assert.deepEqual(listSubtree(sampleTree(), ['c1'], 'p1').canvasIds, ['c1']);
    });
});

describe('buildCanvasTreeRows', () => {
    const canvases = [
        { id: 'c1', name: 'zz' }, { id: 'c2', name: '無題 10' }, { id: 'c3', name: '無題 2' }, { id: 'c4', name: 'b' }
    ];
    const build = (extra) => buildCanvasTreeRows({ tree: sampleTree(), canvases, collapsedIds: [], openCanvasId: null, projectId: 'p1', ...extra });
    it('開いているプロジェクトの直下を深さ0として、フォルダを上に、キャンバスを下に、名前順で並べる（プロジェクトの行・別のプロジェクトの中身は出ない）', () => {
        const rows = build({ openCanvasId: 'c3' });
        assert.deepEqual(rows.map((r) => `${r.depth}:${r.id}`), ['0:f3', '0:f1', '1:f2', '2:c3', '1:c2', '0:c1']);
        const rowsB = build({ projectId: 'p2' });
        assert.deepEqual(rowsB.map((r) => `${r.depth}:${r.id}`), ['0:f4', '0:c4']);
    });
    it('項目の値', () => {
        const rows = build({ openCanvasId: 'c3' });
        const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
        assert.equal(byId.p1, undefined);
        assert.equal(byId.f3.kind, NODE_KIND.FOLDER);
        assert.equal(byId.f3.isEmpty, true);
        assert.equal(byId.f1.isEmpty, false);
        assert.equal(byId.f1.draggable, true);
        assert.equal(byId.f1.deletable, true);
        assert.deepEqual(byId.f1.ancestorIds, ['p1']);
        assert.deepEqual(byId.f2.ancestorIds, ['f1', 'p1']);
        assert.equal(byId.c3.kind, NODE_KIND.CANVAS);
        assert.deepEqual(byId.c3.ancestorIds, ['f2', 'f1', 'p1']);
        assert.equal(byId.c3.isOpen, true);
        assert.equal(byId.c2.isOpen, false);
        assert.equal(byId.c3.collapsed, false);
        assert.equal(byId.c3.isEmpty, true);
        assert.equal(byId.c3.draggable, true);
        assert.equal(byId.c3.deletable, true);
    });
    it('unexportedIds にあるキャンバスの行だけ unexported が真（フォルダは偽・省略時はすべて偽）', () => {
        const rows = build({ unexportedIds: ['c1', 'c3', 'f1'] });
        const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
        assert.equal(byId.c1.unexported, true);
        assert.equal(byId.c3.unexported, true);
        assert.equal(byId.c2.unexported, false);
        assert.equal(byId.f1.unexported, false);
        assert.equal(byId.f3.unexported, false);
        assert.ok(build().every((r) => r.unexported === false));
        assert.ok(build({ unexportedIds: new Set(['c2']) }).some((r) => r.id === 'c2' && r.unexported === true));
    });
    it('閉じたフォルダの中は出さない', () => {
        const rows = build({ collapsedIds: ['f1'] });
        assert.deepEqual(rows.map((r) => r.id), ['f3', 'f1', 'c1']);
        assert.equal(rows.find((r) => r.id === 'f1').collapsed, true);
    });
    it('プロジェクト自身の閉じた印は無視して直下を出す（中のフォルダの閉じた印は効く）', () => {
        const rows = build({ collapsedIds: ['p1', 'f1'] });
        assert.deepEqual(rows.map((r) => r.id), ['f3', 'f1', 'c1']);
        const open = build({ collapsedIds: ['p2'], projectId: 'p2' });
        assert.deepEqual(open.map((r) => r.id), ['f4', 'c4']);
    });
    it('プロジェクトでない識別子・null は空', () => {
        assert.deepEqual(build({ projectId: 'f1' }), []);
        assert.deepEqual(build({ projectId: 'nothing' }), []);
        assert.deepEqual(build({ projectId: null }), []);
    });
    it('置き場所の無いキャンバスは一番目のプロジェクトのときだけ出る・記録の無い識別子は行にしない', () => {
        const tree = sampleTree();
        tree.canvasParents.ghost = 'p2';
        const free = [{ id: 'free', name: 'free' }];
        const first = buildCanvasTreeRows({ tree, canvases: free, collapsedIds: [], openCanvasId: null, projectId: 'p1' });
        assert.ok(first.some((r) => r.id === 'free' && r.depth === 0));
        assert.equal(first.some((r) => r.id === 'ghost'), false);
        const second = buildCanvasTreeRows({ tree, canvases: free, collapsedIds: [], openCanvasId: null, projectId: 'p2' });
        assert.equal(second.some((r) => r.id === 'free'), false);
    });
});

describe('listProjects', () => {
    it('名前順・isOpen・deletable', () => {
        const items = listProjects({ tree: sampleTree(), openProjectId: 'p2' });
        assert.deepEqual(items, [
            { id: 'p1', name: 'A', isOpen: false, deletable: true },
            { id: 'p2', name: 'B', isOpen: true, deletable: true }
        ]);
    });
    it('数字は数として・同名は id 順', () => {
        const tree = {
            projects: [{ id: 'z', name: 'P 10' }, { id: 'b', name: 'P 2' }, { id: 'a', name: 'P 2' }],
            folders: [], canvasParents: {}
        };
        assert.deepEqual(listProjects({ tree, openProjectId: null }).map((p) => p.id), ['a', 'b', 'z']);
    });
    it('プロジェクトが1つなら deletable は偽', () => {
        const tree = { projects: [{ id: 'p1', name: 'A' }], folders: [], canvasParents: {} };
        const items = listProjects({ tree, openProjectId: 'p1' });
        assert.equal(items[0].deletable, false);
        assert.equal(items[0].isOpen, true);
    });
    it('引数を書き換えない', () => {
        const tree = sampleTree();
        listProjects({ tree, openProjectId: 'p1' });
        assert.deepEqual(tree, sampleTree());
    });
});

describe('orderOpenCandidates', () => {
    const tree = sampleTree();
    const ids = ['c4', 'c1', 'c2', 'free', 'c3'];
    it('プロジェクトで絞り、順を保つ（置き場所の無いキャンバスは一番目のプロジェクト）', () => {
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: 'p1', preferredId: null }), ['c1', 'c2', 'free', 'c3']);
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: 'p2', preferredId: null }), ['c4']);
    });
    it('preferredId が残した中にあれば先頭へ', () => {
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: 'p1', preferredId: 'c3' }), ['c3', 'c1', 'c2', 'free']);
    });
    it('別のプロジェクト・一覧に無い・文字列でない preferredId は無視', () => {
        const expected = ['c1', 'c2', 'free', 'c3'];
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: 'p1', preferredId: 'c4' }), expected);
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: 'p1', preferredId: 'gone' }), expected);
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: 'p1', preferredId: 5 }), expected);
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: 'p1', preferredId: null }), expected);
    });
    it('該当が無ければ空', () => {
        const empty = { projects: [{ id: 'p1', name: 'A' }, { id: 'p9', name: 'Z' }], folders: [], canvasParents: {} };
        assert.deepEqual(orderOpenCandidates({ tree: empty, canvasIds: ['x'], projectId: 'p9', preferredId: null }), []);
    });
    it('projectId が null なら絞らず preferredId だけ先頭へ（起動時）', () => {
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: null, preferredId: 'c3' }), ['c3', 'c4', 'c1', 'c2', 'free']);
        assert.deepEqual(orderOpenCandidates({ tree, canvasIds: ids, projectId: null, preferredId: 'gone' }), ids);
    });
    it('引数を書き換えない', () => {
        const copy = [...ids];
        orderOpenCandidates({ tree, canvasIds: ids, projectId: null, preferredId: 'c3' });
        assert.deepEqual(ids, copy);
    });
});

describe('resolveDropParent', () => {
    const tree = sampleTree();
    const canvasIds = ['c1', 'c2', 'c3', 'c4'];
    const drop = (draggedId, targetId) => resolveDropParent({ tree, canvasIds, draggedId, targetId });
    it('入れ物の上なら その中', () => {
        assert.equal(drop('c1', 'f1'), 'f1');
        assert.equal(drop('c4', 'p2'), null);
        assert.equal(drop('c2', 'p1'), 'p1');
        assert.equal(drop('f2', 'f3'), 'f3');
    });
    it('キャンバスの上ならそのキャンバスの親', () => {
        assert.equal(drop('c1', 'c3'), 'f2');
        assert.equal(drop('c3', 'c1'), 'p1');
    });
    it('別のプロジェクトのフォルダ・キャンバスの行・プロジェクトの上は null', () => {
        assert.equal(drop('c1', 'p2'), null);
        assert.equal(drop('f3', 'f4'), null);
        assert.equal(drop('c1', 'c4'), null);
        assert.equal(drop('c4', 'f1'), null);
        assert.equal(drop('f1', 'p2'), null);
    });
    it('自分・自分の中・今の親と同じ・行なしは null', () => {
        assert.equal(drop('f1', 'f1'), null);
        assert.equal(drop('f1', 'f2'), null);
        assert.equal(drop('f1', 'c3'), null);
        assert.equal(drop('c1', 'p1'), null);
        assert.equal(drop('c1', 'c1'), null);
        assert.equal(drop('c1', 'c1x'), null);
        assert.equal(drop('c1', null), null);
        assert.equal(drop('c2', 'c2'), null);
    });
    it('今の親と同じ（キャンバスの上でその親）も null', () => {
        assert.equal(drop('c2', 'c3') , 'f2');
        assert.equal(drop('c3', 'c2'), 'f1');
        assert.equal(drop('c2', 'c2'), null);
        assert.equal(drop('f2', 'c2'), null);
    });
    it('プロジェクト・存在しない物を動かすのは null', () => {
        assert.equal(drop('p1', 'p2'), null);
        assert.equal(drop('nothing', 'p2'), null);
    });
});

describe('canStartNodeDrag', () => {
    const base = { button: 0, hasModifier: false, isDragging: false, isLocked: false, draggable: true };
    it('条件がそろえば真', () => {
        assert.equal(canStartNodeDrag(base), true);
    });
    it('1つでも欠ければ偽（ほかのドラッグ中を含む）', () => {
        assert.equal(canStartNodeDrag({ ...base, button: 1 }), false);
        assert.equal(canStartNodeDrag({ ...base, hasModifier: true }), false);
        assert.equal(canStartNodeDrag({ ...base, isDragging: true }), false);
        assert.equal(canStartNodeDrag({ ...base, isLocked: true }), false);
        assert.equal(canStartNodeDrag({ ...base, draggable: false }), false);
    });
});

describe('placeCanvasIfMissing', () => {
    it('読めない値・既にある場合は null', () => {
        assert.equal(placeCanvasIfMissing(null, 'c9', 'p1'), null);
        assert.equal(placeCanvasIfMissing({ projects: [] }, 'c9', 'p1'), null);
        assert.equal(placeCanvasIfMissing(sampleTree(), 'c1', 'p2'), null);
    });
    it('無ければ足した構成を返し、引数は書き換えない', () => {
        const raw = sampleTree();
        const result = placeCanvasIfMissing(raw, 'c9', 'p2');
        assert.equal(result.canvasParents.c9, 'p2');
        assert.equal(result.canvasParents.c1, 'p1');
        assert.deepEqual(raw, sampleTree());
    });
});

describe('構成の変更（引数を書き換えない）', () => {
    it('addProject / addFolder', () => {
        const tree = sampleTree();
        const withProject = addProject(tree, { id: 'p3', name: 'C' });
        assert.equal(withProject.projects.length, 3);
        const withFolder = addFolder(tree, { id: 'f5', name: 'n', parentId: 'p1' });
        assert.deepEqual(withFolder.folders[4], { id: 'f5', name: 'n', parentId: 'p1' });
        assert.deepEqual(tree, sampleTree());
    });
    it('renameContainer', () => {
        const tree = sampleTree();
        const renamed = renameContainer(renameContainer(tree, 'p1', 'AA'), 'f1', 'ff');
        assert.equal(renamed.projects.find((p) => p.id === 'p1').name, 'AA');
        assert.equal(renamed.folders.find((f) => f.id === 'f1').name, 'ff');
        assert.deepEqual(tree, sampleTree());
    });
    it('moveNode（フォルダ・キャンバス）', () => {
        const tree = sampleTree();
        const movedFolder = moveNode(tree, 'f2', 'p2');
        assert.equal(movedFolder.folders.find((f) => f.id === 'f2').parentId, 'p2');
        const movedCanvas = moveNode(tree, 'c1', 'f4');
        assert.equal(movedCanvas.canvasParents.c1, 'f4');
        assert.deepEqual(tree, sampleTree());
    });
    it('removeCanvases', () => {
        const tree = sampleTree();
        const next = removeCanvases(tree, ['c1', 'c2']);
        assert.deepEqual(next.canvasParents, { c3: 'f2', c4: 'p2' });
        assert.deepEqual(tree, sampleTree());
    });
    it('removeContainer は自分・中のフォルダ・中のキャンバスを除く', () => {
        const tree = sampleTree();
        const next = removeContainer(tree, 'f1', ['c1', 'c2', 'c3', 'c4']);
        assert.deepEqual(next.folders.map((f) => f.id), ['f3', 'f4']);
        assert.deepEqual(next.canvasParents, { c1: 'p1', c4: 'p2' });
        const noProject = removeContainer(tree, 'p1', ['c1', 'c2', 'c3', 'c4']);
        assert.deepEqual(noProject.projects.map((p) => p.id), ['p2']);
        assert.deepEqual(noProject.folders.map((f) => f.id), ['f4']);
        assert.deepEqual(noProject.canvasParents, { c4: 'p2' });
        assert.deepEqual(tree, sampleTree());
    });
});

describe('canDeleteContainer', () => {
    it('プロジェクトは2つ以上あるときだけ消せる', () => {
        const tree = sampleTree();
        assert.equal(canDeleteContainer(tree, 'p1'), true);
        const single = { ...tree, projects: [tree.projects[0]] };
        assert.equal(canDeleteContainer(single, 'p2'), false);
    });

    it('フォルダは一覧にあれば消せ、キャンバス・無い識別子は消せない', () => {
        const tree = sampleTree();
        assert.equal(canDeleteContainer(tree, 'f2'), true);
        assert.equal(canDeleteContainer(tree, 'c1'), false);
        assert.equal(canDeleteContainer(tree, 'nothing'), false);
    });
});
