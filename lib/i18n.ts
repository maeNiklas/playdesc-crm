// Översättningar. Engelska är standard; svenska väljs per användare (cookie "lang").
// Filen används både på servern och i webbläsaren, så den får inte importera serverkod.

export const LOCALES = ['en', 'sv'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'lang';

export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v);
}

const en = {
  appName: 'playdesc CRM',
  langName: 'English',
  common: {
    save: 'Save', saving: 'Saving…', saved: 'Saved.', delete: 'Delete', edit: 'Edit', none: '– None –',
    filter: 'Filter', search: 'Search…', allOwners: 'All owners', mine: 'Mine', owner: 'Owner',
    previous: 'Previous', next: 'Next', pageOf: (p: number, n: number, total: number) => `Page ${p} of ${n} · ${total} total`,
    updated: 'Updated', notes: 'Notes', phone: 'Phone', email: 'Email', linkedin: 'LinkedIn', open: 'Open',
    name: 'Name', company: 'Company', today: 'Today', language: 'Language', you: 'You',
    view: 'Show',
  },
  nav: {
    home: 'Dashboard', companies: 'Companies', contacts: 'Contacts', deals: 'Deals', tasks: 'Tasks',
    import: 'Import', settings: 'Settings', signOut: 'Sign out', searchPlaceholder: 'Search companies, contacts, deals…',
    groupSales: 'Sales', groupDatabase: 'Database', groupTools: 'Tools', groupAdmin: 'Administration', toggle: 'Collapse / expand menu',
  },
  activityType: { note: 'Note', email: 'Email', call: 'Call', meeting: 'Meeting', linkedin: 'LinkedIn' } as Record<string, string>,
  companyStatus: { prospect: 'Prospect', customer: 'Customer', partner: 'Partner', churned: 'Churned', other: 'Other' } as Record<string, string>,
  stageKind: { open: 'Open', won: 'Won', lost: 'Lost' } as Record<string, string>,
  company: {
    title: 'Companies', count: (n: number) => `${n} ${n === 1 ? 'company' : 'companies'}`, new: 'New company', create: 'Create company',
    nameRequired: 'Name *', domain: 'Domain', domainPlaceholder: 'example.com', orgNumber: 'Company reg. no.', status: 'Status',
    industry: 'Industry', employees: 'Employees', city: 'City', country: 'Country', defaultCountry: 'Sweden',
    website: 'Website', location: 'Location', allStatuses: 'All statuses',
    colContacts: 'Contacts', colDeals: 'Deals',
    emptyFiltered: 'No companies match the filter.', empty: 'No companies yet – create one or import a CSV file.',
    confirmDelete: (name: string) => `Delete ${name}? Its activity history and tasks are deleted too. Contacts and deals are kept without a company.`,
    contactsHeading: (n: number) => `Contacts (${n})`, dealsHeading: (n: number) => `Deals (${n})`,
    addContact: 'Add contact', newDeal: 'New deal',
  },
  contact: {
    title: 'Contacts', count: (n: number) => `${n} ${n === 1 ? 'contact' : 'contacts'}`, new: 'New contact', create: 'Create contact',
    firstName: 'First name', lastName: 'Last name', jobTitle: 'Job title',
    emptyFiltered: 'No contacts match the filter.', empty: 'No contacts yet.',
    confirmDelete: (name: string) => `Delete ${name}? Their activity history and tasks are deleted too.`,
    noDeals: 'This contact isn’t linked to any deals.',
  },
  deal: {
    title: 'Deals', new: 'New deal', create: 'Create deal', nameRequired: 'Deal name *', namePlaceholder: 'e.g. License 2027',
    stage: 'Stage', amount: 'Amount', currency: 'Currency', closeDate: 'Expected close date', contactPerson: 'Contact',
    lostReason: 'Lost reason', probability: 'Probability', closed: 'Closed', board: 'Board', list: 'List',
    summary: (open: number, total: string, weighted: string) => `${open} open · ${total} total · ${weighted} weighted`,
    noStages: 'There are no pipeline stages. An admin can add them under Settings.',
    empty: 'No deals yet.', closedNote: (days: number) => `Won and lost deals are shown for ${days} days after closing.`,
    moveFailed: 'Couldn’t move the deal. Reload the page and try again.', moveLabel: (name: string) => `Move ${name}`,
    confirmDelete: (name: string) => `Delete the deal ${name}? Its activity history and tasks are deleted too.`,
    stagesLabel: 'Stage',
  },
  activity: {
    log: 'Log activity', history: 'Activity', submit: 'Log', submitting: 'Logging…', type: 'Type',
    subject: 'Subject (optional)', bodyPlaceholder: 'What happened? What did you agree on?', description: 'Description', when: 'When',
    none: 'No activity yet.', confirmDelete: 'Delete this activity?',
  },
  task: {
    title: 'Tasks', newTask: 'New task', add: 'Add', adding: 'Adding…', placeholder: 'New task, e.g. Follow up on the proposal',
    task: 'Task', dueDate: 'Due date', assignee: 'Assignee', none: 'No tasks.', done: (t: string) => `Done: ${t}`,
    confirmDelete: 'Delete this task?', deleteLabel: 'Delete task',
    countOpen: (n: number) => `${n} open`, countDone: (n: number) => `${n} completed`,
    showDone: 'Show completed', showOpen: 'Show open', all: 'Everyone', allTasks: 'All tasks →',
  },
  home: {
    greeting: (name: string) => `Hi ${name}`, openPipeline: 'Open pipeline', deals: (n: number) => `${n} ${n === 1 ? 'deal' : 'deals'}`,
    weighted: 'Weighted pipeline', weightedHint: 'amount × probability', wonThisMonth: 'Won this month',
    myDue: 'My tasks due', myDueHint: 'overdue or due today', closingSoon: 'Deals closing in the next 30 days',
    closingNone: 'No open deals with a close date in the next 30 days.',
    topDeals: 'Top deals right now', topDealsHint: 'Ranked by amount × probability', noTopDeals: 'No open deals yet. Create one under Deals.', recent: 'Recent activity', myTasks: 'My tasks',
  },
  search: {
    title: 'Search', hits: (n: number, q: string) => `${n} results for "${q}"`, prompt: 'Type something in the search box above.',
    noCompanies: 'No companies.', noContacts: 'No contacts.', noDeals: 'No deals.',
  },
  import: {
    title: 'Import from CSV', subtitle: 'Export from Excel, HubSpot, Attio or another system and upload it here.',
    submit: 'Import', submitting: 'Importing…', fileContains: 'What does the file contain?', file: 'CSV file',
    columns: 'Recognised columns',
    companiesHelp: 'Name/Company (required), Domain/Website, Company reg. no., Industry, Employees, City, Country, Phone, LinkedIn, Notes.',
    contactsHelp: 'First name, Last name (or Name), Email, Phone, Title, Company, LinkedIn, Notes. Missing companies are created automatically.',
    rules: 'Headers in English or Swedish. Comma or semicolon separated. Duplicates (same domain, company name or email) are skipped. You become the owner of everything you import.',
    chooseFile: 'Choose a CSV file.', tooLarge: 'The file is too large (max 3.5 MB).', noRows: 'The file has no rows besides the header.',
    tooManyRows: (n: number) => `Max ${n} rows per import.`,
    noNameColumn: 'Couldn’t find a column for the company name (e.g. "Name" or "Company").',
    noContactColumn: 'Couldn’t find a column for name or email.',
    abortedCompanies: (n: number, msg: string) => `The import stopped after ${n} companies: ${msg}`,
    abortedContacts: (n: number, msg: string) => `The import stopped after ${n} contacts: ${msg}`,
    doneCompanies: (n: number, skipped: number) => `${n} companies imported, ${skipped} skipped (duplicates or missing name).`,
    doneContacts: (n: number, newCompanies: number, skipped: number) => `${n} contacts imported (${newCompanies} new companies), ${skipped} skipped.`,
  },
  settings: {
    title: 'Settings', users: 'Users', usersHelp: 'Only people on this list can sign in. Admins can manage users and pipeline stages.',
    role: 'Role', user: 'User', admin: 'Admin', addUser: 'Add user',
    addUserHelp: 'They sign in with Google or Microsoft. To use a password, create it in Supabase (Authentication → Users → Add user).',
    roleFor: (e: string) => `Role for ${e}`, confirmRemove: (e: string) => `Remove ${e}? They will no longer be able to sign in. What they created is kept.`,
    stages: 'Pipeline stages', stagesHelp: 'The number sets the order. Probability is used for the weighted pipeline. Won/Lost stages count as closed.',
    order: 'Order', probabilityPct: 'Probability in percent', kind: 'Type', newStage: 'New stage', addStage: 'Add stage',
    confirmDeleteStage: (n: string) => `Delete the stage ${n}?`,
  },
  errors: {
    duplicate: 'A record with the same domain or email already exists.',
    inUse: 'The record is used elsewhere and can’t be changed like that.',
    invalid: 'Required fields are missing or have invalid values.',
    companyName: 'Enter the company name.', domain: 'The domain doesn’t look valid (e.g. example.com).',
    email: 'The email address doesn’t look valid.', nameOrEmail: 'Enter a name or an email.',
    dealName: 'Enter a deal name.', stage: 'Choose a stage.', amount: 'The amount must be a positive number.',
    activityType: 'Choose an activity type.', activityBody: 'Write something about the activity.', date: 'Invalid date.',
    taskTitle: 'Describe what needs to be done.', validEmail: 'Enter a valid email address.', stageName: 'Enter the stage name.',
    stageHasDeals: (n: number) => `The stage has ${n} deals. Move them first.`,
  },
  ok: {
    contactAdded: 'Contact added.', dealCreated: 'Deal created.', activityLogged: 'Activity logged.', taskCreated: 'Task created.',
    memberAdded: (e: string) => `${e} has been added. They sign in with Google, Microsoft or a password.`,
    stageSaved: 'Stage saved.', stageDeleted: 'Stage deleted.',
  },
  login: {
    title: 'Sign in', subtitle: 'Use your work account or your email and password.',
    google: 'Continue with Google', microsoft: 'Continue with Microsoft', redirecting: 'Redirecting…', or: 'or',
    password: 'Password', submit: 'Sign in', submitting: 'Signing in…',
    enterBoth: 'Enter your email and password.', wrong: 'Wrong email or password.',
    notInvited: 'This account hasn’t been invited to the CRM. Ask an admin to add your email address.',
    failed: 'Sign-in failed. Please try again.',
    providerOff: (p: string) => `Sign-in with ${p} isn’t enabled. Use your email and password instead.`,
  },
  setup: {
    title: 'Connect the database', intro: 'The CRM needs a Supabase project. Set these environment variables in Vercel (or in .env.local locally) and restart:',
    migrations: 'the tables are created during the build', admin: 'the first admin', readme: 'See README.md for step-by-step instructions.',
  },
  linkup: {
    nav: 'LinkupAPI', title: 'LinkupAPI', subtitle: 'Every LinkupAPI function: LinkedIn profiles, network, messages (LinkedIn, WhatsApp, email), posts, recruiter, Sales Navigator and enrichment.',
    notConnected: 'LinkupAPI isn’t connected. An admin adds the API key under Settings.',
    settingsTitle: 'LinkupAPI (LinkedIn)', settingsHelp: 'Paste your LinkupAPI key (from app.linkupapi.com). It’s stored encrypted. LinkedIn, WhatsApp and email accounts are connected at LinkupAPI and chosen here.',
    apiKey: 'API key', saveKey: 'Connect', replaceKey: 'Replace key', keyMissing: 'Paste the API key.',
    keyRejected: (m: string) => `LinkupAPI rejected the key: ${m}`, connected: (n: number) => `Connected. ${n} account(s) found at LinkupAPI.`,
    connectedAs: (hint: string, by: string) => `Connected with key ${hint}${by ? ` by ${by}` : ''}.`,
    defaultAccount: 'Default account', noAccounts: 'No accounts connected at LinkupAPI yet.', credits: 'Credits', disconnect: 'Disconnect',
    confirmDisconnect: 'Disconnect LinkupAPI? The key is deleted from the CRM.', lastError: 'Last error',
    area: 'Area', action: 'Function', account: 'Account', params: 'Parameters (JSON)', run: 'Run', running: 'Running…',
    writesWarning: 'This function sends or changes something on LinkedIn/WhatsApp/email. Run it?',
    result: 'Result', rows: (n: number) => `${n} rows`, raw: 'Raw response', addPeople: 'Add people to CRM', addCompanies: 'Add companies to CRM',
    unknownAction: 'Unknown function.', badJson: 'The parameters must be a valid JSON object.',
    imported: (n: number, skipped: number) => `${n} added to the CRM, ${skipped} skipped (duplicates or missing name).`,
    panel: 'LinkedIn & enrichment', enrich: 'Enrich', enriching: 'Enriching…', needDomain: 'Add a domain or LinkedIn URL first.',
    filled: (n: number) => `${n} empty field(s) filled in.`, nothingNew: 'Nothing new found – existing values are never overwritten.',
    findPeople: 'Find people', titleFilter: 'Job title (optional)', searching: 'Searching…', noPeople: 'No people found.',
    addSelected: (n: number) => `Add ${n} as contacts`, selectAll: 'Select all',
    needNameCompany: 'Needs first name, last name and company – or a LinkedIn URL.', findEmail: 'Find email', validateEmail: 'Validate email',
    noEmail: 'No email found.', emailFound: (e: string, s: string | null) => `Found ${e}${s ? ` (${s})` : ''}. Saved if the contact had no email.`,
    noEmailToCheck: 'The contact has no email.', emailStatus: (e: string, s: string) => `${e}: ${s}`,
    needLinkedIn: 'Add the contact’s LinkedIn URL first (or use Enrich).', viewProfile: 'LinkedIn profile', connect: 'Connect',
    notePlaceholder: 'Note with the request (optional, max 300 characters)', sendInvite: 'Send request', inviteSent: (n: string) => `Connection request sent to ${n}.`,
    inviteLogged: 'LinkedIn connection request sent', message: 'Message', messagePlaceholder: 'Write a LinkedIn message…', send: 'Send',
    messageSent: (n: string) => `Message sent to ${n}.`, messageLogged: 'LinkedIn message sent', emptyMessage: 'Write a message.',
    conversation: 'Conversation', noMessages: 'No messages with this person.', confirmSend: 'Send this on LinkedIn now?',
  },
  notFound: { title: 'Not found', text: 'The record doesn’t exist or has been deleted.', back: 'Back to the dashboard' },
};

export type Dict = typeof en;

const sv: Dict = {
  appName: 'playdesc CRM',
  langName: 'Svenska',
  common: {
    save: 'Spara', saving: 'Sparar…', saved: 'Sparat.', delete: 'Ta bort', edit: 'Redigera', none: '– Ingen –',
    filter: 'Filtrera', search: 'Sök…', allOwners: 'Alla ägare', mine: 'Mina', owner: 'Ägare',
    previous: 'Föregående', next: 'Nästa', pageOf: (p, n, total) => `Sida ${p} av ${n} · ${total} st`,
    updated: 'Uppdaterad', notes: 'Anteckningar', phone: 'Telefon', email: 'E-post', linkedin: 'LinkedIn', open: 'Öppna',
    name: 'Namn', company: 'Bolag', today: 'Idag', language: 'Språk', you: 'Du',
    view: 'Visa',
  },
  nav: {
    home: 'Översikt', companies: 'Bolag', contacts: 'Kontakter', deals: 'Affärer', tasks: 'Uppgifter',
    import: 'Importera', settings: 'Inställningar', signOut: 'Logga ut', searchPlaceholder: 'Sök bolag, kontakter, affärer…',
    groupSales: 'Försäljning', groupDatabase: 'Databas', groupTools: 'Verktyg', groupAdmin: 'Administration', toggle: 'Fäll ihop / ut menyn',
  },
  activityType: { note: 'Anteckning', email: 'Mejl', call: 'Samtal', meeting: 'Möte', linkedin: 'LinkedIn' },
  companyStatus: { prospect: 'Prospekt', customer: 'Kund', partner: 'Partner', churned: 'Före detta kund', other: 'Övrigt' },
  stageKind: { open: 'Öppen', won: 'Vunnen', lost: 'Förlorad' },
  company: {
    title: 'Bolag', count: (n) => `${n} bolag`, new: 'Nytt bolag', create: 'Skapa bolag',
    nameRequired: 'Namn *', domain: 'Domän', domainPlaceholder: 'exempel.se', orgNumber: 'Organisationsnummer', status: 'Status',
    industry: 'Bransch', employees: 'Antal anställda', city: 'Ort', country: 'Land', defaultCountry: 'Sverige',
    website: 'Webbplats', location: 'Ort', allStatuses: 'Alla statusar',
    colContacts: 'Kontakter', colDeals: 'Affärer',
    emptyFiltered: 'Inga bolag matchar filtret.', empty: 'Inga bolag ännu – skapa ett eller importera från CSV.',
    confirmDelete: (name) => `Ta bort ${name}? Historik och uppgifter för bolaget tas också bort. Kontakter och affärer behålls utan bolag.`,
    contactsHeading: (n) => `Kontakter (${n})`, dealsHeading: (n) => `Affärer (${n})`,
    addContact: 'Lägg till kontakt', newDeal: 'Ny affär',
  },
  contact: {
    title: 'Kontakter', count: (n) => `${n} ${n === 1 ? 'kontakt' : 'kontakter'}`, new: 'Ny kontakt', create: 'Skapa kontakt',
    firstName: 'Förnamn', lastName: 'Efternamn', jobTitle: 'Titel',
    emptyFiltered: 'Inga kontakter matchar filtret.', empty: 'Inga kontakter ännu.',
    confirmDelete: (name) => `Ta bort ${name}? Kontaktens historik och uppgifter tas också bort.`,
    noDeals: 'Kontakten är inte kopplad till någon affär.',
  },
  deal: {
    title: 'Affärer', new: 'Ny affär', create: 'Skapa affär', nameRequired: 'Namn *', namePlaceholder: 't.ex. Licens 2027',
    stage: 'Steg', amount: 'Belopp', currency: 'Valuta', closeDate: 'Förväntat avslut', contactPerson: 'Kontaktperson',
    lostReason: 'Anledning till förlust', probability: 'Sannolikhet', closed: 'Avslutad', board: 'Tavla', list: 'Lista',
    summary: (open, total, weighted) => `${open} öppna · ${total} totalt · ${weighted} viktat`,
    noStages: 'Inga steg finns. En administratör lägger till dem under Inställningar.',
    empty: 'Inga affärer ännu.', closedNote: (days) => `Vunna och förlorade affärer visas i ${days} dagar efter avslut.`,
    moveFailed: 'Kunde inte flytta affären. Ladda om sidan och försök igen.', moveLabel: (name) => `Flytta ${name}`,
    confirmDelete: (name) => `Ta bort affären ${name}? Historik och uppgifter för affären tas också bort.`,
    stagesLabel: 'Steg',
  },
  activity: {
    log: 'Logga aktivitet', history: 'Historik', submit: 'Logga', submitting: 'Loggar…', type: 'Typ',
    subject: 'Rubrik (valfritt)', bodyPlaceholder: 'Vad hände? Vad kom ni fram till?', description: 'Beskrivning', when: 'När',
    none: 'Inga aktiviteter ännu.', confirmDelete: 'Ta bort aktiviteten?',
  },
  task: {
    title: 'Uppgifter', newTask: 'Ny uppgift', add: 'Lägg till', adding: 'Lägger till…', placeholder: 'Ny uppgift, t.ex. Ring och följ upp offerten',
    task: 'Uppgift', dueDate: 'Förfallodatum', assignee: 'Ansvarig', none: 'Inga uppgifter.', done: (t) => `Klar: ${t}`,
    confirmDelete: 'Ta bort uppgiften?', deleteLabel: 'Ta bort uppgift',
    countOpen: (n) => `${n} öppna`, countDone: (n) => `${n} klara`,
    showDone: 'Visa klara', showOpen: 'Visa öppna', all: 'Alla', allTasks: 'Alla uppgifter →',
  },
  home: {
    greeting: (name) => `Hej ${name}`, openPipeline: 'Öppen pipeline', deals: (n) => `${n} ${n === 1 ? 'affär' : 'affärer'}`,
    weighted: 'Viktad pipeline', weightedHint: 'belopp × sannolikhet', wonThisMonth: 'Vunnet denna månad',
    myDue: 'Mina uppgifter att göra', myDueHint: 'förfallna eller idag', closingSoon: 'Affärer som ska avslutas inom 30 dagar',
    closingNone: 'Inga öppna affärer med avslutsdatum de närmaste 30 dagarna.',
    topDeals: 'Viktigaste affärerna just nu', topDealsHint: 'Rangordnade efter belopp × sannolikhet', noTopDeals: 'Inga öppna affärer ännu. Skapa en under Affärer.', recent: 'Senaste aktiviteter', myTasks: 'Mina uppgifter',
  },
  search: {
    title: 'Sök', hits: (n, q) => `${n} träffar för "${q}"`, prompt: 'Skriv något i sökfältet ovan.',
    noCompanies: 'Inga bolag.', noContacts: 'Inga kontakter.', noDeals: 'Inga affärer.',
  },
  import: {
    title: 'Importera från CSV', subtitle: 'Exportera från Excel, HubSpot, Attio eller annat system och ladda upp här.',
    submit: 'Importera', submitting: 'Importerar…', fileContains: 'Vad innehåller filen?', file: 'CSV-fil',
    columns: 'Kolumner som känns igen',
    companiesHelp: 'Namn/Företag (krävs), Domän/Webbplats, Organisationsnummer, Bransch, Anställda, Ort, Land, Telefon, LinkedIn, Anteckningar.',
    contactsHelp: 'Förnamn, Efternamn (eller Namn), E-post, Telefon, Titel, Företag, LinkedIn, Anteckningar. Bolag som saknas skapas automatiskt.',
    rules: 'Rubriker på svenska eller engelska. Komma eller semikolon som avgränsare. Dubbletter (samma domän, bolagsnamn eller e-post) hoppas över. Du blir ägare till det som importeras.',
    chooseFile: 'Välj en CSV-fil.', tooLarge: 'Filen är för stor (max 3,5 MB).', noRows: 'Filen saknar rader utöver rubrikraden.',
    tooManyRows: (n) => `Max ${n} rader per import.`,
    noNameColumn: 'Hittar ingen kolumn för bolagsnamn (t.ex. "Namn" eller "Företag").',
    noContactColumn: 'Hittar ingen kolumn för namn eller e-post.',
    abortedCompanies: (n, msg) => `Importen avbröts efter ${n} bolag: ${msg}`,
    abortedContacts: (n, msg) => `Importen avbröts efter ${n} kontakter: ${msg}`,
    doneCompanies: (n, skipped) => `${n} bolag importerade, ${skipped} hoppades över (dubbletter eller utan namn).`,
    doneContacts: (n, newCompanies, skipped) => `${n} kontakter importerade (${newCompanies} nya bolag), ${skipped} hoppades över.`,
  },
  settings: {
    title: 'Inställningar', users: 'Användare', usersHelp: 'Bara personer i listan kan logga in. Administratörer kan ändra användare och pipeline-steg.',
    role: 'Roll', user: 'Användare', admin: 'Administratör', addUser: 'Lägg till användare',
    addUserHelp: 'Personen loggar in med Google eller Microsoft. Vill hen använda lösenord sätter du det i Supabase (Authentication → Users → Add user).',
    roleFor: (e) => `Roll för ${e}`, confirmRemove: (e) => `Ta bort ${e}? Personen kan inte logga in längre. Det hen skapat finns kvar.`,
    stages: 'Pipeline-steg', stagesHelp: 'Ordningen styrs av nummer. Sannolikheten används för viktad pipeline. Steg av typen Vunnen/Förlorad räknas som avslutade.',
    order: 'Ordning', probabilityPct: 'Sannolikhet i procent', kind: 'Typ', newStage: 'Nytt steg', addStage: 'Lägg till steg',
    confirmDeleteStage: (n) => `Ta bort steget ${n}?`,
  },
  errors: {
    duplicate: 'Det finns redan en post med samma domän eller e-post.',
    inUse: 'Posten används på andra ställen och kan inte ändras så.',
    invalid: 'Obligatoriska fält saknas eller har fel värde.',
    companyName: 'Ange bolagets namn.', domain: 'Domänen ser inte giltig ut (t.ex. exempel.se).',
    email: 'E-postadressen ser inte giltig ut.', nameOrEmail: 'Ange namn eller e-post.',
    dealName: 'Ange ett namn på affären.', stage: 'Välj ett steg.', amount: 'Beloppet ska vara ett positivt tal.',
    activityType: 'Välj typ av aktivitet.', activityBody: 'Skriv något om aktiviteten.', date: 'Ogiltigt datum.',
    taskTitle: 'Skriv vad som ska göras.', validEmail: 'Ange en giltig e-postadress.', stageName: 'Ange stegets namn.',
    stageHasDeals: (n) => `Steget har ${n} affärer. Flytta dem först.`,
  },
  ok: {
    contactAdded: 'Kontakten är tillagd.', dealCreated: 'Affären är skapad.', activityLogged: 'Aktiviteten är loggad.', taskCreated: 'Uppgiften är skapad.',
    memberAdded: (e) => `${e} har lagts till. Personen loggar in med Google, Microsoft eller lösenord.`,
    stageSaved: 'Steget är sparat.', stageDeleted: 'Steget är borttaget.',
  },
  login: {
    title: 'Logga in', subtitle: 'Med ditt jobbkonto eller e-post och lösenord.',
    google: 'Fortsätt med Google', microsoft: 'Fortsätt med Microsoft', redirecting: 'Skickar vidare…', or: 'eller',
    password: 'Lösenord', submit: 'Logga in', submitting: 'Loggar in…',
    enterBoth: 'Ange e-post och lösenord.', wrong: 'Fel e-post eller lösenord.',
    notInvited: 'Kontot har inte bjudits in till CRM:et. Be en administratör lägga till din e-postadress.',
    failed: 'Inloggningen misslyckades. Försök igen.',
    providerOff: (p) => `Inloggning med ${p} är inte aktiverad. Använd e-post och lösenord.`,
  },
  setup: {
    title: 'Koppla databasen', intro: 'CRM:et behöver ett Supabase-projekt. Sätt följande miljövariabler i Vercel (eller i .env.local lokalt) och starta om:',
    migrations: 'tabellerna skapas vid build', admin: 'första administratören', readme: 'Se README.md för steg för steg.',
  },
  linkup: {
    nav: 'LinkupAPI', title: 'LinkupAPI', subtitle: 'Alla LinkupAPI-funktioner: LinkedIn-profiler, nätverk, meddelanden (LinkedIn, WhatsApp, mejl), inlägg, rekrytering, Sales Navigator och berikning.',
    notConnected: 'LinkupAPI är inte kopplat. En administratör lägger in API-nyckeln under Inställningar.',
    settingsTitle: 'LinkupAPI (LinkedIn)', settingsHelp: 'Klistra in din LinkupAPI-nyckel (från app.linkupapi.com). Den sparas krypterad. LinkedIn-, WhatsApp- och mejlkonton kopplas hos LinkupAPI och väljs här.',
    apiKey: 'API-nyckel', saveKey: 'Koppla', replaceKey: 'Byt nyckel', keyMissing: 'Klistra in API-nyckeln.',
    keyRejected: (m) => `LinkupAPI godkände inte nyckeln: ${m}`, connected: (n) => `Kopplat. ${n} konto(n) hittades hos LinkupAPI.`,
    connectedAs: (hint, by) => `Kopplat med nyckel ${hint}${by ? ` av ${by}` : ''}.`,
    defaultAccount: 'Standardkonto', noAccounts: 'Inga konton är kopplade hos LinkupAPI än.', credits: 'Krediter', disconnect: 'Koppla från',
    confirmDisconnect: 'Koppla från LinkupAPI? Nyckeln tas bort från CRM:et.', lastError: 'Senaste fel',
    area: 'Område', action: 'Funktion', account: 'Konto', params: 'Parametrar (JSON)', run: 'Kör', running: 'Kör…',
    writesWarning: 'Den här funktionen skickar eller ändrar något på LinkedIn/WhatsApp/mejl. Köra den?',
    result: 'Resultat', rows: (n) => `${n} rader`, raw: 'Rått svar', addPeople: 'Lägg till personer i CRM:et', addCompanies: 'Lägg till bolag i CRM:et',
    unknownAction: 'Okänd funktion.', badJson: 'Parametrarna måste vara ett giltigt JSON-objekt.',
    imported: (n, skipped) => `${n} tillagda i CRM:et, ${skipped} hoppades över (dubbletter eller utan namn).`,
    panel: 'LinkedIn & berikning', enrich: 'Berika', enriching: 'Berikar…', needDomain: 'Lägg först till en domän eller LinkedIn-URL.',
    filled: (n) => `${n} tomma fält ifyllda.`, nothingNew: 'Inget nytt hittades – befintliga värden skrivs aldrig över.',
    findPeople: 'Hitta personer', titleFilter: 'Titel (valfritt)', searching: 'Söker…', noPeople: 'Inga personer hittades.',
    addSelected: (n) => `Lägg till ${n} som kontakter`, selectAll: 'Markera alla',
    needNameCompany: 'Kräver förnamn, efternamn och bolag – eller en LinkedIn-URL.', findEmail: 'Hitta e-post', validateEmail: 'Verifiera e-post',
    noEmail: 'Ingen e-postadress hittades.', emailFound: (e, s) => `Hittade ${e}${s ? ` (${s})` : ''}. Sparad om kontakten saknade e-post.`,
    noEmailToCheck: 'Kontakten saknar e-post.', emailStatus: (e, s) => `${e}: ${s}`,
    needLinkedIn: 'Lägg först till kontaktens LinkedIn-URL (eller använd Berika).', viewProfile: 'LinkedIn-profil', connect: 'Kontaktförfrågan',
    notePlaceholder: 'Notering till förfrågan (valfritt, max 300 tecken)', sendInvite: 'Skicka förfrågan', inviteSent: (n) => `Kontaktförfrågan skickad till ${n}.`,
    inviteLogged: 'LinkedIn-kontaktförfrågan skickad', message: 'Meddelande', messagePlaceholder: 'Skriv ett LinkedIn-meddelande…', send: 'Skicka',
    messageSent: (n) => `Meddelande skickat till ${n}.`, messageLogged: 'LinkedIn-meddelande skickat', emptyMessage: 'Skriv ett meddelande.',
    conversation: 'Konversation', noMessages: 'Inga meddelanden med den här personen.', confirmSend: 'Skicka detta på LinkedIn nu?',
  },
  notFound: { title: 'Hittades inte', text: 'Posten finns inte eller har tagits bort.', back: 'Till översikten' },
};

export const DICTS: Record<Locale, Dict> = { en, sv };

/** Formattering av belopp och datum enligt språk. Tidszonen är alltid svensk. */
export function formatter(locale: Locale) {
  const tag = locale === 'sv' ? 'sv-SE' : 'en-GB';
  const tz = 'Europe/Stockholm';
  return {
    money(n: number | string | null | undefined, currency = 'SEK') {
      if (n === null || n === undefined || n === '') return '–';
      return new Intl.NumberFormat(tag, { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(n));
    },
    date(d: string | null | undefined) {
      if (!d) return '–';
      return new Intl.DateTimeFormat(tag, { dateStyle: 'medium', timeZone: tz }).format(new Date(d));
    },
    dateTime(d: string | null | undefined) {
      if (!d) return '–';
      return new Intl.DateTimeFormat(tag, { dateStyle: 'medium', timeStyle: 'short', timeZone: tz }).format(new Date(d));
    },
  };
}
export type Formatter = ReturnType<typeof formatter>;
