import {defineField, defineType} from 'sanity'
import {countries} from './countries.mjs'
import {initiativeOffers} from './surveyOptions.mjs'

// An initiative listed by name on the Global Survey Report page (9 Dec 2026, Ram asked for the initiatives
// to be findable from the map; L'chelle chose OAD's own public list as the source). Clicking a country's dot
// (desktop) or opening a country (phones) shows the initiatives listed there.
//
// These are NOT the survey responses: those stay anonymous and are only counted. This list is what OAD already
// shows publicly by name on astrotourism.astro4dev.org/astrotourism-initiatives/, imported once and then edited
// here. THIS IS A PUBLIC DATASET (anyone can read it): never add an email address, a phone number, a person's
// name or a person's own social media account. A website is the initiative's own site or organisation page.

const nameOf = (code) => countries.find((c) => c.code === code)?.name ?? code

export const listedInitiative = defineType({
  name: 'listedInitiative',
  title: 'Listed initiative',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      description: 'The initiative\'s name, as it calls itself.',
      validation: (Rule) => [Rule.required().error('Add the name.'), Rule.max(90).warning('A shorter name reads better on a phone.')],
    }),
    defineField({
      name: 'country',
      title: 'Country',
      type: 'string',
      description: 'The initiative shows under this country\'s dot on the map. Pick the main country if it works in several.',
      options: {list: countries.map(({code, name}) => ({title: name, value: code}))},
      validation: (Rule) => Rule.required().error('Choose the country.'),
    }),
    defineField({
      name: 'place',
      title: 'Place',
      type: 'string',
      description: 'Optional. The town or region, without the country, for example "Phyang, Leh, Ladakh".',
    }),
    defineField({
      name: 'website',
      title: 'Website',
      type: 'url',
      description:
        'Optional. The initiative\'s own website or organisation page (Facebook or Instagram is fine if it is the organisation\'s page). Never a person\'s own account, and never an email address.',
      validation: (Rule) => Rule.uri({scheme: ['https', 'http']}).error('A website must start with https:// (or http://).'),
    }),
    defineField({
      name: 'offers',
      title: 'What they offer',
      type: 'array',
      of: [{type: 'string'}],
      description: 'Optional. Shown as a short line under the name.',
      options: {list: initiativeOffers.map(({value, title}) => ({title, value})), layout: 'grid'},
      validation: (Rule) => Rule.unique().error('Each offer only once.'),
    }),
    defineField({
      name: 'sourceUrl',
      title: 'Where this came from',
      type: 'url',
      description: 'Never shown. The page the details were taken from, for the record.',
    }),
  ],
  orderings: [{title: 'Country, then name', name: 'countryName', by: [{field: 'country', direction: 'asc'}, {field: 'name', direction: 'asc'}]}],
  preview: {
    select: {title: 'name', country: 'country', place: 'place'},
    prepare: ({title, country, place}) => ({title, subtitle: [place, nameOf(country)].filter(Boolean).join(', ')}),
  },
})
