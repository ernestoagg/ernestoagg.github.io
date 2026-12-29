export type Lang = 'es' | 'en';

type Lines = readonly [string, string];
type Four = readonly [string, string, string, string];

/** What any scene may add: a note under each caption (in order) and "how it is built" in the final text. */
interface SceneExtras {
  notes?: readonly string[];
  tech?: readonly (readonly [string, string])[];
}

interface Listing {
  title: string;
  area: string;
  details: string;
}

/** Every text of one language. A key missing in either of them is an `astro check` error. */
export interface PortfolioContent {
  path: string;
  /** The link to the other language, in the header. */
  other: { lang: Lang; label: string };
  title: string;
  description: string;
  /** Alternative text of the social card. */
  ogAlt: string;
  name: string;
  role: string;
  cv: string;
  common: {
    mainNav: string;
    back: string;
    backToStrip: string;
    downloadCv: string;
    newTab: string;
    contact: string;
  };
  strip: {
    tagline: string;
    carousel: string;
    label: string;
    projects: string;
    viewProject: string;
    viewExperience: string;
    /** The intro: how to move on, and the name of the button that goes back to it. */
    hint: string;
    viewIntro: string;
  };
  nuxxo: SceneExtras & {
    tagline: string;
    hint: string;
    screens: string;
    captions: readonly [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    development: string;
    published: string;
    appStore: string;
    googlePlay: string;
    sampleData: string;
    /** Stripe's payment sheet, recreated in code. */
    stripe: {
      testMode: string;
      title: string;
      cardInfo: string;
      cardNumber: string;
      expiry: string;
      country: string;
      unitedStates: string;
      postalCode: string;
      pay: string;
      processing: string;
    };
  };
  acm: SceneExtras & {
    name: string;
    tagline: string;
    hint: string;
    screens: string;
    captions: readonly [string, string, string, string, string, string, string, string, string];
    purpose: string;
    stack: string;
    sampleData: string;
  };
  infraestudio: SceneExtras & {
    name: string;
    tagline: string;
    hint: string;
    screens: string;
    captions: readonly [string, string, string, string, string, string, string];
    purpose: string;
    stack: string;
    sampleData: string;
  };
  nido: SceneExtras & {
    tagline: string;
    hint: string;
    screens: string;
    captions: readonly [string, string, string, string, string, string];
    development: string;
    stack: string;
    visit: string;
    /** Nido's website, rebuilt in code, with its copy in each language. */
    web: {
      havana: string;
      headline: Lines;
      subheadline: Lines;
      seeAll: string;
      buy: string;
      rent: string;
      nearMe: string;
      searchOnMap: string;
      where: string;
      whereShort: string;
      municipality: string;
      types: string;
      search: string;
      suggestions: readonly (readonly [string, string])[];
      resultCount: string;
      relevance: string;
      privateSeller: string;
      listings: readonly [Listing, Listing, Listing, Listing, Listing];
      places: { cuba: string; havana: string };
      breadcrumbs: readonly [string, string, string];
      seePhotos: string;
      save: string;
      share: string;
      seeMap: string;
      exchangeRate: string;
      houseFacts: readonly [string, string, string, string];
      advertise: string;
      signInToContact: string;
      noAccount: string;
      createOne: string;
      agencies: string;
      blog: string;
      propertyType: string;
      price: string;
      filters: string;
      publish: string;
      signIn: string;
      forSale: string;
      mapButton: string;
      contact: string;
      /* areas and filters */
      vedado: { name: string; area: string };
      miramar: { name: string; area: string };
      vedadoCount: string;
      areasCount: string;
      filteredCount: string;
      /** The shorter title used on the phone. */
      shortCount: string;
      twoAreas: string;
      addAnother: string;
      others: string;
      bedrooms: string;
      bathrooms: string;
      any: string;
      features: readonly [string, string, string, string, string, string, string, string];
      reset: string;
      apply: string;
      clear: string;
    };
  };
  timegen: SceneExtras & {
    name: string;
    tagline: string;
    hint: string;
    screens: string;
    captions: Four;
    development: string;
    period: string;
    sampleData: string;
    stores: { timegen: string; inure: string };
    /** The TimeGen 2.4 screens, rebuilt in code; Inure's only exist in English. */
    app: {
      active: string;
      archived: string;
      project: string;
      otherProject: string;
      addNotes: string;
      working: string;
      workHours: string;
      breakHours: string;
      address: string;
      takeBreak: string;
      finishSheet: string;
      tasks: string;
      noTasks: string;
      startWork: string;
      dashboardTab: string;
      activityTab: string;
      clockedIn: string;
      clockedOut: string;
      /** The clock-out just recorded. */
      justNow: string;
      /** From the most recent to the oldest. */
      timesAgo: readonly string[];
    };
  };
  contacto: SceneExtras & {
    name: string;
    hint: string;
    stages: readonly { name: string; position: string; summary: string }[];
    availability: string;
    lookingFor: string;
    copyEmail: string;
    copied: string;
    selected: string;
    copyFailed: string;
  };
}
