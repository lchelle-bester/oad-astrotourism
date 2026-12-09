import {defineField, defineType} from 'sanity'
import {countries} from './countries.mjs'
import {initiativeTypes, initiativeOffers, sustainabilityAnswers, regions, continentOf, continents} from './surveyOptions.mjs'

// One initiative on the Global Survey Report page (Phase 12, 27 Nov 2026; combined with the listed initiatives on
// 9 Dec 2026, L'chelle: "one entry that I can tick if it should be listed on the map").
//
// Every entry has survey answers (counted in the charts). An entry can also be ticked "Show on the map": it is then shown
// by name, with its website, when its country is chosen on the map. An initiative with no survey response is not kept
// (L'chelle, 9 Dec 2026: "remove the ones that have no survey response").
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
    {name: 'answers', title: 'Survey answers (counted in the charts)', options: {collapsible: true, collapsed: false}},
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
        'The group the initiative chose for itself (the form asks "What category does your project best fit into?"). "Something else" is the form\'s "None of the above".',
      options: {list: initiativeTypes.map(({value, title}) => ({title, value})), layout: 'radio'},
      validation: (Rule) => Rule.required().error('Choose the type.'),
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
      description: 'Is the initiative financially self-sustaining? Choose "Did not say" if the question was left empty.',
      options: {list: sustainabilityAnswers.map(({value, title}) => ({title, value})), layout: 'radio'},
      validation: (Rule) => Rule.required().error('Choose an answer.'),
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
