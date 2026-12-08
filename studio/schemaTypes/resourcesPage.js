import {defineArrayMember, defineField, defineType} from 'sanity'
import {sitePages} from './sitePages.mjs'

// The Resources page (/resources/), Phase 14, 8 Dec 2026; design in docs/resources/resources-design.md. It
// replaces three pages of the signed-off plan ("Which resource is right for you", "The three resources" and
// "Practical guidelines"). There is only one, so it is a single document (L'chelle, 8 Dec 2026, chosen over a
// separate "guide" document type). Fixed in the page, not here: the title "Astrotourism resources", the four
// jump links, the section headings, the stage numbers ("Step 1 of 9"), and the words on the buttons that are
// the same for everyone ("Download the guide", "Checklist (PDF)", "Guidelines (PDF)"). Colours belong to the
// positions (guides: yellow, terracotta, light sage; stages: yellow, sand, light sage), in the stylesheet.
//
// What the editor controls inside a step (fixed optional fields, L'chelle's lean, decision 3a): a lead, then any
// of a paragraph, lists (each with a heading), short terms with their meaning, two columns of lists, and a side note.
// They are always shown in that order.

const required = (what) => (Rule) => Rule.required().error(`Add ${what}.`)
const httpsUrl = (what) => (Rule) => Rule.required().uri({scheme: ['https']}).error(`Add ${what}, starting with https://.`)

const photoFields = [
  defineField({
    name: 'alt',
    title: 'Alt text',
    type: 'string',
    description: 'What the photo shows, for people who cannot see it.',
    validation: (Rule) => Rule.custom((value, context) => (context.parent?.asset && !value ? 'Add alt text for the photo.' : true)),
  }),
  defineField({
    name: 'credit',
    title: 'Credit',
    type: 'string',
    description: 'Optional. Who took the photo. Not shown on the page at the moment, kept for the record.',
  }),
]

// A short list of sentences with a heading. A sentence can also be a link (the whole sentence is the link).
const listItem = defineArrayMember({
  type: 'object',
  name: 'listItem',
  fields: [
    defineField({name: 'text', title: 'Text', type: 'text', rows: 2, validation: required('the text')}),
    defineField({
      name: 'url',
      title: 'Link (optional)',
      type: 'url',
      description: 'If you add a link, the whole sentence becomes a link to it.',
      validation: (Rule) => Rule.uri({scheme: ['https', 'http']}).error('A link must start with https://.'),
    }),
  ],
  preview: {select: {title: 'text'}},
})

const itemList = (name, title, description) =>
  defineField({
    name,
    title,
    type: 'array',
    description,
    of: [listItem],
  })

const step = defineArrayMember({
  type: 'object',
  name: 'step',
  fields: [
    defineField({name: 'title', title: 'Step title', type: 'string', description: 'Shown in full on phones and in the panel, for example "Find your location and what makes it special".', validation: (Rule) => [required('the title')(Rule), Rule.max(60).warning('A shorter title fits better.')]}),
    defineField({name: 'label', title: 'Short label', type: 'string', description: 'Under the step number on the route line (desktop), for example "Your place". One or two words.', validation: (Rule) => [required('the short label')(Rule), Rule.max(18).warning('Over 18 characters wraps to two lines on the route line.')]}),
    defineField({name: 'lead', title: 'Lead', type: 'text', rows: 3, description: 'The sentence or two under the title.', validation: required('the lead')}),
    defineField({name: 'paragraph', title: 'Paragraph (optional)', type: 'text', rows: 3}),
    defineField({
      name: 'lists',
      title: 'Lists (optional)',
      type: 'array',
      description: 'Each list has a heading, for example "Before you settle on a site". Questions are lists too.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'stepList',
          fields: [
            defineField({name: 'heading', title: 'Heading', type: 'string', validation: required('the heading')}),
            itemList('items', 'Items', 'One sentence each. Drag to reorder.'),
          ],
          preview: {select: {title: 'heading'}},
        }),
      ],
      validation: (Rule) => Rule.max(3).warning('More than three lists makes a step very long.'),
    }),
    defineField({
      name: 'terms',
      title: 'Short terms (optional)',
      type: 'object',
      description: 'Words with a short meaning each, for example PESTLE.',
      fields: [
        defineField({name: 'heading', title: 'Heading', type: 'string'}),
        defineField({
          name: 'items',
          title: 'Terms',
          type: 'array',
          of: [
            defineArrayMember({
              type: 'object',
              name: 'term',
              fields: [
                defineField({name: 'term', title: 'Term', type: 'string', validation: required('the term')}),
                defineField({name: 'meaning', title: 'Meaning', type: 'string', description: 'Shown after a comma, in plain text.', validation: required('the meaning')}),
              ],
              preview: {select: {title: 'term', subtitle: 'meaning'}},
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'columns',
      title: 'Two columns (optional)',
      type: 'array',
      description: 'Exactly two lists side by side, each with a heading. Leave empty if the step has none.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'column',
          fields: [
            defineField({name: 'heading', title: 'Heading', type: 'string', validation: required('the heading')}),
            defineField({name: 'items', title: 'Items', type: 'array', of: [{type: 'text', rows: 2}], description: 'One sentence each.'}),
          ],
          preview: {select: {title: 'heading'}},
        }),
      ],
      validation: (Rule) => Rule.custom((value) => (!value || value.length === 0 || value.length === 2 ? true : 'Add exactly two columns, or none.')),
    }),
    defineField({
      name: 'note',
      title: 'Side note (optional)',
      type: 'object',
      description: 'A short boxed note to the side, for example "Why it matters", "Example" or "Watch out".',
      fields: [
        defineField({name: 'label', title: 'Label', type: 'string', validation: (Rule) => Rule.custom((value, context) => (context.parent?.text && !value ? 'Add the label.' : true))}),
        defineField({name: 'text', title: 'Text', type: 'text', rows: 3}),
      ],
    }),
  ],
  preview: {select: {title: 'title', subtitle: 'label'}},
})

const stage = defineArrayMember({
  type: 'object',
  name: 'stage',
  fields: [
    defineField({name: 'name', title: 'Stage name', type: 'string', description: 'For example "Get ready". Shown in capitals by the page.', validation: required('the stage name')}),
    defineField({
      name: 'steps',
      title: 'Steps',
      type: 'array',
      of: [step],
      description: 'Exactly three, in order. The steps are numbered 1 to 9 across the three stages.',
      validation: (Rule) => [Rule.required().error('Add the three steps.'), Rule.length(3).error('Each stage has exactly three steps, as the route line is drawn.')],
    }),
  ],
  preview: {select: {title: 'name'}},
})

const guide = defineArrayMember({
  type: 'object',
  name: 'guide',
  fields: [
    defineField({name: 'audience', title: 'Who it is for', type: 'string', description: 'The big line on the panel, written as the reader would say it, for example "I live in a rural community".', validation: (Rule) => [required('the line')(Rule), Rule.max(40).warning('A shorter line fits the panel better.')]}),
    defineField({name: 'title', title: 'Guide title', type: 'string', description: "OAD's exact title of the guide.", validation: required('the guide title')}),
    defineField({name: 'url', title: 'English download', type: 'url', description: 'The Zenodo link, for example https://doi.org/10.5281/zenodo.15870920.', validation: httpsUrl('the download link')}),
    defineField({
      name: 'translations',
      title: 'Other languages',
      type: 'array',
      description: 'Shown under the button as "Also in Español · فارسی".',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'translation',
          fields: [
            defineField({name: 'label', title: 'Name of the language', type: 'string', description: 'In the language itself, for example Español or فارسی.', validation: required('the name')}),
            defineField({name: 'lang', title: 'Language code', type: 'string', description: 'es for Spanish, fa for Persian. Lets screen readers pronounce it.', validation: (Rule) => [required('the code')(Rule), Rule.regex(/^[a-z]{2,3}$/).error('Two or three lower case letters, for example es.')]}),
            defineField({name: 'rtl', title: 'Written right to left', type: 'boolean', description: 'Tick for Persian, Arabic and Hebrew.', initialValue: false}),
            defineField({name: 'url', title: 'Link', type: 'url', validation: httpsUrl('the link')}),
          ],
          preview: {select: {title: 'label', subtitle: 'url'}},
        }),
      ],
    }),
    defineField({
      name: 'photo',
      title: 'Photo',
      type: 'image',
      description: 'Fills the whole panel. Drag the hotspot onto the main subject: the photo is cut around it. Only add a photo OAD has agreed can be shown.',
      options: {hotspot: true},
      fields: photoFields,
    }),
  ],
  preview: {select: {title: 'audience', subtitle: 'title', media: 'photo'}},
})

const lessonProject = defineArrayMember({
  type: 'object',
  name: 'lessonProject',
  fields: [
    defineField({name: 'name', title: 'Project name', type: 'string', description: 'With the place, for example "Timor Observatory, Indonesia". The "From ..." line under the lesson uses the part before the first comma.', validation: required('the project name')}),
    defineField({name: 'figureValue', title: 'Figure (optional)', type: 'string', description: 'A big number, for example "50,300".'}),
    defineField({name: 'figureLabel', title: 'What the figure counts', type: 'string', description: 'For example "visitors to Sutherland, 2015 to 2018". Needed if there is a figure.', validation: (Rule) => Rule.custom((value, context) => (context.parent?.figureValue && !value ? 'Say what the figure counts.' : true))}),
    defineField({name: 'points', title: 'Short points', type: 'array', of: [{type: 'text', rows: 2}], description: 'One sentence each.'}),
    defineField({name: 'sourceText', title: 'Source of the figure', type: 'string', description: 'Never shown. Where the figure comes from (the page in the PDF). Needed if there is a figure.', validation: (Rule) => Rule.custom((value, context) => (context.parent?.figureValue && !value ? 'Add the source of the figure.' : true))}),
    defineField({name: 'sourceUrl', title: 'Source link', type: 'url', description: 'Never shown. Needed if there is a figure.', validation: (Rule) => Rule.uri({scheme: ['https', 'http']}).custom((value, context) => (context.parent?.figureValue && !value ? 'Add the source link.' : true))}),
    defineField({name: 'checkedOn', title: 'Checked on', type: 'date', description: 'Never shown. When someone last checked the figure against the source. Needed if there is a figure.', validation: (Rule) => Rule.custom((value, context) => (context.parent?.figureValue && !value ? 'Add the date.' : true))}),
  ],
  preview: {select: {title: 'name', subtitle: 'figureValue'}},
})

const lesson = defineArrayMember({
  type: 'object',
  name: 'lesson',
  fields: [
    defineField({name: 'title', title: 'Lesson title', type: 'string', description: 'Two or three words, for example "Listen first".', validation: (Rule) => [required('the title')(Rule), Rule.max(30).warning('Keep the title short.')]}),
    defineField({name: 'oneLine', title: 'The lesson in one line', type: 'string', validation: required('the line')}),
    defineField({name: 'whatToDo', title: 'What to do', type: 'text', rows: 3, validation: required('what to do')}),
    defineField({
      name: 'projects',
      title: 'Projects it comes from',
      type: 'array',
      of: [lessonProject],
      description: 'Shown side by side, in order. Usually two.',
      validation: (Rule) => [Rule.required().error('Add the projects.'), Rule.min(1).max(3).error('One to three projects.')],
    }),
  ],
  preview: {select: {title: 'title', subtitle: 'oneLine'}},
})

const toolGroup = defineArrayMember({
  type: 'object',
  name: 'toolGroup',
  fields: [
    defineField({name: 'title', title: 'Group name', type: 'string', validation: required('the name')}),
    defineField({
      name: 'links',
      title: 'Resources',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'toolLink',
          fields: [
            defineField({name: 'title', title: 'Title', type: 'string', validation: required('the title')}),
            defineField({name: 'description', title: 'Short description', type: 'string', validation: (Rule) => [required('the description')(Rule), Rule.max(90).warning('A shorter description fits one line.')]}),
            defineField({name: 'url', title: 'Link', type: 'url', validation: httpsUrl('the link')}),
          ],
          preview: {select: {title: 'title', subtitle: 'description'}},
        }),
      ],
      validation: (Rule) => Rule.required().min(1).error('Add at least one resource.'),
    }),
  ],
  preview: {select: {title: 'title'}},
})

const exploreCard = defineArrayMember({
  type: 'object',
  name: 'exploreCard',
  fields: [
    defineField({name: 'label', title: 'Small label', type: 'string', description: 'In capitals above the title, for example "Free course".', validation: (Rule) => [required('the label')(Rule), Rule.max(24).warning('Keep the label short.')]}),
    defineField({name: 'title', title: 'Title', type: 'string', description: 'The page adds the arrow.', validation: required('the title')}),
    defineField({name: 'text', title: 'Text', type: 'string', validation: required('the text')}),
    defineField({
      name: 'page',
      title: 'Page on this site',
      type: 'string',
      description: 'Pick a page of this site, or fill in the outside address below, not both.',
      options: {list: sitePages},
      validation: (Rule) => Rule.custom((value, context) => ((value ? 1 : 0) + (context.parent?.url ? 1 : 0) === 1 ? true : 'Choose a page or give an outside address, not both and not neither.')),
    }),
    defineField({name: 'url', title: 'Outside address', type: 'url', validation: (Rule) => Rule.uri({scheme: ['https']}).error('Must start with https://.')}),
  ],
  preview: {select: {title: 'title', subtitle: 'label'}},
})

export const resourcesPage = defineType({
  name: 'resourcesPage',
  title: 'Resources page',
  type: 'document',
  groups: [
    {name: 'top', title: 'Top of the page', default: true},
    {name: 'guides', title: 'Free guides'},
    {name: 'steps', title: 'Nine steps'},
    {name: 'lessons', title: 'Three lessons'},
    {name: 'tools', title: 'More tools'},
    {name: 'end', title: 'End of the page'},
  ],
  fields: [
    // ---- Top of the page
    defineField({
      name: 'intro',
      title: 'Introduction',
      type: 'string',
      group: 'top',
      description: 'Under the page title, for example "Everything you need to start a night sky tourism initiative." It is also the description search engines show.',
      validation: (Rule) => [required('the introduction')(Rule), Rule.max(150).warning('Search engines cut descriptions at about 155 characters.')],
    }),
    defineField({
      name: 'sourceNote',
      title: 'Where the content comes from',
      type: 'text',
      rows: 3,
      group: 'top',
      description: 'Never shown. For the record: the OAD pages and documents the content was taken from.',
      validation: required('the source note'),
    }),
    defineField({name: 'checkedOn', title: 'Checked on', type: 'date', group: 'top', description: 'Never shown. When someone last checked the page against its sources.', validation: required('the date')}),

    // ---- Free guides
    defineField({name: 'guidesIntro', title: 'Free guides: introduction', type: 'text', rows: 2, group: 'guides', description: 'Under the heading "Free guides".', validation: required('the introduction')}),
    defineField({
      name: 'guides',
      title: 'The three guides',
      type: 'array',
      group: 'guides',
      of: [guide],
      description: 'Exactly three, left to right. Their colours (yellow, terracotta, light sage) come with the position.',
      validation: (Rule) => [Rule.required().error('Add the three guides.'), Rule.length(3).error('The design has room for exactly three guides.')],
    }),

    // ---- Nine steps
    defineField({
      name: 'stepsIntro',
      title: 'Nine steps: introduction',
      type: 'text',
      rows: 3,
      group: 'steps',
      description: 'Under the heading "Start in nine steps". The page adds "Click a step to read it." (or "Tap") when the steps can be opened, so leave that out.',
      validation: required('the introduction'),
    }),
    defineField({name: 'checklistUrl', title: 'Checklist (PDF) link', type: 'url', group: 'steps', validation: httpsUrl('the link')}),
    defineField({name: 'guidelinesUrl', title: 'Guidelines (PDF) link', type: 'url', group: 'steps', validation: httpsUrl('the link')}),
    defineField({
      name: 'stages',
      title: 'The three stages',
      type: 'array',
      group: 'steps',
      of: [stage],
      description: 'Exactly three, each with three steps (nine in all). Colours (yellow, sand, light sage) come with the position.',
      validation: (Rule) => [Rule.required().error('Add the three stages.'), Rule.length(3).error('The design has room for exactly three stages.')],
    }),

    // ---- Three lessons
    defineField({name: 'lessonsIntro', title: 'Lessons: introduction', type: 'text', rows: 2, group: 'lessons', description: 'Under the heading "Three lessons from four projects". The page adds nothing, so include "Open each lesson to learn more." if you want it.', validation: required('the introduction')}),
    defineField({
      name: 'lessons',
      title: 'The three lessons',
      type: 'array',
      group: 'lessons',
      of: [lesson],
      validation: (Rule) => [Rule.required().error('Add the three lessons.'), Rule.length(3).error('The design has room for exactly three lessons.')],
    }),
    defineField({name: 'lessonsSourceText', title: 'Source line: words', type: 'string', group: 'lessons', description: 'Shown under the lessons, as a link, for example "OAD, Sustainable Local Socio-Economic Development Through Astronomy (2025)". The page adds "Source:" before it.', validation: required('the words')}),
    defineField({name: 'lessonsSourceUrl', title: 'Source line: link', type: 'url', group: 'lessons', validation: httpsUrl('the link')}),

    // ---- More tools
    defineField({
      name: 'toolGroups',
      title: 'Groups of tools',
      type: 'array',
      group: 'tools',
      of: [toolGroup],
      description: 'Each group is a drop-down with a list of links inside. Drag to reorder.',
      validation: (Rule) => [Rule.required().error('Add at least one group.'), Rule.min(1).max(8).error('One to eight groups.')],
    }),
    defineField({name: 'overviewText', title: 'Overview link: words', type: 'string', group: 'tools', description: 'The link under the feedback panel, for example "Overview of all OAD astrotourism resources".', validation: required('the words')}),
    defineField({name: 'overviewUrl', title: 'Overview link: address', type: 'url', group: 'tools', validation: httpsUrl('the link')}),

    // ---- End of the page
    defineField({
      name: 'exploreCards',
      title: 'Keep exploring: the cards',
      type: 'array',
      group: 'end',
      of: [exploreCard],
      description: 'The teal band at the end. Two to four cards, left to right. Label colours come with the position (yellow, light sage, sand).',
      validation: (Rule) => [Rule.required().error('Add the cards.'), Rule.min(2).max(4).error('Two to four cards.')],
    }),
  ],
  preview: {prepare: () => ({title: 'Resources page'})},
})
