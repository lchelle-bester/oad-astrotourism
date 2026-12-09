// READ-ONLY (9 Dec 2026): prepares the survey responses that gave permission to be listed but are not on OAD's public
// list (found by match-responses-to-listed.mjs) as proposed new entries for the map: name, country, place, website.
// Writes originals/survey-report/extras.json (git ignores it) and nothing to Sanity.
//
// PRIVACY: reads only the Timestamp, Project Name, Location and "Website or Social Media Links" columns of the survey
// export. A website is taken only if it looks like a web address; an email address or phone number in that cell is
// never kept. A social media link is kept but FLAGGED, because it may be a person's own account (never shown on the
// site): a person decides. No contact details are read.
//
//   node studio/scripts/prepare-extra-listings.mjs "C:/path/to/Form Responses 1.csv"
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {parseCsv, plain} from './survey-import-lib.mjs'
import {countries} from '../schemaTypes/countries.mjs'

const file = process.argv[2]
if (!file) throw new Error('Give the path of the survey CSV as the first argument.')
const matches = JSON.parse(fs.readFileSync('originals/survey-report/matches.json', 'utf8')).matches
const extras = matches.filter((m) => m.surveyNameNotOnOADList)
const API = 'https://gwz91d96.api.sanity.io/v2024-01-01/data/query/production?query='
const responses = (await (await fetch(API + encodeURIComponent('*[_type == "surveyResponse"]{_id, importKey, country, type, offers}'))).json()).result
const byKey = new Map(responses.map((r) => [r.importKey, r]))
const countryName = (code) => countries.find((c) => c.code === code)?.name ?? code

const rows = parseCsv(fs.readFileSync(file, 'utf8'))
const header = rows[0].map(plain)
const col = (re) => header.findIndex((h) => re.test(h))
const iTime = col(/^timestamp$/), iName = col(/^project name$/), iLoc = col(/^location$/), iWeb = col(/website or social media/)
if ([iTime, iName, iLoc, iWeb].some((i) => i < 0)) throw new Error('A column was not found: ' + JSON.stringify({iTime, iName, iLoc, iWeb}))
const sha = (s) => createHash('sha1').update(s).digest('hex')
const keyOfRow = new Map(); const seen = new Set()
for (let r = 1; r < rows.length; r++) { const stamp = (rows[r][iTime] ?? '').trim(); let k = stamp ? `time:${stamp}` : `row:${r + 1}`; if (seen.has(k)) k += `|row:${r + 1}`; seen.add(k); keyOfRow.set(sha(k).slice(0, 16), rows[r]) }

const SOCIAL_HOSTS = ["facebook.com", "fb.com", "fb.me", "instagram.com", "tiktok.com", "youtube.com", "youtu.be", "linkedin.com", "twitter.com", "x.com", "wa.me", "whatsapp.com", "linktr.ee", "linktree.com", "t.me"]
const flat = (v) => [...String(v ?? "")].map((c) => (c.trim() === "" ? " " : c)).join("").split(" ").filter(Boolean).join(" ")
const looksLikeDomain = (t) => {
  const host = t.split("/")[0]
  const labels = host.split(".")
  return labels.length >= 2 && labels.every((l) => l.length > 0) && labels.at(-1).length >= 2 && labels.at(-1).length <= 6 && [...labels.at(-1)].every((c) => c >= "a" && c <= "z")
}
const pickWebsite = (cell) => {
  const text = flat(cell)
  if (!text) return {url: null, kind: "none"}
  const tokens = text.split(" ").join(",").split(",").join(";").split(";").filter(Boolean).map((t) => t.replace(/[.)]+$/, ""))
  let raw = null
  for (const t of tokens) {
    const low = t.toLowerCase()
    if (low.includes("@") && !low.startsWith("http")) continue
    if (low.startsWith("http://") || low.startsWith("https://") || low.startsWith("www.") || looksLikeDomain(low)) { raw = t; break }
  }
  if (!raw) return {url: null, kind: tokens.some((t) => t.includes("@")) ? "email, not kept" : "text only (no web address)"}
  if (!raw.toLowerCase().startsWith("http")) raw = "https://" + raw
  let u
  try { u = new URL(raw) } catch { return {url: null, kind: "not a valid address"} }
  const host = u.hostname.replace(/^www[.]/, "")
  const social = SOCIAL_HOSTS.some((h) => host === h || host.endsWith("." + h))
  // tracking parameters go, but a Facebook profile link is only its ?id=, so that stays
  if (social) { const id = u.hostname.includes("facebook") && u.pathname.endsWith("profile.php") ? u.searchParams.get("id") : null; u.search = id ? "?id=" + id : "" }
  u.hash = ""
  return {url: u.href, kind: social ? "SOCIAL (check: organisation or person?)" : "website"}
}
const placeOf = (loc, code) => {
  let t = flat(loc)
  const names = [countryName(code), ...(code === "US" ? ["USA", "United States"] : []), ...(code === "GB" ? ["UK", "United Kingdom"] : [])]
  for (const n of names) {
    if (t.toLowerCase().endsWith(n.toLowerCase())) t = t.slice(0, t.length - n.length)
  }
  while (t.length && [",", ";", " ", "-"].includes(t.at(-1))) t = t.slice(0, -1)
  return t.trim()
}

const out = []
for (const e of extras) {
  const row = keyOfRow.get(e.importKey); const resp = byKey.get(e.importKey)
  if (!row || !resp) { console.log('missing row or response for', e.importKey); continue }
  const web = pickWebsite(row[iWeb])
  out.push({responseId: resp._id, importKey: e.importKey, name: (row[iName] ?? '').replace(/\s+/g, ' ').trim(), country: resp.country, place: placeOf(row[iLoc], resp.country), website: web.url, websiteKind: web.kind, offers: resp.offers || [], type: resp.type})
}
out.sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name))
fs.writeFileSync('originals/survey-report/extras.json', JSON.stringify({made: '2026-12-09', note: 'Proposed new map entries (permission yes, not on OAD public list). NOT for git. Review before using.', extras: out}, null, 2) + '\n')
console.log(out.length, 'proposed entries |', out.filter((o) => o.website && o.websiteKind === 'website').length, 'with a website,', out.filter((o) => /SOCIAL/.test(o.websiteKind)).length, 'with only a social link to check,', out.filter((o) => !o.website).length, 'with none')
for (const o of out) {
  const shown = o.website ? (/SOCIAL/.test(o.websiteKind) ? new URL(o.website).hostname.replace(/^www\./, '') + ' (social)' : o.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) : '-'
  console.log(`${o.country.padEnd(5)} ${o.name.slice(0, 44).padEnd(45)} ${(o.place || '-').slice(0, 26).padEnd(27)} ${shown.slice(0, 40)}`)
}
