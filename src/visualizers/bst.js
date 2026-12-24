// Binary search tree visualizer: search, insert, delete, inorder (chapter 23 listings).
// The step generators are pure algorithm logic; view() only draws a step.
import { el } from '../core/dom.js';
import { renderDiagram } from '../render/diagrams.js';
import { createPlayer, parseInts, parseInt1 } from './player.js';

const SEARCH = `def search(root, key):
    node = root
    while node is not None and node.val != key:
        node = node.left if key < node.val else node.right
    return node`;

const INSERT = `def insert(root, key):
    if root is None:
        return TreeNode(key)
    if key < root.val:
        root.left = insert(root.left, key)
    elif key > root.val:
        root.right = insert(root.right, key)
    return root`;

const DELETE = `def delete(root, key):
    if root is None:
        return None
    if key < root.val:
        root.left = delete(root.left, key)
    elif key > root.val:
        root.right = delete(root.right, key)
    else:
        if root.left is None:
            return root.right
        if root.right is None:
            return root.left
        succ = root.right
        while succ.left is not None:
            succ = succ.left
        root.val = succ.val
        root.right = delete(root.right, succ.val)
    return root`;

const INORDER = `def inorder(root):
    out, stack, node = [], [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        out.append(node.val)
        node = node.right
    return out`;

let nextId = 0;
const leaf = (val) => ({ id: `t${nextId++}`, val, left: null, right: null });
function plainInsert(root, key) {
  if (!root) return leaf(key);
  if (key < root.val) root.left = plainInsert(root.left, key);
  else if (key > root.val) root.right = plainInsert(root.right, key);
  return root;
}
const build = (keys) => keys.reduce(plainInsert, null);
const height = (n) => (n ? 1 + Math.max(height(n.left), height(n.right)) : -1);
const keysOf = (n) => (n ? [...keysOf(n.left), n.val, ...keysOf(n.right)] : []);
const list = (v) => (v.length ? v.join(', ') : 'empty');

/** A copy of the tree in the shape the tree diagram takes. */
function spec(root) {
  const nodes = [];
  const walk = (n) => {
    const kids = n.left || n.right ? [n.left?.id ?? null, n.right?.id ?? null] : undefined;
    nodes.push({ id: n.id, label: String(n.val), children: kids });
    for (const k of [n.left, n.right]) if (k) walk(k);
  };
  if (root) walk(root);
  return { root: root?.id ?? null, nodes };
}

/* Extra step fields read by the view: tree (spec), at (current node id), seen (ids already passed) */
export function* searchSteps({ keys, key }) {
  const root = build(keys), tree = spec(root), seen = [];
  let node = root, compared = 0;
  const snap = () => ({ tree, at: node?.id ?? null, seen: [...seen], state: [['key', key], ['nodes compared', compared], ['height', height(root)]] });
  yield { ...snap(), line: 2, msg: `Start at the root, ${root.val}, looking for ${key}.` };
  while (node && node.val !== key) {
    const from = node, left = key < node.val;
    compared++;
    seen.push(from.id);
    node = left ? node.left : node.right;
    yield { ...snap(), line: [3, 4], msg: `${key} ${left ? '<' : '>'} ${from.val}, so it can only be in the ${left ? 'left' : 'right'} subtree. The other side is discarded. ${node ? `Move to ${node.val}.` : 'There is nothing there: node is None.'}` };
  }
  if (node) compared++;
  yield { ...snap(), line: 5, done: true, answer: node ? node.val : null, msg: node ? `Found ${key} after comparing ${compared} of ${tree.nodes.length} nodes.` : `${key} is not in the tree. The walk followed one root-to-leaf path, O(h).` };
}

/** Recursion shared by insert and delete: `tell` records a step against the current whole tree. */
function steps(keys, key, run) {
  const t = { root: build(keys) }, out = [], path = [];
  const tell = (at, line, msg, extra) => out.push({
    tree: spec(t.root), at: at?.id ?? null, seen: path.filter((p) => p !== at).map((p) => p.id), line, msg,
    state: [['key', key], ['call stack', list(path.map((p) => p.val))], ['inorder', list(keysOf(t.root))]], ...extra,
  });
  run(t, tell, path);
  return out;
}

export function insertSteps({ keys, key }) {
  return steps(keys, key, (t, tell, path) => {
    let added = null;
    const insert = (node, link) => {
      if (!node) {
        added = leaf(key);
        link(added);
        tell(added, [2, 3], `This spot is empty, so ${key} becomes a new leaf here. The caller's assignment attaches it.`);
        return;
      }
      path.push(node);
      if (key === node.val) tell(node, 8, `${key} is already in the tree, so nothing changes.`);
      else {
        const side = key < node.val ? 'left' : 'right';
        tell(node, side === 'left' ? [4, 5] : [6, 7], `${key} ${side === 'left' ? '<' : '>'} ${node.val}: insert into the ${side} subtree.`);
        insert(node[side], (n) => { node[side] = n; });
      }
      path.pop();
    };
    tell(t.root, 1, `Insert ${key}, starting at the root.`);
    insert(t.root, (n) => { t.root = n; });
    tell(added, 8, added ? `${key} is in place and the inorder is still sorted. The height is now ${height(t.root)}.` : 'The tree is unchanged.', { done: true, answer: keysOf(t.root) });
  });
}

export function deleteSteps({ keys, key }) {
  return steps(keys, key, (t, tell, path) => {
    let found = false;
    const del = (node, k, link) => {
      if (!node) { tell(null, [2, 3], `Reached an empty spot: ${k} is not in the tree.`); return; }
      path.push(node);
      if (k !== node.val) {
        const side = k < node.val ? 'left' : 'right';
        tell(node, side === 'left' ? [4, 5] : [6, 7], `${k} ${side === 'left' ? '<' : '>'} ${node.val}: delete from the ${side} subtree.`);
        del(node[side], k, (n) => { node[side] = n; });
      } else if (!node.left || !node.right) {
        found = true;
        const child = node.left ?? node.right;
        tell(node, node.left ? [11, 12] : [9, 10], child ? `Found ${k}. It has one child, ${child.val}, which takes its place.` : `Found ${k}. It is a leaf, so it is simply removed.`);
        path.pop();
        link(child);
        tell(child, node.left ? 12 : 10, `The parent now points ${child ? `to ${child.val}` : 'to nothing'}.`);
        return;
      } else {
        found = true;
        tell(node, [8, 13], `Found ${k}. It has two children, so it cannot just be unlinked. Look for its successor: the smallest key in the right subtree.`);
        let succ = node.right;
        tell(succ, 13, `Start at the right child, ${succ.val}.`);
        while (succ.left) { succ = succ.left; tell(succ, [14, 15], `Go left to ${succ.val}.`); }
        node.val = succ.val;
        tell(node, 16, `${succ.val} has no left child, so it is the successor. Copy it over ${k}. For the moment the key appears twice.`);
        tell(node, 17, `Now delete the old ${succ.val} from the right subtree. It has at most one child, so this is an easy case.`);
        del(node.right, succ.val, (n) => { node.right = n; });
      }
      path.pop();
    };
    tell(t.root, 1, `Delete ${key}, starting at the root.`);
    del(t.root, key, (n) => { t.root = n; });
    tell(null, 18, found ? `Done. The inorder is still sorted: ${list(keysOf(t.root))}.` : 'The tree is unchanged.', { done: true, answer: keysOf(t.root) });
  });
}

export function* inorderSteps({ keys }) {
  const root = build(keys), tree = spec(root), out = [], stack = [], seen = [];
  let node = root;
  const snap = (at) => ({ tree, at: at?.id ?? null, seen: [...seen], state: [['stack (top last)', list(stack.map((n) => n.val))], ['output', list(out)]] });
  yield { ...snap(node), line: 2, msg: 'Inorder visits the left subtree, then the node, then the right subtree. The stack remembers the nodes still waiting for their turn.' };
  while (stack.length || node) {
    if (node) {
      while (node) {
        stack.push(node);
        const pushed = node;
        node = node.left;
        yield { ...snap(pushed), line: [5, 6], msg: `Push ${pushed.val} and go left: everything smaller must come first.` };
      }
    }
    node = stack.pop();
    out.push(node.val);
    seen.push(node.id);
    yield { ...snap(node), line: [7, 8], msg: `Nothing further left, so pop ${node.val} and output it.${node.right ? ' Its right subtree is next.' : ''}` };
    node = node.right;
  }
  yield { ...snap(), line: 10, done: true, answer: out, msg: `Output: ${list(out)}. For a binary search tree, inorder is sorted order.` };
}

function view() {
  const node = el('div', { class: 'gs-figure' });
  return {
    node,
    render(s) {
      if (s.tree.root === null) { node.replaceChildren(el('div', { class: 'dg-empty' }, 'empty tree')); return; }
      const figure = renderDiagram({ kind: 'tree', ...s.tree, highlight: s.at ? [s.at] : [] });
      figure.querySelectorAll('circle').forEach((c) => c.classList.toggle('is-done', s.seen.includes(c.dataset.id) && !c.classList.contains('is-hl')));
      node.replaceChildren(figure);
    },
  };
}

const distinct = parseInts({ maxLen: 10 });
const fields = [
  { key: 'keys', label: 'Keys, inserted in this order', value: '8, 3, 10, 1, 6, 14, 4, 7, 13', parse: distinct },
  { key: 'key', label: 'Key', value: '7', short: true, parse: parseInt1('The key', -99, 99) },
];
const withKey = (value) => [fields[0], { ...fields[1], value }];
const chain = { label: 'Sorted order (a chain)', values: { keys: '1, 2, 3, 4, 5, 6, 7' } };

export const MODES = [
  { id: 'search', label: 'Search', code: SEARCH, steps: searchSteps, view, fields, examples: [{ label: 'Missing key', values: { key: '5' } }, chain] },
  { id: 'insert', label: 'Insert', code: INSERT, steps: insertSteps, view, fields: withKey('5'), examples: [{ label: 'Duplicate', values: { key: '6' } }, chain] },
  {
    id: 'delete', label: 'Delete', code: DELETE, steps: deleteSteps, view, fields: withKey('3'),
    examples: [{ label: 'The root', values: { key: '8' } }, { label: 'One child', values: { key: '14' } }, { label: 'A leaf', values: { key: '4' } }],
  },
  { id: 'inorder', label: 'Inorder', code: INORDER, steps: inorderSteps, view, fields: [fields[0]], examples: [chain] },
];

/** state: { mode?: 'search' | 'insert' | 'delete' | 'inorder' } */
export const mount = ({ mode } = {}) => createPlayer({ label: 'Binary search tree', modes: MODES, start: mode });
