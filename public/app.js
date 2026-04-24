const API_URL = '/bfhl';

document.getElementById('submitBtn').addEventListener('click', async () => {
  const raw = document.getElementById('nodeInput').value.trim();
  const errorBox = document.getElementById('errorBox');
  const results = document.getElementById('results');

  errorBox.classList.add('hidden');
  results.classList.add('hidden');

  if (!raw) {
    showError('Please enter at least one node string.');
    return;
  }

  // support both comma-separated and newline-separated input
  const data = raw
    .split(/[\n,]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  try {
    const resp = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data })
    });

    if (!resp.ok) throw new Error(`Server returned ${resp.status}`);

    const json = await resp.json();
    renderResults(json);
  } catch (err) {
    showError(`Request failed: ${err.message}`);
  }
});

function showError(msg) {
  const box = document.getElementById('errorBox');
  box.textContent = msg;
  box.classList.remove('hidden');
}

function renderResults(data) {
  document.getElementById('metaUser').textContent = data.user_id;
  document.getElementById('metaEmail').textContent = data.email_id;
  document.getElementById('metaRoll').textContent = data.college_roll_number;

  document.getElementById('sumTrees').textContent = data.summary.total_trees;
  document.getElementById('sumCycles').textContent = data.summary.total_cycles;
  document.getElementById('sumLargest').textContent = data.summary.largest_tree_root || '—';

  const list = document.getElementById('hierarchyList');
  list.innerHTML = '';

  for (const h of data.hierarchies) {
    const card = document.createElement('div');
    card.className = 'h-card' + (h.has_cycle ? ' cycle' : '');

    const header = document.createElement('div');
    header.className = 'h-card-header';

    const rootBadge = document.createElement('span');
    rootBadge.className = 'root-badge';
    rootBadge.textContent = h.root;
    header.appendChild(rootBadge);

    if (h.has_cycle) {
      const cb = document.createElement('span');
      cb.className = 'cycle-badge';
      cb.textContent = 'cycle';
      header.appendChild(cb);
    } else {
      const db = document.createElement('span');
      db.className = 'depth-badge';
      db.textContent = `depth ${h.depth}`;
      header.appendChild(db);
    }

    card.appendChild(header);

    if (!h.has_cycle) {
      const treeDiv = document.createElement('div');
      treeDiv.className = 'tree-view';
      treeDiv.innerHTML = renderTreeLines(h.tree, '', true);
      card.appendChild(treeDiv);
    }

    list.appendChild(card);
  }

  renderTagList('invalidList', data.invalid_entries);
  renderTagList('dupList', data.duplicate_edges);

  document.getElementById('results').classList.remove('hidden');
}

function renderTagList(id, items) {
  const el = document.getElementById(id);
  el.innerHTML = '';
  if (!items || items.length === 0) {
    el.innerHTML = '<span class="no-items">none</span>';
    return;
  }
  for (const item of items) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = item;
    el.appendChild(tag);
  }
}

function renderTreeLines(treeObj, prefix, isRoot) {
  // treeObj looks like { "A": { "B": { "D": {} }, "C": {} } }
  const keys = Object.keys(treeObj);
  if (keys.length === 0) return '';

  let out = '';
  const root = keys[0];
  out += `<span class="tree-node">${root}</span>\n`;
  out += renderChildren(treeObj[root], '');
  return out;
}

function renderChildren(obj, indent) {
  const keys = Object.keys(obj);
  let out = '';
  for (let i = 0; i < keys.length; i++) {
    const isLast = i === keys.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const childIndent = indent + (isLast ? '    ' : '│   ');
    out += `<span class="tree-connector">${indent}${connector}</span><span class="tree-node">${keys[i]}</span>\n`;
    out += renderChildren(obj[keys[i]], childIndent);
  }
  return out;
}
