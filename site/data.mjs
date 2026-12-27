// Everything that describes the company: divisions, services, availability and photo credits.
// Add a division or a service here, run `npm run build`, and the pages, navigation, footer, sitemap and form follow.

// Availability is shown next to every service. Only use 'now' for work that can be delivered today.
export const STATUS = {
  now: ['Available now', 'You can book it or ask for a quote today.'],
  ask: ['By agreement', 'We confirm scope, people and cost in writing before either side commits.'],
  dev: ['In development', 'Not offered as a standard service yet. We are happy to discuss what you need.'],
};

export const DIVISIONS = [
  {
    id: 'media', name: 'Media', service: 'Media Production',
    title: 'Motorsport photography, video and content production',
    seo: 'The Motorsport Lab produces race edits, graphics, sponsor content and independent motorsport films, with photography, video and race weekend coverage by agreement.',
    lead: 'Creative production and storytelling focused exclusively on motorsport.',
    home: 'Film, photography, editing and journalism from people who follow the racing, so the story makes sense to those who know the sport and those who fund it.',
    homeList: ['Race weekend coverage', 'Photography and videography', 'Editing and post-production', 'Onboard camera solutions', 'Graphic design', 'Motorsport journalism'],
    intro: 'Racing content has a short shelf life and a demanding audience. We plan around the race calendar, build from accurate information and deliver in the formats your team, your sponsors and your channels use.',
    services: [
      ['Video editing and post-production', 'Race edits, recaps and long-form films cut from your footage, with captions and your branding.', 'now'],
      ['Social media content', 'Vertical edits, clip packs and image posts made for each channel.', 'now'],
      ['Graphic design', 'Race weekend graphics, driver cards, thumbnails and livery design.', 'now'],
      ['Sponsor-focused creative production', 'Content that gives partners a clear and natural place in the story.', 'now'],
      ['Independent motorsport journalism', 'Researched films on strategy, engineering and the people in racing.', 'now'],
      ['Digital content production', 'Scripts, edits and graphics for websites, video channels and campaigns.', 'now'],
      ['Remote editing services', 'Send footage from any circuit. We edit in Sweden and deliver online.', 'now'],
      ['Motorsport photography and videography', 'Trackside, paddock and studio work, planned for each assignment.', 'ask'],
      ['Race weekend media coverage', 'One plan for what is captured, edited and published from practice to podium.', 'ask'],
      ['Onboard camera solutions', 'Footage planning and lap breakdowns, with mounting agreed with the team and permitted by the series.', 'ask'],
      ['Documentary production', 'Longer stories about a season, a driver, a car or a team.', 'dev'],
    ],
    benefitsTitle: 'Made for the paddock and the boardroom.',
    benefits: [
      ['Less explaining', 'We know what an undercut is and why a stint matters. Your brief can start with the story.'],
      ['Material that lasts past Sunday', 'We plan one shoot or one set of footage to serve race day, sponsor reporting and the next proposal.'],
      ['You approve before it goes out', 'Nothing we make for you is published until you have reviewed it.'],
    ],
    picks: ['race-edits', 'clip-pack', 'weekend-graphics', 'hero-card'],
    enquiry: 'Planning a race, a season or a film?',
  },
  {
    id: 'commercial', name: 'Commercial', service: 'Commercial Services',
    title: 'Motorsport sponsorship and commercial support',
    seo: 'The Motorsport Lab helps racing teams, drivers and brands with sponsorship proposals, branding, social media management and sponsor reporting.',
    lead: 'Commercial support designed to help teams, drivers and brands develop stronger partnerships, visibility and commercial value.',
    home: 'We help racing programmes explain what they offer, present it properly and show partners what they received.',
    homeList: ['Sponsorship proposals', 'Partnership support', 'Social media management', 'Driver and team branding', 'Exposure reporting', 'Commercial strategy'],
    intro: 'Partners need more than space on a car. They need a reason to join, a plan for the season and evidence of what it delivered. We help you prepare all three.',
    services: [
      ['Sponsorship proposals and presentations', 'Decks built from your results, plans and verified audience figures.', 'now'],
      ['Driver and team branding', 'Logos, driver cards, liveries and a consistent look across car, kit and channels.', 'now'],
      ['Social media management', 'Monthly planning and production, with your approval before publication.', 'now'],
      ['Sponsor exposure reporting', 'Post-event reports covering results, partner visibility and your own audience data.', 'now'],
      ['Sponsorship development', 'What you can offer, who it suits and how to approach them.', 'ask'],
      ['Commercial partnership support', 'Help with preparing, structuring and following up partner agreements.', 'ask'],
      ['Commercial strategy', 'Priorities, packages and pricing for a season or a longer programme.', 'ask'],
      ['Marketing coordination', 'One contact between team, partner and suppliers during a campaign.', 'ask'],
      ['Brand activation', 'Ideas and production that bring a partnership to life around an event.', 'dev'],
      ['Hospitality and event concepts', 'Guest and event concepts connected to a race programme.', 'dev'],
    ],
    benefitsTitle: 'A clearer case for every partner.',
    benefits: [
      ['A proposal people can decide on', 'Clear packages, honest numbers and a plan, in a document that is easy to share internally.'],
      ['Activity you can account for', 'Agree what will be measured before the season starts, then report against it.'],
      ['Built with the content in mind', 'Commercial plans and media production sit in the same company, so promises to partners can be delivered.'],
    ],
    picks: ['sponsor-decks', 'driver-pack', 'social-media', 'sponsor-reports'],
    enquiry: 'Building a partnership or looking for one?',
  },
  {
    id: 'operations', name: 'Operations', service: 'Operational Support',
    title: 'Motorsport operations and consultancy',
    seo: 'The Motorsport Lab offers flexible, independent operational and consultancy support for motorsport teams, organisations and businesses.',
    lead: 'Flexible, independent operational and consultancy support for motorsport teams, organisations and businesses.',
    home: 'Planning, coordination and documentation that give a racing programme more structure without adding a permanent department.',
    homeList: ['Motorsport consultancy', 'Season planning', 'Supplier coordination', 'Operational documentation', 'Team coordination', 'Operational support'],
    intro: 'Much of a race weekend is decided before the trucks leave. We help with the planning, coordination and paperwork around the racing, so engineers and drivers can concentrate on the car.',
    services: [
      ['Motorsport consultancy', 'An independent view of a plan, a structure or a problem, with written recommendations.', 'ask'],
      ['Operational support', 'Defined tasks for a defined period, when your own people are stretched.', 'ask'],
      ['Season planning', 'Calendar, deadlines, budget items and responsibilities in one plan.', 'ask'],
      ['Team coordination', 'Schedules, briefings and information flow between the people involved.', 'ask'],
      ['Supplier coordination', 'Quotes, timings and follow-up with the companies you depend on.', 'ask'],
      ['Operational documentation', 'Run sheets, checklists, contact lists and event files people will use.', 'ask'],
      ['Process development', 'Simpler routines for tasks that repeat at every event.', 'ask'],
      ['Coordination of external suppliers and production teams', 'One brief and one schedule for the companies working on your project.', 'ask'],
      ['Race weekend operations', 'On-site coordination during an event.', 'dev'],
      ['Logistics coordination', 'Travel, freight and equipment movements between events.', 'dev'],
      ['Technical coordination', 'Coordination between technical suppliers and the race programme.', 'dev'],
      ['Event operations', 'Planning and running of motorsport events and test days.', 'dev'],
    ],
    benefitsTitle: 'More structure. Same team.',
    benefits: [
      ['Support that fits the season', 'Bring us in for one task, one event or a set period. No permanent overhead.'],
      ['An outside view', 'We are independent of manufacturers, series and suppliers, so advice starts with your situation.'],
      ['Clear limits', 'We say what we can take on and what needs a specialist before work begins.'],
    ],
    note: 'Operations is our newest division. Every assignment starts with a conversation about what you need, and we only accept work we can staff and deliver. Safety-critical, homologation and race engineering work stays with your qualified specialists.',
    picks: [],
    enquiry: 'Need more structure around the racing?',
  },
];

export const FORM_SERVICES = ['Media Production', 'Commercial Services', 'Operational Support', 'Integrated Partnership', 'Other Enquiry'];
export const BUDGETS = ['Not decided yet', 'Under €1,000', '€1,000 to €5,000', '€5,000 to €15,000', '€15,000 to €50,000', 'Over €50,000'];

const SA4 = ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'], SA2 = ['CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0/'], BY2 = ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'];
const C = 'https://commons.wikimedia.org/wiki/File:';
export const CREDITS = [
  ['Porsche 963 at Daytona', '350z33', C + 'Porsche963night.jpg', SA4],
  ['GT3 cars at Spa, 2023', 'ACBE25', C + 'BMWWRT32SPA242023.jpg', SA4],
  ['Audi R8 LMS at Spa, 2022', 'ACBE25', C + 'AUDIWRT30SPA242022.jpg', SA4],
  ['Daytona start, 2018', 'United Autosports', C + '2018_24_Hours_of_Daytona_-_Racing.jpg', SA2],
  ['Pit stop at Monza, 2012', 'Francesco Crippa', C + '2012_Italian_GP_-_Ferrari_pit.jpg', BY2],
  ['Marshal at Le Mans, 2023', 'Mickael Le Rouzic', C + '2023_24_Hours_of_Le_Mans_(53271779116).jpg', BY2],
  ['Prototype at Le Mans, 2024', 'Mickael Le Rouzic', C + '2024_24_Hours_of_Le_Mans_(54093437317).jpg', BY2],
  ['Le Mans at night, 2023', 'tje23acf', C + '2023_24_Hours_of_Le_Mans_(52974795431).jpg', SA2],
  ['Pit lane at Daytona', 'Cyberwolf', C + 'Daytona2524h.jpg', SA4],
  ['Alex Dunne, Austria 2025', 'Lukas Raich', C + 'FIA_F1_Austria_2025_Nr._89_Dunne.jpg', SA4],
];
