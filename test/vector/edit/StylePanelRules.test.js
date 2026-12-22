/**
 * 責務: StylePanelRulesの公開API（buildStylePanelView・toColorInputValue・parseStrokeWidthInput・RESET_COLORS_STYLE・sampleStyleFromShape）と、塗りのグラデーション（selectFillGradientShapes・表示内容のfillSettings・スポイトの取り込み・Dの値）と、線の位置・線の端・線の角（isStrokePosition・isStrokeCap・isStrokeJoin・selectStrokePositionShapes・selectStrokeCapShapes・selectStrokeJoinShapes・表示内容のstrokeOptions・スポイトの取り込み）を、実物の図形クラスを使って検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    buildStylePanelView,
    toColorInputValue,
    parseStrokeWidthInput,
    nextEnabledOnToggle,
    RESET_COLORS_STYLE,
    sampleStyleFromShape,
    isStrokePosition,
    selectStrokePositionShapes,
    isStrokeCap,
    isStrokeJoin,
    selectStrokeCapShapes,
    selectStrokeJoinShapes,
    selectFillGradientShapes,
} from '../../../js/vector/edit/StylePanelRules.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * 2点を結ぶ開いたパス（頂点2つ・`'bezier'`の区間1つ）を作る。引っ張る点は始点→終点を3等分する点（曲線の図形の例だった形と同じ）。
 * @param {number} x1 - 始点X
 * @param {number} y1 - 始点Y
 * @param {number} x2 - 終点X
 * @param {number} y2 - 終点Y
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @returns {Path} 開いたパス
 */
function makeBezierLine(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null) {
    const segment = {
        kind: 'bezier',
        control1: { x: x1 + (x2 - x1) / 3, y: y1 + (y2 - y1) / 3 },
        control2: { x: x1 + (x2 - x1) * 2 / 3, y: y1 + (y2 - y1) * 2 / 3 },
    };
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, strokeColor, strokeWidth, fillColor, [segment]);
}

/** 次に描く図形のスタイルの例（線あり・黒・太さ2・塗りなし）。 */
const NEW_STYLE = Object.freeze({
    strokeEnabled: true, strokeColor: '#000000', strokeWidth: 2, fillEnabled: false, fillColor: '#ffffff', strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter',
});
/** パネルが覚えている色の例（線・塗り）。 */
const REMEMBERED = Object.freeze({ stroke: '#123456', fill: '#abcdef' });

/**
 * 矩形を作る（塗れる形）。
 * @param {string|null} stroke - 線の色
 * @param {number} [width=2] - 線の太さ
 * @param {string|null} [fill=null] - 塗りの色
 * @returns {Rect} 矩形
 */
function rect(stroke, width = 2, fill = null) {
    return new Rect(0, 0, 10, 10, stroke, width, fill);
}

/**
 * 直線を作る（塗れない形）。
 * @param {string|null} stroke - 線の色
 * @param {number} [width=2] - 線の太さ
 * @param {string|null} [fill=null] - 塗りの色（保持するだけ）
 * @returns {Line} 直線
 */
function line(stroke, width = 2, fill = null) {
    return new Line(0, 0, 10, 10, stroke, width, fill);
}

/**
 * パネルに出す内容を求める。
 * @param {object[]} selectedShapes - 選択中の図形
 * @returns {object} パネルに出す内容
 */
function build(selectedShapes) {
    return buildStylePanelView({ selectedShapes, newShapeStyle: NEW_STYLE, rememberedColors: REMEMBERED });
}

describe('toColorInputValue', () => {
    it('#rrggbbは小文字にする', () => {
        assert.equal(toColorInputValue('#FF00aA'), '#ff00aa');
    });
    it('#rgbは展開する', () => {
        assert.equal(toColorInputValue('#F0a'), '#ff00aa');
    });
    it('#rrggbbaa・#rgbaは小文字・展開し、アルファffは6桁にする', () => {
        assert.equal(toColorInputValue('#FF00AA80'), '#ff00aa80');
        assert.equal(toColorInputValue('#f0a8'), '#ff00aa88');
        assert.equal(toColorInputValue('#ff00aaff'), '#ff00aa');
    });
    it('変換できない値はnull', () => {
        for (const value of ['red', 'rgb(1,2,3)', '', null, undefined, 5, '#gggggg', '#ff00a', 'ff00aa']) {
            assert.equal(toColorInputValue(value), null, String(value));
        }
    });
});

describe('parseStrokeWidthInput', () => {
    it('1以上100以下の整数を受理する', () => {
        assert.equal(parseStrokeWidthInput('1'), 1);
        assert.equal(parseStrokeWidthInput('100'), 100);
        assert.equal(parseStrokeWidthInput(' 7 '), 7);
        assert.equal(parseStrokeWidthInput('1.0'), 1);
        assert.equal(parseStrokeWidthInput('1e1'), 10);
    });
    it('空・0・負・小数・100超・数値でない・文字列でない値は受理しない', () => {
        for (const value of ['', '  ', '0', '-3', '2.5', '101', 'abc', '1e3', 'Infinity', 5, null, undefined]) {
            assert.equal(parseStrokeWidthInput(value), null, String(value));
        }
    });
});

describe('nextEnabledOnToggle', () => {
    it('ON（true）ならOFF（false）になる', () => {
        assert.equal(nextEnabledOnToggle(true), false);
    });

    it('OFF（false）ならON（true）になる', () => {
        assert.equal(nextEnabledOnToggle(false), true);
    });

    it('そろっていない（null）ならON（true）になる', () => {
        assert.equal(nextEnabledOnToggle(null), true);
    });
});

describe('buildStylePanelView: 選択なし', () => {
    it('直前に使った値をそのまま出す', () => {
        const view = buildStylePanelView({
            selectedShapes: [],
            newShapeStyle: { strokeEnabled: false, strokeColor: '#F00', strokeWidth: 5, fillEnabled: true, fillColor: 'red', strokePosition: 'outside', strokeCap: 'round', strokeJoin: 'bevel' },
            rememberedColors: REMEMBERED,
        });
        assert.deepEqual(view, {
            stroke: { enabled: false, color: '#ff0000', colorNote: '', disabled: false },
            strokeWidth: 5,
            fill: { enabled: true, color: '#abcdef', colorNote: '', disabled: false },
            strokeOptions: {
                position: { value: 'outside', disabled: false },
                cap: { value: 'round', disabled: false },
                join: { value: 'bevel', disabled: false },
            },
            fillSettings: {
                type: { value: 'solid', disabled: { solid: false, linear: false, radial: false } },
                startColor: { color: '#abcdef', colorNote: '', disabled: true },
                endColor: { color: '#abcdef', colorNote: '', disabled: true },
                swatchGradient: null,
                opensPanel: false,
            },
        });
    });
});

describe('buildStylePanelView: 選択あり', () => {
    it('1個選択', () => {
        const view = build([rect('#FF0000', 3, '#00ff00')]);
        assert.deepEqual(view, {
            stroke: { enabled: true, color: '#ff0000', colorNote: '', disabled: false },
            strokeWidth: 3,
            fill: { enabled: true, color: '#00ff00', colorNote: '', disabled: false },
            strokeOptions: {
                position: { value: 'center', disabled: false },
                cap: { value: null, disabled: true },
                join: { value: 'miter', disabled: false },
            },
            fillSettings: {
                type: { value: 'solid', disabled: { solid: false, linear: false, radial: false } },
                startColor: { color: '#00ff00', colorNote: '', disabled: true },
                endColor: { color: '#00ff00', colorNote: '', disabled: true },
                swatchGradient: null,
                opensPanel: false,
            },
        });
    });
    it('値がそろっている複数選択', () => {
        const view = build([rect('#ff0000', 4), line('#ff0000', 4)]);
        assert.equal(view.stroke.enabled, true);
        assert.equal(view.stroke.colorNote, '');
        assert.equal(view.strokeWidth, 4);
    });
    it('有無・色・太さが混在', () => {
        const view = build([rect('#ff0000', 2), rect(null, 3), rect('#0000ff', 2)]);
        assert.equal(view.stroke.enabled, null);
        assert.equal(view.stroke.colorNote, 'mixed');
        assert.equal(view.stroke.color, '#0000ff');
        assert.equal(view.strokeWidth, null);
    });
    it('線なしの図形を含む選択の線の色は線ありの図形だけで決める', () => {
        const view = build([rect('#00ff00'), rect(null)]);
        assert.equal(view.stroke.enabled, null);
        assert.equal(view.stroke.color, '#00ff00');
        assert.equal(view.stroke.colorNote, '');
    });
    it('最も手前（配列の最後）の線ありの図形の色を出す', () => {
        const view = build([rect('#111111'), rect('#222222'), rect(null)]);
        assert.equal(view.stroke.color, '#222222');
        assert.equal(view.stroke.colorNote, 'mixed');
    });
    it('すべて線なしなら覚えている色・線なし・太さはそのまま', () => {
        const view = build([rect(null, 6), line(null, 6)]);
        assert.deepEqual(view.stroke, { enabled: false, color: '#123456', colorNote: '', disabled: false });
        assert.equal(view.strokeWidth, 6);
    });
    it('開いた線だけでも塗りの欄は有効で、塗りの値は開いた線のfillColorで決まる', () => {
        const view = build([line('#000000', 2, '#ff0000'), makeBezierLine(0, 0, 5, 5, '#000000', 2, '#ff0000')]);
        assert.deepEqual(view.fill, { enabled: true, color: '#ff0000', colorNote: '', disabled: false });
        assert.deepEqual(build([line('#000000', 2, null)]).fill, { enabled: false, color: '#abcdef', colorNote: '', disabled: false });
    });
    it('塗りの値は選択中のすべての図形（開いた線も）で決める', () => {
        const view = build([rect('#000000', 2, '#ff0000'), line('#000000', 2, '#00ff00')]);
        assert.equal(view.fill.enabled, true);
        assert.equal(view.fill.disabled, false);
        assert.equal(view.fill.colorNote, 'mixed');
    });
    it('円・閉じたパス・弧・開いたパスはどれも塗りの欄が有効', () => {
        const pts = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
        assert.equal(build([new Ellipse(0, 0, 9, 9, 'circle', '#000000', 2, '#010101')]).fill.disabled, false);
        assert.equal(build([new Path(pts, true, '#000000', 2, '#010101')]).fill.disabled, false);
        assert.equal(build([new Ellipse(0, 0, 9, 9, 'arc', '#000000', 2, '#010101')]).fill.disabled, false);
        assert.equal(build([new Path(pts, false, '#000000', 2, '#010101')]).fill.disabled, false);
    });
    it('塗りの有無が混在', () => {
        const view = build([rect('#000000', 2, '#ff0000'), rect('#000000', 2, null)]);
        assert.equal(view.fill.enabled, null);
        assert.equal(view.fill.color, '#ff0000');
    });
    it('#rgbは展開して出し、変換できない色は覚えている色と「表示できない色」', () => {
        assert.equal(build([rect('#F0a')]).stroke.color, '#ff00aa');
        const view = build([rect('red')]);
        assert.equal(view.stroke.color, '#123456');
        assert.equal(view.stroke.colorNote, 'unsupported');
        assert.equal(view.stroke.enabled, true);
    });
    it('半透明の色の図形は#rrggbbaaで出し、補足は無い', () => {
        const view = build([rect('#FF000080', 2, '#0f08')]);
        assert.equal(view.stroke.color, '#ff000080');
        assert.equal(view.stroke.colorNote, '');
        assert.equal(view.fill.color, '#00ff0088');
        assert.equal(view.fill.colorNote, '');
    });
    it('色の種類が2つ以上なら変換できなくても混在を優先する', () => {
        const view = build([rect('red'), rect('blue')]);
        assert.equal(view.stroke.colorNote, 'mixed');
    });
    it('小数の太さはそのまま出す', () => {
        assert.equal(build([rect('#000000', 2.5), line('#000000', 2.5)]).strokeWidth, 2.5);
    });
    it('引数を書き換えない', () => {
        const shapes = [rect('#ff0000', 3, 'red'), line(null, 4, '#00ff00')];
        const before = JSON.stringify(shapes.map((shape) => shape.toJSON()));
        const newStyle = { ...NEW_STYLE };
        const remembered = { ...REMEMBERED };
        buildStylePanelView({ selectedShapes: shapes, newShapeStyle: newStyle, rememberedColors: remembered });
        assert.equal(JSON.stringify(shapes.map((shape) => shape.toJSON())), before);
        assert.deepEqual(newStyle, NEW_STYLE);
        assert.deepEqual(remembered, REMEMBERED);
        assert.equal(shapes.length, 2);
    });
});

describe('RESET_COLORS_STYLE', () => {
    it('線は黒・塗りは白で、太さを持たず、凍結されている', () => {
        assert.equal(RESET_COLORS_STYLE.strokeColor, '#000000');
        assert.equal(RESET_COLORS_STYLE.fillColor, '#ffffff');
        assert.equal(RESET_COLORS_STYLE.fillGradient, null);
        assert.equal(Object.hasOwn(RESET_COLORS_STYLE, 'fillGradient'), true);
        assert.equal(Object.hasOwn(RESET_COLORS_STYLE, 'strokeWidth'), false);
        assert.equal(Object.isFrozen(RESET_COLORS_STYLE), true);
    });
});

describe('sampleStyleFromShape', () => {
    it('塗れる形は線の色・太さ・塗りの色を取り込む', () => {
        assert.deepEqual(sampleStyleFromShape(rect('#ff0000', 3, '#00ff00')), {
            strokeColor: '#ff0000', strokeWidth: 3, fillColor: '#00ff00', fillGradient: null, strokePosition: 'center', strokeCap: 'butt', strokeJoin: 'miter',
        });
        const pts = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
        assert.equal(Object.hasOwn(sampleStyleFromShape(new Ellipse(0, 0, 9, 9, 'circle', '#000000', 2, '#010101')), 'fillColor'), true);
        assert.equal(Object.hasOwn(sampleStyleFromShape(new Path(pts, true, '#000000', 2, '#010101')), 'fillColor'), true);
        assert.equal(sampleStyleFromShape(rect('#ff0000', 3, '#00ff00')).fillGradient, null);
    });
    it('開いた線（直線・開いたパス）はfillColor・fillGradientを取り込み、strokePositionは取り込まない', () => {
        const pts = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
        const lineStyle = sampleStyleFromShape(line('#112233', 4, '#ff0000'));
        assert.deepEqual(lineStyle, { strokeColor: '#112233', strokeWidth: 4, fillColor: '#ff0000', fillGradient: null, strokeCap: 'butt', strokeJoin: 'miter' });
        assert.equal(Object.hasOwn(lineStyle, 'strokePosition'), false);
        const openPath = sampleStyleFromShape(new Path(pts, false, '#000000', 2, '#010101'));
        assert.equal(openPath.fillColor, '#010101');
        assert.equal(Object.hasOwn(openPath, 'strokePosition'), false);
    });
    it('線なし・塗りなしはnullのまま取り込む', () => {
        assert.deepEqual(sampleStyleFromShape(rect(null, 2, null)), { strokeColor: null, strokeWidth: 2, fillColor: null, fillGradient: null, strokePosition: 'center', strokeCap: 'butt', strokeJoin: 'miter' });
    });
    it('小数の太さ・色の文字列をそのまま取り込む', () => {
        assert.equal(sampleStyleFromShape(rect('#000000', 2.5)).strokeWidth, 2.5);
        for (const color of ['red', '#ABC', 'rgb(1,2,3)']) {
            const style = sampleStyleFromShape(rect(color, 2, color));
            assert.equal(style.strokeColor, color);
            assert.equal(style.fillColor, color);
        }
    });
    it('図形を書き換えず、呼ぶたびに新しいオブジェクトを返す', () => {
        const shape = rect('#ff0000', 3, 'red');
        const before = JSON.stringify(shape.toJSON());
        const first = sampleStyleFromShape(shape);
        const second = sampleStyleFromShape(shape);
        assert.equal(JSON.stringify(shape.toJSON()), before);
        assert.notEqual(first, second);
        assert.deepEqual(first, second);
    });
});

describe('isStrokePosition', () => {
    it('inside・center・outsideだけ真', () => {
        for (const value of ['inside', 'center', 'outside']) {
            assert.equal(isStrokePosition(value), true);
        }
    });
    it('それ以外（null・未知の文字列・文字列でない値）は偽', () => {
        for (const value of [null, undefined, '', 'Inside', 'middle', 0, {}, ['inside']]) {
            assert.equal(isStrokePosition(value), false);
        }
    });
});

describe('selectStrokePositionShapes', () => {
    it('strokePositionが文字列の図形だけを順序のまま新しい配列で返す', () => {
        const closed = rect('#000000');
        const open = line('#000000');
        const circle = new Ellipse(0, 0, 9, 9, 'circle');
        const shapes = [closed, open, circle];
        const selected = selectStrokePositionShapes(shapes);
        assert.deepEqual(selected, [closed, circle]);
        assert.notEqual(selected, shapes);
        assert.equal(shapes.length, 3);
    });
    it('開いた線だけなら空', () => {
        assert.deepEqual(selectStrokePositionShapes([line('#000000'), makeBezierLine(0, 0, 5, 5, '#000000', 2)]), []);
    });
});

describe('buildStylePanelView: strokeOptions.position', () => {
    it('選んでいない: 直前に使った値で押せる', () => {
        assert.deepEqual(build([]).strokeOptions.position, { value: 'inside', disabled: false });
    });
    it('選んでいない: 直前に使った値が不正ならvalueはnull', () => {
        const view = buildStylePanelView({
            selectedShapes: [], newShapeStyle: { ...NEW_STYLE, strokePosition: 'x' }, rememberedColors: REMEMBERED,
        });
        assert.deepEqual(view.strokeOptions.position, { value: null, disabled: false });
    });
    it('閉じた図形がそろっていればその値', () => {
        const a = new Rect(0, 0, 10, 10, '#000000', 2, null, 'outside');
        const b = new Ellipse(0, 0, 9, 9, 'circle', '#000000', 2, null, 'outside');
        assert.deepEqual(build([a, b]).strokeOptions.position, { value: 'outside', disabled: false });
    });
    it('閉じた図形がそろっていなければvalueはnull（押せる）', () => {
        const a = new Rect(0, 0, 10, 10, '#000000', 2, null, 'outside');
        const b = new Rect(0, 0, 10, 10, '#000000', 2, null, 'inside');
        assert.deepEqual(build([a, b]).strokeOptions.position, { value: null, disabled: false });
    });
    it('開いた線だけなら{null, true}', () => {
        assert.deepEqual(build([line('#000000')]).strokeOptions.position, { value: null, disabled: true });
    });
    it('開いた線と閉じた図形の混在は閉じた図形だけで決める', () => {
        const closed = new Rect(0, 0, 10, 10, '#000000', 2, null, 'inside');
        assert.deepEqual(build([line('#000000'), closed]).strokeOptions.position, { value: 'inside', disabled: false });
    });
});

describe('sampleStyleFromShape: strokePosition', () => {
    it('閉じた図形は線の位置を取り込む', () => {
        assert.equal(sampleStyleFromShape(new Rect(0, 0, 10, 10, '#000000', 2, null, 'outside')).strokePosition, 'outside');
        assert.equal(sampleStyleFromShape(new Ellipse(0, 0, 9, 9, 'circle', '#000000', 2, null, 'inside')).strokePosition, 'inside');
    });
    it('開いた線はstrokePositionのキーを持たない', () => {
        assert.equal(Object.hasOwn(sampleStyleFromShape(line('#000000')), 'strokePosition'), false);
    });
});

/**
 * 端・角を指定した図形のコンストラクタの最後の引数を作る。
 * @param {string} cap - 線の端
 * @param {string} join - 線の角
 * @returns {{strokeCap: string, strokeJoin: string}} 端・角
 */
function capJoin(cap, join) {
    return { strokeCap: cap, strokeJoin: join };
}

describe('isStrokeCap・isStrokeJoin', () => {
    it('端はbutt・round・squareだけ真', () => {
        for (const value of ['butt', 'round', 'square']) {
            assert.equal(isStrokeCap(value), true);
        }
        for (const value of [null, undefined, '', 'Round', 'miter', 'bevel', 0, {}]) {
            assert.equal(isStrokeCap(value), false);
        }
    });
    it('角はmiter・round・bevelだけ真', () => {
        for (const value of ['miter', 'round', 'bevel']) {
            assert.equal(isStrokeJoin(value), true);
        }
        for (const value of [null, undefined, '', 'Round', 'butt', 'square', 0, {}]) {
            assert.equal(isStrokeJoin(value), false);
        }
    });
});

describe('selectStrokeCapShapes・selectStrokeJoinShapes', () => {
    const open2 = line('#000000');
    const curve = makeBezierLine(0, 0, 5, 5, '#000000', 2);
    const box = rect('#000000');
    const circle = new Ellipse(0, 0, 9, 9, 'circle');
    const arc = new Ellipse(0, 0, 9, 9, 'arc');
    const pts2 = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
    const pts3 = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
    const path2 = new Path(pts2, false, '#000000', 2, null);
    const path3 = new Path(pts3, false, '#000000', 2, null);
    const closed = new Path(pts3, true, '#000000', 2, null);
    const all = [open2, curve, box, circle, arc, path2, path3, closed];

    it('端は開いた線だけを順序のまま新しい配列で返す', () => {
        const selected = selectStrokeCapShapes(all);
        for (const shape of selected) {
            assert.equal(shape.getStrokeCapJoinUse().cap, true);
        }
        assert.deepEqual(selected, all.filter((shape) => shape.getStrokeCapJoinUse().cap));
        assert.equal(selected.includes(open2), true);
        assert.equal(selected.includes(curve), true);
        assert.equal(selected.includes(arc), true);
        assert.equal(selected.includes(path2), true);
        assert.equal(selected.includes(path3), true);
        for (const shape of [box, circle, closed]) {
            assert.equal(selected.includes(shape), false);
        }
        assert.notEqual(selected, all);
        assert.equal(all.length, 8);
    });
    it('角は四角・頂点3つ以上の開いたパス・閉じたパスだけ', () => {
        const selected = selectStrokeJoinShapes(all);
        assert.deepEqual(selected, [box, path3, closed]);
        assert.notEqual(selected, all);
    });
});

describe('buildStylePanelView: strokeOptions.cap・join', () => {
    it('選んでいない: 直前に使った値で押せる。受理できない値はnull', () => {
        const view = build([]);
        assert.deepEqual(view.strokeOptions.cap, { value: 'butt', disabled: false });
        assert.deepEqual(view.strokeOptions.join, { value: 'miter', disabled: false });
        const bad = buildStylePanelView({
            selectedShapes: [], newShapeStyle: { ...NEW_STYLE, strokeCap: 'x', strokeJoin: undefined }, rememberedColors: REMEMBERED,
        });
        assert.deepEqual(bad.strokeOptions.cap, { value: null, disabled: false });
        assert.deepEqual(bad.strokeOptions.join, { value: null, disabled: false });
    });
    it('四角だけ: 端は{null, true}・角は四角の値', () => {
        const view = build([new Rect(0, 0, 10, 10, '#000000', 2, null, 'center', capJoin('round', 'bevel'))]);
        assert.deepEqual(view.strokeOptions.cap, { value: null, disabled: true });
        assert.deepEqual(view.strokeOptions.join, { value: 'bevel', disabled: false });
    });
    it('直線だけ: 端は直線の値・角は{null, true}', () => {
        const view = build([new Line(0, 0, 10, 10, '#000000', 2, null, capJoin('square', 'round'))]);
        assert.deepEqual(view.strokeOptions.cap, { value: 'square', disabled: false });
        assert.deepEqual(view.strokeOptions.join, { value: null, disabled: true });
    });
    it('四角と直線の混在: 端は直線・角は四角の値で決める', () => {
        const box = new Rect(0, 0, 10, 10, '#000000', 2, null, 'center', capJoin('round', 'bevel'));
        const open = new Line(0, 0, 10, 10, '#000000', 2, null, capJoin('square', 'round'));
        const view = build([box, open]);
        assert.deepEqual(view.strokeOptions.cap, { value: 'square', disabled: false });
        assert.deepEqual(view.strokeOptions.join, { value: 'bevel', disabled: false });
    });
    it('効く図形の値がそろわなければnull（押せる）', () => {
        const a = new Line(0, 0, 10, 10, '#000000', 2, null, capJoin('square', 'miter'));
        const b = new Line(0, 0, 10, 10, '#000000', 2, null, capJoin('round', 'miter'));
        assert.deepEqual(build([a, b]).strokeOptions.cap, { value: null, disabled: false });
        const c = new Rect(0, 0, 10, 10, '#000000', 2, null, 'center', capJoin('butt', 'round'));
        const d = new Rect(0, 0, 10, 10, '#000000', 2, null, 'center', capJoin('butt', 'bevel'));
        assert.deepEqual(build([c, d]).strokeOptions.join, { value: null, disabled: false });
    });
    it('円だけ: 両方{null, true}', () => {
        const view = build([new Ellipse(0, 0, 9, 9, 'circle')]);
        assert.deepEqual(view.strokeOptions.cap, { value: null, disabled: true });
        assert.deepEqual(view.strokeOptions.join, { value: null, disabled: true });
    });
    it('弧だけ: 端だけ押せる', () => {
        const view = build([new Ellipse(0, 0, 9, 9, 'arc', '#000000', 2, null, 'center', capJoin('round', 'miter'))]);
        assert.deepEqual(view.strokeOptions.cap, { value: 'round', disabled: false });
        assert.deepEqual(view.strokeOptions.join, { value: null, disabled: true });
    });
    it('頂点3つの開いたパス: 両方押せる', () => {
        const pts3 = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
        const view = build([new Path(pts3, false, '#000000', 2, null)]);
        assert.deepEqual(view.strokeOptions.cap, { value: 'butt', disabled: false });
        assert.deepEqual(view.strokeOptions.join, { value: 'miter', disabled: false });
    });
});

describe('sampleStyleFromShape: strokeCap・strokeJoin', () => {
    it('閉じた図形・開いた線とも端・角を取り込む', () => {
        const box = new Rect(0, 0, 10, 10, '#000000', 2, null, 'center', capJoin('square', 'bevel'));
        const open = new Line(0, 0, 10, 10, '#000000', 2, null, capJoin('round', 'round'));
        assert.equal(sampleStyleFromShape(box).strokeCap, 'square');
        assert.equal(sampleStyleFromShape(box).strokeJoin, 'bevel');
        assert.equal(sampleStyleFromShape(open).strokeCap, 'round');
        assert.equal(sampleStyleFromShape(open).strokeJoin, 'round');
    });
});

/**
 * グラデーションの値を作る（受理される形）。
 * @param {string} type - 'linear'または'radial'
 * @param {string} start - 始まりの色
 * @param {string} end - 終わりの色
 * @returns {object} グラデーション
 */
function gradient(type, start, end) {
    return {
        type,
        stops: [{ offset: 0, color: start }, { offset: 1, color: end }],
        origin: { x: 0, y: 0 }, unitX: { x: 10, y: 0 }, unitY: { x: 0, y: 10 },
    };
}

/**
 * グラデーションで塗る矩形を作る。
 * @param {object|null} fillGradient - グラデーション
 * @returns {Rect} 矩形
 */
function gradientRect(fillGradient) {
    return new Rect(0, 0, 10, 10, '#000000', 2, '#ffffff', undefined, undefined, fillGradient);
}

describe('selectFillGradientShapes', () => {
    it('グラデーションの図形だけを新しい配列で返す', () => {
        const a = gradientRect(gradient('linear', '#ff0000', '#0000ff'));
        const b = rect('#000000', 2, '#ffffff');
        const shapes = [b, a, { fillGradient: undefined }];
        const selected = selectFillGradientShapes(shapes);
        assert.deepEqual(selected, [a]);
        assert.notEqual(selected, shapes);
        assert.equal(shapes.length, 3);
    });
});

describe('buildStylePanelView: fillSettings', () => {
    const linear = gradient('linear', '#ff0000', '#0000ff');
    /**
     * 選んでいないときの塗りの設定を、今の塗りのグラデーション付きで求める。
     * @param {object|null} fillGradientTemplate - 今の塗りのグラデーション
     * @param {string} [fillColor='#ffffff'] - 今の塗りの色
     * @returns {object} `fillSettings`
     */
    function buildNoSelection(fillGradientTemplate, fillColor = '#ffffff') {
        return buildStylePanelView({
            selectedShapes: [],
            newShapeStyle: { ...NEW_STYLE, fillColor, fillGradientTemplate },
            rememberedColors: REMEMBERED,
        }).fillSettings;
    }
    const ALL_ENABLED = { solid: false, linear: false, radial: false };
    it('選んでいない・今の塗りが単色: solidが押し込み・3つとも押せる・色の欄は押せない・見本なし', () => {
        for (const fillSettings of [build([]).fillSettings, buildNoSelection(null)]) {
            assert.deepEqual(fillSettings.type, { value: 'solid', disabled: ALL_ENABLED });
            assert.equal(fillSettings.startColor.disabled, true);
            assert.equal(fillSettings.endColor.disabled, true);
            assert.equal(fillSettings.swatchGradient, null);
            assert.equal(fillSettings.opensPanel, false);
        }
    });
    it('選んでいない・今の塗りが線形・円形: その種類・2色の欄は押せる・見本・小パネルを開く', () => {
        for (const type of ['linear', 'radial']) {
            const fillSettings = buildNoSelection({ type, startColor: '#FF0000', endColor: '#0000ff80' });
            assert.deepEqual(fillSettings.type, { value: type, disabled: ALL_ENABLED });
            assert.deepEqual(fillSettings.startColor, { color: '#ff0000', colorNote: '', disabled: false });
            assert.deepEqual(fillSettings.endColor, { color: '#0000ff80', colorNote: '', disabled: false });
            assert.deepEqual(fillSettings.swatchGradient, { type, startColor: '#ff0000', endColor: '#0000ff80' });
            assert.equal(fillSettings.opensPanel, true);
        }
    });
    it('選んでいない・今の塗りが読めない色のグラデーション: unsupportedと控えの色', () => {
        const fillSettings = buildNoSelection({ type: 'linear', startColor: 'red', endColor: '#0000ff' }, '#123456');
        assert.deepEqual(fillSettings.startColor, { color: '#123456', colorNote: 'unsupported', disabled: false });
        assert.deepEqual(fillSettings.endColor, { color: '#0000ff', colorNote: '', disabled: false });
        assert.deepEqual(fillSettings.swatchGradient, { type: 'linear', startColor: '#123456', endColor: '#0000ff' });
    });
    it('選んでいるときは今の塗りのグラデーションを見ない', () => {
        const view = buildStylePanelView({
            selectedShapes: [rect('#000000', 2, '#ff0000')],
            newShapeStyle: { ...NEW_STYLE, fillGradientTemplate: { type: 'radial', startColor: '#111111', endColor: '#222222' } },
            rememberedColors: REMEMBERED,
        });
        assert.equal(view.fillSettings.type.value, 'solid');
        assert.equal(view.fillSettings.swatchGradient, null);
        assert.equal(view.fillSettings.opensPanel, false);
    });
    it('開いた線だけ: 種類を押せる（塗りなしの開いた線は単色）', () => {
        const { fillSettings } = build([line('#000000')]);
        assert.deepEqual(fillSettings.type, { value: 'solid', disabled: { solid: false, linear: false, radial: false } });
        assert.equal(fillSettings.opensPanel, false);
    });
    it('単色だけ: solid・色の欄は押せない・見本なし', () => {
        const { fillSettings } = build([rect('#000000', 2, '#ff0000')]);
        assert.deepEqual(fillSettings.type, { value: 'solid', disabled: { solid: false, linear: false, radial: false } });
        assert.equal(fillSettings.startColor.disabled, true);
        assert.equal(fillSettings.swatchGradient, null);
        assert.equal(fillSettings.opensPanel, false);
    });
    it('線形だけ: linear・2色・見本・小パネルを開く', () => {
        const view = build([gradientRect(linear)]);
        assert.equal(view.fillSettings.type.value, 'linear');
        assert.deepEqual(view.fillSettings.startColor, { color: '#ff0000', colorNote: '', disabled: false });
        assert.deepEqual(view.fillSettings.endColor, { color: '#0000ff', colorNote: '', disabled: false });
        assert.deepEqual(view.fillSettings.swatchGradient, { type: 'linear', startColor: '#ff0000', endColor: '#0000ff' });
        assert.equal(view.fillSettings.opensPanel, true);
        assert.equal(view.fill.colorNote, '');
    });
    it('線形と円形: 種類はnull・見本は一番手前・塗りは混在', () => {
        const view = build([gradientRect(linear), gradientRect(gradient('radial', '#ff0000', '#0000ff'))]);
        assert.equal(view.fillSettings.type.value, null);
        assert.equal(view.fillSettings.swatchGradient.type, 'radial');
        assert.equal(view.fill.colorNote, 'mixed');
    });
    it('色がそろわない: 欄はmixed', () => {
        const view = build([gradientRect(linear), gradientRect(gradient('linear', '#00ff00', '#0000ff'))]);
        assert.equal(view.fillSettings.startColor.colorNote, 'mixed');
        assert.equal(view.fillSettings.startColor.color, '#00ff00');
        assert.equal(view.fillSettings.endColor.colorNote, '');
        assert.equal(view.fill.colorNote, 'mixed');
    });
    it('読めない色: unsupported', () => {
        const view = build([gradientRect(gradient('linear', 'red', '#0000ff'))]);
        assert.equal(view.fillSettings.startColor.colorNote, 'unsupported');
        assert.equal(view.fillSettings.startColor.color, view.fill.color);
    });
    it('単色とグラデーションが混ざる: fill.colorNoteはmixed・見本はグラデーションの図形', () => {
        const view = build([gradientRect(linear), rect('#000000', 2, '#ffffff')]);
        assert.equal(view.fill.colorNote, 'mixed');
        assert.equal(view.fillSettings.type.value, null);
        assert.equal(view.fillSettings.opensPanel, true);
        assert.deepEqual(view.fillSettings.swatchGradient, { type: 'linear', startColor: '#ff0000', endColor: '#0000ff' });
    });
    it('fillableShapesを渡すと複合パスの一番下の図形で決める', () => {
        const bottom = gradientRect(linear);
        const upper = rect('#000000', 2, '#ffffff');
        const view = buildStylePanelView({ selectedShapes: [bottom, upper], fillableShapes: [bottom], newShapeStyle: NEW_STYLE, rememberedColors: REMEMBERED });
        assert.equal(view.fillSettings.type.value, 'linear');
        assert.equal(view.fill.colorNote, '');
    });
});

describe('sampleStyleFromShape: fillGradient', () => {
    it('グラデーションの手本はfillGradientを入れる', () => {
        const g = gradient('radial', '#ff0000', '#0000ff');
        assert.equal(sampleStyleFromShape(gradientRect(g)).fillGradient.type, 'radial');
    });
    it('開いた線もfillGradientのキーを持つ（単色はnull）', () => {
        assert.equal(sampleStyleFromShape(line('#000000')).fillGradient, null);
    });
});
