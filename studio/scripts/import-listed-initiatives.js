// One-off import of the initiatives listed by name on the Global Survey Report page (9 Dec 2026). Reads the
// reviewed file docs/survey-report/listed-initiatives.json, which was made from OAD's public page
// astrotourism.astro4dev.org/astrotourism-initiatives/ and the 53 pages it links to (name, place, website, what
// they offer; no emails, phone numbers or descriptions). After the import the list is edited in the Studio
// ("Listed initiatives"), not in the file.
//
// Read the "flags" in the file first: they say which links were left out on purpose (a person's own social
// account, a wrong page on OAD's site) and what to ask Joy. The flags themselves are not imported.
//
// It never overwrites: an initiative whose document already exists is skipped. It only prints what it would do
// unless started with WRITE=1. It uses your own Sanity login (--with-user-token), so no token is ever put in a
// file. From the studio folder, in PowerShell:
//
//   npx sanity exec scripts/import-listed-initiatives.js --with-user-token                   (dry run)
//   $env:WRITE=1; npx sanity exec scripts/import-listed-initiatives.js --with-user-token     (does it)
import fs from 'node:fs'
import path from 'node:path'
import {getCliClient} from 'sanity/cli'
import {countries} from '../schemaTypes/countries.mjs'
import {initiativeOffers} from '../schemaTypes/surveyOptions.mjs'

const client = getCliClient({apiVersion: '2024-01-01'})
const write = process.env.WRITE === '1'

const file = path.resolve(process.cwd(), '..', 'docs', 'survey-report', 'listed-initiatives.json')
const data = JSON.parse(fs.readFileSync(file, 'utf8'))
const knownCountry = new Set(countries.map((c) => c.code))
const knownOffer = new Set(initiativeOffers.map((o) => o.value))

const docs = data.initiatives.map((x) => {
  if (!knownCountry.has(x.country)) throw new Error(`"${x.name}": unknown country ${x.country}`)
  for (const o of x.offers) if (!knownOffer.has(o)) throw new Error(`"${x.name}": unknown offer ${o}`)
  // An id with a dot in it would be private in Sanity, so a hyphen
  const doc = {_id: `listedInitiative-${x.key}`, _type: 'listedInitiative', name: x.name, country: x.country}
  if (x.place) doc.place = x.place
  if (x.website) doc.website = x.website
  if (x.offers.length) doc.offers = x.offers
  if (x.sourceUrl) doc.sourceUrl = x.sourceUrl
  return doc
})

const existing = new Set(await client.fetch('*[_type == "listedInitiative"]._id'))
const fresh = docs.filter((d) => !existing.has(d._id) && !existing.has(`drafts.${d._id}`))
console.log(write ? 'WRITING' : 'DRY RUN (nothing is changed)')
console.log(`${docs.length} initiatives in the file, ${docs.length - fresh.length} already in Sanity (skipped), ${fresh.length} to create.`)
console.log(`${fresh.filter((d) => d.website).length} of them with a website, ${new Set(fresh.map((d) => d.country)).size} countries.`)
const flagged = data.initiatives.filter((x) => x.flags.length)
if (flagged.length) console.log(`${flagged.length} have flags to check (see the file): ${flagged.map((x) => x.name).join('; ')}`)
if (write && fresh.length) {
  let tx = client.transaction()
  for (const d of fresh) tx = tx.createIfNotExists(d)
  await tx.commit()
  console.log('Created and published. Open "Listed initiatives" in the Studio to check them.')
} else if (!write) {
  console.log('To do it, run again with WRITE=1.')
}
