import {defineArrayMember, defineField, defineType} from 'sanity'

// The Community page (/resources/community/), Phase 13, 1 Dec 2026; design in docs/community/ (L'chelle's two
// mock-ups). There is only one, so it is a single document. Fixed in the page, not here: the title "Astrotourism
// community", the section headings and small labels ("Why join", "A place to share what works", "Live sessions on
// Discord", "A conversation, not a webinar", "How to join a session", "Community sessions", "Upcoming", "Past
// sessions"), and the step numbers. The sessions are a list here (L'chelle, 1 Dec 2026): the build puts the ones
// whose date is today or later under Upcoming and the rest under Past sessions, so a session moves by itself on the
// first build after its day.

const required = (what) => (Rule) => Rule.required().error(`Add ${what}.`)

export const communityPage = defineType({
  name: 'communityPage',
  title: 'Community page',
  type: 'document',
  groups: [
    {name: 'top', title: 'Top of the page', default: true},
    {name: 'why', title: 'Why join'},
    {name: 'sessions', title: 'Sessions'},
    {name: 'end', title: 'End of the page'},
  ],
  fields: [
    // ---- Top of the page
    defineField({
      name: 'intro',
      title: 'Introduction',
      type: 'text',
      rows: 3,
      group: 'top',
      description: 'Under the page title, for example "A global community of practice on Discord for astronomers, tourism operators, rural communities and anyone who wants to use the night sky for good."',
      validation: (Rule) => [required('the introduction')(Rule), Rule.max(220).warning('A shorter introduction fits the layout better.')],
    }),
    defineField({
      name: 'discordUrl',
      title: 'Discord invite link',
      type: 'url',
      group: 'top',
      description: 'Where both "Join" buttons go: the invite link of the Discord server, for example https://discord.gg/... (the same one as on the old site).',
      validation: (Rule) => Rule.required().uri({scheme: ['https']}).error('Add the full invite link, starting with https://.'),
    }),
    defineField({
      name: 'buttonLabel',
      title: 'Button words',
      type: 'string',
      group: 'top',
      description: 'For example "Join the community on Discord". The page adds the arrow. Both buttons use it.',
      validation: (Rule) => [required('the button words')(Rule), Rule.max(34).warning('Shorter button words fit better.')],
    }),
    defineField({
      name: 'heroPhoto',
      title: 'Photo',
      type: 'image',
      group: 'top',
      description: 'Optional. The photo on the right of the top of the page (on a phone, across the top). Drag the hotspot onto the people, because the photo is cut to fit around that point. Only add a photo OAD has agreed can be shown, with the agreement of the people in it.',
      options: {hotspot: true},
      fields: [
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
          description: 'Optional. Who took the photo. The page adds "Photo:" in front. Leave empty if not known: nothing is shown.',
        }),
      ],
    }),

    // ---- Why join
    defineField({
      name: 'whyText',
      title: 'Why join: paragraph',
      type: 'text',
      rows: 4,
      group: 'why',
      description: 'Under "A place to share what works".',
      validation: required('the paragraph'),
    }),
    defineField({
      name: 'figure',
      title: 'Big figure',
      type: 'object',
      group: 'why',
      description: 'The large number under the paragraph and the line under it. The source fields are never shown.',
      fields: [
        defineField({name: 'value', title: 'Number', type: 'string', description: 'As shown, for example "150+".', validation: (Rule) => [required('the number')(Rule), Rule.max(10).warning('Keep the number short.')]}),
        defineField({name: 'sentence', title: 'Line under it', type: 'string', description: 'For example "people from Africa, Asia, Europe, the Middle East and Latin America joined the 2026 Community Exchange".', validation: required('the line')}),
        defineField({name: 'sourceText', title: 'Source', type: 'string', description: 'Never shown. Where the number comes from.', validation: required('the source')}),
        defineField({name: 'sourceUrl', title: 'Source link', type: 'url', description: 'Never shown.', validation: (Rule) => Rule.required().uri({scheme: ['https', 'http']}).error('Add the source link.')}),
        defineField({name: 'checkedOn', title: 'Checked on', type: 'date', description: 'Never shown. When someone last checked the number against the source.', validation: required('the date')}),
      ],
      validation: required('the figure'),
    }),
    defineField({
      name: 'reasons',
      title: 'Reasons to join',
      type: 'array',
      group: 'why',
      description: 'The list on the right, in order. Each has a short title and one sentence.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'reason',
          fields: [
            defineField({name: 'title', title: 'Title', type: 'string', validation: (Rule) => [required('the title')(Rule), Rule.max(40).warning('Keep the title short.')]}),
            defineField({name: 'text', title: 'Sentence', type: 'string', validation: required('the sentence')}),
          ],
          preview: {select: {title: 'title', subtitle: 'text'}},
        }),
      ],
      validation: (Rule) => [required('the reasons')(Rule), Rule.min(3).max(6).error('Between three and six reasons.')],
    }),

    // ---- Sessions
    defineField({
      name: 'sessionsText',
      title: 'Live sessions: paragraph',
      type: 'text',
      rows: 4,
      group: 'sessions',
      description: 'Under "A conversation, not a webinar".',
      validation: required('the paragraph'),
    }),
    defineField({
      name: 'steps',
      title: 'How to join a session',
      type: 'array',
      group: 'sessions',
      description: 'Exactly three steps, in order (the page numbers them).',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'step',
          fields: [
            defineField({name: 'title', title: 'Title', type: 'string', validation: required('the title')}),
            defineField({name: 'text', title: 'Sentence', type: 'text', rows: 2, validation: required('the sentence')}),
          ],
          preview: {select: {title: 'title', subtitle: 'text'}},
        }),
      ],
      validation: (Rule) => [required('the steps')(Rule), Rule.length(3).error('The design has exactly three steps.')],
    }),
    defineField({
      name: 'sessions',
      title: 'Sessions',
      type: 'array',
      group: 'sessions',
      description: 'Every session, in any order. The page shows those dated today or later under "Upcoming" (soonest first) and the others under "Past sessions" (newest first). A session moves to Past sessions on the first rebuild after its day.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'session',
          fields: [
            defineField({name: 'date', title: 'Date', type: 'date', validation: required('the date')}),
            defineField({
              name: 'platform',
              title: 'Where',
              type: 'string',
              options: {list: ['Discord', 'Zoom', 'Online', 'In person'], layout: 'radio', direction: 'horizontal'},
              validation: required('where the session is'),
            }),
            defineField({name: 'title', title: 'Title', type: 'string', validation: required('the title')}),
            defineField({name: 'summary', title: 'One line about it', type: 'string', validation: (Rule) => [required('the line')(Rule), Rule.max(160).warning('Keep it to one line or two.')]}),
            defineField({
              name: 'post',
              title: 'News post about it',
              type: 'reference',
              to: [{type: 'post'}],
              weak: true,
              description: 'Optional. The link goes to this post. Use this or the web address below, not both.',
            }),
            defineField({
              name: 'url',
              title: 'Or a web address',
              type: 'url',
              description: 'Optional. For example the registration page of an upcoming session.',
              validation: (Rule) => Rule.uri({scheme: ['https']}).custom((value, context) => (value && context.parent?.post ? 'Choose the news post or the web address, not both.' : true)),
            }),
            defineField({
              name: 'linkLabel',
              title: 'Link words',
              type: 'string',
              description: 'Optional. For example "Read what came out of it". Leave empty for "Read the event post".',
            }),
          ],
          preview: {
            select: {title: 'title', date: 'date', platform: 'platform'},
            prepare: ({title, date, platform}) => ({title, subtitle: [date, platform].filter(Boolean).join(' · ')}),
          },
        }),
      ],
    }),
    defineField({
      name: 'noUpcomingTitle',
      title: 'When nothing is coming up: heading',
      type: 'string',
      group: 'sessions',
      description: 'Shown in the Upcoming box when no session is dated today or later, for example "No sessions are scheduled right now."',
      validation: required('the heading'),
    }),
    defineField({
      name: 'noUpcomingText',
      title: 'When nothing is coming up: line',
      type: 'string',
      group: 'sessions',
      description: 'For example "Join the Discord server so you do not miss the next one."',
      validation: required('the line'),
    }),

    // ---- End of the page
    defineField({
      name: 'ctaHeading',
      title: 'Last section: heading',
      type: 'string',
      group: 'end',
      description: 'For example "Come and say hello".',
      validation: (Rule) => [required('the heading')(Rule), Rule.max(50).warning('A shorter heading fits better.')],
    }),
    defineField({
      name: 'ctaText',
      title: 'Last section: sentence',
      type: 'string',
      group: 'end',
      description: 'For example "Free to join, and open to anyone working with or curious about astrotourism."',
      validation: required('the sentence'),
    }),
  ],
  preview: {
    prepare() {
      return {title: 'Community page'}
    },
  },
})
