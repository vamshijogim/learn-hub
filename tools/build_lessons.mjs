// lessons-src/*.txt -> concepts/<id>.json, concepts/map.json (subject + lecture title -> lesson) and the index. Run: node tools/build_lessons.mjs
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), D = path.join(R, 'lessons-src'), OUT = path.join(R, 'concepts');
const box = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(R, 'kit.js'), 'utf8'), box); const K = box.window.CXK;
const BAD = new RegExp(fs.readFileSync(path.join(R, 'concepts.js'), 'utf8').match(/const BAD = \/(.*)\/i;/)[1], 'i');
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44).replace(/-$/, ''), errs = [], map = {}, made = [];
for (const f of fs.readdirSync(D).filter(x => x.endsWith('.txt')).sort()) {
  let key, subj, c, qn = 0; const L = fs.readFileSync(path.join(D, f), 'utf8').split('\n');
  const end = () => { if (!c) return; const w = f + ' "' + c.title + '"'; if (c.steps.length < 3) errs.push(w + ': few steps'); if (c.quiz.length < 2) errs.push(w + ': few questions'); const bad = JSON.stringify(c).match(BAD); if (bad) errs.push(w + ': blocked word ' + bad[0]); made.push(c); (map[key] = map[key] || {})[c.title] = c.id; c = null; };
  L.forEach((l, n) => { const at = f + ':' + (n + 1); if (!l.trim()) return; const [k, ...r] = [l[0], l.slice(1).trim()], P = r[0].split(' | ').map(s => s.trim());
    if (k === '@') { end(); [key, subj] = P; }
    else if (k === '#') { end(); c = { id: 'vc-' + key + '-' + slug(P[0]), track: 'cls', subj, title: P[0], hook: P[1], nodes: [], edges: [], steps: [], quiz: [], tip: P[2], date: '2026-12-23' }; if (P.length !== 3) errs.push(at + ' title line'); }
    else if (k === '-') { const [label, say] = P, rest = r[0].split(' | ').slice(2).join(' | '), i = rest.indexOf(' '); let o; try { o = vm.runInNewContext('(' + rest.slice(i + 1) + ')'); } catch (e) { return errs.push(at + ' picture: ' + e.message); } const t = rest.slice(0, i); if (!K.types.includes(t)) errs.push(at + ' type ' + t);
      [...(o.f || []).map(q => q[0]), o.tan, o.go].filter(x => typeof x === 'string').forEach(q => { try { K.fn(q)(1); } catch (e) { errs.push(at + ' ' + e.message); } }); if (say.length > 270) errs.push(at + ' long: ' + say.length);
      const id = 's' + (c.steps.length + 1); c.nodes.push({ id, label, sub: '', detail: say }); if (c.steps.length) c.edges.push(['s' + c.steps.length, id, '']); c.steps.push({ n: id, say, v: [t, o] }); }
    else if (k === '?') { if (P.length !== 5) return errs.push(at + ' question has ' + P.length + ' parts'); const [q, a, b, d, why] = P, i = qn++ % 3, O = [b, d]; O.splice(i, 0, a); if (new Set(O).size < 3) errs.push(at + ' same options'); c.quiz.push([q, O, i, why]); }
    else errs.push(at + ' line?'); }); end(); }
if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
const ids = new Set(made.map(c => c.id)); if (ids.size !== made.length) throw new Error('same id twice');
made.forEach(c => fs.writeFileSync(path.join(OUT, c.id + '.json'), JSON.stringify(c, null, 1)));
const ip = path.join(OUT, 'index.json'), ix = JSON.parse(fs.readFileSync(ip, 'utf8')); ix.items = ix.items.filter(x => !ids.has(x.id)).concat(made.map(({ id, track, subj, title, date }) => ({ id, track, subj, title, date }))); fs.writeFileSync(ip, JSON.stringify(ix, null, 1));
const mp = path.join(OUT, 'map.json'), old = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp, 'utf8')) : {}; for (const k in map) old[k] = Object.assign({}, old[k], map[k]); fs.writeFileSync(mp, JSON.stringify(old, null, 1)); console.log('lessons', made.length, Object.keys(map).map(k => k + ' ' + Object.keys(map[k]).length).join(', '));
