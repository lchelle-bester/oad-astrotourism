// READ-ONLY (9 Dec 2026): works out, as a plan you can read, how the 61 listed initiatives and the survey responses
// become ONE kind of entry (L'chelle's decision). Needs originals/survey-report/matches.json and extras.json (made by
// match-responses-to-listed.mjs and prepare-extra-listings.mjs). Writes originals/survey-report/merge-plan.json
// (git ignores it) and prints a summary. Nothing is written to Sanity: merge-listed-into-responses.js does that, from
// this file, with L'chelle's own login.
//
//   node studio/scripts/plan-merge-listed.mjs
import fs from 'node:fs'

const dir = 'originals/survey-report'
const {matches} = JSON.parse(fs.readFileSync(`${dir}/matches.json`, 'utf8'))
const {extras} = JSON.parse(fs.readFileSync(`${dir}/extras.json`, 'utf8'))
const API = 'https://gwz91d96.api.sanity.io/v2024-01-01/data/query/production?query='
const get = async (q) => (await (await fetch(API + encodeURIComponent(q))).json()).result
const listed = await get('*[_type == "listedInitiative"]{_id, name, country, place, website, sourceUrl}')
const listedById = new Map(listed.map((l) => [l._id, l]))
const byName = (n) => listed.find((l) => l.name === n)

// ---- Corrections decided by L'chelle (9 Dec 2026): typos fixed, two websites removed, one country chosen
const FIX = {
  'Mendoza Cosntellation/Cosntelación Mendoza': {matchListed: 'Constelación Mendoza'}, // the same initiative as the listed one
  'Astrotourism@IN': {matchListed: 'Star vision Mobile planetarium & Astrotourism'}, // Hosur: OAD's page linked it to the wrong page
  '"Kusichaska". Astroturismo para el desarrollo en Marangani, Cusco': {matchListed: 'Kusichaska'},
  Astropatagonia: {place: 'San Carlos de Bariloche, Río Negro'},
  'Coodlie Park Eco Retreat': {place: 'Talia, South Australia'},
  'astronomical observatory and Silatupue culture': {name: 'Astronomical observatory and Silatupue culture'},
  'Maccan Desert Resort – Lut Star Initiative': {name: 'Maccan Desert Resort - Lut Star Initiative', website: null}, // the link does not work
  'SOPA ASTRO-TOURISM PACKAGE': {name: 'SOPA Astro-Tourism Package'},
  'Pinceladas Nocturnas': {country: 'GT', place: '', website: null}, // a personal site; the form said only "Latin America": Guatemala is PROVISIONAL (weak evidence), to confirm
  Astronite: {place: ''}, // the place was just the country
  'Local and the Night Sky': {place: 'Sabah'},
  'Tourism: A new dawn in our community': {place: 'Imo State'},
  JANAX: {place: ''},
}
const keyOf = (e) => (e.name === 'Astrotourism' && e.country === 'IN' ? 'Astrotourism@IN' : e.name)

const ops = []
const notes = []
const tickedResponse = new Map() // listed _id -> response id
const pickOne = (list) => [...list].sort((a, b) => (a.match === b.match ? a.importKey.localeCompare(b.importKey) : a.match === 'exact' ? -1 : 1))[0]

// 1. a listed initiative that matched survey responses: the best response is ticked and takes the listed name, place, website
const per = new Map()
for (const m of matches) if (m.listedId) { if (!per.has(m.listedId)) per.set(m.listedId, []); per.get(m.listedId).push(m) }
for (const [id, ms] of per) {
  const l = listedById.get(id); const chosen = pickOne(ms)
  tickedResponse.set(id, chosen.response)
  ops.push({op: 'tick', responseId: chosen.response, importKey: chosen.importKey, from: 'listed (matched by name)', name: l.name, place: l.place || '', website: l.website || '', sourceUrl: l.sourceUrl || '', country: l.country, listedId: id})
  if (ms.length > 1) notes.push(`${l.name}: ${ms.length} responses match; ticked the ${chosen.match} one (${chosen.type}); the others stay anonymous: ${ms.filter((x) => x !== chosen).map((x) => `${x.type} (${x.match})`).join(', ')}`)
}
// 2. the three the first match missed (typos), and the 22 new ones
for (const e of extras) {
  const fix = FIX[keyOf(e)] || {}
  if (fix.matchListed) {
    const l = byName(fix.matchListed)
    if (!l) throw new Error('No listed initiative called ' + fix.matchListed)
    const already = tickedResponse.get(l._id)
    if (already) {
      // a response was already matched to this listed initiative: the name-based link is better, so it replaces it
      const i = ops.findIndex((o) => o.op === 'tick' && o.listedId === l._id)
      notes.push(`${l.name}: was matched to another response; the form row named "${e.surveyNameNotOnOADList || ''}" is the better match and replaces it`)
      ops.splice(i, 1)
    }
    tickedResponse.set(l._id, e.responseId)
    ops.push({op: 'tick', responseId: e.responseId, importKey: e.importKey, from: 'listed (matched by hand: typo or quotes in the name)', name: l.name, place: l.place || e.place || '', website: l.website || e.website || '', sourceUrl: l.sourceUrl || '', country: l.country, listedId: l.id || l._id})
    continue
  }
  ops.push({op: 'tick', responseId: e.responseId, importKey: e.importKey, from: 'new (permission yes, not on OAD public list)', name: fix.name ?? e.name, place: 'place' in fix ? fix.place : e.place, website: 'website' in fix ? fix.website || '' : e.website || '', sourceUrl: '', country: fix.country ?? e.country, changeCountry: Boolean(fix.country && fix.country !== e.country)})
}
// 3. a listed initiative with no survey response at all becomes an entry of its own, with no survey answers
for (const l of listed) {
  if (tickedResponse.has(l._id)) continue
  ops.push({op: 'createListedOnly', newId: 'surveyResponse-' + l._id.replace('listedInitiative-', 'listed-'), importKey: 'listed:' + l._id.replace('listedInitiative-', ''), name: l.name, place: l.place || '', website: l.website || '', sourceUrl: l.sourceUrl || '', country: l.country})
}
// 4. the old listed documents go once their content is in the new entries
// stray punctuation in a name taken from OAD's list (its own page is called "Star-Fields Tequila")
const NAME_FIX = {'Star-Fields. Tequila.': 'Star-Fields Tequila'}
for (const o of ops) if (NAME_FIX[o.name]) o.name = NAME_FIX[o.name]
const deletes = listed.map((l) => l._id)
const ticks = ops.filter((o) => o.op === 'tick'), only = ops.filter((o) => o.op === 'createListedOnly')
const dup = ticks.map((t) => t.responseId).filter((x, i, a) => a.indexOf(x) !== i)
if (dup.length) throw new Error('A response would be ticked twice: ' + dup.join(', '))
fs.writeFileSync(`${dir}/merge-plan.json`, JSON.stringify({made: '2026-12-09', note: 'Plan for merging listed initiatives into survey responses. NOT for git. Read before running merge-listed-into-responses.js.', ops, deleteListed: deletes}, null, 2) + '\n')
console.log(`listed initiatives now: ${listed.length}; entries ticked "Show on the map": ${ticks.length + only.length} (${ticks.filter((t) => t.from.startsWith('listed')).length} from the OAD list matched to a response, ${ticks.filter((t) => t.from.startsWith('new')).length} new, ${only.length} on the list with no survey response)`)
console.log(`old listed documents to delete: ${deletes.length}`)
for (const n of notes) console.log('NOTE', n)
for (const o of only) console.log('LISTED-ONLY', o.name, `(${o.country})`)
for (const t of ticks.filter((x) => x.from.includes('by hand'))) console.log('HAND-MATCHED', t.name, `(${t.country})`, t.website ? '| website ' + t.website : '| no website')
console.log('NEW, with a changed country:', ticks.filter((t) => t.changeCountry).map((t) => `${t.name} -> ${t.country}`).join('; ') || 'none')
