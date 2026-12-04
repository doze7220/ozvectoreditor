/**
 * 責務: リポジトリの全 .js を読み、機械的に判定できる決まりを確かめて違反を出力する開発用の検査スクリプト。
 * node: の組み込みモジュールだけを import し、ファイルは読むだけで書き換えない。
 */

/**
 * check-rules.js の概要（憲法1章の「検査コマンド」はこのコメントを指す）。
 *
 * 使い方: `node tools/check-rules.js [ルート]`
 *   ルートの既定はこのファイルの1つ上のフォルダ。引数があればそのフォルダをルートにする（検出の確かめ用）。
 *   ルート直下の `js/`・`test/`・`tools/`・`asset/` を再帰でたどり（無いフォルダは飛ばす）、拡張子 `.js` を調べる。
 *
 * 出力: 違反1件を1行で `ファイル:行 [検査名] 内容`（ファイルはルートからの相対パス、区切りは `/`）。
 *   ファイル名・行の順に並べ、最後に `違反 N 件`。違反なしなら `検査に合格（違反 0 件）` の1行だけ。
 *
 * 終了コード: 0 = 違反なし、1 = 違反あり、2 = 動けない（`.js` の字句を読めない:
 *   閉じない文字列・コメント・正規表現・テンプレートリテラル。読めない箇所を出して終わる）。
 *
 * 検査の一覧（判定は各関数の JSDoc に書く）:
 *   header — ファイル先頭の責務定義。判定は `checkHeader`。
 *   jsdoc — 関数・クラス・メソッドの JSDoc の有無。宣言を探すのは `findJsdocTargets`、判定は `checkJsdoc`。
 *
 * 例外のコメント: 違反の行の直前の行に `// check-rules-ignore <検査名>: <理由>` を書くと、
 *   その1行の、その検査名の違反を出さない。判定は `applyIgnoreComments`。
 *   使える検査名は `jsdoc`・`import`（`header` は使えない）。
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 違反1件。
 * @typedef {Object} Violation
 * @property {string} file ルートからの相対パス（区切りは `/`）
 * @property {number} line 1始まりの行番号
 * @property {string} check 検査名（`header`・`ignore` など）
 * @property {string} message 内容
 * @property {boolean} [noIgnore] true なら例外のコメントで打ち消せない
 */

/**
 * 字句1つ。
 * @typedef {Object} Token
 * @property {'lineComment'|'blockComment'|'string'|'template'|'regex'|'ident'|'number'|'punct'} type 字句の種類
 * @property {string} value 元の文字列
 * @property {number} line 開始行（1始まり）
 * @property {number} start 開始位置（ソース先頭からの文字数）
 */

/**
 * 読み込んだ `.js` ファイル1つ。
 * @typedef {Object} SourceFile
 * @property {string} rel ルートからの相対パス（区切りは `/`）
 * @property {string} src ソース本文（BOM を除く）
 * @property {Token[]} tokens 字句（コメントを含む）
 */

/** 調べるフォルダ（ルート直下）。 */
const SCAN_FOLDERS = ['js', 'test', 'tools', 'asset'];

/** 直前がこの語のとき `/` を正規表現の始まりとして読む語。 */
const REGEX_PRECEDING_KEYWORDS = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void',
  'throw', 'case', 'do', 'else', 'yield', 'await'
]);

/** 例外のコメントで使える検査名。 */
const IGNORABLE_CHECKS = new Set(['jsdoc', 'import']);

/**
 * 動けない（終了コード2）ことを表すエラー。
 */
class FatalError extends Error {
  /**
   * @param {string} message 出力する内容
   */
  constructor(message) {
    super(message);
    this.name = 'FatalError';
  }
}

/**
 * 検査のルートフォルダを決める。
 * @param {string[]} argv 引数（`node` とスクリプトのパスを除いたもの）
 * @returns {string} ルートの絶対パス
 */
function resolveRoot(argv) {
  if (argv.length > 0) return path.resolve(argv[0]);
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
}

/**
 * ルート直下の調べるフォルダをたどり、`.js` のファイルを集める。
 * @param {string} root ルートの絶対パス
 * @returns {string[]} ルートからの相対パス（区切りは `/`）。名前順
 */
function collectJsFiles(root) {
  /** @type {string[]} */
  const result = [];
  /**
   * フォルダを再帰でたどる。
   * @param {string} relDir ルートからの相対のフォルダ
   * @returns {void}
   */
  const walk = (relDir) => {
    const entries = fs.readdirSync(path.join(root, relDir), { withFileTypes: true });
    for (const entry of entries) {
      const rel = `${relDir}/${entry.name}`;
      if (entry.isDirectory()) walk(rel);
      else if (entry.isFile() && entry.name.endsWith('.js')) result.push(rel);
    }
  };
  for (const folder of SCAN_FOLDERS) {
    const abs = path.join(root, folder);
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) walk(folder);
  }
  return result.sort();
}

/**
 * 直前の意味のある字句から、次の `/` が正規表現の始まりかを決める。
 * @param {Token|undefined} prev 直前の字句（コメントを除く）。無ければ undefined
 * @returns {boolean} 正規表現の始まりなら true
 */
function slashStartsRegex(prev) {
  if (!prev) return true;
  if (prev.type === 'punct') return !(prev.value === ')' || prev.value === ']' || prev.value === '}');
  if (prev.type === 'ident') return REGEX_PRECEDING_KEYWORDS.has(prev.value);
  return false;
}

/**
 * ソースを字句に分ける。字句を読めないとき FatalError を投げる。
 * テンプレートリテラルは `${ … }` の中をコードとして読み、全体を1つの `template` 字句にする。
 * @param {string} src ソース本文
 * @param {string} rel エラー表示用のファイル名
 * @returns {Token[]} 字句（コメントを含む。空白・改行は含まない）
 */
function tokenize(src, rel) {
  const n = src.length;
  const identRe = /[\p{L}_$#][\p{L}\p{N}_$]*/uy;
  const numberRe = /[0-9][0-9a-zA-Z_.]*/y;

  /**
   * 読めない字句のエラーを作る。
   * @param {string} what 読めなかったもの
   * @param {number} line 開始行
   * @returns {FatalError} エラー
   */
  const fail = (what, line) => new FatalError(`${rel}:${line} 字句を読めない（${what}）`);

  /**
   * テンプレートリテラルを読む。
   * @param {number} from 開始バッククォートの次の位置
   * @param {number} startLine 開始行
   * @returns {{i: number, line: number}} 終了バッククォートの次の位置と、その行
   */
  const readTemplate = (from, startLine) => {
    let i = from;
    let line = startLine;
    while (i < n) {
      const c = src[i];
      if (c === '\\') {
        if (src[i + 1] === '\n') line++;
        i += 2;
      } else if (c === '`') {
        return { i: i + 1, line };
      } else if (c === '$' && src[i + 1] === '{') {
        const inner = scan(i + 2, line, true);
        i = inner.i;
        line = inner.line;
      } else {
        if (c === '\n') line++;
        i++;
      }
    }
    throw fail('閉じないテンプレートリテラル', startLine);
  };

  /**
   * コードを字句に分ける。`inExpr` が true なら対応する `}` で戻る。
   * @param {number} from 開始位置
   * @param {number} startLine 開始行
   * @param {boolean} inExpr テンプレートの `${ … }` の中なら true
   * @returns {{tokens: Token[], i: number, line: number}} 字句と、終了位置・行
   */
  function scan(from, startLine, inExpr) {
    /** @type {Token[]} */
    const tokens = [];
    let i = from;
    let line = startLine;
    let depth = 0;
    /** @type {Token|undefined} */
    let prevSig;

    /**
     * 字句を足す。
     * @param {Token['type']} type 種類
     * @param {number} start 開始位置
     * @param {number} end 終了位置（含まない）
     * @param {number} tokenLine 開始行
     * @returns {void}
     */
    const push = (type, start, end, tokenLine) => {
      const token = { type, value: src.slice(start, end), line: tokenLine, start };
      tokens.push(token);
      if (type !== 'lineComment' && type !== 'blockComment') prevSig = token;
    };

    while (i < n) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === '\u00a0' || c === '\ufeff') { i++; continue; }
      const next = src[i + 1];
      if (c === '/' && next === '/') {
        let end = src.indexOf('\n', i);
        if (end < 0) end = n;
        push('lineComment', i, end, line);
        i = end;
        continue;
      }
      if (c === '/' && next === '*') {
        const end = src.indexOf('*/', i + 2);
        if (end < 0) throw fail('閉じないコメント', line);
        const tokenLine = line;
        for (let k = i; k < end; k++) if (src[k] === '\n') line++;
        push('blockComment', i, end + 2, tokenLine);
        i = end + 2;
        continue;
      }
      if (c === '\'' || c === '"') {
        let k = i + 1;
        for (;;) {
          if (k >= n || src[k] === '\n') throw fail('閉じない文字列', line);
          if (src[k] === '\\') {
            if (src[k + 1] === '\n') line++;
            k += 2;
            continue;
          }
          if (src[k] === c) break;
          k++;
        }
        const tokenLine = line;
        push('string', i, k + 1, tokenLine);
        i = k + 1;
        continue;
      }
      if (c === '`') {
        const tokenLine = line;
        const end = readTemplate(i + 1, line);
        push('template', i, end.i, tokenLine);
        i = end.i;
        line = end.line;
        continue;
      }
      if (c === '/' && slashStartsRegex(prevSig)) {
        let k = i + 1;
        let inClass = false;
        for (;;) {
          if (k >= n || src[k] === '\n') throw fail('閉じない正規表現', line);
          const d = src[k];
          if (d === '\\') { k += 2; continue; }
          if (d === '[') inClass = true;
          else if (d === ']') inClass = false;
          else if (d === '/' && !inClass) break;
          k++;
        }
        k++;
        while (k < n && /[a-z]/.test(src[k])) k++;
        push('regex', i, k, line);
        i = k;
        continue;
      }
      identRe.lastIndex = i;
      const identMatch = identRe.exec(src);
      if (identMatch) {
        push('ident', i, i + identMatch[0].length, line);
        i += identMatch[0].length;
        continue;
      }
      if (c >= '0' && c <= '9') {
        numberRe.lastIndex = i;
        const m = numberRe.exec(src);
        const len = m ? m[0].length : 1;
        push('number', i, i + len, line);
        i += len;
        continue;
      }
      if (inExpr) {
        if (c === '{') depth++;
        else if (c === '}') {
          if (depth === 0) return { tokens, i: i + 1, line };
          depth--;
        }
      }
      if (c === '=' && next === '>') {
        push('punct', i, i + 2, line);
        i += 2;
        continue;
      }
      push('punct', i, i + 1, line);
      i++;
    }
    if (inExpr) throw fail('閉じないテンプレートリテラル（${ … } が閉じない）', startLine);
    return { tokens, i, line };
  }

  return scan(0, 1, false).tokens;
}

/**
 * 検査1 `header`: ファイル先頭の責務定義を判定する。
 * 対象は `js/`・`test/`・`tools/` の全 `.js`（`asset/` は対象外）。例外のコメントで打ち消せない。
 * 判定: 1行目が `/**` で始まり、そのコメントが5行目までにブロックコメントの終端で閉じ、中に「責務」の語を含む。
 * 違反は1行目に出し、満たさない条件を内容に書く。
 * @param {SourceFile} file 調べるファイル
 * @returns {Violation[]} 違反
 */
function checkHeader(file) {
  if (file.rel.startsWith('asset/')) return [];
  const lines = file.src.split(/\r?\n/);
  /**
   * 違反を作る。
   * @param {string} message 内容
   * @returns {Violation[]} 1件の違反
   */
  const one = (message) => [{ file: file.rel, line: 1, check: 'header', message, noIgnore: true }];
  if (!lines[0].startsWith('/**')) return one('1行目が /** で始まる責務定義のコメントではない');
  let closeIndex = -1;
  for (let k = 0; k < Math.min(lines.length, 5); k++) {
    const from = k === 0 ? 3 : 0;
    if (lines[k].indexOf('*/', from) >= 0) { closeIndex = k; break; }
  }
  if (closeIndex < 0) return one('先頭のコメントが5行目までに閉じない');
  const text = lines.slice(0, closeIndex + 1).join('\n');
  if (!text.includes('責務')) return one('先頭のコメントに「責務」の語が無い');
  return [];
}

/**
 * 字句の並びで、開き括弧の位置から対応する閉じ括弧の位置を探す（`{}`・`()`・`[]` を区別せず深さで数える）。
 * @param {Token[]} tokens 字句
 * @param {number} openIndex 開き括弧の字句の位置
 * @returns {number} 対応する閉じ括弧の位置。無ければ -1
 */
function findClosingBracket(tokens, openIndex) {
  let depth = 0;
  for (let k = openIndex; k < tokens.length; k++) {
    const t = tokens[k];
    if (t.type !== 'punct') continue;
    if (t.value === '(' || t.value === '[' || t.value === '{') depth++;
    else if (t.value === ')' || t.value === ']' || t.value === '}') {
      depth--;
      if (depth === 0) return k;
    }
  }
  return -1;
}

/**
 * `const`／`let`／`var` の最初の初期化子が関数式かアロー関数かを判定する。
 * @param {Token[]} tokens 字句
 * @param {number[]} sig コメントを除いた字句の、`tokens` の中での位置の並び
 * @param {number} p `=` の次の字句の `sig` の中での位置
 * @returns {boolean} 関数式（`function`・`async function`）かアロー関数なら true
 */
function initializerIsFunction(tokens, sig, p) {
  /**
   * `sig` の位置の字句を返す。
   * @param {number} q `sig` の中での位置
   * @returns {Token|undefined} 字句。範囲外なら undefined
   */
  const at = (q) => (q < sig.length ? tokens[sig[q]] : undefined);
  let q = p;
  const first = at(q);
  if (!first) return false;
  if (first.type === 'ident' && first.value === 'async') {
    const after = at(q + 1);
    if (after && !(after.type === 'punct' && after.value === '=>')) q++;
  }
  const head = at(q);
  if (!head) return false;
  if (head.type === 'ident' && head.value === 'function') return true;
  if (head.type === 'punct' && head.value === '(') {
    const close = findClosingBracket(tokens, sig[q]);
    if (close < 0) return false;
    const after = tokens[close + 1];
    for (let r = close + 1; r < tokens.length; r++) {
      if (tokens[r].type === 'lineComment' || tokens[r].type === 'blockComment') continue;
      return tokens[r].type === 'punct' && tokens[r].value === '=>' && after !== undefined;
    }
    return false;
  }
  if (head.type === 'ident') {
    const after = at(q + 1);
    return after !== undefined && after.type === 'punct' && after.value === '=>';
  }
  return false;
}

/**
 * 検査2 `jsdoc` が見る宣言を探す。
 * 見る宣言: 括弧（`{}`・`()`・`[]`）の深さがすべて0の位置の、`function` 宣言・`class` 宣言・
 * `const`／`let`／`var` で最初の初期化子が関数式（`function`・`async function`）かアロー関数
 * （`(…) =>`・`名前 =>`・`async` 付き）の宣言（いずれも `export`・`export default`・`async` 付きを含む。
 * 宣言の始まりは、これらの前置きの最初の字句）。最上位の `class` 宣言の本体の直下のメンバーのうち、
 * `constructor`・メソッド・`get`／`set`・`static`・`async`・`*`・`#` の付くメソッド（名前の次が `(`）。
 * 見ない宣言: 括弧の中の関数（内側の補助関数・コールバック・オブジェクトリテラルのメソッド）、
 * クラスのフィールド（名前の次が `=`・`;`）、関数でない定数、`const X = class …` の形。
 * メンバーの始まりは、クラス本体の `{` の直後・本体の深さでの `;` の直後・メソッド本体の `}` で
 * 本体の深さに戻った直後とする。フィールドは `;` で終わる前提で、`;` の無いフィールドの次のメンバーは
 * 見落とす（誤検知はしない）。
 * @param {Token[]} tokens 字句（コメントを含む）
 * @returns {{index: number, name: string}[]} 宣言の始まりの字句の位置（`tokens` の中）と、違反に書く名前
 */
function findJsdocTargets(tokens) {
  /** @type {number[]} */
  const sig = [];
  tokens.forEach((t, k) => { if (t.type !== 'lineComment' && t.type !== 'blockComment') sig.push(k); });
  /** @type {{index: number, name: string}[]} */
  const targets = [];
  const prefixWords = new Set(['export', 'default', 'async']);
  const startWords = new Set(['export', 'async', 'function', 'class', 'const', 'let', 'var']);
  /**
   * `sig` の位置の字句を返す。
   * @param {number} q `sig` の中での位置
   * @returns {Token|undefined} 字句。範囲外なら undefined
   */
  const at = (q) => (q < sig.length ? tokens[sig[q]] : undefined);
  /**
   * 字句が指定の記号か。
   * @param {Token|undefined} t 字句
   * @param {string} v 記号
   * @returns {boolean} 記号なら true
   */
  const isPunct = (t, v) => t !== undefined && t.type === 'punct' && t.value === v;
  let depth = 0;
  for (let p = 0; p < sig.length; p++) {
    const t = tokens[sig[p]];
    if (depth === 0 && t.type === 'ident' && startWords.has(t.value)) {
      const prev = at(p - 1);
      const atStatementStart = prev === undefined || isPunct(prev, ';') || isPunct(prev, '}');
      if (atStatementStart) readDeclaration(p);
    }
    if (t.type === 'punct') {
      if (t.value === '(' || t.value === '[' || t.value === '{') depth++;
      else if (t.value === ')' || t.value === ']' || t.value === '}') depth--;
    }
  }
  return targets;

  /**
   * 文の始まりの字句から宣言を読み、見る宣言なら `targets` に足す。
   * @param {number} startP 文の始まりの字句の `sig` の中での位置
   * @returns {void}
   */
  function readDeclaration(startP) {
    let q = startP;
    for (;;) {
      const c = at(q);
      if (c && c.type === 'ident' && prefixWords.has(c.value) && at(q + 1) !== undefined) q++;
      else break;
    }
    const head = at(q);
    if (!head || head.type !== 'ident') return;
    if (head.value === 'function') {
      let r = q + 1;
      if (isPunct(at(r), '*')) r++;
      const nameToken = at(r);
      const name = nameToken && nameToken.type === 'ident' ? nameToken.value : '(無名)';
      targets.push({ index: sig[startP], name });
    } else if (head.value === 'class') {
      const nameToken = at(q + 1);
      const name = nameToken && nameToken.type === 'ident' && nameToken.value !== 'extends' ? nameToken.value : '(無名)';
      targets.push({ index: sig[startP], name });
      readClassMembers(q, name);
    } else if (head.value === 'const' || head.value === 'let' || head.value === 'var') {
      const nameToken = at(q + 1);
      if (!nameToken || nameToken.type !== 'ident' || !isPunct(at(q + 2), '=')) return;
      if (initializerIsFunction(tokens, sig, q + 3)) targets.push({ index: sig[startP], name: nameToken.value });
    }
  }

  /**
   * `class` 宣言の本体の直下のメンバーを読み、メソッドなら `targets` に足す。
   * @param {number} classP `class` の字句の `sig` の中での位置
   * @param {string} className クラス名
   * @returns {void}
   */
  function readClassMembers(classP, className) {
    let q = classP + 1;
    while (q < sig.length && !isPunct(at(q), '{')) q++;
    if (q >= sig.length) return;
    const bodyEnd = findClosingBracket(tokens, sig[q]);
    if (bodyEnd < 0) return;
    let memberDepth = 0;
    let atStart = true;
    for (let r = q + 1; r < sig.length && sig[r] < bodyEnd; r++) {
      const t = tokens[sig[r]];
      if (atStart && memberDepth === 0) {
        atStart = false;
        let m = r;
        for (;;) {
          const c = at(m);
          const after = at(m + 1);
          const isModifier = c && c.type === 'ident' && ['static', 'async', 'get', 'set'].includes(c.value)
            && after !== undefined && !isPunct(after, '(') && !isPunct(after, '=') && !isPunct(after, ';');
          if (isModifier || isPunct(c, '*')) m++;
          else break;
        }
        const nameToken = at(m);
        if (nameToken && (nameToken.type === 'ident' || nameToken.type === 'string' || nameToken.type === 'number') && isPunct(at(m + 1), '(')) {
          targets.push({ index: sig[r], name: `${className}.${nameToken.value}` });
        }
      }
      if (t.type === 'punct') {
        if (t.value === '(' || t.value === '[' || t.value === '{') memberDepth++;
        else if (t.value === ')' || t.value === ']' || t.value === '}') {
          memberDepth--;
          if (memberDepth === 0 && t.value === '}') atStart = true;
        } else if (t.value === ';' && memberDepth === 0) atStart = true;
      }
    }
  }
}

/**
 * 検査2 `jsdoc`: 宣言の JSDoc の有無を判定する。
 * 対象は `js/`・`test/`・`tools/` の全 `.js`（`asset/` は対象外）。見る宣言は `findJsdocTargets` の JSDoc のとおり。
 * 判定: 宣言の始まりの字句の直前の字句（空白・改行は字句に含めない）が、`/**` で始まるブロックコメントである。
 * 中身（`@param`・`@returns`）は見ない。違反は宣言の始まりの行に出し、内容に宣言の名前を書く。
 * @param {SourceFile} file 調べるファイル
 * @returns {Violation[]} 違反
 */
function checkJsdoc(file) {
  if (file.rel.startsWith('asset/')) return [];
  /** @type {Violation[]} */
  const violations = [];
  for (const target of findJsdocTargets(file.tokens)) {
    const before = target.index > 0 ? file.tokens[target.index - 1] : undefined;
    const documented = before !== undefined && before.type === 'blockComment' && before.value.startsWith('/**');
    if (!documented) {
      violations.push({ file: file.rel, line: file.tokens[target.index].line, check: 'jsdoc', message: `JSDoc が無い: ${target.name}` });
    }
  }
  return violations;
}

/**
 * 例外のコメントを適用する。違反の行の直前の行にある
 * `// check-rules-ignore <検査名>: <理由>`（行頭の空白は可。`//` で始まる行コメントだけ）は、
 * その1行の、その検査名の違反を取り除く。
 * 次は取り除かずに、コメントの行の `[ignore]` の違反として出す: 理由が空、検査名が `jsdoc`・`import` 以外
 * （`header` を含む）、直後の行に打ち消す違反が無い。`noIgnore` の違反は打ち消せない。
 * @param {SourceFile[]} files 読み込んだファイル
 * @param {Violation[]} violations 検査の違反
 * @returns {Violation[]} 例外を適用した後の違反（`[ignore]` の違反を含む）
 */
function applyIgnoreComments(files, violations) {
  const commentRe = /^\/\/\s*check-rules-ignore\s+(\S*?):(.*)$/;
  /** @type {Violation[]} */
  const extra = [];
  /** @type {Set<Violation>} */
  const removed = new Set();
  for (const file of files) {
    for (const token of file.tokens) {
      if (token.type !== 'lineComment' || !token.value.includes('check-rules-ignore')) continue;
      const lineStart = file.src.lastIndexOf('\n', token.start - 1) + 1;
      if (file.src.slice(lineStart, token.start).trim() !== '') continue;
      /**
       * `[ignore]` の違反を足す。
       * @param {string} message 内容
       * @returns {void}
       */
      const report = (message) => extra.push({ file: file.rel, line: token.line, check: 'ignore', message, noIgnore: true });
      const match = commentRe.exec(token.value);
      if (!match) { report('例外のコメントの書式が `// check-rules-ignore <検査名>: <理由>` ではない'); continue; }
      const name = match[1];
      if (!IGNORABLE_CHECKS.has(name)) { report(`例外のコメントの検査名 "${name}" は使えない（使えるのは jsdoc・import）`); continue; }
      if (match[2].trim() === '') { report('例外のコメントの理由が空'); continue; }
      const targets = violations.filter((v) => v.file === file.rel && v.check === name && v.line === token.line + 1 && !v.noIgnore);
      if (targets.length === 0) { report(`例外のコメントの直後の行に打ち消す ${name} の違反が無い`); continue; }
      for (const v of targets) removed.add(v);
    }
  }
  return violations.filter((v) => !removed.has(v)).concat(extra);
}

/**
 * 違反を出力の文字列にする。ファイル名・行の順に並べ、最後に件数の行を足す。
 * @param {Violation[]} violations 違反
 * @returns {string} 出力する文字列（改行区切り）
 */
function formatViolations(violations) {
  if (violations.length === 0) return '検査に合格（違反 0 件）';
  const sorted = violations.slice().sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
  const lines = sorted.map((v) => `${v.file}:${v.line} [${v.check}] ${v.message}`);
  lines.push(`違反 ${violations.length} 件`);
  return lines.join('\n');
}

/**
 * 検査を実行して出力し、終了コードを決める。
 * @param {string[]} argv 引数（`node` とスクリプトのパスを除いたもの）
 * @returns {number} 終了コード（0 = 違反なし、1 = 違反あり、2 = 動けない）
 */
function main(argv) {
  try {
    const root = resolveRoot(argv);
    /** @type {SourceFile[]} */
    const files = collectJsFiles(root).map((rel) => {
      const src = fs.readFileSync(path.join(root, rel), 'utf8').replace(/^\ufeff/, '');
      return { rel, src, tokens: tokenize(src, rel) };
    });
    /** @type {Violation[]} */
    const violations = [];
    for (const file of files) violations.push(...checkHeader(file), ...checkJsdoc(file));
    const result = applyIgnoreComments(files, violations);
    console.log(formatViolations(result));
    return result.length === 0 ? 0 : 1;
  } catch (error) {
    if (error instanceof FatalError) {
      console.error(error.message);
      return 2;
    }
    throw error;
  }
}

process.exitCode = main(process.argv.slice(2));
