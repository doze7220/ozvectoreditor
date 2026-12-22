/**
 * 責務: 矩形（Rect）の当たり判定（輪郭・内側）・塗れる形か（isFillable）・偽のctxによる描画命令・図形データとの相互変換
 * （fromJSONの受理と不正なデータのエラー文・toJSON・toDrawElement）・ハンドルの位置（getHandlePosition）・頂点のハンドル名の一覧（getVertexHandleNames）・変形を当てた新しい図形の生成（createTransformed）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 正常な矩形の図形データ（idを入れたtoJSON()の戻り値）を返す。呼ぶたびに新しいオブジェクトを返す。
 * @returns {{type: string, id: string, points: {x: number, y: number}[], strokeColor: string|null, strokeWidth: number, fillColor: string|null}} 正常な図形データ
 */
function makeValidData() {
    const data = new Rect(0, 0, 100, 50).toJSON();
    data.id = 'shape-1';
    return data;
}

/**
 * Rect.fromJSONが指定の図形データでErrorを投げ、メッセージが「Rect.fromJSON: 理由」の全文と一致することを確かめる。
 * @param {*} data - fromJSONへ渡す図形データ
 * @param {string} reason - 「Rect.fromJSON: 」の後ろに続く理由
 * @returns {void}
 */
function assertFromJSONError(data, reason) {
    assert.throws(() => Rect.fromJSON(data), { name: 'Error', message: 'Rect.fromJSON: ' + reason });
}

/**
 * 呼び出し・代入を順に記録する偽のctxを作る（beginPath・moveTo・lineTo・closePath・fill・stroke の呼び出しと
 * strokeStyle・lineWidth・fillStyle の代入）。
 * @returns {{ctx: Object, log: Array}} 偽のctxと、記録の配列（呼び出しは`['name', ...args]`、代入は`['set:name', value]`）
 */
function makeRecordingCtx() {
    const log = [];
    const ctx = {};
    for (const name of ['beginPath', 'moveTo', 'lineTo', 'closePath', 'fill', 'stroke']) {
        ctx[name] = (...args) => { log.push([name, ...args]); };
    }
    for (const name of ['strokeStyle', 'lineWidth', 'fillStyle']) {
        Object.defineProperty(ctx, name, {
            set(value) { log.push(['set:' + name, value]); },
            get() { return undefined; },
        });
    }
    return { ctx, log };
}

/**
 * 標準の矩形を作る。頂点は(0,0)・(100,0)・(100,50)・(0,50)。
 * @returns {Rect} 標準の矩形
 */
function makeRect() {
    return new Rect(0, 0, 100, 50);
}

describe('Rect.isClosedOutline', () => {
    it('常にtrue。塗りの有無で変わらない', () => {
        assert.equal(new Rect(0, 0, 1, 1).isClosedOutline(), true);
        assert.equal(new Rect(0, 0, 1, 1, null, 2, null).isClosedOutline(), true);
    });
});

describe('Rect.isFillable とコンストラクタ', () => {
    it('isFillable()は常にtrue', () => {
        assert.equal(new Rect(0, 0, 1, 1).isFillable(), true);
        assert.equal(new Rect(0, 0, 1, 1, null, 2, null).isFillable(), true);
    });

    it('既定のfillColorはnullで、既存の引数の位置・既定値は変わらない', () => {
        const rect = new Rect(1, 2, 3, 4);
        assert.equal(rect.fillColor, null);
        assert.equal(rect.strokeColor, '#000000');
        assert.equal(rect.strokeWidth, 2);
        const styled = new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00');
        assert.equal(styled.strokeColor, '#ff0000');
        assert.equal(styled.strokeWidth, 5);
        assert.equal(styled.fillColor, '#00ff00');
    });
});

describe('Rect.draw の描画命令', () => {
    const expectedPath = [
        ['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 2], ['lineTo', 3, 4], ['lineTo', 1, 4], ['closePath'],
    ];

    it('塗りあり線ありはパス → fillStyle → fill() → strokeStyle → lineWidth → stroke()', () => {
        const { ctx, log } = makeRecordingCtx();
        new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00').draw(ctx);
        assert.deepEqual(log, [
            ...expectedPath,
            ['set:fillStyle', '#00ff00'], ['fill'],
            ['set:strokeStyle', '#ff0000'], ['set:lineWidth', 5], ['stroke'],
        ]);
    });

    it('塗りあり線なしはパス → fillStyle → fill()のみ', () => {
        const { ctx, log } = makeRecordingCtx();
        new Rect(1, 2, 3, 4, null, 5, '#00ff00').draw(ctx);
        assert.deepEqual(log, [
            ...expectedPath,
            ['set:fillStyle', '#00ff00'], ['fill'],
        ]);
    });

    it('塗りなし線ありは従来と同じ命令列', () => {
        const { ctx, log } = makeRecordingCtx();
        new Rect(1, 2, 3, 4, '#ff0000', 5).draw(ctx);
        assert.deepEqual(log, [
            ...expectedPath,
            ['set:strokeStyle', '#ff0000'], ['set:lineWidth', 5], ['stroke'],
        ]);
    });

    it('塗りも線もなしは何も呼ばない', () => {
        const { ctx, log } = makeRecordingCtx();
        new Rect(1, 2, 3, 4, null, 5, null).draw(ctx);
        assert.deepEqual(log, []);
    });
});

describe('Rect.drawOutline の描画命令', () => {
    it('パスはdrawと同じ形（closePathあり）で、色・画面上1pxの線・strokeを1回だけ呼ぶ', () => {
        const { ctx, log } = makeRecordingCtx();
        new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00').drawOutline(ctx, 1, '#123456');
        assert.deepEqual(log, [
            ['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 2], ['lineTo', 3, 4], ['lineTo', 1, 4], ['closePath'],
            ['set:strokeStyle', '#123456'], ['set:lineWidth', 1], ['stroke'],
        ]);
    });

    it('lineWidthは1 / viewScale（viewScale=2で0.5）、省略時は1', () => {
        const scaled = makeRecordingCtx();
        new Rect(0, 0, 10, 10).drawOutline(scaled.ctx, 2, '#000000');
        assert.deepEqual(scaled.log.find(([name]) => name === 'set:lineWidth'), ['set:lineWidth', 0.5]);
        const omitted = makeRecordingCtx();
        new Rect(0, 0, 10, 10).drawOutline(omitted.ctx, undefined, '#000000');
        assert.deepEqual(omitted.log.find(([name]) => name === 'set:lineWidth'), ['set:lineWidth', 1]);
    });

    it('fill・fillStyleを呼ばない', () => {
        const { ctx, log } = makeRecordingCtx();
        new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00').drawOutline(ctx, 1, '#000000');
        const names = log.map(([name]) => name);
        assert.equal(names.includes('fill'), false);
        assert.equal(names.includes('set:fillStyle'), false);
        assert.equal(names.filter((name) => name === 'stroke').length, 1);
    });

    it('線なし・塗りなし・何も描かれない図形でも同じ命令列を出し、図形のスタイルを使わない', () => {
        const expected = [
            ['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 2], ['lineTo', 3, 4], ['lineTo', 1, 4], ['closePath'],
            ['set:strokeStyle', '#ffffff'], ['set:lineWidth', 0.5], ['stroke'],
        ];
        for (const rect of [
            new Rect(1, 2, 3, 4, null, 5, '#00ff00'),
            new Rect(1, 2, 3, 4, '#ff0000', 9, null),
            new Rect(1, 2, 3, 4, null, 5, null),
        ]) {
            const { ctx, log } = makeRecordingCtx();
            rect.drawOutline(ctx, 2, '#ffffff');
            assert.deepEqual(log, expected);
        }
    });
});

describe('Rect.hitTest', () => {
    it('4辺の上は当たる', () => {
        const r = makeRect();
        assert.equal(r.hitTest(50, 0, 0), true);
        assert.equal(r.hitTest(100, 25, 0), true);
        assert.equal(r.hitTest(50, 50, 0), true);
        assert.equal(r.hitTest(0, 25, 0), true);
    });

    it('塗り内部（中央）は当たらない', () => {
        assert.equal(makeRect().hitTest(50, 25, 5), false);
    });

    it('許容誤差ちょうど（外側・内側に距離5）は当たる', () => {
        const r = makeRect();
        assert.equal(r.hitTest(50, -5, 5), true);
        assert.equal(r.hitTest(50, 5, 5), true);
    });

    it('許容誤差の外（外側・内側に距離6）は当たらない', () => {
        const r = makeRect();
        assert.equal(r.hitTest(50, -6, 5), false);
        assert.equal(r.hitTest(50, 6, 5), false);
    });

    it('角の外側の斜めは距離5まで当たり、約5.66は当たらない', () => {
        const r = makeRect();
        assert.equal(r.hitTest(103, -4, 5), true);
        assert.equal(r.hitTest(104, -4, 5), false);
    });

    it('辺の延長上（角から距離6）は当たらない', () => {
        assert.equal(makeRect().hitTest(106, 0, 5), false);
    });

    it('頂点を動かした後（4頂点の自由変形）の辺で判定する', () => {
        const r = makeRect();
        r.setVertex(2, 200, 100);
        assert.equal(r.hitTest(150, 50, 0), true);
        assert.equal(r.hitTest(100, 25, 1), false);
    });

    it('平行移動の後の矩形で判定する', () => {
        const r = makeRect();
        r.translate(10, 10);
        assert.equal(r.hitTest(60, 10, 0), true);
        assert.equal(r.hitTest(50, 0, 1), false);
    });

    it('縮退（4点が同じ位置）は点との距離で判定する', () => {
        const r = new Rect(10, 10, 10, 10);
        assert.equal(r.hitTest(13, 14, 5), true);
        assert.equal(r.hitTest(10, 16, 5), false);
    });
});

describe('Rect.hitTestFill', () => {
    /**
     * 塗られた標準の矩形（頂点(0,0)・(100,0)・(100,50)・(0,50)）を作る。
     * @returns {Rect} 塗り色`#ff0000`の矩形
     */
    function makeFilledRect() {
        return new Rect(0, 0, 100, 50, '#000000', 2, '#ff0000');
    }

    it('塗られた矩形の内側で真・外側で偽', () => {
        const r = makeFilledRect();
        assert.equal(r.hitTestFill(50, 25), true);
        assert.equal(r.hitTestFill(1, 1), true);
        assert.equal(r.hitTestFill(-1, 25), false);
        assert.equal(r.hitTestFill(101, 25), false);
        assert.equal(r.hitTestFill(50, 51), false);
        assert.equal(r.hitTestFill(50, -1), false);
    });

    it('辺の上と頂点の上は偽（輪郭の当たりが受け持つ）', () => {
        const r = makeFilledRect();
        assert.equal(r.hitTestFill(50, 0), false);
        assert.equal(r.hitTestFill(100, 25), false);
        assert.equal(r.hitTestFill(50, 50), false);
        assert.equal(r.hitTestFill(0, 25), false);
        assert.equal(r.hitTestFill(0, 0), false);
        assert.equal(r.hitTestFill(100, 50), false);
        assert.equal(r.hitTest(50, 0, 5), true);
    });

    it('fillColorがnullなら内側でも偽', () => {
        assert.equal(makeRect().hitTestFill(50, 25), false);
    });

    it('strokeColorがnullでも塗られていれば真', () => {
        const r = new Rect(0, 0, 100, 50, null, 2, '#00ff00');
        assert.equal(r.hitTestFill(50, 25), true);
    });

    it('許容誤差を受け取らず、外側は輪郭の近くでも偽', () => {
        const r = makeFilledRect();
        assert.equal(r.hitTestFill(103, 25), false);
        assert.equal(r.hitTest(103, 25, 5), true);
    });

    it('頂点を動かした矩形：菱形は軸平行でなくても形の内側で判定する', () => {
        const r = makeFilledRect();
        r.setVertex(0, 50, 0);
        r.setVertex(1, 100, 25);
        r.setVertex(2, 50, 50);
        r.setVertex(3, 0, 25);
        assert.equal(r.hitTestFill(50, 25), true);
        assert.equal(r.hitTestFill(5, 2), false);
        assert.equal(r.hitTestFill(95, 48), false);
    });

    it('頂点を動かした矩形：凹の形のくぼみは偽', () => {
        const r = new Rect(0, 0, 100, 100, '#000000', 2, '#ff0000');
        r.setVertex(2, 20, 20);
        assert.equal(r.hitTestFill(50, 10), true);
        assert.equal(r.hitTestFill(10, 50), true);
        assert.equal(r.hitTestFill(60, 60), false);
    });

    it('頂点を動かした矩形：自己交差（蝶ネクタイ形）の2つの三角形の内側は真で左右のすき間は偽', () => {
        const r = new Rect(0, 0, 100, 100, '#000000', 2, '#ff0000');
        r.setVertex(2, 0, 100);
        r.setVertex(3, 100, 100);
        assert.deepEqual(r.points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 100 }, { x: 100, y: 100 }]);
        assert.equal(r.hitTestFill(50, 20), true);
        assert.equal(r.hitTestFill(50, 80), true);
        assert.equal(r.hitTestFill(10, 50), false);
        assert.equal(r.hitTestFill(90, 50), false);
    });

    it('translate後は移動先で真・元の位置で偽', () => {
        const r = makeFilledRect();
        r.translate(200, 100);
        assert.equal(r.hitTestFill(250, 125), true);
        assert.equal(r.hitTestFill(50, 25), false);
    });

    it('toJSON→fromJSONの往復後も同じ結果', () => {
        const r = makeFilledRect();
        r.setVertex(2, 80, 40);
        const restored = Rect.fromJSON(r.toJSON());
        for (const [x, y] of [[50, 25], [90, 45], [-5, 25], [50, 0], [10, 40]]) {
            assert.equal(restored.hitTestFill(x, y), r.hitTestFill(x, y));
        }
        assert.equal(restored.hitTestFill(50, 25), true);
    });

    it('塗られている条件がtoDrawElement()の塗る条件と一致する', () => {
        for (const fillColor of ['#ff0000', null]) {
            const r = new Rect(0, 0, 100, 50, '#000000', 2, fillColor);
            const el = r.toDrawElement();
            const exporterFills = typeof el.fillColor === 'string' && el.kind === 'polyline' && el.closed === true;
            assert.equal(r.hitTestFill(50, 25), exporterFills);
        }
    });
});

describe('Rect.intersectsRect', () => {
    it('辺に掛かる矩形・全体を含む矩形は true', () => {
        const r = makeRect();
        assert.equal(r.intersectsRect(90, 10, 110, 20), true);
        assert.equal(r.intersectsRect(-10, -10, 110, 60), true);
    });

    it('塗り内部だけを囲む矩形は false', () => {
        assert.equal(makeRect().intersectsRect(10, 10, 90, 40), false);
    });

    it('完全に外れる矩形は false', () => {
        assert.equal(makeRect().intersectsRect(200, 200, 300, 300), false);
    });

    it('境界に接する（辺・角）は true', () => {
        const r = makeRect();
        assert.equal(r.intersectsRect(100, 10, 110, 20), true);
        assert.equal(r.intersectsRect(-10, 50, 0, 60), true);
    });

    it('境界のわずか外は false', () => {
        assert.equal(makeRect().intersectsRect(100.5, 10, 110, 20), false);
    });

    it('頂点を動かした後（4頂点の自由変形）の辺で判定する', () => {
        const r = makeRect();
        r.setVertex(2, 200, 100);
        assert.equal(r.intersectsRect(95, 20, 105, 30), false);
        assert.equal(r.intersectsRect(145, 45, 155, 55), true);
    });

    it('平行移動の後の矩形で判定する', () => {
        const r = makeRect();
        r.translate(10, 10);
        assert.equal(r.intersectsRect(40, -5, 60, 5), false);
        assert.equal(r.intersectsRect(40, 5, 60, 15), true);
    });

    it('縮退（4点が同じ位置）は点の内包判定になる', () => {
        const r = new Rect(10, 10, 10, 10);
        assert.equal(r.intersectsRect(0, 0, 20, 20), true);
        assert.equal(r.intersectsRect(11, 11, 20, 20), false);
    });
});

describe('Rect.fromJSON のエラー文', () => {
    it('正常なデータは例外を投げず、座標・色・太さ・idを復元する', () => {
        const rect = Rect.fromJSON(makeValidData());
        assert.deepEqual(rect.toJSON(), makeValidData());
    });

    it('オブジェクトでない入力は拒否する', () => {
        for (const bad of [null, [], 'rect', 42, undefined]) {
            assertFromJSONError(bad, '図形データがオブジェクトではありません');
        }
    });

    it('種別の不一致は拒否する', () => {
        const other = makeValidData();
        other.type = 'line';
        assertFromJSONError(other, "図形種別が'rect'ではありません（line）");
        const noType = makeValidData();
        delete noType.type;
        assertFromJSONError(noType, "図形種別が'rect'ではありません（undefined）");
    });

    it('頂点数の不一致は拒否する', () => {
        const few = makeValidData();
        few.points = few.points.slice(0, 3);
        assertFromJSONError(few, 'pointsが4要素の配列ではありません');
        const many = makeValidData();
        many.points.push({ x: 0, y: 0 });
        assertFromJSONError(many, 'pointsが4要素の配列ではありません');
        const none = makeValidData();
        delete none.points;
        assertFromJSONError(none, 'pointsが4要素の配列ではありません');
        const notArray = makeValidData();
        notArray.points = {};
        assertFromJSONError(notArray, 'pointsが4要素の配列ではありません');
    });

    it('頂点の座標が有限の数値でなければ、何番目かを添えて拒否する', () => {
        const nan = makeValidData();
        nan.points[3] = { x: 0, y: NaN };
        assertFromJSONError(nan, 'points[3]のx・yが有限の数値ではありません');
        const isNull = makeValidData();
        isNull.points[0] = null;
        assertFromJSONError(isNull, 'points[0]のx・yが有限の数値ではありません');
        const str = makeValidData();
        str.points[0] = { x: '1', y: 0 };
        assertFromJSONError(str, 'points[0]のx・yが有限の数値ではありません');
        const inf = makeValidData();
        inf.points[0] = { x: Infinity, y: 0 };
        assertFromJSONError(inf, 'points[0]のx・yが有限の数値ではありません');
    });

    it('strokeColorが文字列でなければ拒否する', () => {
        const num = makeValidData();
        num.strokeColor = 123;
        assertFromJSONError(num, 'strokeColorが文字列またはnullではありません');
        const none = makeValidData();
        delete none.strokeColor;
        assertFromJSONError(none, 'strokeColorが文字列またはnullではありません');
    });

    it('strokeWidthが正の有限の数値でなければ拒否する', () => {
        for (const bad of [0, -1, NaN, Infinity, '2', null]) {
            const data = makeValidData();
            data.strokeWidth = bad;
            assertFromJSONError(data, 'strokeWidthが正の有限の数値ではありません');
        }
    });

    it('strokeColor: nullの図形データを受理する（線なし）', () => {
        const data = makeValidData();
        data.strokeColor = null;
        assert.equal(Rect.fromJSON(data).toJSON().strokeColor, null);
    });

    it('strokeWidthのキーが無い図形データを受理し、2pxとして読む', () => {
        const data = makeValidData();
        delete data.strokeWidth;
        assert.equal(Rect.fromJSON(data).toJSON().strokeWidth, 2);
    });

    it('検査の順序：種別 → 頂点数 → 頂点（小さい番号が先）→ strokeColor → strokeWidth', () => {
        const typeAndCount = makeValidData();
        typeAndCount.type = 'line';
        typeAndCount.points = [];
        assertFromJSONError(typeAndCount, "図形種別が'rect'ではありません（line）");

        const countAndColor = makeValidData();
        countAndColor.points = [];
        countAndColor.strokeColor = 123;
        assertFromJSONError(countAndColor, 'pointsが4要素の配列ではありません');

        const bothPoints = makeValidData();
        bothPoints.points[0] = { x: NaN, y: 0 };
        bothPoints.points[1] = { x: 0, y: NaN };
        assertFromJSONError(bothPoints, 'points[0]のx・yが有限の数値ではありません');

        const pointAndColor = makeValidData();
        pointAndColor.points[3] = { x: 0, y: NaN };
        pointAndColor.strokeColor = 123;
        assertFromJSONError(pointAndColor, 'points[3]のx・yが有限の数値ではありません');

        const colorAndWidth = makeValidData();
        colorAndWidth.strokeColor = 123;
        colorAndWidth.strokeWidth = 0;
        assertFromJSONError(colorAndWidth, 'strokeColorが文字列またはnullではありません');
    });
});

describe('Rect.fromJSON の fillColor', () => {
    it('文字列・nullを受理し、キーなしはnullとして読む', () => {
        const str = makeValidData();
        str.fillColor = '#ff0000';
        assert.equal(Rect.fromJSON(str).toJSON().fillColor, '#ff0000');
        const nul = makeValidData();
        nul.fillColor = null;
        assert.equal(Rect.fromJSON(nul).toJSON().fillColor, null);
        const none = makeValidData();
        delete none.fillColor;
        assert.equal(Rect.fromJSON(none).toJSON().fillColor, null);
    });

    it('文字列・null以外は拒否する', () => {
        for (const bad of [1, true, {}, []]) {
            const data = makeValidData();
            data.fillColor = bad;
            assertFromJSONError(data, 'fillColorが文字列またはnullではありません');
        }
    });

    it('検査の順序：strokeWidth・strokeColorの不正がfillColorの不正より先', () => {
        const widthAndFill = makeValidData();
        widthAndFill.strokeWidth = 0;
        widthAndFill.fillColor = 1;
        assertFromJSONError(widthAndFill, 'strokeWidthが正の有限の数値ではありません');
        const colorAndFill = makeValidData();
        colorAndFill.strokeColor = 123;
        colorAndFill.fillColor = 1;
        assertFromJSONError(colorAndFill, 'strokeColorが文字列またはnullではありません');
    });

    it('strokeWidthのキーなしはfromJSONの結果で2になる', () => {
        const data = makeValidData();
        delete data.strokeWidth;
        const rect = Rect.fromJSON(data);
        assert.equal(rect.strokeWidth, 2);
        assert.equal(rect.toJSON().strokeWidth, 2);
    });
});

describe('Rect.toJSON / toDrawElement の fillColor', () => {
    it('toJSONのキー順', () => {
        assert.deepEqual(Object.keys(new Rect(0, 0, 1, 1).toJSON()),
            ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'fillColor']);
    });

    it('fillColorを持つ矩形の往復でfillColorが保持される', () => {
        const rect = new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00');
        rect.id = 'R1';
        const restored = Rect.fromJSON(rect.toJSON());
        assert.deepEqual(restored.toJSON(), rect.toJSON());
        assert.equal(restored.fillColor, '#00ff00');
    });

    it('toDrawElementのキー順（polyline）', () => {
        assert.deepEqual(Object.keys(new Rect(0, 0, 1, 1).toDrawElement()),
            ['kind', 'points', 'closed', 'strokeColor', 'strokeWidth', 'fillColor']);
    });

    it('toDrawElementのfillColorは図形の値（nullも）、strokeColor: nullはそのまま', () => {
        assert.equal(new Rect(0, 0, 1, 1).toDrawElement().fillColor, null);
        const filled = new Rect(0, 0, 1, 1, '#ff0000', 2, '#00ff00').toDrawElement();
        assert.equal(filled.fillColor, '#00ff00');
        const noStroke = new Rect(0, 0, 1, 1, null, 2, '#00ff00').toDrawElement();
        assert.equal(noStroke.strokeColor, null);
        assert.equal(noStroke.fillColor, '#00ff00');
    });
});

describe('Rect.getHandlePosition', () => {
    const NAMES = ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'];

    it('4隅の位置を返す（頂点を動かした後もその頂点の位置）', () => {
        const rect = makeRect();
        assert.deepEqual(rect.getHandlePosition('topLeft'), { x: 0, y: 0 });
        assert.deepEqual(rect.getHandlePosition('topRight'), { x: 100, y: 0 });
        assert.deepEqual(rect.getHandlePosition('bottomRight'), { x: 100, y: 50 });
        assert.deepEqual(rect.getHandlePosition('bottomLeft'), { x: 0, y: 50 });
        rect.setVertex(2, 130, 70);
        assert.deepEqual(rect.getHandlePosition('bottomRight'), { x: 130, y: 70 });
        assert.deepEqual(rect.getHandlePosition('topLeft'), { x: 0, y: 0 });
    });

    it('未知の名前・null・undefined・文字列以外はnull', () => {
        const rect = makeRect();
        for (const name of ['move', 'start', 'unknown', '', 'TOPLEFT', null, undefined, 0, 1, 2, {}, [], true,
            ['topLeft'], new String('topLeft'), { toString() { return 'topLeft'; } }]) {
            assert.equal(rect.getHandlePosition(name), null);
        }
    });

    it("Object.prototypeのキー名（'constructor'・'toString'・'__proto__'等）で例外なくnull", () => {
        const rect = makeRect();
        for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf']) {
            assert.doesNotThrow(() => rect.getHandlePosition(name));
            assert.equal(rect.getHandlePosition(name), null);
        }
    });

    it('戻り値を書き換えても図形は変わらず、毎回新しいオブジェクト', () => {
        const rect = makeRect();
        const pos = rect.getHandlePosition('topRight');
        pos.x = 999;
        pos.y = 999;
        assert.deepEqual(rect.points[1], { x: 100, y: 0 });
        assert.notEqual(rect.getHandlePosition('topRight'), rect.getHandlePosition('topRight'));
        assert.notEqual(rect.getHandlePosition('topRight'), rect.points[1]);
    });

    it('返した位置をhitTestHandleへ渡すと同じ名前が返る', () => {
        const rect = makeRect();
        rect.setVertex(2, 130, 70);
        for (const name of NAMES) {
            const pos = rect.getHandlePosition(name);
            assert.equal(rect.hitTestHandle(pos.x, pos.y, 1), name);
        }
    });
});

describe('Rect.getVertexHandleNames', () => {
    it('頂点のハンドル名の一覧を決まった並びで返す', () => {
        assert.deepEqual(new Rect(0, 0, 100, 50).getVertexHandleNames(), ['topLeft', 'topRight', 'bottomRight', 'bottomLeft']);
    });

    it('毎回新しい配列を返し、書き換えても図形は変わらない', () => {
        const shape = new Rect(0, 0, 100, 50);
        const before = JSON.stringify(shape.toJSON());
        const names = shape.getVertexHandleNames();
        names.push('extra');
        names.length = 0;
        assert.notEqual(shape.getVertexHandleNames(), names);
        assert.deepEqual(shape.getVertexHandleNames(), ['topLeft', 'topRight', 'bottomRight', 'bottomLeft']);
        assert.equal(JSON.stringify(shape.toJSON()), before);
    });

    it('一覧の各名前が頂点の番号と位置に解決できる', () => {
        const shape = new Rect(0, 0, 100, 50);
        shape.getVertexHandleNames().forEach((name, i) => {
            assert.equal(shape.getVertexIndexForHandle(name), i);
            const pos = shape.getHandlePosition(name);
            assert.notEqual(pos, null);
            assert.equal(typeof pos.x, 'number');
            assert.equal(typeof pos.y, 'number');
        });
    });
});

describe('Rect.createTransformed', () => {
    const FLIP_X = { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    it('縦横別の倍率を動かない点(10, 20)まわりに当てる（スタイル・id・typeは同じ）', () => {
        const shape = new Rect(10, 20, 30, 50, '#112233', 5, '#445566');
        shape.id = 's1';
        const t = { a: 2, b: 0, c: 0, d: 3, e: 10 - 2 * 10, f: 20 - 3 * 20 };
        const out = shape.createTransformed(t);
        assert.deepEqual(out.toJSON(), { type: 'rect', id: 's1', points: [{ x: 10, y: 20 }, { x: 50, y: 20 }, { x: 50, y: 110 }, { x: 10, y: 110 }], strokeColor: '#112233', strokeWidth: 5, fillColor: '#445566' });
        assert.equal(out.id, 's1');
        assert.equal(out.type, shape.type);
        assert.equal(out.strokeWidth, 5);
    });
    it('変形後のtoDrawElement()の形の座標・線の太さ・色・塗りが期待どおり', () => {
        const shape = new Rect(10, 20, 30, 50, '#112233', 5, '#445566');
        shape.id = 's1';
        const out = shape.createTransformed({ a: 2, b: 0, c: 0, d: 3, e: -10, f: -40 });
        assert.deepEqual(out.toDrawElement(), { kind: 'polyline', points: [{ x: 10, y: 20 }, { x: 50, y: 20 }, { x: 50, y: 110 }, { x: 10, y: 110 }], closed: true, strokeColor: '#112233', strokeWidth: 5, fillColor: '#445566' });
    });
    it('裏返し（横・縦・両方）で頂点が写る', () => {
        const shape = new Rect(10, 20, 30, 50, '#112233', 5, '#445566');
        const flipped = shape.createTransformed(FLIP_X);
        assert.deepEqual(flipped.toJSON().points, [{ x: -10, y: 20 }, { x: -30, y: 20 }, { x: -30, y: 50 }, { x: -10, y: 50 }]);
        const both = shape.createTransformed({ a: -1, b: 0, c: 0, d: -1, e: 0, f: 0 });
        assert.deepEqual(both.toJSON().points, shape.toJSON().points.map((p) => ({ x: -p.x, y: -p.y })));
        const vflip = shape.createTransformed({ a: 1, b: 0, c: 0, d: -1, e: 0, f: 0 });
        assert.deepEqual(vflip.toJSON().points, shape.toJSON().points.map((p) => ({ x: p.x, y: -p.y })));
    });
    it('自身は変わらず、戻り値と頂点を共有しない', () => {
        const shape = new Rect(10, 20, 30, 50, '#112233', 5, '#445566');
        const before = JSON.stringify(shape.toJSON());
        const out = shape.createTransformed({ a: 2, b: 0, c: 0, d: 2, e: 1, f: 1 });
        assert.equal(JSON.stringify(shape.toJSON()), before);
        assert.notEqual(out, shape);
        const outDraw = out.toDrawElement();
        outDraw.points[0].x = 999;
        out.translate(5, 5);
        assert.equal(JSON.stringify(shape.toJSON()), before);
    });
    it('同じ自身から2回作っても2回目は1回目の影響を受けない', () => {
        const shape = new Rect(10, 20, 30, 50, '#112233', 5, '#445566');
        const t = { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 };
        const first = shape.createTransformed(t);
        first.translate(100, 100);
        const second = shape.createTransformed(t);
        assert.deepEqual(second.toJSON().points, [{ x: 20, y: 40 }, { x: 60, y: 40 }, { x: 60, y: 100 }, { x: 20, y: 100 }]);
        assert.deepEqual(first.toJSON().points, [{ x: 120, y: 140 }, { x: 160, y: 140 }, { x: 160, y: 200 }, { x: 120, y: 200 }]);
    });
    it('回転を含む一般の変換でも頂点が写る', () => {
        const shape = new Rect(10, 20, 30, 50, '#112233', 5, '#445566');
        const out = shape.createTransformed({ a: 0, b: 1, c: -1, d: 0, e: 0, f: 0 });
        assert.deepEqual(out.toJSON().points, shape.toJSON().points.map((p) => ({ x: -p.y, y: p.x })));
    });
});

describe('Rect.createTransformed（回転・Phase 10-02）', () => {
    const ROTATE_90 = { a: 0, b: 1, c: -1, d: 0, e: 0, f: 0 };
    const COS = Math.cos(Math.PI / 6);
    const SIN = Math.sin(Math.PI / 6);
    const ROTATE_30 = { a: COS, b: SIN, c: -SIN, d: COS, e: 5, f: -7 };
    /**
     * 点を30°回して(5, -7)だけ動かした位置を返す（ROTATE_30の式）。
     * @param {{x: number, y: number}} p - 元の点
     * @returns {{x: number, y: number}} 写した点
     */
    const rotate30 = (p) => ({ x: COS * p.x - SIN * p.y + 5, y: SIN * p.x + COS * p.y - 7 });
    it('90°回転（ちょうど）の点が厳密に写り、種別・id・線の太さ・色は変わらない', () => {
        const shape = new Rect(10, 20, 30, 50, '#112233', 5, '#445566');
        shape.id = 's1';
        const out = shape.createTransformed(ROTATE_90);
        assert.deepEqual(out.toJSON().points, shape.toJSON().points.map((p) => ({ x: -p.y, y: p.x })));
        assert.deepEqual(out.toDrawElement().points, shape.toDrawElement().points.map((p) => ({ x: -p.y, y: p.x })));
        assert.equal(out.toDrawElement().kind, 'polyline');
        assert.equal(out.type, shape.type);
        assert.equal(out.id, 's1');
        assert.equal(out.strokeColor, '#112233');
        assert.equal(out.strokeWidth, 5);
        assert.equal(out.fillColor, '#445566');
    });
    it('一般の角度（30°と平行移動）の点が写り（許容量1e-9）、線の太さ・色・idは変わらない', () => {
        const shape = new Rect(10, 20, 30, 50, '#112233', 5, '#445566');
        shape.id = 's1';
        const before = JSON.stringify(shape.toJSON());
        const out = shape.createTransformed(ROTATE_30);
        const expected = shape.toJSON().points.map(rotate30);
        const actual = out.toJSON().points;
        assert.equal(actual.length, expected.length);
        actual.forEach((p, i) => {
            assert.ok(Math.abs(p.x - expected[i].x) < 1e-9);
            assert.ok(Math.abs(p.y - expected[i].y) < 1e-9);
        });
        assert.equal(out.strokeWidth, 5);
        assert.equal(out.strokeColor, '#112233');
        assert.equal(out.id, 's1');
        assert.equal(JSON.stringify(shape.toJSON()), before);
    });
});

/**
 * 線の位置の検証用に、save・restore・clip・rect を含めて呼び出し・代入を順に記録する偽のctxを作る。
 * @returns {{ctx: Object, log: Array}} 偽のctxと、記録の配列（呼び出しは`['name', ...args]`、代入は`['set:name', value]`）
 */
function makeStrokePositionCtx() {
    const log = [];
    const ctx = {};
    for (const name of ['beginPath', 'moveTo', 'lineTo', 'closePath', 'fill', 'stroke', 'save', 'restore', 'clip', 'rect']) {
        ctx[name] = (...args) => { log.push([name, ...args]); };
    }
    for (const name of ['strokeStyle', 'lineWidth', 'fillStyle']) {
        Object.defineProperty(ctx, name, {
            set(value) { log.push(['set:' + name, value]); },
            get() { return undefined; },
        });
    }
    return { ctx, log };
}

describe('Rect の線の位置（strokePosition）', () => {
    const path = [['moveTo', 1, 2], ['lineTo', 3, 2], ['lineTo', 3, 4], ['lineTo', 1, 4], ['closePath']];

    it('既定は\'center\'で、toJSON・toDrawElementにキーが無い', () => {
        const rect = new Rect(1, 2, 3, 4);
        assert.equal(rect.strokePosition, 'center');
        assert.equal('strokePosition' in rect.toJSON(), false);
        assert.equal('strokePosition' in rect.toDrawElement(), false);
    });

    it('不正な値はコンストラクタで\'center\'になる', () => {
        assert.equal(new Rect(1, 2, 3, 4, '#000000', 2, null, 'middle').strokePosition, 'center');
    });

    it('内側・外側はtoJSON・toDrawElementでstrokeWidthの直後にキーが出る', () => {
        for (const position of ['inside', 'outside']) {
            const rect = new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00', position);
            assert.deepEqual(Object.keys(rect.toJSON()), ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'strokePosition', 'fillColor']);
            assert.equal(rect.toJSON().strokePosition, position);
            assert.deepEqual(Object.keys(rect.toDrawElement()), ['kind', 'points', 'closed', 'strokeColor', 'strokeWidth', 'strokePosition', 'fillColor']);
            assert.equal(rect.toDrawElement().strokePosition, position);
        }
    });

    it('fromJSON(toJSON())の往復で保たれる', () => {
        for (const position of ['inside', 'center', 'outside']) {
            const rect = new Rect(1, 2, 3, 4, '#ff0000', 5, null, position);
            assert.equal(Rect.fromJSON(rect.toJSON()).strokePosition, position);
        }
    });

    it('createTransformedで保たれる', () => {
        const rect = new Rect(1, 2, 3, 4, '#ff0000', 5, null, 'outside');
        const transformed = rect.createTransformed({ a: 2, b: 0, c: 0, d: 2, e: 1, f: 1 });
        assert.equal(transformed.strokePosition, 'outside');
    });

    it('fromJSONは\'center\'を受け、キーなしは\'center\'', () => {
        const data = makeValidData();
        data.strokePosition = 'center';
        assert.equal(Rect.fromJSON(data).strokePosition, 'center');
        assert.equal(Rect.fromJSON(makeValidData()).strokePosition, 'center');
    });

    it('fromJSONは\'middle\'・null・1をエラーにする', () => {
        for (const bad of ['middle', null, 1]) {
            const data = makeValidData();
            data.strokePosition = bad;
            assertFromJSONError(data, "strokePositionが'inside'・'center'・'outside'のいずれでもありません");
        }
    });

    it('draw: 中央は今までと同じ命令', () => {
        const { ctx, log } = makeStrokePositionCtx();
        new Rect(1, 2, 3, 4, '#ff0000', 5, null, 'center').draw(ctx);
        assert.deepEqual(log, [['beginPath'], ...path, ['set:strokeStyle', '#ff0000'], ['set:lineWidth', 5], ['stroke']]);
    });

    it('draw: 内側はsave → clip() → 倍の太さ → stroke → restore（塗りの後）', () => {
        const { ctx, log } = makeStrokePositionCtx();
        new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00', 'inside').draw(ctx);
        assert.deepEqual(log, [
            ['beginPath'], ...path,
            ['set:fillStyle', '#00ff00'], ['fill'],
            ['save'], ['clip'], ['set:strokeStyle', '#ff0000'], ['set:lineWidth', 10], ['stroke'], ['restore'],
        ]);
    });

    it('draw: 外側はsave → rect → clip(evenodd) → beginPath → 輪郭の組み立て直し → 倍の太さ → stroke → restore', () => {
        const { ctx, log } = makeStrokePositionCtx();
        new Rect(1, 2, 3, 4, '#ff0000', 5, null, 'outside').draw(ctx);
        assert.deepEqual(log, [
            ['beginPath'], ...path,
            ['save'], ['rect', -1e6, -1e6, 2e6, 2e6], ['clip', 'evenodd'], ['beginPath'], ...path,
            ['set:strokeStyle', '#ff0000'], ['set:lineWidth', 10], ['stroke'], ['restore'],
        ]);
    });
});

describe('Rect の線の端・角（strokeCap・strokeJoin）', () => {
    it('既定は\'butt\'・\'miter\'で、toJSON・toDrawElementにキーが無い', () => {
        const rect = new Rect(1, 2, 3, 4);
        assert.equal(rect.strokeCap, 'butt');
        assert.equal(rect.strokeJoin, 'miter');
        for (const out of [rect.toJSON(), rect.toDrawElement()]) {
            assert.equal('strokeCap' in out, false);
            assert.equal('strokeJoin' in out, false);
        }
    });

    it('不正な値はコンストラクタで初期値になる', () => {
        const rect = new Rect(1, 2, 3, 4, '#000000', 2, null, 'center', { strokeCap: 'Round', strokeJoin: null });
        assert.equal(rect.strokeCap, 'butt');
        assert.equal(rect.strokeJoin, 'miter');
    });

    it('キーは線の位置の後・fillColorの前に出る（内側では線の位置の直後）', () => {
        const caps = { strokeCap: 'round', strokeJoin: 'bevel' };
        const center = new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00', 'center', caps);
        assert.deepEqual(Object.keys(center.toJSON()), ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'strokeCap', 'strokeJoin', 'fillColor']);
        assert.deepEqual(Object.keys(center.toDrawElement()), ['kind', 'points', 'closed', 'strokeColor', 'strokeWidth', 'strokeCap', 'strokeJoin', 'fillColor']);
        const inside = new Rect(1, 2, 3, 4, '#ff0000', 5, '#00ff00', 'inside', caps);
        assert.deepEqual(Object.keys(inside.toJSON()), ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'strokePosition', 'strokeCap', 'strokeJoin', 'fillColor']);
        assert.deepEqual(Object.keys(inside.toDrawElement()), ['kind', 'points', 'closed', 'strokeColor', 'strokeWidth', 'strokePosition', 'strokeCap', 'strokeJoin', 'fillColor']);
        assert.equal(inside.toJSON().strokeCap, 'round');
        assert.equal(inside.toDrawElement().strokeJoin, 'bevel');
    });

    it('片方だけ初期値でないときはそのキーだけ出る', () => {
        const rect = new Rect(1, 2, 3, 4, '#000000', 2, null, 'center', { strokeCap: 'square' });
        assert.equal(rect.toJSON().strokeCap, 'square');
        assert.equal('strokeJoin' in rect.toJSON(), false);
    });

    it('fromJSON(toJSON())の往復で保たれる（端は効かない形でも保つ）', () => {
        const rect = new Rect(1, 2, 3, 4, '#ff0000', 5, null, 'center', { strokeCap: 'square', strokeJoin: 'round' });
        const restored = Rect.fromJSON(rect.toJSON());
        assert.equal(restored.strokeCap, 'square');
        assert.equal(restored.strokeJoin, 'round');
    });

    it('createTransformedで保たれる', () => {
        const rect = new Rect(1, 2, 3, 4, '#ff0000', 5, null, 'center', { strokeCap: 'round', strokeJoin: 'bevel' });
        const transformed = rect.createTransformed({ a: 2, b: 0, c: 0, d: 2, e: 1, f: 1 });
        assert.equal(transformed.strokeCap, 'round');
        assert.equal(transformed.strokeJoin, 'bevel');
    });

    it('fromJSONは\'butt\'・\'miter\'を受け、キーなしは初期値', () => {
        const data = makeValidData();
        data.strokeCap = 'butt';
        data.strokeJoin = 'miter';
        const rect = Rect.fromJSON(data);
        assert.equal(rect.strokeCap, 'butt');
        assert.equal(rect.strokeJoin, 'miter');
        const plain = Rect.fromJSON(makeValidData());
        assert.equal(plain.strokeCap, 'butt');
        assert.equal(plain.strokeJoin, 'miter');
    });

    it('fromJSONは不正な端・角をエラーにする', () => {
        for (const bad of ['Round', null, 1, 'miter']) {
            const data = makeValidData();
            data.strokeCap = bad;
            assertFromJSONError(data, "strokeCapが'butt'・'round'・'square'のいずれでもありません");
        }
        for (const bad of ['Round', null, 1, 'square']) {
            const data = makeValidData();
            data.strokeJoin = bad;
            assertFromJSONError(data, "strokeJoinが'miter'・'round'・'bevel'のいずれでもありません");
        }
    });

    it('getStrokeCapJoinUse()は{cap: false, join: true}', () => {
        assert.deepEqual(new Rect(1, 2, 3, 4).getStrokeCapJoinUse(), { cap: false, join: true });
    });
});

/**
 * 呼び出しとプロパティ代入を順に記録する偽のctxを作る（`lineCap`・`lineJoin`の設定を確かめる用。`save`などの命令も記録する）。
 * @returns {{ctx: object, log: Array<Array<*>>}} 偽のctxと記録（要素は[名前, ...引数]または['set:名前', 値]）
 */
function makeCapJoinCtx() {
    const log = [];
    const ctx = new Proxy({}, {
        get: (_target, name) => (...args) => { log.push([String(name), ...args]); },
        set: (_target, name, value) => { log.push([`set:${String(name)}`, value]); return true; }
    });
    return { ctx, log };
}

/**
 * 記録から線に関わる設定と命令だけを取り出す。
 * @param {Array<Array<*>>} log - 記録
 * @returns {Array<Array<*>>} `lineCap`・`lineJoin`・`strokeStyle`・`stroke`だけの記録
 */
function capJoinEntries(log) {
    return log.filter((e) => ['set:lineCap', 'set:lineJoin', 'set:strokeStyle', 'stroke'].includes(e[0]));
}

describe('Rect: 線の端・角で描く', () => {
    it('端・角を strokeStyle の前に設定し、描いた後に既定値へ戻す', () => {
        const { ctx, log } = makeCapJoinCtx();
        new Rect(0, 0, 40, 30, '#112233', 3, null, 'center', { strokeCap: 'round', strokeJoin: 'bevel' }).draw(ctx);
        assert.deepEqual(capJoinEntries(log), [
            ['set:lineCap', 'round'], ['set:lineJoin', 'bevel'], ['set:strokeStyle', '#112233'], ['stroke'],
            ['set:lineCap', 'butt'], ['set:lineJoin', 'miter']
        ]);
    });

    it('初期値の図形は切り落とし・とがった角を設定して描き、既定値のまま残す', () => {
        const { ctx, log } = makeCapJoinCtx();
        new Rect(0, 0, 40, 30, '#112233', 3, null).draw(ctx);
        const entries = capJoinEntries(log);
        assert.deepEqual(entries[0], ['set:lineCap', 'butt']);
        assert.deepEqual(entries[1], ['set:lineJoin', 'miter']);
        assert.deepEqual(entries.slice(-2), [['set:lineCap', 'butt'], ['set:lineJoin', 'miter']]);
    });

    it('線なしの図形は端・角を設定しない', () => {
        const { ctx, log } = makeCapJoinCtx();
        new Rect(0, 0, 40, 30, null, 3, '#abcdef', 'center', { strokeCap: 'round', strokeJoin: 'bevel' }).draw(ctx);
        assert.deepEqual(capJoinEntries(log), []);
    });

    it('内側は端・角が clip の後・strokeStyle の前に入り、既定値へ戻す命令は出さない（restoreで戻る）', () => {
        const { ctx, log } = makeCapJoinCtx();
        new Rect(0, 0, 40, 30, '#112233', 3, null, 'inside', { strokeCap: 'round', strokeJoin: 'bevel' }).draw(ctx);
        const names = log.map((e) => e[0]);
        const clipIndex = names.indexOf('clip');
        assert.ok(clipIndex >= 0);
        assert.deepEqual(log.slice(clipIndex + 1, clipIndex + 3), [['set:lineCap', 'round'], ['set:lineJoin', 'bevel']]);
        assert.equal(names[clipIndex + 3], 'set:strokeStyle');
        assert.equal(log.filter((e) => e[0] === 'set:lineCap').length, 1);
    });
});
