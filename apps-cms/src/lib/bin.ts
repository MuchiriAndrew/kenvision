/** What archiving or deleting does, in the design's words (docs/cms-redesign/spec/fields.json). */
export const ARCHIVE: Record<string, { noun: string; text: string }> = {
  applications: {
    noun: 'application',
    text: 'It leaves the list of applications. Nothing is deleted.',
  },
  enquiries: { noun: 'enquiry', text: 'It leaves the list of enquiries. Nothing is deleted.' },
  enrollments: {
    noun: 'enrolment',
    text: 'It leaves the list of enrolments. Payments and certificates are kept.',
  },
  students: {
    noun: 'student',
    text: 'They leave the list and can no longer open the student portal. Their payments and certificates are kept.',
  },
  intakes: {
    noun: 'intake',
    text: 'It comes off the website and stops taking applications. Students already in the class keep their place.',
  },
  courses: {
    noun: 'course',
    text: 'It comes off the website. Intakes already set up for it keep running.',
  },
  'content-pages': {
    noun: 'page',
    text: 'Visitors who open this address will see a “page not found” message.',
  },
}
export const DELETE: Record<string, { noun: string; text: string }> = {
  'legacy-content': {
    noun: 'item',
    text: 'It comes off the website, and links to it stop working.',
  },
  'course-resources': {
    noun: 'resource',
    text: 'Students will no longer see it in the portal.',
  },
  announcements: {
    noun: 'announcement',
    text: 'It leaves the student portal. Emails already sent stay in people’s inboxes.',
  },
  testimonials: { noun: 'testimonial', text: 'It comes off the website.' },
  clients: { noun: 'client', text: 'It comes off the website.' },
  'team-members': {
    noun: 'person',
    text: 'They come off the About page. This does not change staff sign-ins.',
  },
  media: { noun: 'photo', text: 'Pages that use it will no longer show a photo there.' },
}
/** BIN-3: neither. */
export const KEPT: Record<string, string> = {
  payments: 'Payments can’t be deleted, so the accounts always add up.',
  certificates: 'Certificates can’t be deleted. To withdraw one, set its status to Cancelled.',
}
/** Each list's own words. */
export const LISTS: Record<string, { title: string; intro: string; add?: string; empty: string; none: string }> = {
  applications: {
    title: 'Applications',
    intro: 'People who have asked to join a class.',
    add: 'Add an application',
    empty: 'No applications yet',
    none: 'They show here when someone applies on the website.',
  },
  payments: {
    title: 'Payments',
    intro: 'Check each payment against the M-Pesa or bank message before you confirm it.',
    add: 'Record a payment',
    empty: 'No payments yet',
    none: 'They show here when a student sends an M-Pesa code, or when you record one.',
  },
  enquiries: {
    title: 'Enquiries',
    intro: 'Messages from the contact, team training and site survey forms.',
    empty: 'No enquiries yet',
    none: 'They show here when someone sends a form on the website.',
  },
  courses: {
    title: 'Courses',
    intro: 'What Kenvision teaches. Dates and places are set in Intakes.',
    add: 'Add a course',
    empty: 'No courses yet',
    none: 'Add the first one, then set its dates in Intakes.',
  },
  intakes: {
    title: 'Intakes',
    intro: 'Each intake is one class with dates, a fee and a number of places.',
    add: 'Add an intake',
    empty: 'No intakes yet',
    none: 'Add a class with its dates so people can apply.',
  },
  enrollments: {
    title: 'Enrolments',
    intro: 'Who has a place in which class.',
    add: 'Enrol a student',
    empty: 'No enrolments yet',
    none: 'They show here when a place in a class is confirmed.',
  },
  students: {
    title: 'Students',
    intro: 'Everyone with a student account.',
    add: 'Add a student',
    empty: 'No students yet',
    none: 'They show here when their place in a class is confirmed.',
  },
  certificates: {
    title: 'Certificates',
    intro: 'Issue one when a student finishes a course.',
    add: 'Issue a certificate',
    empty: 'No certificates yet',
    none: 'You can issue them for a whole class from its Class list.',
  },
  'course-resources': {
    title: 'Resources',
    intro: 'Notes, videos and links that students can open in their portal.',
    add: 'Add a resource',
    empty: 'No resources yet',
    none: 'Students see nothing here until you add one.',
  },
  announcements: {
    title: 'Announcements',
    intro: 'Updates that students see in their portal.',
    add: 'Write an announcement',
    empty: 'No announcements yet',
    none: 'Students see nothing here until you send one.',
  },
  'content-pages': {
    title: 'Pages',
    intro: 'The main pages of the website and the student portal.',
    add: 'Add a page',
    empty: 'No pages yet',
    none: 'Add the first page of the website.',
  },
  'legacy-content': {
    title: 'Articles',
    intro: 'Blog posts, downloads and pages brought over from the old website.',
    add: 'Write an article',
    empty: 'No articles yet',
    none: 'Write the first one.',
  },
  testimonials: {
    title: 'Testimonials',
    intro: 'Quotes from trainees, shown on the homepage.',
    add: 'Add a testimonial',
    empty: 'No testimonials yet',
    none: 'This part of the website stays hidden until you add one.',
  },
  clients: {
    title: 'Clients',
    intro: 'Logos in the “Our clients” strip on the homepage.',
    add: 'Add a client',
    empty: 'No clients yet',
    none: 'This part of the website stays hidden until you add one.',
  },
  'team-members': {
    title: 'Team',
    intro: 'The people in “Meet the team” on the About page.',
    add: 'Add a person',
    empty: 'Nobody here yet',
    none: 'This part of the website stays hidden until you add someone.',
  },
  media: {
    title: 'Media',
    intro: 'Describe each new one so others can find it.',
    add: 'Upload a photo',
    empty: 'No photos yet',
    none: 'Upload the first one.',
  },
}
