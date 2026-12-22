/**
 * 責務: 直線（Line）の当たり判定・塗れる形か（isFillable）・偽のctxによる描画命令・図形データとの相互変換
 * （fromJSONの受理と不正なデータのエラー文・toJSON・toDrawElement）・ハンドル位置の照会（getHandlePosition）・頂点のハンドル名の一覧（getVertexHandleNames）・変形を当てた新しい図形の生成（createTransformed）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 正常な直線の図形データ（idを入れたtoJSON()の戻り値）を返す。呼ぶたびに新しいオブジェクトを返す。
 * @returns {{type: string, id: string, points: {x: number, y: number}[], strokeColor: string|null, strokeWidth: number, fillColor: string|null}} 正常な図形データ
 */
function makeValidData() {
    const data = new Line(0, 0, 100, 0).toJSON();
    data.id = 'shape-1';
    return data;
}

/**
 * Line.fromJSONが指定の図形データでErrorを投げ、メッセージが「Line.fromJSON: 理由」の全文と一致することを確かめる。
 * @param {*} data - fromJSONへ渡す図形データ
 * @param {string} reason - 「Line.fromJSON: 」の後ろに続く理由
 * @returns {void}
 */
function assertFromJSONError(data, reason) {
    assert.throws(() => Line.fromJSON(data), { name: 'Error', message: 'Line.fromJSON: ' + reason });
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

describe('Line.isClosedOutline', () => {
    it('常にfalse。塗りの有無で変わらない', () => {
        assert.equal(new Line(0, 0, 1, 1).isClosedOutline(), false);
        assert.equal(new Line(0, 0, 1, 1, '#000', 2, '#ff0000').isClosedOutline(), false);
    });
});

describe('Line.isFillable とコンストラクタ', () => {
    it('isFillable()は常にtrue（塗りの欄の対象）。塗りの有無で変わらない', () => {
        assert.equal(new Line(0, 0, 1, 1).isFillable(), true);
        assert.equal(new Line(0, 0, 1, 1, '#000', 2, '#ff0000').isFillable(), true);
    });

    it('既定のfillColorはnullで、既存の引数の位置・既定値は変わらない', () => {
        const line = new Line(1, 2, 3, 4);
        assert.equal(line.fillColor, null);
        assert.equal(line.strokeColor, '#000000');
        assert.equal(line.strokeWidth, 2);
        const styled = new Line(1, 2, 3, 4, '#ff0000', 5, '#00ff00');
        assert.equal(styled.strokeColor, '#ff0000');
        assert.equal(styled.strokeWidth, 5);
        assert.equal(styled.fillColor, '#00ff00');
    });
});

describe('Line.draw の描画命令', () => {
    it('塗りなし線ありは従来と同じ命令列', () => {
        const { ctx, log } = makeRecordingCtx();
        new Line(1, 2, 3, 4, '#ff0000', 5).draw(ctx);
        assert.deepEqual(log, [
            ['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 4],
            ['set:strokeStyle', '#ff0000'], ['set:lineWidth', 5], ['stroke'],
        ]);
    });

    it('fillColorがある線ありは パス → 塗り → 線（closePathなし）', () => {
        const { ctx, log } = makeRecordingCtx();
        new Line(1, 2, 3, 4, '#ff0000', 5, '#00ff00').draw(ctx);
        assert.deepEqual(log, [
            ['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 4],
            ['set:fillStyle', '#00ff00'], ['fill'],
            ['set:strokeStyle', '#ff0000'], ['set:lineWidth', 5], ['stroke'],
        ]);
    });

    it('fillColorがある線なしは パス → 塗りだけ', () => {
        const { ctx, log } = makeRecordingCtx();
        new Line(1, 2, 3, 4, null, 5, '#00ff00').draw(ctx);
        assert.deepEqual(log, [
            ['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 4],
            ['set:fillStyle', '#00ff00'], ['fill'],
        ]);
    });

    it('塗りも線もなしは何も呼ばない', () => {
        const { ctx, log } = makeRecordingCtx();
        new Line(1, 2, 3, 4, null, 5, null).draw(ctx);
        assert.deepEqual(log, []);
    });
});

describe('Line.drawOutline の描画命令', () => {
    it('パスはdrawと同じ形で、色・画面上1pxの線・strokeを1回だけ呼ぶ', () => {
        const { ctx, log } = makeRecordingCtx();
        new Line(1, 2, 3, 4, '#ff0000', 5, '#00ff00').drawOutline(ctx, 1, '#123456');
        assert.deepEqual(log, [
            ['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 4],
            ['set:strokeStyle', '#123456'], ['set:lineWidth', 1], ['stroke'],
        ]);
    });

    it('lineWidthは1 / viewScale（viewScale=2で0.5）、省略時は1', () => {
        const scaled = makeRecordingCtx();
        new Line(0, 0, 10, 0).drawOutline(scaled.ctx, 2, '#000000');
        assert.deepEqual(scaled.log.find(([name]) => name === 'set:lineWidth'), ['set:lineWidth', 0.5]);
        const omitted = makeRecordingCtx();
        new Line(0, 0, 10, 0).drawOutline(omitted.ctx, undefined, '#000000');
        assert.deepEqual(omitted.log.find(([name]) => name === 'set:lineWidth'), ['set:lineWidth', 1]);
    });

    it('fill・fillStyle・closePathを呼ばない', () => {
        const { ctx, log } = makeRecordingCtx();
        new Line(1, 2, 3, 4, '#ff0000', 5, '#00ff00').drawOutline(ctx, 1, '#000000');
        const names = log.map(([name]) => name);
        assert.equal(names.includes('fill'), false);
        assert.equal(names.includes('set:fillStyle'), false);
        assert.equal(names.includes('closePath'), false);
        assert.equal(names.filter((name) => name === 'stroke').length, 1);
    });

    it('線なし・塗りなし・何も描かれない図形でも同じ命令列を出し、図形のスタイルを使わない', () => {
        const expected = [
            ['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 4],
            ['set:strokeStyle', '#ffffff'], ['set:lineWidth', 0.5], ['stroke'],
        ];
        for (const line of [
            new Line(1, 2, 3, 4, null, 5, '#00ff00'),
            new Line(1, 2, 3, 4, '#ff0000', 9, null),
            new Line(1, 2, 3, 4, null, 5, null),
        ]) {
            const { ctx, log } = makeRecordingCtx();
            line.drawOutline(ctx, 2, '#ffffff');
            assert.deepEqual(log, expected);
        }
    });
});

describe('Line.hitTest', () => {
    const line = () => new Line(0, 0, 100, 0);

    it('輪郭線の上は当たる', () => {
        assert.equal(line().hitTest(50, 0, 0), true);
    });

    it('許容誤差ちょうど（距離5）は当たり、外（5.5）は当たらない', () => {
        assert.equal(line().hitTest(50, 5, 5), true);
        assert.equal(line().hitTest(50, 5.5, 5), false);
    });

    it('端点の外側の延長上は距離5まで当たり、距離6は当たらない', () => {
        assert.equal(line().hitTest(-5, 0, 5), true);
        assert.equal(line().hitTest(-6, 0, 5), false);
        assert.equal(line().hitTest(106, 0, 5), false);
    });

    it('終点付近の斜め（終点から距離5）は当たる', () => {
        assert.equal(line().hitTest(103, 4, 5), true);
    });

    it('頂点を動かした後の線分で判定する', () => {
        const l = line();
        l.setVertex(1, 0, 100);
        assert.equal(l.hitTest(0, 50, 0), true);
        assert.equal(l.hitTest(50, 0, 1), false);
    });

    it('平行移動の後の線分で判定する', () => {
        const l = line();
        l.translate(10, 20);
        assert.equal(l.hitTest(60, 20, 0), true);
        assert.equal(l.hitTest(50, 0, 1), false);
    });

    it('長さ0の線分は点との距離で判定する', () => {
        const l = new Line(10, 10, 10, 10);
        assert.equal(l.hitTest(13, 14, 5), true);
        assert.equal(l.hitTest(10, 16, 5), false);
    });
});

describe('Line.hitTestFill', () => {
    const points = [[50, 0], [50, 3], [50, 5], [0, 0], [100, 0], [50, 50], [-20, 0], [1000, 1000]];

    it('fillColorが色の文字列でも、線の上・近く・離れた点で常にfalse', () => {
        const l = new Line(0, 0, 100, 0, '#000000', 2, '#ff0000');
        for (const [x, y] of points) {
            assert.equal(l.hitTestFill(x, y), false);
        }
    });

    it('fillColorがnullでも常にfalse', () => {
        const l = new Line(0, 0, 100, 0, '#000000', 2, null);
        for (const [x, y] of points) {
            assert.equal(l.hitTestFill(x, y), false);
        }
    });

    it('strokeColor: nullでも常にfalse', () => {
        const l = new Line(0, 0, 100, 0, null, 2, '#ff0000');
        for (const [x, y] of points) {
            assert.equal(l.hitTestFill(x, y), false);
        }
    });

    it('toDrawElementは塗る要素（closed: false・fillColorは図形の値）で、面積0なので内側の点は無い', () => {
        const el = new Line(0, 0, 100, 0, '#000000', 2, '#ff0000').toDrawElement();
        assert.equal(el.closed, false);
        assert.equal(el.fillColor, '#ff0000');
    });
});

describe('Line.intersectsRect', () => {
    const line = () => new Line(0, 0, 100, 0);

    it('輪郭に掛かる矩形・全体を含む矩形は true', () => {
        assert.equal(line().intersectsRect(40, -10, 60, 10), true);
        assert.equal(line().intersectsRect(-10, -10, 110, 10), true);
    });

    it('線分から外れる矩形（上下）は false', () => {
        assert.equal(line().intersectsRect(40, 5, 60, 10), false);
    });

    it('線分の延長上だけに掛かる矩形は false', () => {
        assert.equal(line().intersectsRect(110, -10, 120, 10), false);
        assert.equal(line().intersectsRect(-10, -10, -0.5, 10), false);
    });

    it('境界に接する場合（辺・終点が矩形の角）は true', () => {
        assert.equal(line().intersectsRect(40, 0, 60, 10), true);
        assert.equal(line().intersectsRect(100, 0, 110, 10), true);
    });

    it('境界のわずか外は false', () => {
        assert.equal(line().intersectsRect(40, 0.5, 60, 10), false);
        assert.equal(line().intersectsRect(100.5, -10, 110, 10), false);
    });

    it('大きさ0の矩形が線上にあれば true', () => {
        assert.equal(line().intersectsRect(50, 0, 50, 0), true);
    });

    it('頂点を動かした後の線分で判定する', () => {
        const l = line();
        l.setVertex(1, 0, 100);
        assert.equal(l.intersectsRect(-5, 40, 5, 60), true);
        assert.equal(l.intersectsRect(10, 40, 20, 60), false);
    });

    it('平行移動の後の線分で判定する', () => {
        const l = line();
        l.translate(10, 20);
        assert.equal(l.intersectsRect(40, -10, 60, 10), false);
        assert.equal(l.intersectsRect(50, 15, 70, 25), true);
    });

    it('長さ0の線分は点の内包判定になる', () => {
        const l = new Line(10, 10, 10, 10);
        assert.equal(l.intersectsRect(0, 0, 20, 20), true);
        assert.equal(l.intersectsRect(10, 10, 20, 20), true);
        assert.equal(l.intersectsRect(11, 11, 20, 20), false);
    });
});

describe('Line.fromJSON のエラー文', () => {
    it('正常なデータは例外を投げず、座標・色・太さ・idを復元する', () => {
        const line = Line.fromJSON(makeValidData());
        assert.deepEqual(line.toJSON(), makeValidData());
    });

    it('オブジェクトでない入力は拒否する', () => {
        for (const bad of [null, [], 'line', 42, undefined]) {
            assertFromJSONError(bad, '図形データがオブジェクトではありません');
        }
    });

    it('種別の不一致は拒否する', () => {
        const other = makeValidData();
        other.type = 'curve';
        assertFromJSONError(other, "図形種別が'line'ではありません（curve）");
        const noType = makeValidData();
        delete noType.type;
        assertFromJSONError(noType, "図形種別が'line'ではありません（undefined）");
    });

    it('頂点数の不一致は拒否する', () => {
        const few = makeValidData();
        few.points = few.points.slice(0, 1);
        assertFromJSONError(few, 'pointsが2要素の配列ではありません');
        const many = makeValidData();
        many.points.push({ x: 0, y: 0 });
        assertFromJSONError(many, 'pointsが2要素の配列ではありません');
        const none = makeValidData();
        delete none.points;
        assertFromJSONError(none, 'pointsが2要素の配列ではありません');
        const notArray = makeValidData();
        notArray.points = {};
        assertFromJSONError(notArray, 'pointsが2要素の配列ではありません');
    });

    it('頂点の座標が有限の数値でなければ、何番目かを添えて拒否する', () => {
        const nan = makeValidData();
        nan.points[1] = { x: 0, y: NaN };
        assertFromJSONError(nan, 'points[1]のx・yが有限の数値ではありません');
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
        assert.equal(Line.fromJSON(data).toJSON().strokeColor, null);
    });

    it('strokeWidthのキーが無い図形データを受理し、2pxとして読む', () => {
        const data = makeValidData();
        delete data.strokeWidth;
        assert.equal(Line.fromJSON(data).toJSON().strokeWidth, 2);
    });

    it('検査の順序：種別 → 頂点数 → 頂点（小さい番号が先）→ strokeColor → strokeWidth', () => {
        const typeAndCount = makeValidData();
        typeAndCount.type = 'curve';
        typeAndCount.points = [];
        assertFromJSONError(typeAndCount, "図形種別が'line'ではありません（curve）");

        const countAndColor = makeValidData();
        countAndColor.points = [];
        countAndColor.strokeColor = 123;
        assertFromJSONError(countAndColor, 'pointsが2要素の配列ではありません');

        const bothPoints = makeValidData();
        bothPoints.points = [{ x: NaN, y: 0 }, { x: 0, y: NaN }];
        assertFromJSONError(bothPoints, 'points[0]のx・yが有限の数値ではありません');

        const pointAndColor = makeValidData();
        pointAndColor.points[1] = { x: 0, y: NaN };
        pointAndColor.strokeColor = 123;
        assertFromJSONError(pointAndColor, 'points[1]のx・yが有限の数値ではありません');

        const colorAndWidth = makeValidData();
        colorAndWidth.strokeColor = 123;
        colorAndWidth.strokeWidth = 0;
        assertFromJSONError(colorAndWidth, 'strokeColorが文字列またはnullではありません');
    });
});

describe('Line.fromJSON の fillColor', () => {
    it('文字列・nullを受理し、キーなしはnullとして読む', () => {
        const str = makeValidData();
        str.fillColor = '#ff0000';
        assert.equal(Line.fromJSON(str).toJSON().fillColor, '#ff0000');
        const nul = makeValidData();
        nul.fillColor = null;
        assert.equal(Line.fromJSON(nul).toJSON().fillColor, null);
        const none = makeValidData();
        delete none.fillColor;
        assert.equal(Line.fromJSON(none).toJSON().fillColor, null);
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
        const line = Line.fromJSON(data);
        assert.equal(line.strokeWidth, 2);
        assert.equal(line.toJSON().strokeWidth, 2);
    });
});

describe('Line.toJSON / toDrawElement の fillColor', () => {
    it('toJSONのキー順', () => {
        assert.deepEqual(Object.keys(new Line(0, 0, 1, 1).toJSON()),
            ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'fillColor']);
    });

    it('fillColorを持つ直線の往復でfillColorが保持される', () => {
        const line = new Line(1, 2, 3, 4, '#ff0000', 5, '#00ff00');
        line.id = 'L1';
        const restored = Line.fromJSON(line.toJSON());
        assert.deepEqual(restored.toJSON(), line.toJSON());
        assert.equal(restored.fillColor, '#00ff00');
    });

    it('toDrawElementのキー順', () => {
        assert.deepEqual(Object.keys(new Line(0, 0, 1, 1).toDrawElement()),
            ['kind', 'points', 'closed', 'strokeColor', 'strokeWidth', 'fillColor']);
    });

    it('toDrawElementのfillColorは図形の値そのもの、strokeColor: nullはそのまま', () => {
        const filled = new Line(0, 0, 1, 1, '#ff0000', 2, '#00ff00').toDrawElement();
        assert.equal(filled.fillColor, '#00ff00');
        const noStroke = new Line(0, 0, 1, 1, null, 2, '#00ff00').toDrawElement();
        assert.equal(noStroke.strokeColor, null);
        assert.equal(noStroke.fillColor, '#00ff00');
        assert.equal(new Line(0, 0, 1, 1, '#ff0000', 2, null).toDrawElement().fillColor, null);
    });
});

describe('Line.getHandlePosition', () => {
    it("'start'・'end'の位置を返し、'move'（中点）は位置なし（null）", () => {
        const line = new Line(10, 20, 50, 100);
        assert.deepEqual(line.getHandlePosition('start'), { x: 10, y: 20 });
        assert.deepEqual(line.getHandlePosition('end'), { x: 50, y: 100 });
        assert.equal(line.getHandlePosition('move'), null);
    });

    it('未知の名前・null・undefined・文字列以外はnull', () => {
        const line = new Line(10, 20, 50, 100);
        for (const name of ['unknown', '', 'START', null, undefined, 0, 1, {}, [], true, Symbol('start')]) {
            assert.equal(line.getHandlePosition(name), null);
        }
    });

    it("Object.prototypeのキー名（'constructor'・'toString'・'__proto__'等）は例外を投げずnull", () => {
        const line = new Line(10, 20, 50, 100);
        for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf']) {
            assert.doesNotThrow(() => line.getHandlePosition(name));
            assert.equal(line.getHandlePosition(name), null);
        }
    });

    it('返したオブジェクトを書き換えても図形は変わらず、呼ぶたびに新しいオブジェクト', () => {
        const line = new Line(10, 20, 50, 100);
        for (const name of ['start', 'end']) {
            const pos = line.getHandlePosition(name);
            pos.x = 999;
            pos.y = -999;
            assert.notEqual(line.getHandlePosition(name), pos);
        }
        assert.equal(line.x1, 10);
        assert.equal(line.y1, 20);
        assert.equal(line.x2, 50);
        assert.equal(line.y2, 100);
    });

    it('返した位置をhitTestHandleへ渡すとそのハンドル名が返る', () => {
        const line = new Line(10, 20, 50, 100);
        for (const name of ['start', 'end']) {
            const pos = line.getHandlePosition(name);
            assert.equal(line.hitTestHandle(pos.x, pos.y, 1), name);
        }
    });

    it('中点ではhitTestHandleがnull（中点のハンドルは無い）', () => {
        const line = new Line(10, 20, 50, 100);
        assert.equal(line.hitTestHandle(30, 60, 1), null);
    });
});

describe('Line.getVertexHandleNames', () => {
    it('頂点のハンドル名の一覧を決まった並びで返す', () => {
        assert.deepEqual(new Line(10, 20, 50, 100).getVertexHandleNames(), ['start', 'end']);
    });

    it('毎回新しい配列を返し、書き換えても図形は変わらない', () => {
        const shape = new Line(10, 20, 50, 100);
        const before = JSON.stringify(shape.toJSON());
        const names = shape.getVertexHandleNames();
        names.push('extra');
        names.length = 0;
        assert.notEqual(shape.getVertexHandleNames(), names);
        assert.deepEqual(shape.getVertexHandleNames(), ['start', 'end']);
        assert.equal(JSON.stringify(shape.toJSON()), before);
    });

    it('一覧の各名前が頂点の番号と位置に解決できる', () => {
        const shape = new Line(10, 20, 50, 100);
        shape.getVertexHandleNames().forEach((name, i) => {
            assert.equal(shape.getVertexIndexForHandle(name), i);
            const pos = shape.getHandlePosition(name);
            assert.notEqual(pos, null);
            assert.equal(typeof pos.x, 'number');
            assert.equal(typeof pos.y, 'number');
        });
    });
});

describe('Line.createTransformed', () => {
    const FLIP_X = { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    it('縦横別の倍率を動かない点(10, 20)まわりに当てる（スタイル・id・typeは同じ）', () => {
        const shape = new Line(10, 20, 30, 50, '#112233', 5, '#445566');
        shape.id = 's1';
        const t = { a: 2, b: 0, c: 0, d: 3, e: 10 - 2 * 10, f: 20 - 3 * 20 };
        const out = shape.createTransformed(t);
        assert.deepEqual(out.toJSON(), { type: 'line', id: 's1', points: [{ x: 10, y: 20 }, { x: 50, y: 110 }], strokeColor: '#112233', strokeWidth: 5, fillColor: '#445566' });
        assert.equal(out.id, 's1');
        assert.equal(out.type, shape.type);
        assert.equal(out.strokeWidth, 5);
    });
    it('変形後のtoDrawElement()の形の座標・線の太さ・色が期待どおり（fillColorは図形の値のまま）', () => {
        const shape = new Line(10, 20, 30, 50, '#112233', 5, '#445566');
        shape.id = 's1';
        const out = shape.createTransformed({ a: 2, b: 0, c: 0, d: 3, e: -10, f: -40 });
        assert.deepEqual(out.toDrawElement(), { kind: 'polyline', points: [{ x: 10, y: 20 }, { x: 50, y: 110 }], closed: false, strokeColor: '#112233', strokeWidth: 5, fillColor: '#445566' });
    });
    it('裏返し（横・縦・両方）で頂点が写る', () => {
        const shape = new Line(10, 20, 30, 50, '#112233', 5, '#445566');
        const flipped = shape.createTransformed(FLIP_X);
        assert.deepEqual(flipped.toJSON().points, [{ x: -10, y: 20 }, { x: -30, y: 50 }]);
        const both = shape.createTransformed({ a: -1, b: 0, c: 0, d: -1, e: 0, f: 0 });
        assert.deepEqual(both.toJSON().points, shape.toJSON().points.map((p) => ({ x: -p.x, y: -p.y })));
        const vflip = shape.createTransformed({ a: 1, b: 0, c: 0, d: -1, e: 0, f: 0 });
        assert.deepEqual(vflip.toJSON().points, shape.toJSON().points.map((p) => ({ x: p.x, y: -p.y })));
    });
    it('自身は変わらず、戻り値と頂点を共有しない', () => {
        const shape = new Line(10, 20, 30, 50, '#112233', 5, '#445566');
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
        const shape = new Line(10, 20, 30, 50, '#112233', 5, '#445566');
        const t = { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 };
        const first = shape.createTransformed(t);
        first.translate(100, 100);
        const second = shape.createTransformed(t);
        assert.deepEqual(second.toJSON().points, [{ x: 20, y: 40 }, { x: 60, y: 100 }]);
        assert.deepEqual(first.toJSON().points, [{ x: 120, y: 140 }, { x: 160, y: 200 }]);
    });
    it('回転を含む一般の変換でも頂点が写る', () => {
        const shape = new Line(10, 20, 30, 50, '#112233', 5, '#445566');
        const out = shape.createTransformed({ a: 0, b: 1, c: -1, d: 0, e: 0, f: 0 });
        assert.deepEqual(out.toJSON().points, shape.toJSON().points.map((p) => ({ x: -p.y, y: p.x })));
    });
});

describe('Line.createTransformed（回転・Phase 10-02）', () => {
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
        const shape = new Line(10, 20, 30, 50, '#112233', 5, '#445566');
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
        const shape = new Line(10, 20, 30, 50, '#112233', 5, '#445566');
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

describe('Lineの線の位置（常にnull）', () => {
    it('コンストラクタ生成のstrokePositionはnullで、toJSON・toDrawElementにキーが無い', () => {
        const shape = new Line(0, 0, 100, 0);
        assert.equal(shape.strokePosition, null);
        assert.equal('strokePosition' in shape.toJSON(), false);
        assert.equal('strokePosition' in shape.toDrawElement(), false);
    });

    it('strokePositionが"inside"の図形データを読んでもnullで、toJSONにキーが無い', () => {
        const data = makeValidData();
        data.strokePosition = 'inside';
        const shape = Line.fromJSON(data);
        assert.equal(shape.strokePosition, null);
        assert.equal('strokePosition' in shape.toJSON(), false);
    });

    it('キーなしの図形データを読んでもnullで、createTransformedでもnullのまま', () => {
        const shape = Line.fromJSON(makeValidData());
        assert.equal(shape.strokePosition, null);
        const transformed = shape.createTransformed({ a: 1, b: 0, c: 0, d: 1, e: 5, f: 6 });
        assert.equal(transformed.strokePosition, null);
    });

    it('不正な値（middle・null・1）は共通の検証でエラーになる', () => {
        for (const bad of ['middle', null, 1]) {
            const data = makeValidData();
            data.strokePosition = bad;
            assertFromJSONError(data, "strokePositionが'inside'・'center'・'outside'のいずれでもありません");
        }
    });
});

describe('Line（直線）の線の端・角', () => {
    const make = (cj) => new Line(0, 0, 100, 50, '#000000', 2, null, cj);
    const IDENTITY_MOVE = { a: 1, b: 0, c: 0, d: 1, e: 5, f: 6 };

    it('既定は切り落とし・とがった角で、toJSON・toDrawElementにキーが無い', () => {
        const shape = new Line(0, 0, 100, 50);
        assert.equal(shape.strokeCap, 'butt');
        assert.equal(shape.strokeJoin, 'miter');
        for (const out of [shape.toJSON(), shape.toDrawElement()]) {
            assert.equal('strokeCap' in out, false);
            assert.equal('strokeJoin' in out, false);
        }
    });

    it('コンストラクタに不正な値を渡すと初期値になる', () => {
        const shape = make({ strokeCap: 'Round', strokeJoin: null });
        assert.equal(shape.strokeCap, 'butt');
        assert.equal(shape.strokeJoin, 'miter');
    });

    it('非初期値のキーはstrokeWidthの直後・fillColorの前に出る', () => {
        const shape = make({ strokeCap: 'round', strokeJoin: 'bevel' });
        for (const out of [shape.toJSON(), shape.toDrawElement()]) {
            const keys = Object.keys(out);
            assert.equal(keys.indexOf('strokeCap'), keys.indexOf('strokeWidth') + 1);
            assert.equal(keys.indexOf('strokeJoin'), keys.indexOf('strokeCap') + 1);
            assert.equal(keys.indexOf('fillColor'), keys.indexOf('strokeJoin') + 1);
            assert.equal(out.strokeCap, 'round');
            assert.equal(out.strokeJoin, 'bevel');
        }
    });

    it('端だけ非初期値ならstrokeCapだけがキーに出る', () => {
        const out = make({ strokeCap: 'square' }).toJSON();
        assert.equal(out.strokeCap, 'square');
        assert.equal('strokeJoin' in out, false);
    });

    it('往復（fromJSON(toJSON())）で端・角を保つ（効かない角も保つ）', () => {
        const data = make({ strokeCap: 'square', strokeJoin: 'round' }).toJSON();
        data.id = 'shape-1';
        const restored = Line.fromJSON(data);
        assert.equal(restored.strokeCap, 'square');
        assert.equal(restored.strokeJoin, 'round');
        assert.deepEqual(restored.toJSON(), data);
    });

    it('createTransformedで端・角を保つ', () => {
        const transformed = make({ strokeCap: 'round', strokeJoin: 'bevel' }).createTransformed(IDENTITY_MOVE);
        assert.equal(transformed.strokeCap, 'round');
        assert.equal(transformed.strokeJoin, 'bevel');
    });

    it('fromJSONは初期値の明示を受け、キーなしは初期値になる', () => {
        const data = make({}).toJSON();
        data.id = 'shape-1';
        const explicit = Line.fromJSON({ ...data, strokeCap: 'butt', strokeJoin: 'miter' });
        assert.equal(explicit.strokeCap, 'butt');
        assert.equal(explicit.strokeJoin, 'miter');
        const absent = Line.fromJSON(data);
        assert.equal(absent.strokeCap, 'butt');
        assert.equal(absent.strokeJoin, 'miter');
    });

    it('受理しない値（Round・null・1）はエラー文つきで読み飛ばされる', () => {
        for (const bad of ['Round', null, 1]) {
            const capData = { ...make({}).toJSON(), id: 'shape-1', strokeCap: bad };
            assert.throws(() => Line.fromJSON(capData), { name: 'Error', message: "Line.fromJSON: strokeCapが'butt'・'round'・'square'のいずれでもありません" });
            const joinData = { ...make({}).toJSON(), id: 'shape-1', strokeJoin: bad };
            assert.throws(() => Line.fromJSON(joinData), { name: 'Error', message: "Line.fromJSON: strokeJoinが'miter'・'round'・'bevel'のいずれでもありません" });
        }
    });

    it('getStrokeCapJoinUse()は{cap: true, join: false}', () => {
        assert.deepEqual(make({}).getStrokeCapJoinUse(), { cap: true, join: false });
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

describe('Line: 線の端・角で描く', () => {
    it('端・角を strokeStyle の前に設定し、描いた後に既定値へ戻す', () => {
        const { ctx, log } = makeCapJoinCtx();
        new Line(0, 0, 10, 10, '#112233', 3, null, { strokeCap: 'round', strokeJoin: 'bevel' }).draw(ctx);
        assert.deepEqual(capJoinEntries(log), [
            ['set:lineCap', 'round'], ['set:lineJoin', 'bevel'], ['set:strokeStyle', '#112233'], ['stroke'],
            ['set:lineCap', 'butt'], ['set:lineJoin', 'miter']
        ]);
    });

    it('初期値の図形は切り落とし・とがった角を設定して描き、既定値のまま残す', () => {
        const { ctx, log } = makeCapJoinCtx();
        new Line(0, 0, 10, 10, '#112233', 3).draw(ctx);
        const entries = capJoinEntries(log);
        assert.deepEqual(entries[0], ['set:lineCap', 'butt']);
        assert.deepEqual(entries[1], ['set:lineJoin', 'miter']);
        assert.deepEqual(entries.slice(-2), [['set:lineCap', 'butt'], ['set:lineJoin', 'miter']]);
    });

    it('線なしの図形は端・角を設定しない', () => {
        const { ctx, log } = makeCapJoinCtx();
        new Line(0, 0, 10, 10, null, 3, null, { strokeCap: 'round', strokeJoin: 'bevel' }).draw(ctx);
        assert.deepEqual(capJoinEntries(log), []);
    });
});
