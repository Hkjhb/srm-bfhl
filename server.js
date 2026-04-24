const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const USER_ID = 'harshkumar_21102004';
const EMAIL_ID = 'hk6726@srmist.edu.in';
const ROLL_NUMBER = 'RA2311056010079';

const EDGE_RE = /^[A-Z]->[A-Z]$/;

app.post('/bfhl', (req, res) => {
  const raw = Array.isArray(req.body.data) ? req.body.data : [];

  const invalid_entries = [];
  const duplicate_edges = [];
  const seenEdges = new Set();
  const dupAdded = new Set();

  // child -> its accepted parent
  const parentOf = {};
  // parent -> list of accepted children
  const adjList = {};
  const allNodes = new Set();

  // track first-seen order for each node so we can sort components later
  const firstSeen = {};
  let seqCounter = 0;

  function markSeen(node) {
    if (firstSeen[node] === undefined) firstSeen[node] = seqCounter++;
  }

  for (const entry of raw) {
    const s = entry.trim();

    if (!EDGE_RE.test(s) || s[0] === s[3]) {
      invalid_entries.push(s === '' ? entry : s);
      continue;
    }

    const p = s[0];
    const c = s[3];
    const edge = `${p}->${c}`;

    if (seenEdges.has(edge)) {
      if (!dupAdded.has(edge)) {
        duplicate_edges.push(edge);
        dupAdded.add(edge);
      }
      continue;
    }
    seenEdges.add(edge);

    // multi-parent rule: first parent wins, rest silently discarded
    if (parentOf[c] !== undefined) continue;

    parentOf[c] = p;
    markSeen(p);
    markSeen(c);
    allNodes.add(p);
    allNodes.add(c);

    if (!adjList[p]) adjList[p] = [];
    adjList[p].push(c);
  }

  // union-find for connected components
  const uf = {};
  for (const n of allNodes) uf[n] = n;

  function find(x) {
    if (uf[x] !== x) uf[x] = find(uf[x]);
    return uf[x];
  }

  for (const [p, kids] of Object.entries(adjList)) {
    for (const k of kids) {
      const rp = find(p), rk = find(k);
      if (rp !== rk) uf[rp] = rk;
    }
  }

  const compMap = {};
  for (const n of allNodes) {
    const r = find(n);
    if (!compMap[r]) compMap[r] = [];
    compMap[r].push(n);
  }

  // sort components by earliest first-seen node
  const compList = Object.values(compMap);
  compList.sort((a, b) => {
    const minA = Math.min(...a.map(n => firstSeen[n]));
    const minB = Math.min(...b.map(n => firstSeen[n]));
    return minA - minB;
  });

  const hierarchies = [];
  let total_trees = 0;
  let total_cycles = 0;
  let largestRoot = null;
  let largestDepth = 0;

  for (const compNodes of compList) {
    // cycle detection via DFS
    const visited = new Set();
    const stack = new Set();
    let hasCycle = false;

    function dfsCheck(node) {
      if (hasCycle) return;
      visited.add(node);
      stack.add(node);
      for (const kid of (adjList[node] || [])) {
        if (!visited.has(kid)) {
          dfsCheck(kid);
        } else if (stack.has(kid)) {
          hasCycle = true;
          return;
        }
      }
      stack.delete(node);
    }

    for (const n of compNodes) {
      if (!visited.has(n)) dfsCheck(n);
    }

    if (hasCycle) {
      const cycleRoot = [...compNodes].sort()[0];
      hierarchies.push({ root: cycleRoot, tree: {}, has_cycle: true });
      total_cycles++;
      continue;
    }

    // find root: node in this component that never appears as a child
    const childNodes = new Set(Object.keys(parentOf));
    let roots = compNodes.filter(n => !childNodes.has(n));
    if (roots.length === 0) roots = [...compNodes].sort();
    roots.sort();
    const treeRoot = roots[0];

    function buildTree(node) {
      const obj = {};
      for (const kid of (adjList[node] || [])) {
        obj[kid] = buildTree(kid);
      }
      return obj;
    }

    function treeDepth(node) {
      const kids = adjList[node] || [];
      if (kids.length === 0) return 1;
      return 1 + Math.max(...kids.map(treeDepth));
    }

    const depth = treeDepth(treeRoot);
    const tree = { [treeRoot]: buildTree(treeRoot) };

    hierarchies.push({ root: treeRoot, tree, depth });
    total_trees++;

    if (depth > largestDepth || (depth === largestDepth && largestRoot && treeRoot < largestRoot)) {
      largestDepth = depth;
      largestRoot = treeRoot;
    }
  }

  res.json({
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: ROLL_NUMBER,
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root: largestRoot
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
});
