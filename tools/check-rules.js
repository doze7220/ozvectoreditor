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
 *   閉じない文字列・コメント・正規表現・テンプレートリテラル。`PROJECT_ARCHITECTURE.md` が無い・読めない、
 *   `import-rules` のブロックが0個・2個以上、表の書式の誤り。読めない箇所を出して終わる）。
 *
 * 検査の一覧（判定は各関数の JSDoc に書く）:
 *   header — ファイル先頭の責務定義。判定は `checkHeader`。
 *   jsdoc — 関数・クラス・メソッドの JSDoc の有無。宣言を探すのは `findJsdocTargets`、判定は `checkJsdoc`。
 *   import — import の向き・表の列挙の古さ・`js/` の循環。import を取り出すのは `extractImports`、
 *     向きと列挙の古さの判定は `checkImports`、循環は `findImportCycles`。
 *
 * import の向きの表: `PROJECT_ARCHITECTURE.md` の、情報文字列 `import-rules` を付けたコードブロック（1つだけ）。
 *   読み取りは `readImportRules`、1行の書式は `parseRuleLine`。このスクリプトは向きの表を持たない。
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

/**
 * import の向きの表の1行。
 * @typedef {Object} ImportRule
 * @property {number} line 資料の中の行番号（1始まり）
 * @property {string} src 出元（`/` で終わればフォルダ、`.js` で終わればファイル）
 * @property {string[]} dests 先（`/` で終わるフォルダ・`.js` のファイル・`node:`）。`なし` の行は空
 * @property {boolean} typeRef JSDoc の型参照だけに当てる行なら true
 * @property {boolean} none `なし`（何も import しない）の行なら true
 * @property {string[]|null} srcOnly `出元だけ:` の名前の列挙。無ければ null
 * @property {string[]|null} destOnly `先だけ:` の名前の列挙。無ければ null
 */

/**
 * ソースの import 1件。
 * @typedef {Object} ImportRef
 * @property {string} spec import の指定の文字列
 * @property {number} line 違反に出す行（実行時は `import`／`export` の字句の行、型参照は `import(` のある行）
 * @property {boolean} typeRef JSDoc の型参照なら true、実行時なら false
 * @property {string|null} target 指す先のルートからの相対パス。`node:` 組み込みは `node:`。
 *   相対パスでも `node:` でもない指定・ルートの外を指す指定は null
 */

/** import の向きの表を置く資料（ルート直下）。 */
const ARCH_DOC = 'PROJECT_ARCHITECTURE.md';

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
 * 向きの表の1行を読む。書式（語は空白で区切る）:
 *   `<出元> -> <先> [<先> …] [(型参照)] [出元だけ: <名> …] [先だけ: <名> …]`、または `<出元> -> なし`。
 *   `<出元>`・`<先>` はルートからの相対パスで、`/` で終われば フォルダ（そのフォルダ以下のファイルすべて。前方一致）、
 *   `.js` で終われば そのファイル。`<先>` には `node:`（Node の組み込みモジュールすべて）も書ける。
 *   `出元だけ:` は、その向きを使ってよい出元のファイルの列挙（`<出元>` のフォルダ直下のファイルの、`.js` を除いた名前）。
 *   `<出元>` がファイルの行には書けない。`先だけ:` は、その向きで import してよい先のファイルの列挙
 *   （`<先>` のフォルダ直下のファイルの、`.js` を除いた名前）。`<先>` が1つのフォルダの行にだけ書ける。
 *   `(型参照)` は JSDoc の型参照だけに当てる行。`なし` はその出元が何も import しない行（ほかの語を続けない）。
 * 書式の誤りは FatalError（終了コード2）で、資料の行番号と読めない語を出す。
 * @param {string} text 行の本文（前後の空白を除いたもの）
 * @param {number} lineNo 資料の中の行番号
 * @returns {ImportRule} 読んだ行
 */
function parseRuleLine(text, lineNo) {
  /**
   * 書式の誤りのエラーを作る。
   * @param {string} what 読めない語・誤りの内容
   * @returns {FatalError} エラー
   */
  const fail = (what) => new FatalError(`${ARCH_DOC}:${lineNo} 表の書式の誤り（${what}）`);
  /**
   * 出元・先として読める指定か。
   * @param {string} word 語
   * @returns {boolean} `/` で終わる・`.js` で終わる語なら true
   */
  const isPathSpec = (word) => word.endsWith('/') || word.endsWith('.js');
  const words = text.split(/\s+/);
  const src = words[0];
  if (words[1] !== '->') throw fail(`出元の次が -> ではない: ${text}`);
  if (!isPathSpec(src)) throw fail(`出元が / か .js で終わらない: ${src}`);
  const rest = words.slice(2);
  if (rest.length === 0) throw fail('先が無い');
  /** @type {ImportRule} */
  const rule = { line: lineNo, src, dests: [], typeRef: false, none: false, srcOnly: null, destOnly: null };
  if (rest.includes('なし')) {
    if (rest.length !== 1) throw fail('なし の後ろ・前に語がある');
    rule.none = true;
    return rule;
  }
  /** @type {'dest'|'srcOnly'|'destOnly'} */
  let mode = 'dest';
  for (const word of rest) {
    if (word === '(型参照)') {
      if (mode !== 'dest' || rule.typeRef) throw fail(`(型参照) の位置か重複が誤り`);
      rule.typeRef = true;
    } else if (word === '出元だけ:') {
      if (rule.srcOnly !== null) throw fail('出元だけ: が重複');
      rule.srcOnly = [];
      mode = 'srcOnly';
    } else if (word === '先だけ:') {
      if (rule.destOnly !== null) throw fail('先だけ: が重複');
      rule.destOnly = [];
      mode = 'destOnly';
    } else if (mode === 'dest') {
      if (!(isPathSpec(word) || word === 'node:')) throw fail(`読めない語: ${word}`);
      rule.dests.push(word);
    } else {
      if (!/^[\p{L}\p{N}_$.-]+$/u.test(word) || word.endsWith('.js')) throw fail(`読めない名前（.js を除いた名前を書く）: ${word}`);
      (mode === 'srcOnly' ? rule.srcOnly : rule.destOnly)?.push(word);
    }
  }
  if (rule.dests.length === 0) throw fail('先が無い');
  if (rule.srcOnly !== null) {
    if (rule.srcOnly.length === 0) throw fail('出元だけ: の名前が無い');
    if (src.endsWith('.js')) throw fail('出元がファイルの行に 出元だけ: は書けない');
  }
  if (rule.destOnly !== null) {
    if (rule.destOnly.length === 0) throw fail('先だけ: の名前が無い');
    if (rule.dests.length !== 1 || !rule.dests[0].endsWith('/')) throw fail('先だけ: は 先 が1つのフォルダの行にだけ書ける');
  }
  return rule;
}

/**
 * `PROJECT_ARCHITECTURE.md` から向きの表を読む。表は情報文字列 `import-rules` を付けたコードブロック
 * （開始行が ```import-rules ちょうど）で、資料の中に1つだけ置く。空行と `#` で始まる行は読み飛ばす。
 * 1行の書式は `parseRuleLine` の JSDoc。`なし` の行と同じ出元の行がほかにあれば書式の誤り。
 * 資料が無い・読めない、ブロックが0個・2個以上、閉じない、書式の誤りは FatalError（終了コード2）。
 * @param {string} root ルートの絶対パス
 * @returns {ImportRule[]} 表の行（資料の順）
 */
function readImportRules(root) {
  let text;
  try {
    text = fs.readFileSync(path.join(root, ARCH_DOC), 'utf8');
  } catch (error) {
    throw new FatalError(`${ARCH_DOC} を読めない（${error instanceof Error ? error.message : String(error)}）`);
  }
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  /** @type {number[]} */
  const opens = [];
  lines.forEach((line, i) => { if (line.trimEnd() === '```import-rules') opens.push(i); });
  if (opens.length !== 1) throw new FatalError(`${ARCH_DOC}: import-rules のブロックが ${opens.length} 個ある（1つだけ置く）`);
  /** @type {ImportRule[]} */
  const rules = [];
  let closed = false;
  for (let i = opens[0] + 1; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('```')) { closed = true; break; }
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    rules.push(parseRuleLine(trimmed, i + 1));
  }
  if (!closed) throw new FatalError(`${ARCH_DOC}:${opens[0] + 1} import-rules のブロックが閉じない`);
  for (const rule of rules) {
    if (rule.none && rules.some((other) => other !== rule && other.src === rule.src)) {
      throw new FatalError(`${ARCH_DOC}:${rule.line} 表の書式の誤り（なし の行と同じ出元の行がほかにある: ${rule.src}）`);
    }
  }
  return rules;
}

/**
 * import の指定を、ルートからの相対パスにする。
 * @param {string} fromRel import するファイルのルートからの相対パス
 * @param {string} spec import の指定の文字列
 * @returns {string|null} 相対パス（`./`・`../` の指定）、`node:`（`node:` で始まる指定）。
 *   裸の名前・絶対パス・URL・ルートの外を指す指定は null
 */
function resolveSpecifier(fromRel, spec) {
  if (spec.startsWith('node:')) return 'node:';
  if (!(spec.startsWith('./') || spec.startsWith('../'))) return null;
  const joined = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  return joined.startsWith('../') ? null : joined;
}

/**
 * ファイルの import を取り出す。読むもの: コードの字句の `import`（直後が文字列、または `from` の次の文字列。
 * 複数行を含む）、`export * from`・`export { … } from` の形、`import(` の直後が文字列だけで `)` で閉じるもの（実行時）、
 * `/**` で始まるブロックコメントの中の import( に文字列を渡した型参照。
 * 読まないもの: `import(` の直後が文字列でない・文字列に式が続く（`+` で連結する等）動的 import、文字列・テンプレートリテラル・ほかのコメントの中の語。
 * 違反の行は、実行時は `import`／`export` の字句の行、型参照は `import(` のある行。
 * @param {SourceFile} file 調べるファイル
 * @returns {ImportRef[]} import（ファイル内の出現順に近い順）
 */
function extractImports(file) {
  /** @type {ImportRef[]} */
  const refs = [];
  const sig = file.tokens.filter((t) => t.type !== 'lineComment' && t.type !== 'blockComment');
  /**
   * 字句が指定の記号か。
   * @param {Token|undefined} t 字句
   * @param {string} v 記号
   * @returns {boolean} 記号なら true
   */
  const isPunct = (t, v) => t !== undefined && t.type === 'punct' && t.value === v;
  /**
   * 字句が文字列か。
   * @param {Token|undefined} t 字句
   * @returns {boolean} 文字列なら true
   */
  const isString = (t) => t !== undefined && t.type === 'string';
  /**
   * 字句が `from` か。
   * @param {Token|undefined} t 字句
   * @returns {boolean} 識別子 `from` なら true
   */
  const isFrom = (t) => t !== undefined && t.type === 'ident' && t.value === 'from';
  /**
   * import を足す。
   * @param {string} spec 指定の文字列
   * @param {number} line 違反に出す行
   * @param {boolean} typeRef 型参照なら true
   * @returns {void}
   */
  const add = (spec, line, typeRef) => { refs.push({ spec, line, typeRef, target: resolveSpecifier(file.rel, spec) }); };
  for (let p = 0; p < sig.length; p++) {
    const t = sig[p];
    if (t.type !== 'ident' || isPunct(sig[p - 1], '.')) continue;
    const next = sig[p + 1];
    if (t.value === 'import') {
      if (isString(next)) add(next.value.slice(1, -1), t.line, false);
      else if (isPunct(next, '(')) {
        if (isString(sig[p + 2]) && isPunct(sig[p + 3], ')')) add(sig[p + 2].value.slice(1, -1), t.line, false);
      } else if (!isPunct(next, '.')) {
        for (let q = p + 1; q < sig.length && !isPunct(sig[q], ';'); q++) {
          if (isFrom(sig[q]) && isString(sig[q + 1])) { add(sig[q + 1].value.slice(1, -1), t.line, false); break; }
        }
      }
    } else if (t.value === 'export') {
      if (isPunct(next, '*')) {
        for (let q = p + 2; q < Math.min(sig.length, p + 6); q++) {
          if (isFrom(sig[q]) && isString(sig[q + 1])) { add(sig[q + 1].value.slice(1, -1), t.line, false); break; }
        }
      } else if (isPunct(next, '{')) {
        const close = findClosingBracket(sig, p + 1);
        if (close >= 0 && isFrom(sig[close + 1]) && isString(sig[close + 2])) add(sig[close + 2].value.slice(1, -1), t.line, false);
      }
    }
  }
  const typeRefRe = /import\(\s*(['"])(.*?)\1\s*\)/g;
  for (const token of file.tokens) {
    if (token.type !== 'blockComment' || !token.value.startsWith('/**')) continue;
    let match;
    while ((match = typeRefRe.exec(token.value)) !== null) {
      const newlines = token.value.slice(0, match.index).split('\n').length - 1;
      add(match[2], token.line + newlines, true);
    }
  }
  return refs;
}

/**
 * 表の指定（フォルダ・ファイル・`node:`）がパスに当たるか。
 * @param {string} spec 表の `<出元>`・`<先>` の指定
 * @param {string} rel ルートからの相対パス（`node:` 組み込みは `node:`）
 * @returns {boolean} フォルダなら前方一致、ファイル・`node:` なら一致で true
 */
function specMatches(spec, rel) {
  return spec.endsWith('/') ? rel.startsWith(spec) : rel === spec;
}

/**
 * 行の `<出元>`・`<先>` の組が当たるか（`出元だけ:`・`先だけ:` は見ない）。
 * @param {ImportRule} rule 表の行
 * @param {string} srcRel 出元のファイル
 * @param {string} dstRel 先（ファイル・`node:`）
 * @returns {boolean} `なし` の行でなく、出元と先のどれかが当たれば true
 */
function pairMatches(rule, srcRel, dstRel) {
  return !rule.none && specMatches(rule.src, srcRel) && rule.dests.some((d) => specMatches(d, dstRel));
}

/**
 * 行が import に当たるか（出元・先・`出元だけ:`・`先だけ:` のすべて）。
 * @param {ImportRule} rule 表の行
 * @param {string} srcRel 出元のファイル
 * @param {string} dstRel 先（ファイル・`node:`）
 * @returns {boolean} すべて当たれば true
 */
function ruleMatches(rule, srcRel, dstRel) {
  if (!pairMatches(rule, srcRel, dstRel)) return false;
  if (rule.srcOnly && !rule.srcOnly.some((n) => srcRel === `${rule.src}${n}.js`)) return false;
  if (rule.destOnly && !rule.destOnly.some((n) => dstRel === `${rule.dests[0]}${n}.js`)) return false;
  return true;
}

/**
 * import が表で許されるか。実行時の import は `(型参照)` の無い行のどれかに、出元・先・`出元だけ:`・`先だけ:` が
 * すべて当たれば許す。型参照は、出元のフォルダと先のフォルダの組（`<出元>`・`<先>`）に `(型参照)` の行があれば、
 * その行（列挙を含む）だけで照らし、無ければ `(型参照)` の無い行のうち `<出元>`・`<先>` が当たる行があれば許す
 * （`出元だけ:`・`先だけ:` は当てない）。
 * @param {ImportRule[]} rules 表の行
 * @param {string} srcRel 出元のファイル
 * @param {ImportRef} ref import（`target` が null でないもの）
 * @returns {boolean} 許されるなら true
 */
function isImportAllowed(rules, srcRel, ref) {
  const target = /** @type {string} */ (ref.target);
  if (!ref.typeRef) return rules.some((r) => !r.typeRef && ruleMatches(r, srcRel, target));
  const typeRows = rules.filter((r) => r.typeRef && pairMatches(r, srcRel, target));
  if (typeRows.length > 0) return typeRows.some((r) => ruleMatches(r, srcRel, target));
  return rules.some((r) => !r.typeRef && pairMatches(r, srcRel, target));
}

/**
 * 検査3 `import`（向きと列挙の古さ）。対象は `js/`・`asset/`・`test/`・`tools/` の全 `.js`。
 * 向き: どの行にも当たらない import は違反（`isImportAllowed` の JSDoc のとおり）。相対パス（`./`・`../`）でも
 * `node:` でもない指定（裸の名前・絶対パス・URL）は、どのフォルダからでも違反。例外のコメントで打ち消せる。
 * 列挙の古さ: `出元だけ:` の名前のファイルが無い／そのファイルにその行に当たる import（`(型参照)` の行なら型参照）が無い、
 * `先だけ:` の名前のファイルが無い／その行の出元からそのファイルへの import が無い、`<出元>` がファイルでそのファイルが無い、
 * のときは `PROJECT_ARCHITECTURE.md:<行> [import] …` の違反として出す（例外のコメントで打ち消せない）。
 * @param {SourceFile[]} files 読み込んだファイルすべて
 * @param {ImportRule[]} rules 表の行
 * @returns {Violation[]} 違反
 */
function checkImports(files, rules) {
  /** @type {Violation[]} */
  const violations = [];
  const known = new Set(files.map((f) => f.rel));
  /** @type {Map<string, ImportRef[]>} */
  const refsByFile = new Map(files.map((f) => [f.rel, extractImports(f)]));
  for (const file of files) {
    for (const ref of refsByFile.get(file.rel) ?? []) {
      const kind = ref.typeRef ? '型参照' : 'import';
      if (ref.target === null) {
        violations.push({ file: file.rel, line: ref.line, check: 'import', message: `指定が相対パス（./・../）でも node: でもない、またはルートの外を指す（${kind}）: ${ref.spec}` });
      } else if (!isImportAllowed(rules, file.rel, ref)) {
        violations.push({ file: file.rel, line: ref.line, check: 'import', message: `向きが表に無い（${kind}）: ${file.rel} → ${ref.target}` });
      }
    }
  }
  /**
   * 資料の行の違反を足す。
   * @param {ImportRule} rule 表の行
   * @param {string} message 内容
   * @returns {void}
   */
  const stale = (rule, message) => violations.push({ file: ARCH_DOC, line: rule.line, check: 'import', message: `列挙が古い: ${message}`, noIgnore: true });
  /**
   * 行に当たる import が、指定のファイルから（先を指定すればその先へ）あるか。
   * @param {ImportRule} rule 表の行
   * @param {string} srcRel 出元のファイル
   * @param {string|null} dstRel 先のファイル。null なら先は問わない
   * @returns {boolean} あれば true
   */
  const hasImport = (rule, srcRel, dstRel) => (refsByFile.get(srcRel) ?? []).some((ref) => ref.typeRef === rule.typeRef
    && ref.target !== null && (dstRel === null || ref.target === dstRel) && ruleMatches(rule, srcRel, ref.target));
  for (const rule of rules) {
    if (rule.none) continue;
    if (rule.src.endsWith('.js') && !known.has(rule.src)) stale(rule, `出元のファイル ${rule.src} が無い`);
    for (const name of rule.srcOnly ?? []) {
      const file = `${rule.src}${name}.js`;
      if (!known.has(file)) stale(rule, `出元だけ: のファイル ${file} が無い`);
      else if (!hasImport(rule, file, null)) stale(rule, `出元だけ: のファイル ${file} に、この行に当たる${rule.typeRef ? '型参照' : ' import'}が無い`);
    }
    for (const name of rule.destOnly ?? []) {
      const dst = `${rule.dests[0]}${name}.js`;
      if (!known.has(dst)) stale(rule, `先だけ: のファイル ${dst} が無い`);
      else if (!files.some((f) => hasImport(rule, f.rel, dst))) stale(rule, `先だけ: のファイル ${dst} への、この行の出元からの${rule.typeRef ? '型参照' : ' import'}が無い`);
    }
  }
  return violations;
}

/**
 * 検査3 `import`（循環）。`js/` の実行時の import（相対パスで `js/` の中のファイルを指すもの。型参照は除く）の
 * 有向グラフを深さ優先でたどり、見つけた循環ごとに、循環を閉じる import の行に
 * `[import] 循環: a.js → b.js → a.js` を出す。例外のコメントで打ち消せない。
 * @param {SourceFile[]} files 読み込んだファイルすべて
 * @returns {Violation[]} 違反
 */
function findImportCycles(files) {
  const known = new Set(files.map((f) => f.rel));
  /** @type {Map<string, {target: string, line: number}[]>} */
  const graph = new Map();
  for (const file of files) {
    if (!file.rel.startsWith('js/')) continue;
    const edges = [];
    for (const ref of extractImports(file)) {
      if (!ref.typeRef && ref.target !== null && ref.target.startsWith('js/') && known.has(ref.target)) edges.push({ target: ref.target, line: ref.line });
    }
    graph.set(file.rel, edges);
  }
  /** @type {Violation[]} */
  const violations = [];
  /** @type {Map<string, number>} */
  const state = new Map();
  /** @type {string[]} */
  const stack = [];
  /**
   * 深さ優先で1ファイルからたどる。
   * @param {string} from たどるファイル
   * @returns {void}
   */
  const visit = (from) => {
    state.set(from, 1);
    stack.push(from);
    for (const edge of graph.get(from) ?? []) {
      const s = state.get(edge.target);
      if (s === 1) {
        const cycle = stack.slice(stack.indexOf(edge.target)).concat(edge.target);
        violations.push({ file: from, line: edge.line, check: 'import', message: `循環: ${cycle.join(' → ')}`, noIgnore: true });
      } else if (s === undefined) visit(edge.target);
    }
    stack.pop();
    state.set(from, 2);
  };
  for (const rel of graph.keys()) if (!state.has(rel)) visit(rel);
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
    const rules = readImportRules(root);
    /** @type {SourceFile[]} */
    const files = collectJsFiles(root).map((rel) => {
      const src = fs.readFileSync(path.join(root, rel), 'utf8').replace(/^\ufeff/, '');
      return { rel, src, tokens: tokenize(src, rel) };
    });
    /** @type {Violation[]} */
    const violations = [];
    for (const file of files) violations.push(...checkHeader(file), ...checkJsdoc(file));
    violations.push(...checkImports(files, rules), ...findImportCycles(files));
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
