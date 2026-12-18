import { MINIMUM_AGE, operator } from './details';

// Plain-language Privacy Policy and Terms of Use. Written for India: the Digital Personal Data
// Protection Act 2023 and Rules 2025, and the Information Technology Act 2000 with its 2011 and
// 2021 Rules. This is a working draft for a pre-revenue pilot, not legal advice: have a lawyer
// review it before any paid plan or large public launch.
export type LegalSection = { id: string; title: string; paragraphs: string[]; bullets?: string[] };

const o = operator;
const contact = `${o.grievanceOfficer}, Grievance Officer, ${o.grievanceEmail}`;

export const privacySummary = [
 'We collect only what Wedflow needs to plan your wedding with your family.',
 'We do not sell your data, show ads, or use analytics or tracking cookies.',
 'You can download your data or delete your account at any time from Settings.',
];

export const privacy: LegalSection[] = [
 { id: 'who', title: 'Who we are', paragraphs: [
  `Wedflow is a wedding planning app run by ${o.legalName} ("Wedflow", "we", "us"), based in ${o.location}. For your personal data, we are the Data Fiduciary under India's Digital Personal Data Protection Act, 2023 (DPDP Act).`,
  `Questions or requests: ${o.contactEmail}. Grievances: ${contact}.`,
 ] },
 { id: 'collect', title: 'What we collect', paragraphs: ['We only collect what you or your family members type into Wedflow, and what is needed to keep your account working and safe.'], bullets: [
  'Account: your email address and password. Your password is stored only as a secure hash by our database provider; we never see it.',
  'Your name as you want your family to see it.',
  'Wedding plans: wedding name, dates, city, optional budget, ceremonies and venues, tasks, deadlines, notes, and who owns each task.',
  'Family spaces: who belongs to which family space and their role.',
  'Invitations: the email address of each person you invite. Only invite people who expect to hear from you.',
  'Planning brief: if you write a brief and keep "AI brief interpretation" on, the text is sent to OpenAI to suggest a plan. We do not save the brief itself.',
  'Feedback you choose to send, and whether you agreed that we may contact you about it.',
  'Security records: the times you used AI planning (kept for 2 days to apply fair-use limits), and standard server logs kept by our hosting providers (such as IP address, browser type and time) to protect the service.',
  'Your consent: when you created your account, which version of these terms you agreed to, and that you confirmed you are 18 or older.',
 ] },
 { id: 'not-collect', title: 'What we do not do', paragraphs: [], bullets: [
  'No advertising, no selling or renting of personal data, no data brokers.',
  'No analytics, tracking pixels or advertising cookies. Wedflow keeps your sign-in session in your browser or phone storage only so you stay signed in.',
  'No location, contacts, camera or microphone access.',
  'No payment details. Wedflow is free during the pilot.',
 ] },
 { id: 'use', title: 'Why we use it', paragraphs: [
  'We use your data to run Wedflow for you: to sign you in, save and show your plans, share them with the family members you choose, send account emails (verification and password reset), suggest a plan, answer your feedback, and keep the service secure and within fair-use limits.',
  'We rely on the consent you give when you create your account, and on the legitimate uses the DPDP Act allows, such as keeping the service secure and meeting legal duties. We do not use your data for anything unrelated to planning your wedding.',
 ] },
 { id: 'share', title: 'Who can see it', paragraphs: [
  'Family members: people you invite can see what belongs to the spaces they join. Shared items are visible to the whole wedding; family-only items stay inside that family; tasks marked "Only me" are visible only to you.',
  'Service providers who process data for us under contract, only to run Wedflow:',
 ], bullets: [
  'Supabase (database, sign-in and account emails). Your data is stored on servers in Tokyo, Japan.',
  'Netlify (website hosting and the server step that sends planning briefs to OpenAI).',
  'OpenAI (only the planning brief, when AI interpretation is on). OpenAI does not use it to train models and may keep it for up to 30 days to detect abuse. Turn AI interpretation off to avoid sending it.',
 ] },
 { id: 'share-2', title: 'Other disclosures and transfers', paragraphs: [
  'We disclose personal data to authorities only when Indian law requires it. Because our providers run servers outside India, your data is processed abroad, as the DPDP Act permits. If the Government of India restricts transfers to a country, we will follow that restriction.',
 ] },
 { id: 'keep', title: 'How long we keep it', paragraphs: [
  'We keep your account and plans while your account exists. When you delete your account, we delete your profile, sign-in, personal tasks, feedback and invitations sent to your email straight away. Weddings that nobody else uses are deleted in full.',
  'In a wedding other people still use, the shared plan stays for them: shared tasks you owned move to another family member, and records of who created or changed something no longer point to you. Server logs kept by our providers are deleted on their normal schedules.',
 ] },
 { id: 'rights', title: 'Your rights', paragraphs: ['Under the DPDP Act you can:'], bullets: [
  'Get a copy of your data: Settings › Privacy and your data › Download my data.',
  'Correct it: edit your wedding, ceremonies and tasks in the app, or write to us.',
  'Erase it: delete a task, a wedding you run, or your whole account in the app.',
  'Withdraw consent: delete your account, or turn off AI brief interpretation before generating a plan. Withdrawing does not affect what was done before.',
  'Nominate someone to exercise these rights if you die or cannot act: write to us with their name and contact.',
  `Raise a grievance with our Grievance Officer (${o.grievanceEmail}). We acknowledge within 24 hours and aim to resolve within 15 days, and always within 90 days. If you are not satisfied, you can complain to the Data Protection Board of India.`,
 ] },
 { id: 'children', title: 'Age limit', paragraphs: [
  `Wedflow is for people aged ${MINIMUM_AGE} and over. We do not knowingly collect data from children. If you believe a child has created an account, write to us and we will delete it.`,
 ] },
 { id: 'security', title: 'Security', paragraphs: [
  'Data is encrypted in transit. Database rules check on our servers who may read or change every record, so family-only and personal items cannot be read by others. Invitation codes are stored only as hashes. If a personal data breach affects you, we will tell you and the Data Protection Board of India as the law requires.',
 ] },
 { id: 'changes', title: 'Changes to this policy', paragraphs: [
  'If we change how we use your data, we will update this page and its date, and ask for your agreement again in the app when the law requires it.',
 ] },
];

export const terms: LegalSection[] = [
 { id: 'agreement', title: 'Agreement', paragraphs: [
  `These Terms are an agreement between you and ${o.legalName}, based in ${o.location}. By creating an account or using Wedflow you agree to them and to our Privacy Policy. If you do not agree, do not use Wedflow.`,
 ] },
 { id: 'eligibility', title: 'Who can use Wedflow', paragraphs: [
  `You must be ${MINIMUM_AGE} or older and able to enter a binding contract under Indian law. You are responsible for your account and for keeping your password private. Tell us at once if you think someone else has used it.`,
 ] },
 { id: 'service', title: 'What Wedflow does', paragraphs: [
  'Wedflow helps families organise a wedding: tasks, ceremonies, deadlines and who is doing what. Suggested plans and dates, including any produced with AI, are suggestions only. Check every date, booking and arrangement yourself. Wedflow does not book vendors, take payments or give legal, financial or religious advice.',
  'Wedflow is free during the pilot. We may change, pause or stop features. If we plan to close the service, we will give reasonable notice so you can download your data.',
 ] },
 { id: 'content', title: 'Your content', paragraphs: [
  'You own what you put into Wedflow. You give us permission to store, process and show it only as needed to run Wedflow for you and the family members you share it with. You are responsible for what you add and share, and you confirm you have the right to share other people\'s details, such as the email addresses of people you invite.',
 ] },
 { id: 'rules', title: 'Acceptable use', paragraphs: ['Do not use Wedflow to:'], bullets: [
  'Host, share or send anything unlawful, defamatory, obscene, harassing, hateful, misleading, or that infringes someone else\'s rights, or anything else prohibited by Rule 3(1)(b) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.',
  'Impersonate anyone, or invite people who have not agreed to hear from you.',
  'Break, probe, overload or get around the security or limits of the service, or access data that is not yours.',
  'Copy, resell or build a competing service from Wedflow.',
 ] },
 { id: 'ending', title: 'Ending your use', paragraphs: [
  'You can delete your account at any time from Settings. We may suspend or close an account that breaks these Terms or the law, and will tell you why unless the law or safety prevents it. We remove unlawful content when we learn of it or are lawfully ordered to.',
 ] },
 { id: 'liability', title: 'No guarantees and limits of liability', paragraphs: [
  'Wedflow is provided "as is". We work to keep it reliable and secure but cannot promise it will always be available, error-free, or that data can never be lost, so keep copies of anything critical (you can download your data in Settings).',
  'To the extent the law allows, we are not liable for indirect or consequential losses, such as missed bookings, vendor costs or lost opportunities, and our total liability to you is limited to ₹1,000. Nothing here limits rights you have under the Consumer Protection Act, 2019 or other law that cannot be excluded.',
 ] },
 { id: 'grievance', title: 'Complaints and Grievance Officer', paragraphs: [
  `For complaints about content, these Terms or your data, contact ${contact}. Legal notices can be sent to the same email. We acknowledge complaints within 24 hours and resolve them within 15 days.`,
 ] },
 { id: 'law', title: 'Law and disputes', paragraphs: [
  `These Terms are governed by the laws of India. Courts at ${o.courtsCity} have jurisdiction, subject to any right you have to approach a consumer forum near you.`,
 ] },
 { id: 'changes', title: 'Changes', paragraphs: [
  'We may update these Terms. We will update the date on this page and, for important changes, tell you in the app. Continuing to use Wedflow after that means you accept the new Terms.',
 ] },
];

// Public page Google Play links to as the app's account deletion URL. It must work without the
// app and without signing in, name the app and operator, and say what is deleted and kept.
export const deletionIntro = `How to delete your Wedflow account and data. Wedflow is run by ${o.legalName}.`;
export const accountDeletion: LegalSection[] = [
 { id: 'in-app', title: 'Delete your account in the app', paragraphs: ['This is the quickest way, and it takes effect straight away.'], bullets: [
  'Open Wedflow on your phone or at wedflowai.netlify.app and sign in.',
  'Tap the gear icon at the top to open Settings.',
  'Optional: tap "Download my data" first to keep a copy of your plans.',
  'Tap "Delete my account" and confirm.',
 ] },
 { id: 'by-email', title: 'Or ask us by email', paragraphs: [
  `If you cannot sign in, write to ${o.contactEmail} from the email address on your account, with the subject "Delete my Wedflow account". We confirm within 72 hours and delete the account within 15 days.`,
 ] },
 { id: 'what', title: 'What is deleted', paragraphs: [], bullets: [
  'Your sign-in (email and password), your name and profile, your consent record.',
  'Your personal tasks, the feedback you sent, and invitations sent to your email address.',
  'Any wedding that nobody else uses, in full: ceremonies, tasks, notes and invitations.',
 ] },
 { id: 'kept', title: 'What is kept, and for how long', paragraphs: [], bullets: [
  'In a wedding other family members still use, the shared plan stays for them. Shared tasks you owned move to another member, and records of who made a change no longer point to you.',
  'AI fair-use records are deleted within 2 days. Server logs kept by our hosting providers are deleted on their normal schedules, usually within 30 days.',
  'You can also delete single tasks or a whole wedding you run without deleting your account, from the app.',
 ] },
];
