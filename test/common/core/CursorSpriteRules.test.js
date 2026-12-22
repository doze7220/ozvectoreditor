/**
 * 責務: `CursorSpriteRules` の、場面ごとの候補のファイル名と落ちる順、絵の向き（度）、絵の選び方（`resolveSceneSpriteCursor`）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    listSceneCursorSprites,
    listCursorSpriteNames,
    isTurnedCursorSprite,
    resolveCursorSpriteDegrees,
    resolveSceneSpriteCursor,
} from '../../../js/common/core/CursorSpriteRules.js';
import { CURSOR_SCENE } from '../../../js/common/core/CursorSceneRules.js';
import { resolveSceneCursor } from '../../../js/common/core/CursorShapeRules.js';
import { SCALE_HANDLE_NAMES } from '../../../js/common/core/ScaleHandleRules.js';
import { TOOL_IDS } from '../../../js/vector/core/ToolRules.js';
import { SHAPE_TYPES } from '../../../js/common/core/ShapeFactory.js';

/**
 * 場面を作る。
 * @param {string} name - 場面の名前
 * @param {Object} [fields] - `tool`・`handle`・`corner`・`angle`
 * @returns {import('../../../js/common/core/CursorSceneRules.js').CursorScene} 場面
 */
function scene(name, fields = {}) {
    return {
        name,
        tool: fields.tool ?? null,
        handle: fields.handle ?? null,
        corner: fields.corner ?? null,
        angle: fields.angle ?? null,
    };
}

/** 作る場面以外の、期待する候補の並び（REQ の表を写した、テストの正本）。 */
const EXPECTED_NON_DRAW = {
    panning: ['cursor-panning', 'cursor-pan'],
    pannable: ['cursor-pan'],
    selectPick: ['cursor-eyedropper'],
    selectScale: ['cursor-scale'],
    selectRotate: ['cursor-rotate'],
    selectRotating: ['cursor-rotate'],
    selectDuplicate: ['cursor-select-duplicate', 'cursor-select'],
    selectMove: ['cursor-select-move', 'cursor-select'],
    selectSelectable: ['cursor-select-selectable', 'cursor-select'],
    selectEmpty: ['cursor-select'],
    vertexBezierTip: ['cursor-vertex-bezier', 'cursor-vertex'],
    vertexConvert: ['cursor-vertex-convert', 'cursor-vertex'],
    vertexJoin: ['cursor-vertex-join', 'cursor-vertex'],
    vertexPoint: ['cursor-vertex-point', 'cursor-vertex'],
    vertexInsert: ['cursor-vertex-insert', 'cursor-vertex'],
    vertexBody: ['cursor-vertex-body', 'cursor-vertex'],
    vertexEmpty: ['cursor-vertex'],
    fillPickFill: ['cursor-fill-pick-fill', 'cursor-eyedropper'],
    fillPickStroke: ['cursor-fill-pick-stroke', 'cursor-eyedropper'],
    fillPaintStroke: ['cursor-fill-stroke', 'cursor-fill'],
    fillPaint: ['cursor-fill'],
    gradientHandle: ['cursor-gradient-handle', 'cursor-gradient'],
    gradientPlace: ['cursor-gradient'],
    underlayScale: ['cursor-scale'],
    underlayMove: ['cursor-underlay-move', 'cursor-underlay'],
    underlayEmpty: ['cursor-underlay'],
    characterAnchor: [],
    characterAnchorMove: [],
    characterAnchorRotate: [],
    characterAnchorLink: [],
    characterAnchorLinking: [],
    unknown: [],
};

/** 作る場面（`draw*`）の、ツールごとの期待する候補の並び。表に無い組は空。 */
const EXPECTED_DRAW = {
    pen: {
        draw: ['cursor-pen'],
        drawConvert: ['cursor-pen-convert', 'cursor-pen'],
        drawExtend: ['cursor-pen-extend', 'cursor-pen'],
        drawClose: ['cursor-pen-close', 'cursor-pen'],
        drawJoin: ['cursor-pen-join', 'cursor-pen'],
        drawFinish: ['cursor-pen-finish', 'cursor-pen'],
    },
    freehand: {
        draw: ['cursor-freehand'],
        drawExtend: ['cursor-freehand-extend', 'cursor-freehand'],
        drawClose: ['cursor-freehand-close', 'cursor-freehand'],
        drawJoin: ['cursor-freehand-join', 'cursor-freehand'],
    },
    curve: {
        draw: ['cursor-curve'],
        drawExtend: ['cursor-curve-extend', 'cursor-curve'],
        drawClose: ['cursor-curve-close', 'cursor-curve'],
        drawJoin: ['cursor-curve-join', 'cursor-curve'],
        drawFinish: ['cursor-curve-finish', 'cursor-curve'],
    },
    arc: { draw: ['cursor-arc'] },
    rect: { draw: ['cursor-rect'] },
    circle: { draw: ['cursor-circle'] },
};

const DRAW_SCENES = [
    CURSOR_SCENE.DRAW_CONVERT,
    CURSOR_SCENE.DRAW_EXTEND,
    CURSOR_SCENE.DRAW_CLOSE,
    CURSOR_SCENE.DRAW_JOIN,
    CURSOR_SCENE.DRAW_FINISH,
    CURSOR_SCENE.DRAW,
];

/** 図形のツールの識別子（`TOOL_IDS` のうち `SHAPE_TYPES` に含まれるもの）。 */
const SHAPE_TOOLS = TOOL_IDS.filter((id) => SHAPE_TYPES.includes(id));

describe('listSceneCursorSprites', () => {
    it('作る場面以外の全部の場面が、期待の並びと同じ', () => {
        for (const name of Object.values(CURSOR_SCENE)) {
            if (DRAW_SCENES.includes(name)) continue;
            assert.ok(Object.hasOwn(EXPECTED_NON_DRAW, name), `期待の表に無い場面: ${name}`);
            assert.deepEqual([...listSceneCursorSprites(scene(name))], EXPECTED_NON_DRAW[name], name);
        }
    });

    it('期待の表に余分な場面が無い', () => {
        const all = new Set(Object.values(CURSOR_SCENE));
        for (const name of Object.keys(EXPECTED_NON_DRAW)) {
            assert.ok(all.has(name), name);
        }
    });

    it('作る場面は、図形のツールごとに期待の並び（表に無い組は空）', () => {
        for (const tool of SHAPE_TOOLS) {
            assert.ok(Object.hasOwn(EXPECTED_DRAW, tool), `期待の表に無いツール: ${tool}`);
            for (const name of DRAW_SCENES) {
                const expected = EXPECTED_DRAW[tool][name] ?? [];
                assert.deepEqual([...listSceneCursorSprites(scene(name, { tool }))], expected, `${tool} ${name}`);
            }
        }
    });

    it('表Bのツールが、図形のツールと過不足なく同じ', () => {
        assert.deepEqual(Object.keys(EXPECTED_DRAW).sort(), [...SHAPE_TOOLS].sort());
    });

    it('作る場面でも、tool が無い・知らない・Object の継承の名前なら空', () => {
        for (const tool of [null, 'path', 'unknown', 'toString', '__proto__', 'constructor']) {
            for (const name of DRAW_SCENES) {
                assert.deepEqual([...listSceneCursorSprites(scene(name, { tool }))], [], `${tool} ${name}`);
            }
        }
    });

    it('unknown・null・知らない名前・継承の名前は空', () => {
        assert.deepEqual([...listSceneCursorSprites(scene(CURSOR_SCENE.UNKNOWN))], []);
        assert.deepEqual([...listSceneCursorSprites(null)], []);
        assert.deepEqual([...listSceneCursorSprites(undefined)], []);
        assert.deepEqual([...listSceneCursorSprites(scene('nothing'))], []);
        assert.deepEqual([...listSceneCursorSprites(scene('toString'))], []);
        assert.deepEqual([...listSceneCursorSprites(scene('__proto__'))], []);
    });

    it('戻り値は凍結している', () => {
        assert.ok(Object.isFrozen(listSceneCursorSprites(scene(CURSOR_SCENE.SELECT_MOVE))));
        assert.ok(Object.isFrozen(listSceneCursorSprites(scene(CURSOR_SCENE.DRAW, { tool: 'pen' }))));
        assert.ok(Object.isFrozen(listSceneCursorSprites(null)));
    });
});

describe('listCursorSpriteNames', () => {
    it('42個で重複が無く、どの場面の候補の名前もすべて含む', () => {
        const names = listCursorSpriteNames();
        assert.equal(names.length, 42);
        assert.equal(new Set(names).size, 42);
        const set = new Set(names);
        for (const list of Object.values(EXPECTED_NON_DRAW)) {
            for (const name of list) assert.ok(set.has(name), name);
        }
        for (const byScene of Object.values(EXPECTED_DRAW)) {
            for (const list of Object.values(byScene)) {
                for (const name of list) assert.ok(set.has(name), name);
            }
        }
    });
});

describe('isTurnedCursorSprite', () => {
    it('cursor-scale と cursor-rotate だけが真', () => {
        assert.equal(isTurnedCursorSprite('cursor-scale'), true);
        assert.equal(isTurnedCursorSprite('cursor-rotate'), true);
        assert.equal(isTurnedCursorSprite('cursor-select'), false);
        assert.equal(isTurnedCursorSprite('cursor-panning'), false);
        assert.equal(isTurnedCursorSprite(null), false);
    });

    it('一覧のうち真になるのは2つだけ', () => {
        assert.deepEqual(listCursorSpriteNames().filter(isTurnedCursorSprite).sort(), ['cursor-rotate', 'cursor-scale']);
    });
});

describe('resolveCursorSpriteDegrees', () => {
    const EXPECTED_HANDLE_DEGREES = [
        [SCALE_HANDLE_NAMES.E, 0],
        [SCALE_HANDLE_NAMES.SE, 45],
        [SCALE_HANDLE_NAMES.S, 90],
        [SCALE_HANDLE_NAMES.SW, 135],
        [SCALE_HANDLE_NAMES.W, 180],
        [SCALE_HANDLE_NAMES.NW, 225],
        [SCALE_HANDLE_NAMES.N, 270],
        [SCALE_HANDLE_NAMES.NE, 315],
    ];

    it('拡大縮小は、8つのハンドルごとの度（選択も下絵も）', () => {
        for (const [handle, degrees] of EXPECTED_HANDLE_DEGREES) {
            assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_SCALE, { handle })), degrees, handle);
            assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.UNDERLAY_SCALE, { handle })), degrees, handle);
        }
    });

    it('知らないハンドル・ハンドル無し・継承の名前は null', () => {
        for (const handle of ['x', null, 'toString', '__proto__']) {
            assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_SCALE, { handle })), null, String(handle));
            assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.UNDERLAY_SCALE, { handle })), null, String(handle));
        }
    });

    it('回転は、4つの角の向き（右上 0・右下 90・左下 180・左上 270）', () => {
        const expected = { ne: 0, se: 90, sw: 180, nw: 270 };
        for (const [corner, degrees] of Object.entries(expected)) {
            assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_ROTATE, { corner })), degrees, corner);
            assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_ROTATING, { corner, angle: 0 })), degrees, corner);
        }
    });

    it('回している間は回した角度（3°刻み）を足す', () => {
        assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_ROTATING, { corner: 'ne', angle: Math.PI / 2 })), 90);
        assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_ROTATING, { corner: 'se', angle: Math.PI })), 270);
        assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_ROTATING, { corner: 'nw', angle: Math.PI / 2 })), 0);
        assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_ROTATING, { corner: 'ne', angle: (10 * Math.PI) / 180 })), 9);
    });

    it('知らない角・角無しは null', () => {
        for (const corner of ['x', null, 'toString']) {
            assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_ROTATE, { corner })), null, String(corner));
            assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_ROTATING, { corner, angle: 1 })), null, String(corner));
        }
    });

    it('ほかの場面は 0、場面が null なら null', () => {
        assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.SELECT_MOVE)), 0);
        assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.DRAW, { tool: 'pen' })), 0);
        assert.equal(resolveCursorSpriteDegrees(scene(CURSOR_SCENE.UNKNOWN)), 0);
        assert.equal(resolveCursorSpriteDegrees(null), null);
    });
});

describe('resolveSceneSpriteCursor', () => {
    /**
     * 渡された名前の集まりだけ絵があるとして、`findImage` を作る。値は `img(名前,度)`。呼ばれた引数も控える。
     * @param {Array<string>} present - 絵がある名前
     * @param {Array<Array<*>>} [calls] - 呼ばれた `[名前, 度]` を入れる配列
     * @returns {(name: string, degrees: number) => (string|null)} 絵を引く関数
     */
    function makeFinder(present, calls = []) {
        return (name, degrees) => {
            calls.push([name, degrees]);
            return present.includes(name) ? `img(${name},${degrees})` : null;
        };
    }

    /** 全部の場面（作るツールは図形のツールごと）。 */
    function allScenes() {
        const scenes = [];
        for (const name of Object.values(CURSOR_SCENE)) {
            if (DRAW_SCENES.includes(name)) {
                for (const tool of SHAPE_TOOLS) scenes.push(scene(name, { tool }));
            } else {
                scenes.push(scene(name, { handle: 'e', corner: 'ne', angle: 0 }));
            }
        }
        return scenes;
    }

    it('絵が1つも無いとき、全部の場面で今の形がそのまま返る', () => {
        for (const s of allScenes()) {
            const base = resolveSceneCursor(s);
            assert.equal(resolveSceneSpriteCursor(s, base, () => null), base, `${s.name} ${s.tool}`);
        }
    });

    it('全部の絵がある（ふつうの場面は、先頭の候補が選ばれて予備の形がつながる）', () => {
        const all = listCursorSpriteNames();
        for (const s of allScenes()) {
            const candidates = listSceneCursorSprites(s);
            const base = resolveSceneCursor(s);
            const result = resolveSceneSpriteCursor(s, base, makeFinder(all));
            if (candidates.length === 0) {
                assert.equal(result, base, `${s.name} ${s.tool}`);
            } else {
                assert.ok(result.startsWith(`img(${candidates[0]},`), `${s.name} ${s.tool}`);
                assert.ok(result.endsWith(`, ${base}`), `${s.name} ${s.tool}`);
            }
        }
    });

    it('ツールの絵だけがあれば、場面の絵の無い場面でもそのツールの絵', () => {
        const base = 'crosshair';
        const cases = [
            [scene(CURSOR_SCENE.SELECT_MOVE), 'cursor-select'],
            [scene(CURSOR_SCENE.SELECT_DUPLICATE), 'cursor-select'],
            [scene(CURSOR_SCENE.SELECT_SELECTABLE), 'cursor-select'],
            [scene(CURSOR_SCENE.VERTEX_BODY), 'cursor-vertex'],
            [scene(CURSOR_SCENE.FILL_PAINT_STROKE), 'cursor-fill'],
            [scene(CURSOR_SCENE.GRADIENT_HANDLE), 'cursor-gradient'],
            [scene(CURSOR_SCENE.UNDERLAY_MOVE), 'cursor-underlay'],
            [scene(CURSOR_SCENE.DRAW_CLOSE, { tool: 'pen' }), 'cursor-pen'],
            [scene(CURSOR_SCENE.DRAW_FINISH, { tool: 'curve' }), 'cursor-curve'],
            [scene(CURSOR_SCENE.PANNING), 'cursor-pan'],
            [scene(CURSOR_SCENE.FILL_PICK_FILL), 'cursor-eyedropper'],
            [scene(CURSOR_SCENE.FILL_PICK_STROKE), 'cursor-eyedropper'],
        ];
        for (const [s, name] of cases) {
            assert.equal(resolveSceneSpriteCursor(s, base, makeFinder([name])), `img(${name},0), ${base}`, `${s.name}`);
        }
    });

    it('場面の絵があれば、ツールの絵より先に選ばれる', () => {
        const s = scene(CURSOR_SCENE.DRAW_CLOSE, { tool: 'pen' });
        assert.equal(
            resolveSceneSpriteCursor(s, 'crosshair', makeFinder(['cursor-pen', 'cursor-pen-close'])),
            'img(cursor-pen-close,0), crosshair',
        );
    });

    it('ツールの絵へ落とさない場面は、ツールの絵だけでは今の形のまま', () => {
        const cases = [
            [scene(CURSOR_SCENE.SELECT_SCALE, { handle: 'e' }), ['cursor-select']],
            [scene(CURSOR_SCENE.UNDERLAY_SCALE, { handle: 'ne' }), ['cursor-underlay']],
            [scene(CURSOR_SCENE.SELECT_ROTATE, { corner: 'ne' }), ['cursor-select']],
            [scene(CURSOR_SCENE.SELECT_ROTATING, { corner: 'ne', angle: 0 }), ['cursor-select']],
            [scene(CURSOR_SCENE.PANNABLE), ['cursor-select', 'cursor-panning']],
            [scene(CURSOR_SCENE.PANNING), ['cursor-select']],
            [scene(CURSOR_SCENE.SELECT_PICK), ['cursor-select', 'cursor-fill']],
        ];
        for (const [s, present] of cases) {
            assert.equal(resolveSceneSpriteCursor(s, 'BASE', makeFinder(present)), 'BASE', s.name);
        }
    });

    it('パンしている間は、cursor-panning → cursor-pan の順', () => {
        const s = scene(CURSOR_SCENE.PANNING);
        assert.equal(resolveSceneSpriteCursor(s, 'grabbing', makeFinder(['cursor-pan', 'cursor-panning'])), 'img(cursor-panning,0), grabbing');
        assert.equal(resolveSceneSpriteCursor(s, 'grabbing', makeFinder(['cursor-pan'])), 'img(cursor-pan,0), grabbing');
    });

    it('向きを回す絵には、ハンドル・角ごとの度を渡し、回さない絵には 0 を渡す', () => {
        const calls = [];
        const result = resolveSceneSpriteCursor(
            scene(CURSOR_SCENE.SELECT_SCALE, { handle: SCALE_HANDLE_NAMES.SW }),
            'nesw-resize',
            makeFinder(['cursor-scale'], calls),
        );
        assert.equal(result, 'img(cursor-scale,135), nesw-resize');
        assert.deepEqual(calls, [['cursor-scale', 135]]);

        const rotateCalls = [];
        const rotated = resolveSceneSpriteCursor(
            scene(CURSOR_SCENE.SELECT_ROTATING, { corner: 'se', angle: Math.PI / 2 }),
            'url(x) 12 12, auto',
            makeFinder(['cursor-rotate'], rotateCalls),
        );
        assert.equal(rotated, 'img(cursor-rotate,180), url(x) 12 12, auto');
        assert.deepEqual(rotateCalls, [['cursor-rotate', 180]]);
    });

    it('向きが決まらない（知らないハンドル・角）ときは、絵があっても今の形で、絵を引かない', () => {
        const calls = [];
        assert.equal(resolveSceneSpriteCursor(scene(CURSOR_SCENE.SELECT_SCALE, { handle: 'x' }), 'BASE', makeFinder(['cursor-scale'], calls)), 'BASE');
        assert.equal(resolveSceneSpriteCursor(scene(CURSOR_SCENE.SELECT_ROTATE, { corner: null }), 'BASE', makeFinder(['cursor-rotate'], calls)), 'BASE');
        assert.deepEqual(calls, []);
    });

    it('候補なし・unknown・null・一覧に無い組は今の形のままで、絵を引かない', () => {
        const calls = [];
        const finder = makeFinder(listCursorSpriteNames(), calls);
        assert.equal(resolveSceneSpriteCursor(scene(CURSOR_SCENE.UNKNOWN), 'default', finder), 'default');
        assert.equal(resolveSceneSpriteCursor(null, 'default', finder), 'default');
        assert.equal(resolveSceneSpriteCursor(scene(CURSOR_SCENE.DRAW_FINISH, { tool: 'rect' }), 'crosshair', finder), 'crosshair');
        assert.equal(resolveSceneSpriteCursor(scene(CURSOR_SCENE.DRAW_CONVERT, { tool: 'freehand' }), 'crosshair', finder), 'crosshair');
        assert.deepEqual(calls, []);
    });

    it('候補を前から順に引き、最初に見つかったところで止める', () => {
        const calls = [];
        resolveSceneSpriteCursor(scene(CURSOR_SCENE.VERTEX_POINT), 'BASE', makeFinder(['cursor-vertex-point', 'cursor-vertex'], calls));
        assert.deepEqual(calls, [['cursor-vertex-point', 0]]);
        const calls2 = [];
        resolveSceneSpriteCursor(scene(CURSOR_SCENE.VERTEX_POINT), 'BASE', makeFinder([], calls2));
        assert.deepEqual(calls2, [['cursor-vertex-point', 0], ['cursor-vertex', 0]]);
    });
});
