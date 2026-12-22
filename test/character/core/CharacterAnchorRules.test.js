/**
 * 責務: CharacterAnchorRulesのキャラ全体の位置・角度と相対の値の行き来・置くときの親と値・印・親を消したときの付け替えを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    findCharacterAnchorParentPart,
    toCharacterAnchorDirection,
    toCharacterAnchorAngle,
    toCharacterAnchorWorldPose,
    toCharacterAnchorRelativePose,
    resolveCharacterAnchorPose,
    listCharacterAnchorMarks,
    resolveCharacterAnchorParent,
    resolveCharacterAnchorPlacement,
    releaseCharacterAnchors,
} from '../../../js/character/core/CharacterAnchorRules.js';
import { CANVAS_ART_STATUS, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';

const EPS = 1e-9;

/**
 * 数がほぼ等しいと確かめる。
 * @param {number} actual 実際の値
 * @param {number} expected 期待する値
 */
function near(actual, expected) {
    assert.ok(Math.abs(actual - expected) < EPS, `${actual} != ${expected}`);
}

/**
 * 位置と角度がほぼ等しいと確かめる。
 * @param {{x: number, y: number, angle: number}} actual 実際の値
 * @param {{x: number, y: number, angle: number}} expected 期待する値
 */
function nearPose(actual, expected) {
    near(actual.x, expected.x);
    near(actual.y, expected.y);
    near(actual.angle, expected.angle);
}

/**
 * パーツを作る。
 * @param {string} id 識別子
 * @param {Object} [values] 上書きする値
 * @returns {Object} パーツ
 */
function part(id, values = {}) {
    return { id, canvasId: `c-${id}`, canvasName: id, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...values };
}

/**
 * アンカーを作る。
 * @param {string} id 識別子
 * @param {string|null} parentId 親
 * @param {number} x 相対x
 * @param {number} y 相対y
 * @param {number} angle 相対角度
 * @returns {Object} アンカー
 */
function anchor(id, parentId, x, y, angle) {
    return { id, name: id, parentId, x, y, angle, extra: id };
}

/** 空の印（四角で当たる）の絵の控え。 */
const EMPTY_ART = Object.freeze({ ...MISSING_ART, status: CANVAS_ART_STATUS.EMPTY });

describe('findCharacterAnchorParentPart', () => {
    const parts = [part('A'), part('B')];
    it('親の識別子が null・undefined なら原点（null）', () => {
        assert.equal(findCharacterAnchorParentPart(parts, null), null);
        assert.equal(findCharacterAnchorParentPart(parts, undefined), null);
    });
    it('今のパーツに無い識別子なら原点（null）', () => {
        assert.equal(findCharacterAnchorParentPart(parts, 'GONE'), null);
        assert.equal(findCharacterAnchorParentPart([], 'A'), null);
    });
    it('今のパーツにある識別子ならそのパーツそのもの', () => {
        assert.equal(findCharacterAnchorParentPart(parts, 'B'), parts[1]);
    });
    it('親が見つからないアンカーのキャラ全体の値は原点の子と同じ', () => {
        nearPose(resolveCharacterAnchorPose(anchor('lost', 'GONE', 5, 6, 30), [part('A', { x: 100 })]), { x: 5, y: 6, angle: 30 });
    });
});

describe('toCharacterAnchorDirection', () => {
    it('0度は右・90度は下・180度は左・-90度は上（ちょうどの値）', () => {
        assert.deepEqual(toCharacterAnchorDirection(0), { x: 1, y: 0 });
        assert.deepEqual(toCharacterAnchorDirection(90), { x: 0, y: 1 });
        assert.deepEqual(toCharacterAnchorDirection(180), { x: -1, y: 0 });
        assert.deepEqual(toCharacterAnchorDirection(-90), { x: 0, y: -1 });
    });
});

describe('toCharacterAnchorAngle', () => {
    it('右は0度・下は90度・左は180度・上は-90度（向きから角度へ戻す）', () => {
        near(toCharacterAnchorAngle({ x: 1, y: 0 }), 0);
        near(toCharacterAnchorAngle({ x: 0, y: 5 }), 90);
        near(toCharacterAnchorAngle({ x: -2, y: 0 }), 180);
        near(toCharacterAnchorAngle({ x: 0, y: -1 }), -90);
    });
    it('toCharacterAnchorDirection の逆になる', () => {
        near(toCharacterAnchorAngle(toCharacterAnchorDirection(37)), 37);
    });
});

describe('toCharacterAnchorWorldPose', () => {
    it('親が原点なら位置はそのまま、角度はそろえる', () => {
        assert.deepEqual(toCharacterAnchorWorldPose(null, { x: 3, y: -4, angle: 270 }), { x: 3, y: -4, angle: -90 });
        assert.deepEqual(toCharacterAnchorWorldPose(null, { x: 1, y: 2, angle: 180 }), { x: 1, y: 2, angle: 180 });
    });

    it('親のパーツが動くと位置がついていき、角度は変わらない', () => {
        nearPose(toCharacterAnchorWorldPose(part('p', { x: 50, y: 20 }), { x: 10, y: 5, angle: 30 }), { x: 60, y: 25, angle: 30 });
    });

    it('親のパーツが回ると位置も角度もついていく', () => {
        const pose = toCharacterAnchorWorldPose(part('p', { rotation: 90 }), { x: 10, y: 0, angle: 0 });
        nearPose(pose, { x: 0, y: 10, angle: 90 });
    });

    it('拡大縮小で位置は倍率を掛け、等倍率なら角度は変わらない', () => {
        nearPose(toCharacterAnchorWorldPose(part('p', { scaleX: 2, scaleY: 2 }), { x: 10, y: 5, angle: 45 }), { x: 20, y: 10, angle: 45 });
    });

    it('左右反転で位置も向きも鏡写しになる（右向きは左向き）', () => {
        nearPose(toCharacterAnchorWorldPose(part('p', { flipX: true }), { x: 100, y: 20, angle: 0 }), { x: -100, y: 20, angle: 180 });
        nearPose(toCharacterAnchorWorldPose(part('p', { flipX: true }), { x: 0, y: 0, angle: 90 }), { x: 0, y: 0, angle: 90 });
    });

    it('縦の反転は角度の向きが反対になる', () => {
        nearPose(toCharacterAnchorWorldPose(part('p', { flipY: true }), { x: 10, y: 20, angle: 30 }), { x: 10, y: -20, angle: -30 });
    });

    it('縦横で違う倍率では向きが絵と同じく傾く（横2倍・縦1倍で45度は約26.565度）', () => {
        const pose = toCharacterAnchorWorldPose(part('p', { scaleX: 2, scaleY: 1 }), { x: 0, y: 0, angle: 45 });
        near(pose.angle, (Math.atan(0.5) * 180) / Math.PI);
    });

    it('回転した反転のパーツ：角度は 回転 + 180 - 相対角度', () => {
        const pose = toCharacterAnchorWorldPose(part('p', { rotation: 30, flipX: true }), { x: 0, y: 0, angle: 20 });
        near(pose.angle, -170); // 30 + 180 - 20 = 190 を範囲へそろえた値
    });
});

describe('左右対称の翼', () => {
    const wingA = part('a', {});
    const wingB = part('b', { flipX: true });

    it('同じ相対の値は縦線 X=0 で鏡写しになる', () => {
        const a = toCharacterAnchorWorldPose(wingA, { x: 100, y: 20, angle: 0 });
        const b = toCharacterAnchorWorldPose(wingB, { x: 100, y: 20, angle: 0 });
        nearPose(a, { x: 100, y: 20, angle: 0 });
        nearPose(b, { x: -100, y: 20, angle: 180 });
    });

    it('同じだけ回しても、動かしても、B は A を縦線で写した値になる', () => {
        // 機体の中心が原点なので、A を θ 回すと B は -θ 回す（鏡写し）。動かすときは x の向きだけ逆。
        const a = toCharacterAnchorWorldPose({ ...wingA, rotation: 25, y: 7, x: 40 }, { x: 100, y: 20, angle: 10 });
        const b = toCharacterAnchorWorldPose({ ...wingB, rotation: -25, y: 7, x: -40 }, { x: 100, y: 20, angle: 10 });
        near(b.x, -a.x);
        near(b.y, a.y);
        // 鏡写しの角度は 180 - a.angle をそろえた値
        const mirrored = 180 - a.angle;
        const normalized = mirrored - 360 * Math.ceil((mirrored - 180) / 360);
        near(b.angle, normalized);
    });
});

describe('toCharacterAnchorRelativePose（往復）', () => {
    const parents = [
        null,
        part('p', { x: 30, y: -10 }),
        part('p', { x: 5, y: 8, rotation: 33 }),
        part('p', { scaleX: 2.5, scaleY: 0.5, rotation: -70 }),
        part('p', { x: 4, flipX: true, rotation: 120 }),
        part('p', { flipY: true, scaleX: 3, scaleY: 1.5, rotation: 15 }),
        part('p', { flipX: true, flipY: true, scaleX: 0.01, scaleY: 100, rotation: 200 }),
    ];

    it('相対 → キャラ全体 → 相対で元に戻る', () => {
        for (const parent of parents) {
            for (const angle of [0, 45, 90, -135, 180, 17.5]) {
                const relative = { x: 12.5, y: -33, angle };
                const world = toCharacterAnchorWorldPose(parent, relative);
                const back = toCharacterAnchorRelativePose(parent, world);
                const expectedAngle = angle === 180 ? 180 : angle;
                nearPose(back, { x: relative.x, y: relative.y, angle: expectedAngle });
            }
        }
    });

    it('キャラ全体 → 相対 → キャラ全体で元に戻る', () => {
        for (const parent of parents) {
            const world = { x: -20, y: 70, angle: -60 };
            const relative = toCharacterAnchorRelativePose(parent, world);
            nearPose(toCharacterAnchorWorldPose(parent, relative), world);
        }
    });

    it('親が原点なら値をそのまま返し、角度だけそろえる', () => {
        assert.deepEqual(toCharacterAnchorRelativePose(null, { x: 1, y: 2, angle: 270 }), { x: 1, y: 2, angle: -90 });
    });

    it('逆にできない親（有限でない値）なら null', () => {
        assert.equal(toCharacterAnchorRelativePose(part('p', { scaleX: Infinity }), { x: 0, y: 0, angle: 0 }), null);
    });
});

describe('resolveCharacterAnchorPose', () => {
    it('parentId のパーツで求める。無いパーツ・null は原点', () => {
        const parts = [part('p', { x: 100, y: 0 })];
        assert.deepEqual(resolveCharacterAnchorPose(anchor('a', 'p', 1, 2, 0), parts), { x: 101, y: 2, angle: 0 });
        assert.deepEqual(resolveCharacterAnchorPose(anchor('a', null, 1, 2, 0), parts), { x: 1, y: 2, angle: 0 });
        assert.deepEqual(resolveCharacterAnchorPose(anchor('a', 'gone', 1, 2, 0), parts), { x: 1, y: 2, angle: 0 });
    });
});

describe('listCharacterAnchorMarks', () => {
    it('アンカーの並びの順に、キャラ全体の値と親のリンクの先を返す。隠したパーツのものも入る', () => {
        const parts = [part('p', { x: 100, y: 50, visible: false }), part('q', { x: -10, y: 4, rotation: 90 })];
        const anchors = [anchor('a1', 'p', 5, 0, 0), anchor('a2', null, 7, 8, 90), anchor('a3', 'q', 10, 0, 0)];
        const marks = listCharacterAnchorMarks({ anchors, parts });
        assert.equal(marks.length, 3);
        assert.deepEqual(marks[0], { id: 'a1', x: 105, y: 50, angle: 0, linkX: 100, linkY: 50 });
        assert.deepEqual(marks[1], { id: 'a2', x: 7, y: 8, angle: 90, linkX: 0, linkY: 0 });
        assert.equal(marks[2].id, 'a3');
        near(marks[2].x, -10);
        near(marks[2].y, 14);
        near(marks[2].angle, 90);
        near(marks[2].linkX, -10);
        near(marks[2].linkY, 4);
    });

    it('アンカーが無ければ空', () => {
        assert.deepEqual(listCharacterAnchorMarks({ anchors: [], parts: [part('p')] }), []);
    });

    it('親のリンクを引いている間は、そのアンカーの親のリンクの先だけがその点になる', () => {
        const parts = [part('p', { x: 100, y: 50 })];
        const anchors = [anchor('a1', 'p', 5, 0, 0), anchor('a2', null, 7, 8, 90)];
        const marks = listCharacterAnchorMarks({ anchors, parts, characterAnchorLinkDrag: { characterAnchorId: 'a1', x: -3, y: 9 } });
        assert.deepEqual(marks[0], { id: 'a1', x: 105, y: 50, angle: 0, linkX: -3, linkY: 9 });
        assert.deepEqual(marks[1], { id: 'a2', x: 7, y: 8, angle: 90, linkX: 0, linkY: 0 });
    });

    it('引く点が null・省く・並びに無い識別子なら今までの先のまま', () => {
        const parts = [part('p', { x: 100, y: 50 })];
        const anchors = [anchor('a1', 'p', 5, 0, 0)];
        const base = listCharacterAnchorMarks({ anchors, parts });
        assert.deepEqual(listCharacterAnchorMarks({ anchors, parts, characterAnchorLinkDrag: null }), base);
        assert.deepEqual(listCharacterAnchorMarks({ anchors, parts, characterAnchorLinkDrag: { characterAnchorId: 'zz', x: 1, y: 2 } }), base);
    });
});

describe('resolveCharacterAnchorParent', () => {
    const resolveArt = () => EMPTY_ART;
    const args = (parts, selectedIds, point) => ({ parts, isSelected: (id) => selectedIds.includes(id), resolveArt, point, viewScale: 1, tolerancePx: 4 });

    it('選んでいなければ原点', () => {
        assert.equal(resolveCharacterAnchorParent(args([part('a'), part('b')], [], { x: 0, y: 0 })), null);
    });

    it('1枚選んでいればそのパーツ（隠したもの・遠い所でも）', () => {
        const parts = [part('a', { visible: false, x: 500 }), part('b')];
        assert.equal(resolveCharacterAnchorParent(args(parts, ['a'], { x: 0, y: 0 })), parts[0]);
    });

    it('2枚以上なら、クリックした所に絵があるもののうち一番手前', () => {
        const parts = [part('a', { x: 0 }), part('b', { x: 10 }), part('c', { x: 1000 })];
        // x=-10 は a だけの四角（-16〜16）に入り、b（-6〜26）には入らない
        assert.equal(resolveCharacterAnchorParent(args(parts, ['a', 'b', 'c'], { x: -10, y: 0 })), parts[0]);
        // x=5 は a・b の両方に入る → 手前の b
        assert.equal(resolveCharacterAnchorParent(args(parts, ['a', 'b', 'c'], { x: 5, y: 0 })), parts[1]);
    });

    it('2枚以上で選んでいないパーツは当たっても親にならない', () => {
        const parts = [part('a', { x: 0 }), part('b', { x: 1000 }), part('c', { x: 5 })];
        assert.equal(resolveCharacterAnchorParent(args(parts, ['a', 'b'], { x: 5, y: 0 })), parts[0]);
    });

    it('2枚以上で当たらなければ選んでいるパーツのうち一番手前', () => {
        const parts = [part('a', { x: 0 }), part('b', { x: 1000 }), part('c', { x: 2000 })];
        assert.equal(resolveCharacterAnchorParent(args(parts, ['a', 'b'], { x: 500, y: 500 })), parts[1]);
    });

    it('2枚以上で、隠したパーツは当たらない（当たりがなければ一番手前）', () => {
        const parts = [part('a', { x: 0 }), part('b', { x: 0, visible: false })];
        assert.equal(resolveCharacterAnchorParent(args(parts, ['a', 'b'], { x: 0, y: 0 })), parts[0]);
        const hidden = [part('a', { x: 0, visible: false }), part('b', { x: 1000 })];
        assert.equal(resolveCharacterAnchorParent(args(hidden, ['a', 'b'], { x: 0, y: 0 })), hidden[1]);
    });

    it('絵が無い（missing）パーツも印の四角で当たる', () => {
        const parts = [part('a', { x: 0 }), part('b', { x: 1000 })];
        const result = resolveCharacterAnchorParent({ ...args(parts, ['a', 'b'], { x: 0, y: 0 }), resolveArt: () => MISSING_ART });
        assert.equal(result, parts[0]);
    });

    it('選んでいるアンカーの親がパーツなら、そのパーツ（選んでいるパーツは見ない）', () => {
        const parts = [part('a', { x: 0 }), part('b', { x: 1000 })];
        const selectedCharacterAnchor = anchor('n1', 'b', 0, 0, 0);
        assert.equal(resolveCharacterAnchorParent({ ...args(parts, [], { x: 0, y: 0 }), selectedCharacterAnchor }), parts[1]);
        assert.equal(resolveCharacterAnchorParent({ ...args(parts, ['a'], { x: 0, y: 0 }), selectedCharacterAnchor }), parts[1]);
    });

    it('選んでいるアンカーの親が原点なら、原点', () => {
        const parts = [part('a')];
        const selectedCharacterAnchor = anchor('n1', null, 5, 5, 0);
        assert.equal(resolveCharacterAnchorParent({ ...args(parts, ['a'], { x: 0, y: 0 }), selectedCharacterAnchor }), null);
    });

    it('選んでいるアンカーの親が今のパーツに無ければ、原点', () => {
        const parts = [part('a')];
        const selectedCharacterAnchor = anchor('n1', 'gone', 5, 5, 0);
        assert.equal(resolveCharacterAnchorParent({ ...args(parts, ['a'], { x: 0, y: 0 }), selectedCharacterAnchor }), null);
    });

    it('選んでいるアンカーが null・省略なら今までどおり選んでいるパーツ', () => {
        const parts = [part('a'), part('b')];
        assert.equal(resolveCharacterAnchorParent({ ...args(parts, ['a'], { x: 0, y: 0 }), selectedCharacterAnchor: null }), parts[0]);
        assert.equal(resolveCharacterAnchorParent(args(parts, ['b'], { x: 0, y: 0 })), parts[1]);
    });
});

describe('resolveCharacterAnchorPlacement', () => {
    const resolveArt = () => EMPTY_ART;
    const base = { resolveArt, viewScale: 1, activeStep: null, ctrl: false, tolerancePx: 4 };

    it('選んでいなければ原点の子で、位置は丸めた点・角度0', () => {
        const result = resolveCharacterAnchorPlacement({ ...base, parts: [part('a')], isSelected: () => false, world: { x: 123.4, y: 56.7 }, activeStep: 10 });
        assert.deepEqual(result, { parentId: null, x: 120, y: 60, angle: 0 });
    });

    it('スナップが OFF なら丸めない・Ctrl は丸めない・原点の近くは原点', () => {
        const none = () => false;
        assert.deepEqual(resolveCharacterAnchorPlacement({ ...base, parts: [], isSelected: none, world: { x: 123.4, y: 56.7 } }), { parentId: null, x: 123.4, y: 56.7, angle: 0 });
        assert.deepEqual(resolveCharacterAnchorPlacement({ ...base, parts: [], isSelected: none, world: { x: 123.4, y: 56.7 }, activeStep: 10, ctrl: true }), { parentId: null, x: 123.4, y: 56.7, angle: 0 });
        assert.deepEqual(resolveCharacterAnchorPlacement({ ...base, parts: [], isSelected: none, world: { x: 3, y: -4 }, activeStep: 10 }), { parentId: null, x: 0, y: 0, angle: 0 });
    });

    it('1枚選んでいれば、そのパーツからの相対の値（置いた所に出る）', () => {
        const parts = [part('p', { x: 100, y: 50, rotation: 90, scaleX: 2, scaleY: 2 })];
        const result = resolveCharacterAnchorPlacement({ ...base, parts, isSelected: (id) => id === 'p', world: { x: 100, y: 90 } });
        assert.equal(result.parentId, 'p');
        const world = toCharacterAnchorWorldPose(parts[0], result);
        nearPose(world, { x: 100, y: 90, angle: 0 });
    });

    it('親の変換が逆にできなければ原点の子', () => {
        const parts = [part('p', { scaleX: Infinity })];
        const result = resolveCharacterAnchorPlacement({ ...base, parts, isSelected: () => true, world: { x: 10, y: 10 } });
        assert.deepEqual(result, { parentId: null, x: 10, y: 10, angle: 0 });
    });

    it('2枚以上選んでいれば、丸める前の点で当てた親になる', () => {
        const parts = [part('a', { x: 0 }), part('b', { x: 100 })];
        const result = resolveCharacterAnchorPlacement({ ...base, parts, isSelected: () => true, world: { x: 97, y: 0 }, activeStep: 50 });
        assert.equal(result.parentId, 'b');
        // 丸めた点は x=100（b の相対 0）
        near(result.x, 0);
    });

    it('選んでいるアンカーがあれば、その親からの相対の値（置いた所に出る）', () => {
        const parts = [part('p', { x: 100, y: 50, rotation: 90, scaleX: 2, scaleY: 2 })];
        const selectedCharacterAnchor = anchor('n1', 'p', 1, 2, 3);
        const result = resolveCharacterAnchorPlacement({ ...base, parts, isSelected: () => false, world: { x: 100, y: 90 }, selectedCharacterAnchor });
        assert.equal(result.parentId, 'p');
        nearPose(toCharacterAnchorWorldPose(parts[0], result), { x: 100, y: 90, angle: 0 });
    });

    it('選んでいるアンカーの親が原点なら、選んでいるパーツがあっても原点の子', () => {
        const parts = [part('p', { x: 100 })];
        const selectedCharacterAnchor = anchor('n1', null, 1, 2, 3);
        const result = resolveCharacterAnchorPlacement({ ...base, parts, isSelected: () => true, world: { x: 123.4, y: 56.7 }, selectedCharacterAnchor });
        assert.deepEqual(result, { parentId: null, x: 123.4, y: 56.7, angle: 0 });
    });
});

describe('releaseCharacterAnchors', () => {
    const parts = [
        part('p', { x: 40, y: 10, rotation: 90, scaleX: 2, scaleY: 1, flipX: true }),
        part('q', { x: -5, y: 5, rotation: 30 }),
    ];

    it('消すパーツの子は原点の子になり、画面の上の位置と向きが同じ数のまま', () => {
        const anchors = [anchor('a1', 'p', 10, 20, 30), anchor('a2', 'q', 1, 2, 3), anchor('a3', 'p', -7, 4, 170), anchor('a4', null, 0, 0, 0)];
        const before = anchors.map((a) => resolveCharacterAnchorPose(a, parts));
        const result = releaseCharacterAnchors({ parts, anchors, removedIds: ['p'] });
        const remaining = parts.filter((p) => p.id !== 'p');
        const byId = new Map(result.map((a) => [a.id, a]));
        for (const [i, a] of anchors.entries()) {
            const after = resolveCharacterAnchorPose(byId.get(a.id), remaining);
            if (a.parentId === 'p') {
                assert.equal(byId.get(a.id).parentId, null);
                assert.deepEqual(after, before[i]);
            }
        }
    });

    it('付け替えないものが元の順で前、付け替えたものが元の順で後ろ。識別子・名前・知らないキーは残る', () => {
        const anchors = [anchor('a1', 'p', 10, 20, 30), anchor('a2', 'q', 1, 2, 3), anchor('a3', 'p', -7, 4, 170), anchor('a4', null, 0, 0, 0)];
        const result = releaseCharacterAnchors({ parts, anchors, removedIds: ['p'] });
        assert.deepEqual(result.map((a) => a.id), ['a2', 'a4', 'a1', 'a3']);
        assert.equal(result[2].name, 'a1');
        assert.equal(result[2].extra, 'a1');
        assert.equal(result[0], anchors[1]);
    });

    it('消すものが複数でも付け替える。範囲の角度にそろう', () => {
        const anchors = [anchor('a1', 'p', 0, 0, 0), anchor('a2', 'q', 0, 0, 0)];
        const result = releaseCharacterAnchors({ parts, anchors, removedIds: ['p', 'q'] });
        assert.deepEqual(result.map((a) => a.parentId), [null, null]);
        for (const a of result) {
            assert.ok(a.angle > -180 && a.angle <= 180);
        }
    });

    it('付け替えるものが無ければ null。引数は書き換えない', () => {
        const anchors = [anchor('a1', 'q', 1, 2, 3), anchor('a4', null, 0, 0, 0)];
        const copy = JSON.parse(JSON.stringify(anchors));
        assert.equal(releaseCharacterAnchors({ parts, anchors, removedIds: ['p'] }), null);
        assert.equal(releaseCharacterAnchors({ parts, anchors: [], removedIds: ['p'] }), null);
        const changing = [anchor('a1', 'p', 1, 2, 3)];
        const changingCopy = JSON.parse(JSON.stringify(changing));
        releaseCharacterAnchors({ parts, anchors: changing, removedIds: ['p'] });
        assert.deepEqual(anchors, copy);
        assert.deepEqual(changing, changingCopy);
    });
});
