/**
 * A small reader for Design Tokens Community Group (DTCG) JSON: groups,
 * `$type` inheritance and `{alias}` references. Hand-rolled on purpose;
 * no token-build dependency (issue #4).
 */

/** A token with `$type` inherited and aliases followed to a final value. */
export interface ResolvedToken {
  readonly path: readonly string[];
  readonly type: string;
  /** The final `$value`, after following every alias. */
  readonly value: unknown;
  /** When the token is an alias, the path of the token it points at. */
  readonly alias?: readonly string[];
}

type Group = { readonly [key: string]: unknown };

interface RawToken {
  readonly path: string[];
  readonly type: string | undefined;
  readonly value: unknown;
}

const ALIAS = /^\{([^{}]+)\}$/;

function isGroup(node: unknown): node is Group {
  return typeof node === "object" && node !== null && !Array.isArray(node);
}

function aliasTarget(value: unknown): string | undefined {
  return typeof value === "string" ? ALIAS.exec(value)?.[1] : undefined;
}

function collect(source: Group): RawToken[] {
  const tokens: RawToken[] = [];
  const walk = (group: Group, path: string[], inherited?: string) => {
    const type = typeof group.$type === "string" ? group.$type : inherited;
    for (const [key, node] of Object.entries(group)) {
      if (key.startsWith("$") || !isGroup(node)) continue;
      const nodePath = [...path, key];
      if ("$value" in node) {
        const ownType = typeof node.$type === "string" ? node.$type : type;
        tokens.push({ path: nodePath, type: ownType, value: node.$value });
      } else {
        walk(node, nodePath, type);
      }
    }
  };
  walk(source, []);
  return tokens;
}

/**
 * Flatten a DTCG document into its tokens, in document order, with
 * aliases resolved. Throws on a missing `$type`, a missing alias target
 * or a circular alias.
 */
export function resolveTokens(source: Group): ResolvedToken[] {
  const raw = collect(source);
  const byName = new Map(raw.map((t) => [t.path.join("."), t]));
  const resolved = new Map<string, { type: string; value: unknown }>();

  const resolve = (
    token: RawToken,
    chain: readonly string[],
  ): { type: string; value: unknown } => {
    const name = token.path.join(".");
    const done = resolved.get(name);
    if (done) return done;
    if (chain.includes(name)) {
      throw new Error(`Circular alias: ${[...chain, name].join(" -> ")}`);
    }
    const target = aliasTarget(token.value);
    let result: { type: string | undefined; value: unknown };
    if (target === undefined) {
      result = { type: token.type, value: token.value };
    } else {
      const next = byName.get(target);
      if (!next) {
        throw new Error(
          `"${name}" refers to "{${target}}", which does not exist`,
        );
      }
      const followed = resolve(next, [...chain, name]);
      result = { type: token.type ?? followed.type, value: followed.value };
    }
    if (result.type === undefined) {
      throw new Error(`Token "${name}" has no $type`);
    }
    const final = { type: result.type, value: result.value };
    resolved.set(name, final);
    return final;
  };

  return raw.map((token) => {
    const { type, value } = resolve(token, []);
    const target = aliasTarget(token.value);
    return target === undefined
      ? { path: token.path, type, value }
      : { path: token.path, type, value, alias: target.split(".") };
  });
}
