/**
 * Shared CPython static analysis script.
 * Runs exclusively via CPython frontend modules (`tokenize`, `ast`, `symtable`, `compile`, `dis`).
 * NEVER executes (`exec` / `eval`) student code.
 */
export const PYTHON_INSPECTOR_SCRIPT = String.raw`
import ast
import dis
import io
import json
import keyword
import symtable
import sys
import time
import tokenize
import types

def _make_span(sl, sc, el, ec):
    return {
        "startLine": max(1, int(sl or 1)),
        "startCol": max(1, int((sc or 0) + 1)),
        "endLine": max(1, int(el or sl or 1)),
        "endCol": max(1, int((ec or sc or 0) + 1)),
    }

def _beginner_syntax_hint(msg, kind="syntax"):
    low = (msg or "").lower()
    if "unterminated string" in low or "eol while scanning" in low or "eof in multi-line" in low:
        return "You opened a quote (' or \") but forgot to close it before the line or file ended."
    if "was never closed" in low or "unexpected eof" in low or "parenthesis" in low:
        return "A parenthesis '(', bracket '[', or brace '{' was opened without a matching closing symbol."
    if "expected ':'" in low:
        return "Python compound headers (if, else, elif, for, while, def, class) must end with a colon ':'."
    if "indent" in low or kind == "IndentationError":
        return "Python groups blocks using consistent spaces. Check that lines inside this block align cleanly."
    if "return" in low and "outside function" in low:
        return "A 'return' statement can only appear inside a 'def' function body."
    if "outside loop" in low:
        return "'break' and 'continue' can only be used inside a 'for' or 'while' loop."
    if "cannot assign to" in low or "invalid syntax" in low:
        return "Check operator placement, variable names, colons, and matching brackets near the highlighted line."
    return msg or "Python could not parse this statement."

def _ast_node_label(node):
    cls = type(node).__name__
    if isinstance(node, ast.FunctionDef):
        return f"FunctionDef({node.name})"
    if isinstance(node, ast.AsyncFunctionDef):
        return f"AsyncFunctionDef({node.name})"
    if isinstance(node, ast.ClassDef):
        return f"ClassDef({node.name})"
    if isinstance(node, ast.Name):
        return f"Name({node.id})"
    if isinstance(node, ast.Constant):
        return f"Constant({repr(node.value)})"
    if isinstance(node, ast.arg):
        return f"arg({node.arg})"
    if isinstance(node, ast.Attribute):
        return f"Attribute(.{node.attr})"
    if isinstance(node, ast.alias):
        return f"alias({node.name})"
    if isinstance(node, ast.BinOp):
        return f"BinOp({type(node.op).__name__})"
    if isinstance(node, ast.UnaryOp):
        return f"UnaryOp({type(node.op).__name__})"
    if isinstance(node, ast.Compare):
        ops = ",".join(type(o).__name__ for o in node.ops)
        return f"Compare({ops})"
    if isinstance(node, ast.BoolOp):
        return f"BoolOp({type(node.op).__name__})"
    if isinstance(node, ast.AugAssign):
        return f"AugAssign({type(node.op).__name__}=)"
    return cls

def _serialize_ast(node, counter):
    counter[0] += 1
    nid = f"ast-{counter[0]}"
    attrs = {}
    for field in getattr(node, "_fields", ()):
        val = getattr(node, field, None)
        if isinstance(val, (str, int, float, bool)) or val is None:
            attrs[field] = val
        elif isinstance(val, ast.AST) and not getattr(val, "_fields", ()):
            attrs[field] = type(val).__name__

    children = []
    for child in ast.iter_child_nodes(node):
        if isinstance(child, ast.expr_context) or (not getattr(child, "_fields", ()) and isinstance(child, (ast.operator, ast.unaryop, ast.cmpop, ast.boolop))):
            continue
        children.append(_serialize_ast(child, counter))

    lineno = getattr(node, "lineno", None)
    col = getattr(node, "col_offset", None)
    end_lineno = getattr(node, "end_lineno", None)
    end_col = getattr(node, "end_col_offset", None)
    span = _make_span(lineno, col, end_lineno, end_col) if lineno is not None else None

    detail_parts = [f"{k}={repr(v)}" for k, v in list(attrs.items())[:3]]
    return {
        "id": nid,
        "type": type(node).__name__,
        "label": _ast_node_label(node),
        "detail": ", ".join(detail_parts) if detail_parts else "",
        "span": span,
        "attributes": attrs,
        "children": children,
    }

def _collect_ast_references(tree):
    decl_lines = {}
    ref_lines = {}
    inferred_types = {}
    for node in ast.walk(tree):
        ln = getattr(node, "lineno", None)
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            decl_lines.setdefault(node.name, ln)
            inferred_types.setdefault(node.name, "function")
            for a in getattr(node.args, "posonlyargs", []) + node.args.args + node.args.kwonlyargs:
                decl_lines.setdefault(a.arg, getattr(a, "lineno", ln))
            if node.args.vararg:
                decl_lines.setdefault(node.args.vararg.arg, getattr(node.args.vararg, "lineno", ln))
            if node.args.kwarg:
                decl_lines.setdefault(node.args.kwarg.arg, getattr(node.args.kwarg, "lineno", ln))
        elif isinstance(node, ast.ClassDef):
            decl_lines.setdefault(node.name, ln)
            inferred_types.setdefault(node.name, "class")
        elif isinstance(node, ast.Assign):
            val_type = None
            if isinstance(node.value, ast.Constant):
                val_type = type(node.value.value).__name__
            elif isinstance(node.value, ast.List):
                val_type = "list"
            elif isinstance(node.value, ast.Dict):
                val_type = "dict"
            elif isinstance(node.value, ast.Set):
                val_type = "set"
            elif isinstance(node.value, ast.Tuple):
                val_type = "tuple"
            for t in node.targets:
                if isinstance(t, ast.Name):
                    decl_lines.setdefault(t.id, getattr(t, "lineno", ln))
                    if val_type:
                        inferred_types.setdefault(t.id, val_type)
        elif isinstance(node, ast.For):
            if isinstance(node.target, ast.Name):
                decl_lines.setdefault(node.target.id, getattr(node.target, "lineno", ln))
        elif isinstance(node, ast.Import):
            for al in node.names:
                nm = al.asname or al.name.split(".")[0]
                decl_lines.setdefault(nm, ln)
                inferred_types.setdefault(nm, "module")
        elif isinstance(node, ast.ImportFrom):
            for al in node.names:
                nm = al.asname or al.name
                decl_lines.setdefault(nm, ln)
        elif isinstance(node, ast.Name):
            if ln:
                ref_lines.setdefault(node.id, set()).add(ln)
    return decl_lines, ref_lines, inferred_types

def _collect_symtable(table, decl_lines, ref_lines, inferred_types, out, idx_counter):
    scope_name = table.get_name()
    scope_type = str(table.get_type())
    for sym in table.get_symbols():
        idx_counter[0] += 1
        name = sym.get_name()
        flags = []
        if sym.is_parameter():
            flags.append("parameter")
        if sym.is_local():
            flags.append("local")
        if sym.is_global():
            flags.append("global")
        if sym.is_free():
            flags.append("free")
        if sym.is_imported():
            flags.append("imported")
        if sym.is_assigned():
            flags.append("assigned")
        if sym.is_referenced():
            flags.append("referenced")
        if sym.is_namespace():
            flags.append("namespace")

        if sym.is_imported():
            kind = "import"
        elif sym.is_parameter():
            kind = "parameter"
        elif inferred_types.get(name) == "function":
            kind = "function"
        elif inferred_types.get(name) == "class":
            kind = "class"
        else:
            kind = "variable"

        entry = {
            "id": f"sym-{idx_counter[0]}",
            "name": name,
            "kind": kind,
            "scope": scope_name,
            "scopeType": scope_type,
            "flags": flags,
            "line": decl_lines.get(name),
            "referencedLines": sorted(ref_lines.get(name, set())),
        }
        if name in inferred_types:
            entry["dataType"] = inferred_types[name]
        out.append(entry)

    for child in table.get_children():
        _collect_symtable(child, decl_lines, ref_lines, inferred_types, out, idx_counter)

def _is_const_expr(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float, str, bool)):
        return True
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub, ast.Not, ast.Invert)):
        return _is_const_expr(node.operand)
    if isinstance(node, ast.BinOp) and isinstance(node.op, (ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv, ast.Mod, ast.Pow)):
        return _is_const_expr(node.left) and _is_const_expr(node.right)
    return False

def _eval_const_ast(node):
    # Pure AST evaluator over numeric/string constants ONLY (never calls Python eval)
    if isinstance(node, ast.Constant):
        return node.value
    if isinstance(node, ast.UnaryOp):
        v = _eval_const_ast(node.operand)
        if isinstance(node.op, ast.UAdd): return +v
        if isinstance(node.op, ast.USub): return -v
        if isinstance(node.op, ast.Not): return not v
        if isinstance(node.op, ast.Invert): return ~v
    if isinstance(node, ast.BinOp):
        l = _eval_const_ast(node.left)
        r = _eval_const_ast(node.right)
        if isinstance(node.op, ast.Add): return l + r
        if isinstance(node.op, ast.Sub): return l - r
        if isinstance(node.op, ast.Mult): return l * r
        if isinstance(node.op, ast.Div) and r != 0: return l / r
        if isinstance(node.op, ast.FloorDiv) and r != 0: return l // r
        if isinstance(node.op, ast.Mod) and r != 0: return l % r
        if isinstance(node.op, ast.Pow) and abs(r) <= 20: return l ** r
    raise ValueError("Non-foldable constant")

def _collect_bytecode(code_obj, section, out_ir, out_target, seen_consts):
    for c in code_obj.co_consts:
        if not isinstance(c, types.CodeType):
            seen_consts.add(repr(c))

    for instr in dis.get_instructions(code_obj):
        pos = getattr(instr, "positions", None)
        span = None
        if pos and getattr(pos, "lineno", None) is not None:
            span = _make_span(pos.lineno, pos.col_offset, pos.end_lineno, pos.end_col_offset)
        elif instr.starts_line:
            span = _make_span(instr.starts_line, 0, instr.starts_line, 0)

        idx = len(out_target) + 1
        arg_repr = instr.argrepr or (str(instr.arg) if instr.arg is not None else "")
        text = f"{instr.opname} {arg_repr}".strip()
        out_ir.append({
            "id": f"ir-{idx}",
            "index": idx,
            "block": section,
            "opcode": instr.opname,
            "operands": arg_repr,
            "text": text,
            "span": span,
            "provenance": "native-compiler",
        })
        out_target.append({
            "id": f"tgt-{idx}",
            "offset": str(instr.offset).rjust(4, " "),
            "section": section,
            "opcode": instr.opname,
            "operand": arg_repr,
            "text": text,
            "span": span,
            "provenance": "native-compiler",
        })

    for const in code_obj.co_consts:
        if isinstance(const, types.CodeType):
            sub_section = f"{section}.{const.co_name}" if section != "<module>" else const.co_name
            _collect_bytecode(const, sub_section, out_ir, out_target, seen_consts)

def analyze_python_source(source):
    compiler_version = f"CPython {sys.version.split()[0]}"
    tokens = []
    lex_diag = None

    t0 = time.perf_counter()
    try:
        reader = io.StringIO(source).readline
        for tok in tokenize.generate_tokens(reader):
            tok_name = tokenize.tok_name.get(tok.type, str(tok.type))
            if tok_name in ("ENCODING", "ENDMARKER"):
                continue
            if tok_name in ("NL", "NEWLINE") and not tok.string:
                continue
            is_kw = tok_name == "NAME" and keyword.iskeyword(tok.string)
            disp_type = "KEYWORD" if is_kw else tok_name
            if tok_name in ("NL", "NEWLINE", "INDENT", "DEDENT"):
                raw_val = repr(tok.string) if tok_name in ("NL", "NEWLINE") else tok_name
            else:
                raw_val = tok.string
            tokens.append({
                "index": len(tokens),
                "type": disp_type,
                "value": raw_val,
                "raw": tok.string,
                "isKeyword": is_kw,
                "span": _make_span(tok.start[0], tok.start[1], tok.end[0], tok.end[1]),
            })
    except tokenize.TokenError as err:
        msg = err.args[0] if err.args else str(err)
        pos = err.args[1] if len(err.args) > 1 and isinstance(err.args[1], tuple) else (1, 0)
        lex_diag = {
            "category": "lexical_error",
            "stage": "lexical_analysis",
            "message": msg,
            "beginnerExplanation": _beginner_syntax_hint(msg),
            "span": _make_span(pos[0], pos[1], pos[0], pos[1] + 1),
            "rawDiagnostic": f"TokenError: {msg} at line {pos[0]}, col {pos[1] + 1}",
        }
    except IndentationError as err:
        ln = err.lineno or 1
        col = (err.offset or 1) - 1
        lex_diag = {
            "category": "syntax_error",
            "stage": "syntax_analysis",
            "message": err.msg,
            "beginnerExplanation": _beginner_syntax_hint(err.msg, "IndentationError"),
            "span": _make_span(ln, col, ln, col + 1),
            "rawDiagnostic": f"IndentationError: {err.msg} (line {ln}, column {col + 1})",
        }
    t_lex = round((time.perf_counter() - t0) * 1000, 2)

    if lex_diag:
        return {
            "compilerVersion": compiler_version,
            "tokens": tokens,
            "ast": None,
            "symbols": [],
            "ir": [],
            "optimizations": [],
            "targetCode": [],
            "failedStage": lex_diag["stage"],
            "diagnostics": [lex_diag],
            "durationsMs": {"lexical_analysis": t_lex},
        }

    # Stage 2: Syntax Analysis (ast.parse)
    t1 = time.perf_counter()
    try:
        tree = ast.parse(source, filename="<student>", mode="exec", type_comments=True)
        ast_json = _serialize_ast(tree, [0])
    except SyntaxError as err:
        ln = err.lineno or 1
        col = max(0, (err.offset or 1) - 1)
        end_ln = getattr(err, "end_lineno", None) or ln
        end_col = max(col + 1, (getattr(err, "end_offset", None) or (col + 2)) - 1)
        diag = {
            "category": "syntax_error",
            "stage": "syntax_analysis",
            "message": err.msg or "Invalid syntax",
            "beginnerExplanation": _beginner_syntax_hint(err.msg, type(err).__name__),
            "span": _make_span(ln, col, end_ln, end_col),
            "rawDiagnostic": f"{type(err).__name__}: {err.msg} (line {ln}, column {col + 1})",
        }
        return {
            "compilerVersion": compiler_version,
            "tokens": tokens,
            "ast": None,
            "symbols": [],
            "ir": [],
            "optimizations": [],
            "targetCode": [],
            "failedStage": "syntax_analysis",
            "diagnostics": [diag],
            "durationsMs": {"lexical_analysis": t_lex, "syntax_analysis": round((time.perf_counter() - t1) * 1000, 2)},
        }
    t_syn = round((time.perf_counter() - t1) * 1000, 2)

    # Stage 3: Semantic Analysis (symtable + compile-time semantic validation)
    t2 = time.perf_counter()
    symbols = []
    try:
        decl_lines, ref_lines, inferred_types = _collect_ast_references(tree)
        st = symtable.symtable(source, "<student>", "exec")
        _collect_symtable(st, decl_lines, ref_lines, inferred_types, symbols, [0])
        compiled = compile(source, "<student>", "exec")
    except SyntaxError as err:
        ln = err.lineno or 1
        col = max(0, (err.offset or 1) - 1)
        diag = {
            "category": "semantic_error",
            "stage": "semantic_analysis",
            "message": err.msg or "Semantic compile error",
            "beginnerExplanation": _beginner_syntax_hint(err.msg),
            "span": _make_span(ln, col, ln, col + 1),
            "rawDiagnostic": f"{type(err).__name__}: {err.msg} (line {ln}, column {col + 1})",
        }
        return {
            "compilerVersion": compiler_version,
            "tokens": tokens,
            "ast": ast_json,
            "symbols": symbols,
            "ir": [],
            "optimizations": [],
            "targetCode": [],
            "failedStage": "semantic_analysis",
            "diagnostics": [diag],
            "durationsMs": {
                "lexical_analysis": t_lex,
                "syntax_analysis": t_syn,
                "semantic_analysis": round((time.perf_counter() - t2) * 1000, 2),
            },
        }
    t_sem = round((time.perf_counter() - t2) * 1000, 2)

    # Stage 4 & Stage 6: CPython Intermediate & VM Bytecode via dis
    t3 = time.perf_counter()
    ir_items = []
    target_items = []
    seen_consts = set()
    _collect_bytecode(compiled, "<module>", ir_items, target_items, seen_consts)
    t_ir = round((time.perf_counter() - t3) * 1000, 2)

    # Stage 5: Real Compile-Time Optimizations (AST constant expressions vs CPython compiled code)
    t4 = time.perf_counter()
    optimizations = []
    opt_idx = 0
    for node in ast.walk(tree):
        if isinstance(node, (ast.BinOp, ast.UnaryOp)) and _is_const_expr(node):
            # Only report outermost foldable constant expression per subtree
            try:
                folded_val = _eval_const_ast(node)
                src_seg = ast.get_source_segment(source, node) or ast.dump(node)
                if repr(folded_val) in seen_consts:
                    opt_idx += 1
                    span = _make_span(node.lineno, node.col_offset, node.end_lineno, node.end_col_offset)
                    optimizations.append({
                        "id": f"opt-{opt_idx}",
                        "passName": "CPython Constant Folding",
                        "kind": "constant_folding",
                        "originalText": f"{src_seg} (runtime {type(node).__name__})",
                        "optimizedText": f"LOAD_CONST {repr(folded_val)}",
                        "status": "modified",
                        "explanation": f"CPython folded constant expression '{src_seg}' at compile time directly into LOAD_CONST {repr(folded_val)}.",
                        "span": span,
                    })
            except Exception:
                pass
        elif isinstance(node, ast.If) and isinstance(node.test, ast.Constant) and not node.test.value:
            opt_idx += 1
            span = _make_span(node.lineno, node.col_offset, node.end_lineno, node.end_col_offset)
            optimizations.append({
                "id": f"opt-{opt_idx}",
                "passName": "Dead-Branch Elimination",
                "kind": "dead_code_elimination",
                "originalText": f"if {repr(node.test.value)}: ({len(node.body)} statement(s))",
                "optimizedText": "Omitted from compiled bytecode" if not node.orelse else "Lowered only else branch",
                "status": "removed",
                "explanation": "CPython eliminated the unreachable false branch at compile time so no bytecode is emitted for it.",
                "span": span,
            })

    if not optimizations:
        optimizations.append({
            "id": "opt-none",
            "passName": "CPython Peephole / AST Pass",
            "kind": "none",
            "originalText": "No constant-folding or unreachable-branch transformations detected",
            "optimizedText": "Unchanged",
            "status": "unchanged",
            "explanation": "No applicable compile-time constant folding or dead-branch removal occurred for this source program.",
            "span": None,
        })
    t_opt = round((time.perf_counter() - t4) * 1000, 2)

    return {
        "compilerVersion": compiler_version,
        "tokens": tokens,
        "ast": ast_json,
        "symbols": symbols,
        "ir": ir_items,
        "optimizations": optimizations,
        "targetCode": target_items,
        "failedStage": None,
        "diagnostics": [],
        "durationsMs": {
            "lexical_analysis": t_lex,
            "syntax_analysis": t_syn,
            "semantic_analysis": t_sem,
            "intermediate_representation": t_ir,
            "code_optimization": t_opt,
            "target_code_generation": t_ir,
        },
    }

if __name__ == "__main__" and not globals().get("__cg_skip_main__"):
    raw_in = sys.stdin.read().strip()
    if raw_in:
        src = json.loads(raw_in).get("source", "")
        print(json.dumps(analyze_python_source(src)))
`;
