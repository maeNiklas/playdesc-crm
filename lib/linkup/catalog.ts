// Katalog över alla LinkupAPI v2-funktioner. Används av utforskaren (/linkup) och av klienten.
// Varje område anropas med POST <path> och kroppen { account_id, action, params } (enrich utan account_id).
// Sökvägar kan skrivas över med miljövariabeln LINKUPAPI_PATHS, t.ex. {"content":"/posts"}.

export type Area = 'profiles' | 'network' | 'messages' | 'content' | 'recruiter' | 'recruiter_seat' | 'enrich';

export type ActionDef = {
  name: string;
  desc: string;
  /** Parametermall som visas i utforskaren. */
  params: Record<string, unknown>;
  /** Skrivande/utåtriktad åtgärd (skickar något, ändrar något på LinkedIn). Kräver bekräftelse i utforskaren. */
  writes?: boolean;
};

export type AreaDef = { area: Area; label: string; path: string; account: boolean; actions: ActionDef[] };

export const AREAS: AreaDef[] = [
  {
    area: 'profiles', label: 'Profiles & companies', path: '/profiles', account: true, actions: [
      { name: 'get_me', desc: 'Your own profile.', params: {} },
      { name: 'get', desc: 'Full public profile.', params: { profile_url: 'https://www.linkedin.com/in/…' } },
      { name: 'get_contact', desc: 'Contact info (email, phone if visible).', params: { profile_url: '' } },
      { name: 'visit', desc: 'Visit a profile (you show up as a viewer).', params: { profile_url: '' }, writes: true },
      { name: 'search_people', desc: 'Search people.', params: { keyword: '', title: '', location: '', current_company: '', company_url: '', first_name: '', last_name: '', industry: '', school_url: '', network: '', offset: 0, limit: 10 } },
      { name: 'search_companies', desc: 'Search companies.', params: { keyword: '', location: '', sector: '', company_size: '', offset: 0, limit: 10 } },
      { name: 'get_company', desc: 'Full company page data.', params: { company_url: 'https://www.linkedin.com/company/…' } },
      { name: 'get_viewers', desc: 'Who viewed your profile.', params: { count: 10, offset: 0 } },
      { name: 'get_analytics', desc: 'Your analytics, past 7 days.', params: {} },
      { name: 'get_posts', desc: 'Posts authored by a profile, newest first.', params: { profile_url: '', count: 10, include_reshares: false } },
      { name: 'get_comments', desc: 'Comments authored by a profile.', params: { profile_url: '', count: 10 } },
      { name: 'get_reactions', desc: 'Reactions on a profile’s posts.', params: { profile_url: '', count: 10 } },
      { name: 'get_candidates', desc: 'Applicants for a job.', params: { job_id: '', total_results: 10 } },
      { name: 'search_companies_nav', desc: 'Sales Navigator company search (needs a Sales Nav seat).', params: { keyword: '', industry: '', location: '', company_headcount: '', hiring_on_linkedin: false, recent_funding: false, leadership_changes: false, sales_nav_url: '', offset: 0, count: 25 } },
      { name: 'get_profile_nav', desc: 'A lead as Sales Navigator shows it.', params: { profile: '' } },
      { name: 'get_company_nav', desc: 'A company as Sales Navigator shows it (revenue, growth, headcount).', params: { company: '', include: ['headcount', 'decision_makers', 'warm_paths', 'news'] } },
      { name: 'list_lists_nav', desc: 'Sales Navigator lists.', params: { type: 'lead', ownership: 'all', offset: 0, count: 25 } },
      { name: 'create_list_nav', desc: 'Create a Sales Navigator list.', params: { name: '', type: 'lead', description: '' }, writes: true },
      { name: 'add_to_list_nav', desc: 'Add leads (≤25) or companies (≤100) to a list.', params: { list_id: '', profiles: [], companies: [] }, writes: true },
      { name: 'remove_from_lists_nav', desc: 'Unsave leads/companies from every list of the seat.', params: { profiles: [], companies: [] }, writes: true },
      { name: 'delete_list_nav', desc: 'Delete a Sales Navigator list.', params: { list_id: '', unsave_entities: false }, writes: true },
      { name: 'list_saved_searches_nav', desc: 'Saved Sales Navigator searches.', params: { type: 'people', offset: 0, count: 25 } },
      { name: 'save_search_nav', desc: 'Save a Sales Navigator search.', params: { name: '', type: 'people', sales_nav_url: '' }, writes: true },
      { name: 'delete_saved_search_nav', desc: 'Delete a saved search.', params: { saved_search_id: '' }, writes: true },
    ],
  },
  {
    area: 'network', label: 'Network', path: '/network', account: true, actions: [
      { name: 'invite', desc: 'Send a connection request (note ≤300 chars).', params: { profile_url: '', message: '' }, writes: true },
      { name: 'accept', desc: 'Accept a pending invitation.', params: { shared_secret: '', entity_urn: '' }, writes: true },
      { name: 'list_connections', desc: 'Your connections (max 1000 per call).', params: { count: 50, offset: 0, use_cache: false } },
      { name: 'check_connection', desc: 'Is this profile a 1st-degree connection? (cached, 0 credits)', params: { profile_url: '' } },
      { name: 'list_invitations', desc: 'Received invitations.', params: { count: 20, offset: 0 } },
      { name: 'list_sent', desc: 'Invitations you sent.', params: { count: 20, offset: 0 } },
      { name: 'withdraw', desc: 'Cancel a sent invitation.', params: { invitation_id: '' }, writes: true },
      { name: 'check_invitation', desc: 'Connection status with a profile.', params: { profile_url: '' } },
      { name: 'list_followers', desc: 'People following you (≤100 per call).', params: { count: 50, offset: 0 } },
      { name: 'list_following', desc: 'People you follow.', params: { count: 50, offset: 0 } },
      { name: 'recommendations', desc: 'People LinkedIn recommends.', params: { count: 20 } },
      { name: 'search_groups', desc: 'Find groups by keyword.', params: { keyword: '', count: 20, offset: 0 } },
      { name: 'get_group', desc: 'Group details.', params: { group_url: '' } },
      { name: 'get_group_members', desc: 'Members of a group you belong to.', params: { group_url: '', count: 100, offset: 0, first_degree_only: false } },
      { name: 'get_group_posts', desc: 'A group’s feed.', params: { group_url: '', count: 20 } },
    ],
  },
  {
    area: 'messages', label: 'Messages (LinkedIn, WhatsApp, email)', path: '/messages', account: true, actions: [
      { name: 'list_inbox', desc: 'Inbox. LinkedIn category: INBOX/INMAIL/JOB/UNREAD/ARCHIVED/SPAM.', params: { count: 20, category: 'INBOX' } },
      { name: 'get_conversation', desc: 'Messages in a thread.', params: { conversation_id: '', profile_url: '', count: 20 } },
      { name: 'send', desc: 'Send a message (LinkedIn: profile_url or conversation_id; WhatsApp: phone_number; email: to/subject/text).', params: { profile_url: '', message_text: '' }, writes: true },
      { name: 'search', desc: 'Search chats/emails (WhatsApp, email).', params: { query: '', count: 20 } },
      { name: 'react_message', desc: 'Add or remove an emoji reaction.', params: { message_id: '', emoji: '👍', remove: false }, writes: true },
      { name: 'edit_message', desc: 'Edit one of your messages.', params: { message_id: '', message_text: '' }, writes: true },
      { name: 'delete_message', desc: 'Unsend one of your messages.', params: { message_id: '' }, writes: true },
      { name: 'mark_as_read', desc: 'Mark read (WhatsApp/email).', params: { conversation_id: '' }, writes: true },
      { name: 'mark_as_unread', desc: 'Mark unread (WhatsApp/email).', params: { conversation_id: '' }, writes: true },
      { name: 'check_numbers', desc: 'Which numbers have WhatsApp (max 50).', params: { phone_numbers: ['+46…'] } },
      { name: 'forward_message', desc: 'Forward a WhatsApp message.', params: { message_id: '', phone_number: '' }, writes: true },
      { name: 'star_message', desc: 'Star a WhatsApp message.', params: { message_id: '', starred: true }, writes: true },
      { name: 'list_contacts', desc: 'WhatsApp contacts.', params: { refresh: false } },
      { name: 'block_contact', desc: 'Block/unblock a WhatsApp contact.', params: { phone_number: '', blocked: true }, writes: true },
      { name: 'list_blocked_contacts', desc: 'Blocked WhatsApp contacts.', params: {} },
      { name: 'archive_conversation', desc: 'Archive a WhatsApp chat.', params: { conversation_id: '' }, writes: true },
      { name: 'pin_conversation', desc: 'Pin a WhatsApp chat.', params: { conversation_id: '' }, writes: true },
      { name: 'mute_conversation', desc: 'Mute a WhatsApp chat.', params: { conversation_id: '' }, writes: true },
      { name: 'delete_conversation', desc: 'Delete a WhatsApp chat.', params: { conversation_id: '' }, writes: true },
      { name: 'sync_history', desc: 'Sync WhatsApp chat history.', params: { conversation_id: '' } },
      { name: 'create_group', desc: 'Create a WhatsApp group.', params: { name: '', phone_numbers: [] }, writes: true },
      { name: 'get_group', desc: 'WhatsApp group details.', params: { conversation_id: '' } },
      { name: 'update_group', desc: 'Update a WhatsApp group.', params: { conversation_id: '' }, writes: true },
      { name: 'update_group_participants', desc: 'Add/remove WhatsApp group participants.', params: { conversation_id: '' }, writes: true },
      { name: 'get_group_invite_link', desc: 'WhatsApp group invite link.', params: { conversation_id: '' } },
      { name: 'leave_group', desc: 'Leave a WhatsApp group.', params: { conversation_id: '' }, writes: true },
      { name: 'archive', desc: 'Archive an email.', params: { message_id: '' }, writes: true },
      { name: 'trash', desc: 'Trash an email.', params: { message_id: '' }, writes: true },
      { name: 'list_labels', desc: 'Email labels.', params: {} },
      { name: 'create_draft', desc: 'Create an email draft.', params: { to: '', subject: '', text: '' }, writes: true },
    ],
  },
  {
    area: 'content', label: 'Posts & content', path: '/content', account: true, actions: [
      { name: 'get_feed', desc: 'Your LinkedIn home feed.', params: { count: 10 } },
      { name: 'search', desc: 'Search posts.', params: { keyword: '', sort_by: '', post_date: '', author_company: '', author_job_title: '', count: 10, offset: 0 } },
      { name: 'get', desc: 'One post.', params: { post_url: '' } },
      { name: 'get_analytics', desc: 'Analytics of a post you wrote.', params: { post_url: '' } },
      { name: 'get_comments', desc: 'Comments on a post.', params: { post_url: '', count: 20 } },
      { name: 'get_reactions', desc: 'Reactions on a post.', params: { post_url: '', count: 20 } },
      { name: 'create', desc: 'Publish a post on your profile.', params: { message: '', link: '' }, writes: true },
      { name: 'create_company', desc: 'Publish a post as a company.', params: { company_url: '', message: '' }, writes: true },
      { name: 'like', desc: 'Like a post.', params: { post_url: '' }, writes: true },
      { name: 'react', desc: 'React (LIKE/PRAISE/APPRECIATION/EMPATHY/INTEREST/ENTERTAINMENT).', params: { post_url: '', reaction_type: 'LIKE' }, writes: true },
      { name: 'comment', desc: 'Comment on a post.', params: { post_url: '', comment_text: '' }, writes: true },
      { name: 'answer_comment', desc: 'Reply to a comment.', params: { tracking_id: '', profile_urn: '', comment_urn: '', comment_text: '' }, writes: true },
      { name: 'repost', desc: 'Repost without comment.', params: { post_url: '' }, writes: true },
      { name: 'time_spent', desc: 'Send a dwell-time signal.', params: { post_url: '', duration: 10 }, writes: true },
    ],
  },
  {
    area: 'recruiter', label: 'Jobs (recruiter)', path: '/recruiter', account: true, actions: [
      { name: 'get_posts', desc: 'Your posted jobs.', params: { job_id: '', count: 10, offset: 0, fetch_details: false } },
      { name: 'get_candidates', desc: 'Applicants for a job.', params: { job_id: '', count: 10, offset: 0 } },
      { name: 'get_cv', desc: 'Download an applicant’s CV (base64).', params: { application_id: '' } },
      { name: 'close_job', desc: 'Close a posting.', params: { job_id: '' }, writes: true },
      { name: 'publish_job', desc: 'Publish a draft posting.', params: { job_id: '' }, writes: true },
    ],
  },
  {
    area: 'recruiter_seat', label: 'Recruiter seat', path: '/recruiter-seat', account: true, actions: [
      { name: 'seat_status', desc: 'Contract, roles, InMail credits left.', params: {} },
      { name: 'search_candidates', desc: 'Candidate search (1 credit / 10 results).', params: { keywords: '', job_title: '', locations: [], count: 10, offset: 0 } },
      { name: 'get_candidate', desc: 'Full candidate profile.', params: { profile_urn: '', include_activity: false } },
      { name: 'check_inmail', desc: 'Can the seat InMail them, at what cost.', params: { profiles: [] } },
      { name: 'list_inbox', desc: 'Recruiter inbox.', params: { folder: 'INBOX', count: 20, offset: 0 } },
      { name: 'get_conversation', desc: 'A thread’s messages.', params: { conversation_id: '', count: 20 } },
      { name: 'inbox_summary', desc: 'Unread count and recent messages.', params: {} },
      { name: 'send_inmail', desc: 'Send an InMail (uses a Recruiter InMail credit).', params: { recipient_urn: '', subject: '', message_text: '' }, writes: true },
      { name: 'list_projects', desc: 'Hiring projects.', params: { state: 'ACTIVE', count: 20, offset: 0 } },
      { name: 'create_project', desc: 'Create a hiring project.', params: { name: '', description: '', private: false }, writes: true },
      { name: 'add_to_project', desc: 'Add a candidate to a project.', params: { project_urn: '', candidate_urn: '' }, writes: true },
      { name: 'list_project_candidates', desc: 'Candidates in a project.', params: { project_urn: '', count: 20, offset: 0 } },
      { name: 'get_project_candidate', desc: 'A candidate in a project.', params: { project_urn: '', candidate_urn: '' } },
      { name: 'move_candidate', desc: 'Move a candidate to a stage.', params: { project_urn: '', candidate_urn: '', state: 'contacted' }, writes: true },
      { name: 'add_note', desc: 'Add a note to a candidate.', params: { candidate_urn: '', text: '' }, writes: true },
      { name: 'get_candidate_notes', desc: 'Notes on a candidate.', params: { profile_urn: '' } },
      { name: 'recommended_candidates', desc: 'Recommended candidates for a project.', params: { project_urn: '', count: 20 } },
      { name: 'typeahead', desc: 'Ids for search filters.', params: { keyword: '', type: 'company', limit: 10 } },
    ],
  },
  {
    area: 'enrich', label: 'Enrichment & email (no account)', path: '/enrich', account: false, actions: [
      { name: 'enrich_person', desc: 'Find the LinkedIn profile of a person.', params: { first_name: '', last_name: '', company_name: '' } },
      { name: 'enrich_company', desc: 'Company info from a domain or LinkedIn URL.', params: { company_domain: '' } },
      { name: 'find_email', desc: 'Professional email finder.', params: { first_name: '', last_name: '', company_domain: '' } },
      { name: 'validate_email', desc: 'SMTP, MX and catch-all check.', params: { email: '' } },
      { name: 'reverse_email', desc: 'Find the person behind a work email.', params: { email: '' } },
      { name: 'search_jobs', desc: 'Job postings (Indeed/LinkedIn/Glassdoor).', params: { keywords: '', location: 'Stockholm, Sweden', limit: 10 } },
      { name: 'extract_employees', desc: 'Employees of a company.', params: { company_url: '', limit: 25 } },
    ],
  },
];

export function findAction(area: string, action: string) {
  const a = AREAS.find((x) => x.area === area);
  return a ? { area: a, action: a.actions.find((x) => x.name === action) ?? null } : null;
}
