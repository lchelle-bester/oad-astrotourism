# Phase 14: the Resources page, checklist

Page: /resources/ (build/resources.js, site/templates/resources.html, CSS section 26, main.js block "THE RESOURCES PAGE: THE NINE STEPS", Studio type `resourcesPage`, fill script studio/scripts/fill-resources-page.js). Built 8 Dec 2026.

## A. What Claude ran (8 Dec 2026, headless Chrome, on a stand-in copy of the content built from the fill script, with the three photos from this folder; nothing was written to Sanity)

All passing:

- Studio schema validates; the build writes the page (3 guides with photos, 9 steps, 3 lessons, 4 tool groups, 3 cards).
- Desktop (1440): route line and one panel shown, the phone list hidden; ArrowRight, ArrowLeft, Home and End move along the line (with wrapping) and keep one Tab stop; the panel arrows change the step and keep focus on the same arrow in the new panel; on step 1 and step 9 the end arrow is a faded picture, not a button; arrow names read "Next step: Your audience".
- Phones: list shown, route hidden; opening one step closes the other; pressing the open step closes it; Enter and Space work (native buttons); the chosen step is kept when the window is resized across 920px.
- JavaScript off: route hidden, every step open in the list, no step buttons, no "Click a step" sentence, drop-downs still open.
- Structure: one h1, no skipped heading levels (a real fault found and fixed: lesson project names were h4 under h2), no duplicate ids, every image has alt text, every link and button has a name, Resources marked as the current section and page in the header.
- No sideways scroll at 17 widths from 1920 down to 305, with every drop-down and every step open (the guides row scrolls inside itself on phones only). A 300-character word in a step and a 120-character one in a title do not widen the page.
- Contrast of every text line on the real pixels behind it (text hidden, the page captured, lightest 1% of pixels ignored) at 1920, 1440, 1100, 920, 768, 600, 480, 414, 390, 360 and 320, with steps from each of the three stages and all drop-downs open: every line passes (lowest 4.6:1, sand on teal). Found and fixed: the card label in the second card was sand instead of the light sage position; the first guide's heading was 4.48:1 over the photo at 320 to 360px wide (the fade is a little stronger now). The faded "←" on step 1 (3.6:1) is a disabled placeholder, exempt.
- Real Tab presses: 31 stops on desktop and 38 on phones in a sensible order, each with a visible focus ring (a real fault found and fixed: the guides row was a Tab stop of its own).
- Odd content: a missing document leaves the page out and the build succeeds; two guides, one column, an http link, a javascript: link, a card pointing at a page that does not exist (the removed /funding/), an empty title, a photo with no alt text and a figure with no label each stop the build with a clear message; hostile text ("<img onerror>", "{{page.body}}", "</script>") is shown as text everywhere; no photos and no translations draw cleanly; a fifth project changes the heading to "five projects" by itself.

## B. NOT run

A real screen reader (Narrator or NVDA) on the tab list and the accordion; Firefox and Safari; real phones (the swipe row, scroll-snap); forced colours (CSS written, not emulated); Slow 4G timing (the HTML is 64 KB and the three photos are the heavy part; real photo sizes are only known after the real build); a clean-copy Netlify build; judging the look against your mock-ups in a real browser; the 920 to 1100px widths by eye (the route labels were made smaller there: check they do not wrap badly).

## C. For L'chelle

1. In the Studio folder, run the fill script: dry run first, then WRITE=1 (it also uploads the three photos from this folder). Then open Pages, Resources page and read it over.
2. Change two pillar links in Sanity (What we do, Resources pillar): "The three resources" (/resources/the-three-resources/) and "Practical guidelines" (/resources/guidelines/) no longer exist. Point one at "Resources" and delete the other.
3. Photo credits for the three guide photos (none entered), and alt text you are happy with.
4. Step 9 says "apply for OAD support when you are ready", which sounds like the fund: decide whether to reword it.
5. Run the build, open /resources/, and check the list in section D.

## D. For Ram and Joy

- Three signed-off pages (Which resource is right for you, The three resources, Practical guidelines) became one page, /resources/.
- The "Keep exploring" third card is now the project directory, because the fund no longer exists.
- The Persian observatory guide on OAD's live page links to a private Zenodo editing page (zenodo.org/uploads/17582281); this page uses the public record.
- Whether they are happy to show the 6% and 20% from the 2019 Sutherland study; the stage names and short labels are new wording; the course card now says "Ten modules, free, with a Statement of Participation" (the draft said nine modules and a certificate, which the real course contradicts).
