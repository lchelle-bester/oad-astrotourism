import {defineField, defineType} from 'sanity'
import {countries} from './countries.mjs'
import {initiativeTypes, initiativeOffers, sustainabilityAnswers, regions, continentOf, continents} from './surveyOptions.mjs'

// One initiative on the Global Survey Report page (Phase 12, 27 Nov 2026; combined with the listed initiatives on
// 9 Dec 2026, L'chelle: "one entry that I can tick if it should be listed on the map").
//
// An entry can be: (1) survey answers only (the original anonymous response: counted in the charts, never named),
// (2) survey answers AND ticked "Show on the map" (counted in the charts, and shown by name with its website when its
// country is chosen on the map), or (3) ticked "Show on the map" with no survey answers (an initiative OAD lists
// publicly that is not among the survey answers: shown on the map, not counted in the charts). The charts count only
// entries that have a type of initiative.
//
// THIS IS A PUBLIC DATASET (anyone can read it): a name, place and website are only ever stored when the entry is
// ticked "Show on the map" (the Studio refuses them otherwise); never an email address, a phone number, a person's
// name or a person's own social media account. The survey's own responses file has contact details: they never
// come here. The continent is worked out from the country (surveyOptions.mjs), so it can never disagree.

const countryList = [
  ...regions.map(({code, name}) => ({title: name, value: code})),
  ...countries.map(({code, name}) => ({title: name, value: code})),
]
const nameOf = (code) => countryList.find((c) => c.value === code)?.title ?? code
const continentTitle = (value) => continents.find((c) => c.value === value)?.title

// A text field that is only allowed on an entry that is shown on the map
const onlyWhenListed = (what) => (Rule) =>
  Rule.custom((value, context) => (value && !context.document?.listed ? `Tick "Show on the map" to add ${what}, or empty this field.` : true))

export const surveyResponse = defineType({
  name: 'surveyResponse',
  title: 'Initiative',
  type: 'document',
  fieldsets: [
    {name: 'map', title: 'On the map', options: {collapsible: true, collapsed: false}},
    {name: 'answers', title: 'Survey answers (these are counted in the charts)', options: {collapsible: true, collapsed: false}},
  ],
  fields: [
    defineField({
      name: 'country',
      title: 'Country',
      type: 'string',
      description: 'Where the initiative is. If the respondent only said "Latin America", choose "Latin America (region)". The continent is worked out from this.',
      options: {list: countryList},
      validation: (Rule) => Rule.required().error('Choose the country.'),
    }),

    // ---- On the map
    defineField({
      name: 'listed',
      title: 'Show on the map',
      type: 'boolean',
      fieldset: 'map',
      initialValue: false,
      description:
        'Tick to list this initiative by name on the Global Survey Report page: when its country is chosen on the map, its name, place and website are shown. Only tick it if the initiative agreed to be listed.',
    }),
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      fieldset: 'map',
      hidden: ({document}) => !document?.listed,
      description: "The initiative's name, as it calls itself.",
      validation: (Rule) => [
        Rule.custom((value, context) => (context.document?.listed && !value ? 'Add the name, or untick "Show on the map".' : true)),
        Rule.max(90).warning('A shorter name reads better on a phone.'),
      ],
    }),
    defineField({
      name: 'place',
      title: 'Place',
      type: 'string',
      fieldset: 'map',
      hidden: ({document}) => !document?.listed,
      description: 'Optional. The town or region, without the country, for example "Phyang, Leh, Ladakh".',
      validation: onlyWhenListed('a place'),
    }),
    defineField({
      name: 'website',
      title: 'Website',
      type: 'url',
      fieldset: 'map',
      hidden: ({document}) => !document?.listed,
      description:
        "Optional. The initiative's own website or organisation page (an organisation's Facebook or Instagram page is fine). Never a person's own account, and never an email address.",
      validation: (Rule) => [Rule.uri({scheme: ['https', 'http']}).error('A website must start with https:// (or http://).'), onlyWhenListed('a website')],
    }),
    defineField({
      name: 'sourceUrl',
      title: 'Where this came from',
      type: 'url',
      fieldset: 'map',
      hidden: ({document}) => !document?.listed,
      description: 'Never shown. The page the name and website were taken from, for the record.',
    }),

    // ---- Survey answers
    defineField({
      name: 'type',
      title: 'Type of initiative',
      type: 'string',
      fieldset: 'answers',
      description:
        'The group the initiative chose for itself (the form asks "What category does your project best fit into?"). "Something else" is the form\'s "None of the above". Leave the survey answers empty for an initiative that is only listed on the map: it is then not counted in the charts.',
      options: {list: initiativeTypes.map(({value, title}) => ({title, value})), layout: 'radio'},
      validation: (Rule) => Rule.custom((value, context) => (!value && !context.document?.listed ? 'Choose the type, or tick "Show on the map" for an entry with no survey answers.' : true)),
    }),
    defineField({
      name: 'offers',
      title: 'What it offers',
      type: 'array',
      of: [{type: 'string'}],
      fieldset: 'answers',
      description: 'Choose everything the initiative offers. Leave empty if the respondent chose none.',
      options: {list: initiativeOffers.map(({value, title}) => ({title, value})), layout: 'grid'},
      validation: (Rule) => Rule.unique(),
    }),
    defineField({
      name: 'sustainability',
      title: 'Can it pay its own way?',
      type: 'string',
      fieldset: 'answers',
      description: 'Is the initiative financially self-sustaining? Choose "Did not say" if the question was left empty. Not needed if there is no type of initiative above.',
      options: {list: sustainabilityAnswers.map(({value, title}) => ({title, value})), layout: 'radio'},
      validation: (Rule) => Rule.custom((value, context) => (context.document?.type && !value ? 'Choose an answer.' : true)),
    }),
    defineField({
      name: 'importKey',
      title: 'Import key',
      type: 'string',
      description: 'Filled in by the import script, so importing the same response twice never makes a copy. Leave empty for a response typed in by hand.',
      readOnly: true,
    }),
  ],
  preview: {
    select: {country: 'country', type: 'type', listed: 'listed', name: 'name'},
    prepare: ({country, type, listed, name}) => ({
      title: name || nameOf(country),
      subtitle: [
        name ? nameOf(country) : continentTitle(continentOf(country)) || 'Unknown continent',
        type ? initiativeTypes.find((x) => x.value === type)?.title || type : 'no survey answers',
        listed ? 'on the map' : null,
      ]
        .filter(Boolean)
        .join(' · '),
    }),
  },
  orderings: [
    {title: 'Country, A to Z', name: 'countryAsc', by: [{field: 'country', direction: 'asc'}, {field: 'name', direction: 'asc'}]},
    {title: 'On the map first', name: 'listedFirst', by: [{field: 'listed', direction: 'desc'}, {field: 'country', direction: 'asc'}]},
  ],
})
