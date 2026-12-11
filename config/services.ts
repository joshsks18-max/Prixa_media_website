/**
 * Single source of truth for the four core services and their 40 offerings.
 * Pages, navigation, the 3D hero labels, structured data and the enquiry form all read from here.
 */

export type ServiceSlug =
  | "personal-branding"
  | "digital-marketing"
  | "web-development"
  | "business-automation";

export interface Offering {
  title: string;
  description: string;
  benefit: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface Service {
  slug: ServiceSlug;
  name: string;
  /** Text used in the enquiry form "services" field. */
  formLabel: string;
  href: `/services/${ServiceSlug}`;
  /** Homepage card line. */
  summary: string;
  keyBenefit: string;
  /** The business problem this service answers (homepage problems section). */
  problem: { title: string; body: string };
  headline: string;
  intro: string[];
  problems: { title: string; body: string }[];
  audience: string[];
  approach: { title: string; body: string }[];
  deliverables: string[];
  benefits: { title: string; body: string }[];
  offerings: Offering[];
  faqs: FaqItem[];
  seo: { title: string; description: string };
  /** Abstract visual motif key used by the illustrations and the 3D scene. */
  motif: "identity" | "signal" | "interface" | "flow";
}

export const services: Service[] = [
  {
    slug: "personal-branding",
    name: "Personal Branding",
    formLabel: "Personal Branding",
    href: "/services/personal-branding",
    summary: "Build a brand people recognize, trust and remember.",
    keyBenefit: "Become the name people already trust when they are ready to choose.",
    problem: {
      title: "Your business lacks visibility.",
      body: "Potential customers do not know your brand or understand why they should choose you.",
    },
    headline: "Build a brand people trust before they meet you.",
    intro: [
      "Today, people look you up before they call you. What they find — or do not find — shapes whether they reach out at all.",
      "We help founders, professionals and businesses build a clear, consistent presence that shows what you stand for, demonstrates your expertise and keeps you visible to the people who matter.",
    ],
    problems: [
      {
        title: "People do not know who you are",
        body: "Your expertise is real, but it is invisible online, so new customers choose the competitor they have already seen.",
      },
      {
        title: "Your content is inconsistent",
        body: "Posting happens when there is time, with no clear message, so your audience never builds a picture of what you offer.",
      },
      {
        title: "Your brand does not reflect your quality",
        body: "Low-quality visuals or scattered messaging make a strong business look ordinary.",
      },
      {
        title: "You do not have time to create",
        body: "Running the business leaves little room for planning, shooting, editing and publishing content every week.",
      },
    ],
    audience: [
      "Business owners and founders",
      "Doctors and healthcare professionals",
      "Lawyers, chartered accountants and consultants",
      "Coaches, trainers and educators",
      "Content creators and influencers",
      "Companies building leadership visibility",
    ],
    approach: [
      { title: "Understand", body: "We learn your story, strengths, audience and what you want to be known for." },
      { title: "Position", body: "We define your brand message, content pillars and tone of voice." },
      { title: "Produce", body: "We plan, script, shoot and edit content that reflects your quality." },
      { title: "Publish and refine", body: "We manage publishing, review what resonates and improve the plan over time." },
    ],
    deliverables: [
      "Personal brand positioning and messaging guide",
      "Content pillars and monthly content calendar",
      "Scripts for reels and long-form videos",
      "Professional photo and video shoots",
      "Edited reels, long-form videos and motion graphics",
      "Managed social media publishing",
    ],
    benefits: [
      { title: "Recognition", body: "People start to remember your name and associate it with your expertise." },
      { title: "Credibility", body: "Consistent, well-produced content signals that you take your work seriously." },
      { title: "Warmer conversations", body: "Prospects arrive already familiar with how you think and what you offer." },
      { title: "Time back", body: "A structured production process means less of your week goes into content." },
    ],
    offerings: [
      {
        title: "Personal brand strategy",
        description: "Define what you want to be known for, who you speak to and how you stand apart.",
        benefit: "Every piece of content works toward one clear reputation.",
      },
      {
        title: "Content strategy and planning",
        description: "Content pillars, formats and a monthly calendar built around your audience's questions.",
        benefit: "You always know what to publish next, and why.",
      },
      {
        title: "Scriptwriting",
        description: "Clear, natural scripts for reels, videos and talks that sound like you.",
        benefit: "You walk into every shoot prepared and confident.",
      },
      {
        title: "Professional photography",
        description: "Portrait, workplace and brand photography planned around how the images will be used.",
        benefit: "Your profiles and website look as professional as your work.",
      },
      {
        title: "Videography and studio shoots",
        description: "Planned shoot days in studio or on location with lighting, sound and direction handled.",
        benefit: "You record a month of content in a few focused hours.",
      },
      {
        title: "Instagram reels production",
        description: "Short-form videos scripted, shot and edited for attention and clarity.",
        benefit: "Reach new audiences in the format they already watch.",
      },
      {
        title: "YouTube long-form videos",
        description: "Educational and story-led videos that show your depth of knowledge.",
        benefit: "Build trust with viewers who are researching before they buy.",
      },
      {
        title: "Video editing and motion graphics",
        description: "Editing, captions, colour, sound and animated graphics in a consistent brand style.",
        benefit: "Polished content that is easy to follow, even on mute.",
      },
      {
        title: "Social media account management",
        description: "Publishing, profile upkeep and community replies across your chosen platforms.",
        benefit: "Your presence stays active without taking over your day.",
      },
      {
        title: "AI-generated advertisement videos",
        description: "Ad videos produced with AI tools for fast concept testing and variations, reviewed by our team.",
        benefit: "Test more creative ideas quickly before investing in full productions.",
      },
    ],
    faqs: [
      {
        q: "Do I need to be on camera?",
        a: "Not always. We can build your brand through a mix of on-camera content, voice-overs, written posts and visual design, based on what you are comfortable with. Most people find that a little on-camera presence builds trust faster.",
      },
      {
        q: "How much of my time will this take?",
        a: "We plan shoots in batches, so most clients spend a few focused hours a month on recording and approvals. We handle planning, scripting, editing and publishing.",
      },
      {
        q: "Which platforms do you work on?",
        a: "We usually focus on Instagram, YouTube and LinkedIn, and choose based on where your audience actually spends time.",
      },
      {
        q: "Can you guarantee followers or viral content?",
        a: "No one can honestly guarantee that. We focus on consistent, high-quality content aimed at the right audience, and review what performs so the strategy improves over time.",
      },
    ],
    seo: {
      title: "Personal Branding Agency in Chennai",
      description:
        "Personal branding services in Chennai and across Tamil Nadu: brand strategy, content planning, scriptwriting, photography, reels, YouTube videos and social media management.",
    },
    motif: "identity",
  },
  {
    slug: "digital-marketing",
    name: "Digital Marketing",
    formLabel: "Digital Marketing",
    href: "/services/digital-marketing",
    summary: "Reach the right audience and turn attention into business opportunities.",
    keyBenefit: "Spend your marketing effort where real customers are looking.",
    problem: {
      title: "Your marketing isn't generating enough enquiries.",
      body: "Your campaigns may attract attention without reaching the right audience or converting interest into opportunities.",
    },
    headline: "Turn visibility into meaningful business opportunities.",
    intro: [
      "Likes and impressions are easy to buy. Enquiries from the right people take strategy.",
      "We connect audience targeting, search visibility, creative and follow-up into one system, so the people who see your business are the people most likely to need it.",
    ],
    problems: [
      {
        title: "Ads spend money but bring few enquiries",
        body: "Campaigns reach broad audiences, or send people to pages that do not convince them to act.",
      },
      {
        title: "Customers cannot find you on Google",
        body: "When someone nearby searches for what you offer, your competitors appear first.",
      },
      {
        title: "Enquiries arrive but do not convert",
        body: "Leads are not followed up quickly or consistently, so interest goes cold.",
      },
      {
        title: "No one knows what is working",
        body: "Without clear tracking, it is hard to tell which channel deserves more budget.",
      },
    ],
    audience: [
      "Local businesses serving customers across Tamil Nadu",
      "Clinics, practices and professional firms",
      "Retail, e-commerce and D2C brands",
      "Startups preparing to grow their customer base",
      "Service businesses that rely on enquiries and appointments",
    ],
    approach: [
      { title: "Audit", body: "We review your current channels, audience, competitors and tracking." },
      { title: "Plan", body: "We choose the channels and offers that fit your goals and budget." },
      { title: "Launch", body: "We build creatives, campaigns and landing journeys with tracking in place." },
      { title: "Optimise", body: "We review results regularly, report clearly and adjust what is not working." },
    ],
    deliverables: [
      "Marketing strategy and channel plan",
      "Campaign setup on Meta and Google",
      "Ad and social media creatives",
      "SEO and Google Business Profile improvements",
      "Email and WhatsApp campaign setup",
      "Plain-language performance reports",
    ],
    benefits: [
      { title: "Better-fit enquiries", body: "Targeting built around who actually buys from you." },
      { title: "Local discoverability", body: "Show up when people nearby search for what you offer." },
      { title: "Clarity on spend", body: "Know which channels are contributing and which are not." },
      { title: "Joined-up follow-up", body: "Enquiries move into email and WhatsApp journeys instead of going cold." },
    ],
    offerings: [
      {
        title: "Social media marketing",
        description: "Organic social strategy and publishing that keeps your audience engaged between campaigns.",
        benefit: "Stay present with the people who already follow you.",
      },
      {
        title: "Meta Ads — Facebook and Instagram",
        description: "Campaign planning, audience targeting, creative testing and optimisation on Meta platforms.",
        benefit: "Reach specific audiences by location, interest and behaviour.",
      },
      {
        title: "Google Ads",
        description: "Search, Performance Max and display campaigns aimed at people actively looking for your services.",
        benefit: "Appear at the moment someone is searching for a solution.",
      },
      {
        title: "Lead generation",
        description: "Campaigns, lead forms and landing pages designed to capture qualified enquiries.",
        benefit: "A steadier flow of people asking to talk to you.",
      },
      {
        title: "Search engine optimization",
        description: "Technical fixes, content and on-page improvements that help search engines understand your site.",
        benefit: "Build visibility that keeps working without paying per click.",
      },
      {
        title: "Google Business Profile and local SEO",
        description: "Profile optimisation, local listings and location pages for searches near you.",
        benefit: "Get found on Google Maps and local search results.",
      },
      {
        title: "Social media creatives",
        description: "Post, carousel and ad designs that match your brand and communicate quickly.",
        benefit: "Content that stops the scroll and stays on-brand.",
      },
      {
        title: "Email marketing",
        description: "Newsletters and automated sequences sent only to people who have agreed to hear from you.",
        benefit: "Keep in touch with prospects and customers at low cost.",
      },
      {
        title: "WhatsApp marketing",
        description: "Opt-in WhatsApp broadcasts and journeys using the official WhatsApp Business Platform.",
        benefit: "Reach customers on the app they check most, with their permission.",
      },
      {
        title: "Marketing strategy and consultation",
        description: "An outside view of your marketing, with a prioritised plan your team can act on.",
        benefit: "Know where to focus before spending more.",
      },
    ],
    faqs: [
      {
        q: "Do you guarantee a number of leads or sales?",
        a: "No. Results depend on your market, offer, budget and many outside factors. We do commit to clear strategy, careful execution, honest reporting and continuous improvement.",
      },
      {
        q: "Is the ad budget included in your fee?",
        a: "Advertising spend is paid directly to platforms like Meta and Google and is separate from our management fee. We recommend a budget during the consultation based on your goals.",
      },
      {
        q: "How long does SEO take?",
        a: "SEO usually takes several months to show meaningful change, and timing varies by competition and the state of your website. We focus on fundamentals that keep paying off.",
      },
      {
        q: "Will I get reports?",
        a: "Yes. You receive regular reports in plain language explaining what happened, what we learned and what we will change next.",
      },
    ],
    seo: {
      title: "Digital Marketing Agency in Chennai",
      description:
        "Digital marketing and lead generation services in Chennai and Tamil Nadu: Meta Ads, Google Ads, SEO, local SEO, social media, email and WhatsApp marketing.",
    },
    motif: "signal",
  },
  {
    slug: "web-development",
    name: "Web Development",
    formLabel: "Web Development",
    href: "/services/web-development",
    summary: "Create digital experiences that build credibility and convert visitors into customers.",
    keyBenefit: "A website that earns trust and makes the next step obvious.",
    problem: {
      title: "Your digital presence isn't converting visitors.",
      body: "An outdated or ineffective website can make it difficult for potential customers to trust your business or take action.",
    },
    headline: "Your website should work as hard as your business does.",
    intro: [
      "Your website is often the first serious conversation a customer has with your business. If it is slow, confusing or dated, they leave quietly.",
      "We design and build fast, accessible, search-friendly websites and web applications that explain what you do, build credibility and guide visitors toward enquiring, booking or buying.",
    ],
    problems: [
      {
        title: "Your website looks outdated",
        body: "Visitors judge your business by its website within seconds, and an old design costs trust.",
      },
      {
        title: "It is slow or broken on mobile",
        body: "Most visitors arrive on phones. Slow pages and awkward layouts make them leave.",
      },
      {
        title: "Visitors do not take action",
        body: "Unclear messaging and hidden calls to action mean traffic does not become enquiries.",
      },
      {
        title: "Updating it is difficult",
        body: "Small changes need a developer, so the site falls behind your business.",
      },
    ],
    audience: [
      "Businesses launching or replacing a website",
      "Professionals who need a credible online portfolio",
      "Retailers and brands selling online",
      "Clinics, salons and services that take bookings",
      "Companies that need a custom internal or customer-facing tool",
    ],
    approach: [
      { title: "Discover", body: "We understand your goals, customers, content and the actions visitors should take." },
      { title: "Design", body: "We plan structure and messaging, then design the interface for clarity and trust." },
      { title: "Build", body: "We develop a fast, accessible, search-friendly site and test it across devices." },
      { title: "Launch and support", body: "We handle domain, hosting and launch, then keep the site maintained and secure." },
    ],
    deliverables: [
      "Site map, content structure and wireframes",
      "Custom UI design for desktop and mobile",
      "Responsive, accessible front-end development",
      "Content management where you need to edit",
      "Analytics, SEO foundations and enquiry tracking",
      "Domain, hosting, launch and maintenance",
    ],
    benefits: [
      { title: "Credibility", body: "A professional site that reflects the quality of your work." },
      { title: "Clear next steps", body: "Visitors understand what you offer and how to start." },
      { title: "Speed and accessibility", body: "Fast pages that work for everyone, on every device." },
      { title: "Room to grow", body: "A foundation that can add bookings, payments or automation later." },
    ],
    offerings: [
      {
        title: "Business websites",
        description: "Multi-page websites that explain your services, build trust and capture enquiries.",
        benefit: "A dependable home base for all your marketing.",
      },
      {
        title: "Landing pages",
        description: "Focused single pages built for one campaign, offer or audience.",
        benefit: "Turn more of your ad traffic into enquiries.",
      },
      {
        title: "Portfolio websites",
        description: "Showcase sites for professionals, creators and studios to present their work well.",
        benefit: "Let your work make the first impression.",
      },
      {
        title: "E-commerce websites",
        description: "Online stores with product catalogues, secure checkout and order management.",
        benefit: "Sell to customers across Tamil Nadu and beyond, any time of day.",
      },
      {
        title: "Booking and appointment websites",
        description: "Sites with online scheduling, reminders and calendar integration.",
        benefit: "Fewer phone calls back and forth, and fewer missed appointments.",
      },
      {
        title: "Custom web applications",
        description: "Portals, dashboards and internal tools built around how your business works.",
        benefit: "Software that fits your process instead of forcing a new one.",
      },
      {
        title: "UI/UX design",
        description: "Research-informed interface design, prototypes and design systems.",
        benefit: "Products that are easier to use and easier to build on.",
      },
      {
        title: "Domain and hosting setup",
        description: "Domain configuration, hosting, SSL, business email records and deployment.",
        benefit: "A secure, correctly configured setup from day one.",
      },
      {
        title: "Website maintenance",
        description: "Updates, backups, security patches, monitoring and content changes.",
        benefit: "Your site stays fast, secure and current without you thinking about it.",
      },
      {
        title: "SEO-friendly development",
        description: "Clean markup, fast loading, structured data and sensible page structure built in.",
        benefit: "Give search engines every reason to understand and rank your pages.",
      },
    ],
    faqs: [
      {
        q: "How long does a website take?",
        a: "It depends on scope. A focused landing page is quicker than a multi-page site or a custom application. We give you a clear timeline in the proposal after understanding your requirements.",
      },
      {
        q: "Will I be able to update the website myself?",
        a: "Yes, where it makes sense. We can include an easy content editor for pages, blogs or products, and show you how to use it.",
      },
      {
        q: "Do you handle domain and hosting?",
        a: "Yes. We can set up and configure your domain, hosting, SSL certificate and related records, or work with what you already have.",
      },
      {
        q: "Will my website rank on Google?",
        a: "We build sites with strong technical SEO foundations, but rankings also depend on content, competition and time. No one can honestly guarantee a ranking.",
      },
    ],
    seo: {
      title: "Web Development Company in Chennai",
      description:
        "Website design and development in Chennai: business websites, landing pages, e-commerce, booking sites, custom web applications, UI/UX, hosting and maintenance.",
    },
    motif: "interface",
  },
  {
    slug: "business-automation",
    name: "Business Automation",
    formLabel: "Business Automation",
    href: "/services/business-automation",
    summary: "Reduce repetitive work, improve efficiency and create systems that support growth.",
    keyBenefit: "Free your team from repetitive work so they can focus on customers.",
    problem: {
      title: "Manual processes are slowing your growth.",
      body: "Repetitive tasks, missed enquiries and inconsistent follow-ups consume valuable time.",
    },
    headline: "Build systems that give your business room to grow.",
    intro: [
      "Many businesses grow until the owner becomes the bottleneck: answering the same questions, copying details between apps and remembering every follow-up.",
      "We use practical automation and AI to take the repetitive work off your plate, capture every enquiry, respond faster and give you a clearer view of what is happening in your business.",
    ],
    problems: [
      {
        title: "Enquiries slip through the cracks",
        body: "Messages arrive on WhatsApp, phone, Instagram and email, and some never get a reply.",
      },
      {
        title: "Follow-ups depend on memory",
        body: "Without a system, follow-ups happen late or not at all, and opportunities go cold.",
      },
      {
        title: "Your team repeats the same tasks",
        body: "Data entry, reminders, confirmations and reports take hours every week.",
      },
      {
        title: "You cannot see the full picture",
        body: "Information is spread across spreadsheets and apps, so decisions rely on guesswork.",
      },
    ],
    audience: [
      "Owners who handle too many enquiries personally",
      "Service businesses that run on appointments",
      "Sales teams that need consistent follow-up",
      "Growing businesses with manual, spreadsheet-based processes",
      "Companies exploring practical uses of AI",
    ],
    approach: [
      { title: "Map", body: "We map how work flows today and where time is lost or enquiries are missed." },
      { title: "Prioritise", body: "We pick the automations with the clearest benefit and lowest risk first." },
      { title: "Build", body: "We connect your tools, build workflows and test them with real scenarios." },
      { title: "Train and improve", body: "We train your team, monitor the systems and refine them as you grow." },
    ],
    deliverables: [
      "Process map and automation opportunities report",
      "WhatsApp, email and lead follow-up workflows",
      "CRM setup or integration",
      "AI chatbot or voice agent configured for your business",
      "Dashboards and automated reports",
      "Documentation and team training",
    ],
    benefits: [
      { title: "Fewer missed enquiries", body: "Every enquiry is captured and acknowledged consistently." },
      { title: "Faster responses", body: "Customers get timely replies, even when your team is busy." },
      { title: "Hours back each week", body: "Repetitive tasks run in the background." },
      { title: "Visibility", body: "Clear dashboards show where leads and work stand." },
    ],
    offerings: [
      {
        title: "WhatsApp automation",
        description: "Automated replies, confirmations and reminders using the official WhatsApp Business Platform.",
        benefit: "Respond quickly on the channel your customers prefer.",
      },
      {
        title: "AI chatbots",
        description: "Website and messaging assistants trained on your business information, with hand-off to your team.",
        benefit: "Answer common questions any time while routing serious enquiries to people.",
      },
      {
        title: "Lead capture and follow-up automation",
        description: "Forms and channels that feed one list, with automatic acknowledgements and follow-up reminders.",
        benefit: "Every lead is recorded and followed up on time.",
      },
      {
        title: "CRM integration",
        description: "Set up or connect a CRM so contacts, conversations and deals live in one place.",
        benefit: "Your whole team sees the same, current information.",
      },
      {
        title: "Appointment and booking automation",
        description: "Online booking with automatic confirmations, reminders and rescheduling.",
        benefit: "Fewer no-shows and less time spent scheduling.",
      },
      {
        title: "Email automation",
        description: "Triggered emails for confirmations, onboarding, follow-ups and re-engagement.",
        benefit: "The right message goes out at the right time without manual effort.",
      },
      {
        title: "AI voice agents",
        description: "Voice assistants that can answer routine calls, capture details and book callbacks.",
        benefit: "Handle routine call volume while your team focuses on complex conversations.",
      },
      {
        title: "Automated reporting and dashboards",
        description: "Dashboards and scheduled reports that pull data from your tools automatically.",
        benefit: "Make decisions with current numbers, not last month's spreadsheet.",
      },
      {
        title: "Business workflow automation",
        description: "Connect the apps you already use to move data and trigger tasks automatically.",
        benefit: "Remove copy-paste work and the errors that come with it.",
      },
      {
        title: "Custom AI solutions",
        description: "Tailored AI tools for tasks like document processing, content drafting or internal search.",
        benefit: "Apply AI where it genuinely saves time in your business.",
      },
    ],
    faqs: [
      {
        q: "Will automation replace my staff?",
        a: "That is not the goal. Automation handles repetitive tasks so your team can spend more time on customers and complex work. People stay in control of important decisions.",
      },
      {
        q: "Do I need technical knowledge?",
        a: "No. We explain everything in plain language, build the systems, and train your team on what they need to know.",
      },
      {
        q: "Is automated WhatsApp messaging allowed?",
        a: "Yes, through Meta's official WhatsApp Business Platform, with customer consent and approved message templates. We do not use unofficial tools that risk your number being banned.",
      },
      {
        q: "Can AI make mistakes?",
        a: "Yes, AI can be wrong. We design assistants with clear limits, human hand-off and review steps so they support your team rather than act unchecked.",
      },
    ],
    seo: {
      title: "Business Automation & AI Services in Chennai",
      description:
        "Business automation and AI services in Chennai and Tamil Nadu: WhatsApp automation, AI chatbots, lead follow-up, CRM integration, booking automation and dashboards.",
    },
    motif: "flow",
  },
];

export const serviceBySlug = (slug: string) => services.find((s) => s.slug === slug);

/** Options for the enquiry form "Services interested in" field. */
export const enquiryServiceOptions = [
  ...services.map((s) => s.formLabel),
  "Complete Business Growth Solution",
  "Not Sure Yet",
] as const;

/**
 * Options that must be chosen on their own. Picking one clears and locks the individual services,
 * and only one of these can be picked at a time. The browser form and the API both enforce this.
 */
export const enquiryExclusiveOptions: readonly string[] = ["Complete Business Growth Solution", "Not Sure Yet"];

export const isExclusiveEnquiryOption = (opt: string) => enquiryExclusiveOptions.includes(opt);

export const onboardingSteps = [
  {
    title: "Free discovery call",
    body: "A free 15-minute consultation to understand your business, your challenges and what you want to achieve.",
  },
  {
    title: "Customized strategy",
    body: "We study your situation and outline the approach that fits, across one service or several.",
  },
  {
    title: "Tailored proposal",
    body: "You receive a clear proposal with scope, timeline and a custom quotation. No predefined packages.",
  },
  {
    title: "Execution",
    body: "Once you approve, we get to work, with regular updates and transparent communication.",
  },
];
