// One-off merge (9 Dec 2026, L'chelle: "one single combined entry"): carries out the plan made by
// studio/scripts/plan-merge-listed.mjs (read it first: originals/survey-report/merge-plan.json, which git ignores
// because it links names to survey answers). For each planned entry it sets the "Show on the map" tick, the name,
// place and website on the survey response; it creates an entry for the two listed initiatives that have no survey
// response (with no survey answers); and then deletes the 61 old "listedInitiative" documents. Nothing else changes.
//
// Safe to run twice: it patches by id, creates with createIfNotExists, and deleting what is already gone does
// nothing. It only prints what it would do unless started with WRITE=1. It uses your own Sanity login
// (--with-user-token), so no token is ever put in a file. From the studio folder, in PowerShell:
//
//   npx sanity exec scripts/merge-listed-into-responses.js --with-user-token                   (dry run)
//   $env:WRITE=1; npx sanity exec scripts/merge-listed-into-responses.js --with-user-token     (does it)
import fs from 'node:fs'
import path from 'node:path'
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2024-01-01'})
const write = process.env.WRITE === '1'
const planFile = path.resolve(process.cwd(), '..', 'originals', 'survey-report', 'merge-plan.json')
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'))

const ticks = plan.ops.filter((o) => o.op === 'tick')
const only = plan.ops.filter((o) => o.op === 'createListedOnly')
console.log(write ? 'WRITING' : 'DRY RUN (nothing is changed)')
console.log(`${ticks.length} survey responses get the "Show on the map" tick, a name, a place and a website; ${only.length} entries are created for listed initiatives with no survey response; ${plan.deleteListed.length} old listed documents are deleted.`)

// Every response in the plan must exist, and none may already be named by someone else
const ids = ticks.map((t) => t.responseId)
const found = await client.fetch('*[_id in $ids]{_id, country, listed, name}', {ids})
const missing = ids.filter((id) => !found.some((f) => f._id === id))
if (missing.length) throw new Error(`These responses do not exist in Sanity, so nothing was changed: ${missing.join(', ')}`)
const already = found.filter((f) => f.listed && f.name)
if (already.length) console.log(`${already.length} of them are already ticked (their name is set again, with the planned one).`)
const changedCountry = ticks.filter((t) => t.changeCountry)
for (const t of changedCountry) console.log(`COUNTRY CHANGE: "${t.name}" moves to ${t.country}`)

if (!write) {
  console.log('To do it, run again with WRITE=1.')
} else {
  let tx = client.transaction()
  for (const t of ticks) {
    const set = {listed: true, name: t.name}
    if (t.place) set.place = t.place
    if (t.website) set.website = t.website
    if (t.sourceUrl) set.sourceUrl = t.sourceUrl
    if (t.changeCountry) set.country = t.country
    tx = tx.patch(t.responseId, (p) => p.set(set))
  }
  for (const o of only) {
    const doc = {_id: o.newId, _type: 'surveyResponse', country: o.country, listed: true, name: o.name, importKey: o.importKey}
    if (o.place) doc.place = o.place
    if (o.website) doc.website = o.website
    if (o.sourceUrl) doc.sourceUrl = o.sourceUrl
    tx = tx.createIfNotExists(doc)
  }
  await tx.commit()
  // The old documents are deleted in a second step, so a failure above never loses them
  let del = client.transaction()
  for (const id of plan.deleteListed) del = del.delete(id)
  await del.commit()
  const counts = await client.fetch('{"entries": count(*[_type == "surveyResponse"]), "answered": count(*[_type == "surveyResponse" && defined(type)]), "onTheMap": count(*[_type == "surveyResponse" && listed == true]), "oldListedLeft": count(*[_type == "listedInitiative"])}')
  console.log('Done.', JSON.stringify(counts), '(expected: 89 entries, 87 with survey answers, 83 on the map, 0 old listed documents left)')
}
