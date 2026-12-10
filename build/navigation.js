// The site's sections and the pages under them, written once. The footer reads
// this list; the header will move onto it in a later step, so that adding a page
// means adding it here once. Addresses are provisional and match the main nav in
// site/partials/header.html (and studio/schemaTypes/sitePages.js); most of these
// pages do not exist yet and show the 404 page until they are built.
//
// A section with a "pages" list is a heading, not a link (L'chelle, 9 Dec 2026): its name opens the list on
// phones and goes nowhere on desktop. Only a section with no "pages" (News) is itself a link.
module.exports = [
  {
    title: 'Resources',
    pages: [
      {title: 'Guides and toolkit', href: '/resources/'},
      {title: 'Online course', href: '/resources/online-course/'},
      {title: 'Community', href: '/resources/community/'},
    ],
  },
  {
    title: 'Projects and impact',
    pages: [
      {title: 'Impact', href: '/projects/impact/'},
      {title: 'Project directory', href: '/projects/directory/'},
      {title: 'Theory of Change', href: '/projects/theory-of-change/'},
      {title: 'Global Survey Report', href: '/projects/survey-report/'},
    ],
  },
  {
    title: 'News',
    href: '/news/',
    // Shown under News in the footer on desktop only (10 Dec 2026, L'chelle). Each opens the News page with
    // that category filter on: the category codes are the Studio's (news, events, oad-projects).
    subpages: [
      {title: 'OAD projects news', href: '/news/category/oad-projects/'},
      {title: 'Events news', href: '/news/category/events/'},
      {title: 'Updates', href: '/news/category/news/'},
    ],
  },
]
