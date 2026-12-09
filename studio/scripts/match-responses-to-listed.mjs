// READ-ONLY (9 Dec 2026): works out which of the 87 survey responses in Sanity belongs to which of the 61 listed
// initiatives, using the survey's own export (Types of Astrotourism Initiatives - Form Responses 1.csv). It writes
// nothing to Sanity. The result goes to originals/survey-report/matches.json, which git ignores, because it links
// names to answers: review it first.
//
// PRIVACY: it reads the Timestamp (the key each response was imported under), the Project Name, and the answer to
// "Permission to List on Our Site". It never reads, prints or stores emails, phone numbers, contact names, free text
// or social media links. A project name is only written to the result when the row gave permission to be listed, or
// when it matches an initiative that is already on OAD's public list.
//
//   node studio/scripts/match-responses-to-listed.mjs "C:/path/to/Form Responses 1.csv"
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {parseCsv, plain} from './survey-import-lib.mjs'

const file = process.argv[2]
if (!file) throw new Error('Give the path of the survey CSV as the first argument.')
const API = 'https://gwz91d96.api.sanity.io/v2024-01-01/data/query/production?query='
const get = async (q) => (await (await fetch(API + encodeURIComponent(q))).json()).result
const responses = await get('*[_type == "surveyResponse"]{_id, importKey, country, type}')
const listed = await get('*[_type == "listedInitiative"]{_id, name, country, place}')
const byKey = new Map(responses.map((r) => [r.importKey, r]))

const rows = parseCsv(fs.readFileSync(file, 'utf8'))
const header = rows[0].map((h) => plain(h))
const col = (re) => header.findIndex((h) => re.test(h))
const iTime = col(/^timestamp$/), iName = col(/^project name$/), iPerm = col(/permission to list/)
if (iTime < 0 || iName < 0 || iPerm < 0) throw new Error(`Columns not found: ${JSON.stringify({iTime, iName, iPerm})}`)

const sha = (s) => createHash('sha1').update(s).digest('hex')
const tokens = (s) => plain(s).split(' ').filter((t) => t.length > 1)
const bigrams = (s) => { const t = plain(s).replace(/ /g, ''); const g = new Map(); for (let i = 0; i < t.length - 1; i++) g.set(t.slice(i, i + 2), (g.get(t.slice(i, i + 2)) || 0) + 1); return g }
const dice = (a, b) => { const A = bigrams(a), B = bigrams(b); let inter = 0; for (const [k, v] of A) inter += Math.min(v, B.get(k) || 0); const total = [...A.values()].reduce((x, y) => x + y, 0) + [...B.values()].reduce((x, y) => x + y, 0); return total ? (2 * inter) / total : 0 }
// the country must agree: a name alone is not enough (an "Astrotourism" in Iraq is not one in Argentina)
const bestListed = (name, country) => {
  let best = null
  for (const l of listed) {
    if (l.country !== country) continue
    const exact = plain(name) === plain(l.name)
    const a = new Set(tokens(name)), b = new Set(tokens(l.name))
    const subset = a.size >= 2 && b.size >= 2 && ([...a].every((t) => b.has(t)) || [...b].every((t) => a.has(t)))
    const score = exact ? 1 : subset ? 0.9 : dice(name, l.name)
    if (!best || score > best.score) best = {listed: l, score, how: exact ? 'exact' : subset ? 'words contained' : 'similar'}
  }
  return best
}

const seen = new Set(); const out = []; const counts = {rows: 0, inSanity: 0, notInSanity: 0, permYes: 0, permNo: 0, permEmpty: 0, exact: 0, likely: 0, none: 0}
let n = 0
for (let r = 1; r < rows.length; r++) {
  const row = rows[r]; counts.rows += 1
  const stamp = (row[iTime] ?? '').trim()
  let keySource = stamp ? `time:${stamp}` : `row:${r + 1}`
  if (seen.has(keySource)) keySource += `|row:${r + 1}`
  seen.add(keySource)
  const key = sha(keySource).slice(0, 16)
  const resp = byKey.get(key)
  if (!resp) { counts.notInSanity += 1; continue }
  counts.inSanity += 1
  const permRaw = plain(row[iPerm] ?? '')
  const perm = /^yes/.test(permRaw) ? 'yes' : /^no/.test(permRaw) ? 'no' : 'empty'
  counts['perm' + perm[0].toUpperCase() + perm.slice(1)] += 1
  const name = (row[iName] ?? '').replace(/\s+/g, ' ').trim()
  const m = name ? bestListed(name, resp.country) : null
  const level = !m ? 'none' : m.score >= 0.9 ? 'exact' : m.score >= 0.72 ? 'likely' : 'none'
  counts[level === 'none' ? 'none' : level] += 1
  const entry = {response: resp._id, importKey: key, country: resp.country, type: resp.type, permission: perm, match: level}
  if (level !== 'none') { entry.listedId = m.listed._id; entry.listedName = m.listed.name; entry.listedCountry = m.listed.country; entry.how = m.how; entry.score = +m.score.toFixed(2); if (plain(name) !== plain(m.listed.name)) entry.surveyName = name }
  else if (perm === 'yes' && name) entry.surveyNameNotOnOADList = name
  out.push(entry)
}
fs.mkdirSync('originals/survey-report', {recursive: true})
fs.writeFileSync('originals/survey-report/matches.json', JSON.stringify({made: '2026-12-09', note: 'Links names to survey answers. NOT for git. Review before using.', counts, matches: out}, null, 2) + '\n')
console.log(JSON.stringify(counts))
const usedListed = new Map(); for (const e of out) if (e.listedId) usedListed.set(e.listedId, (usedListed.get(e.listedId) || 0) + 1)
console.log('listed initiatives matched to at least one response:', usedListed.size, 'of', listed.length, '| matched twice or more:', [...usedListed.values()].filter((v) => v > 1).length)
console.log('responses with permission yes and a match:', out.filter((e) => e.permission === 'yes' && e.listedId).length, '| match but permission no/empty:', out.filter((e) => e.permission !== 'yes' && e.listedId).length, '| permission yes, NOT on the public list:', out.filter((e) => e.surveyNameNotOnOADList).length)
