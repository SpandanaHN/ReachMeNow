// Niche-aware configuration for the chatbot qualification knowledge
// base. Each role defines:
//   - default values it should seed onto the form
//   - which fields are visible (some niches don't qualify on budget at all)
//   - labels, hints, placeholders that match how that niche actually
//     thinks about lead fit (e.g. coaches think in sessions, founders
//     triage by reason-for-contact, not by budget)
//
// The backend schema is shared across niches — every operator's row
// has min_budget, max_timeline_weeks, qualification_score_threshold,
// etc. The dynamism here is purely on the UI surface + how the persona
// prompt phrases the criteria when it talks to visitors.

const COMMON_FIELDS = {
  ideal_lead_description: {
    visible: true,
    label: 'Ideal lead description',
    hint: "Free-form prose. The bot reads this verbatim before every conversation.",
    placeholder: '',
    rows: 5,
  },
  min_budget: {
    visible: true,
    label: 'Min budget ($)',
    hint: 'Below this, the bot warns the lead they may not be a fit.',
    placeholder: '1000',
    // What the bot actually says in its system prompt. Each niche
    // overrides this with role-flavored phrasing (matches the
    // backend NICHE_PROMPT_PHRASING in chatbot/personality.py).
    promptLabel: 'Minimum budget',
  },
  max_timeline_weeks: {
    visible: true,
    label: 'Max timeline (weeks)',
    hint: 'Anything longer is flagged as a poor fit.',
    placeholder: '12',
    // How the bot phrases this in the persona prompt. Default is the
    // contractor framing — see Coach for the inverted one.
    promptPhrasing: 'Maximum timeline: {value} weeks',
  },
  qualification_score_threshold: {
    visible: true,
    label: 'Min fit score',
    hint: '0–100. Visitors below this score can\'t unlock booking.',
    placeholder: '70',
  },
  welcome_message: {
    visible: true,
    label: 'Welcome message',
    hint: 'First message visitors see when they open the chat. Leave blank for default.',
    placeholder: '',
  },
  qualification_questions: {
    visible: true,
    label: 'Screening questions',
    hint: 'Specific things the bot must learn before it offers a booking slot.',
  },
}

function makeFields(overrides = {}) {
  const merged = {}
  for (const key of Object.keys(COMMON_FIELDS)) {
    merged[key] = { ...COMMON_FIELDS[key], ...(overrides[key] || {}) }
  }
  return merged
}

export const NICHE_PRESETS = {
  Developer: {
    label: 'Developer',
    labelPlural: 'Developers',
    fields: makeFields({
      ideal_lead_description: {
        label: 'Ideal client profile',
        hint: 'Who are you trying to work with? Stack, stage, problem. The bot screens against this.',
        placeholder:
          "Founders and CTOs at early-stage SaaS companies hiring contract or fractional engineering. Bonus if they've shipped LLM features or worked at a YC-backed startup.",
      },
      min_budget: {
        label: 'Min monthly retainer ($)',
        hint: 'Smallest contract value you\'d take. Below this, the bot flags poor fit.',
        placeholder: '5000',
        promptLabel: 'Minimum monthly retainer',
      },
      max_timeline_weeks: {
        label: 'Max engagement length (weeks)',
        hint: 'Anything longer feels like headcount, not contract.',
        placeholder: '12',
        promptPhrasing: 'Maximum engagement length: {value} weeks',
      },
    }),
    seed: {
      ideal_lead_description:
        "Founders and CTOs at early-stage SaaS companies hiring contract or fractional engineering help. Looking for projects where I can ship production code on day one, not greenfield exploration. Bonus if they've built an LLM feature before or worked at a YC-backed startup. Not a fit: enterprise companies with long procurement cycles.",
      min_budget: 5000,
      max_timeline_weeks: 12,
      qualification_score_threshold: 70,
      qualification_questions: [
        'What are you building, and what stage is it at?',
        "What's your current stack?",
        'Is this a one-off project or ongoing engagement?',
        "What's your monthly budget for engineering help?",
      ],
    },
  },

  Designer: {
    label: 'Designer',
    labelPlural: 'Designers',
    fields: makeFields({
      ideal_lead_description: {
        label: 'Ideal project type',
        hint: 'Brand work, marketing sites, product UI? Describe the work you want and the teams you want to work with.',
        placeholder:
          'Founders and product leads at consumer or B2B startups who need brand or product UI work. Best fit: early-stage teams shipping fast, not enterprise marketing departments.',
      },
      min_budget: {
        label: 'Min project budget ($)',
        hint: 'Smallest project you\'d take on.',
        placeholder: '3000',
        promptLabel: 'Minimum project budget',
      },
      max_timeline_weeks: {
        label: 'Max timeline (weeks)',
        hint: 'How long are you willing to commit to a single project?',
        placeholder: '8',
        promptPhrasing: 'Maximum project timeline: {value} weeks',
      },
    }),
    seed: {
      ideal_lead_description:
        'Founders and product leads at consumer or B2B startups who need brand, marketing site, or product UI work. Strong preference for early-stage teams shipping fast — not enterprise marketing departments with long brand reviews.',
      min_budget: 3000,
      max_timeline_weeks: 8,
      qualification_score_threshold: 70,
      qualification_questions: [
        'Is this brand, marketing site, or product UI work?',
        'What stage is your company at?',
        'Do you have an existing design system or starting from scratch?',
        "What's the timeline you're working with?",
      ],
    },
  },

  Coach: {
    label: 'Coach',
    labelPlural: 'Coaches',
    fields: makeFields({
      ideal_lead_description: {
        label: 'Ideal client profile',
        hint: 'Who do you coach best? Career stage, problem area, commitment level.',
        placeholder:
          'Mid-career professionals or founders looking for 1:1 coaching on leadership and decision-making. Best fit: clients who can commit to 8+ sessions, not one-off advice calls.',
      },
      min_budget: {
        label: 'Min package value ($)',
        hint: 'Smallest total package you\'d accept (e.g. $1,200 for 6 sessions at $200).',
        placeholder: '1200',
        promptLabel: 'Minimum package value',
      },
      // Coaches think in sessions. We reuse the max_timeline_weeks column
      // for storage, but the UI and persona prompt phrase it as a
      // minimum-session commitment instead.
      max_timeline_weeks: {
        label: 'Min commitment (sessions)',
        hint: 'Smallest number of sessions you\'d take a client on for. Used to filter "single-call advice" inquiries.',
        placeholder: '8',
        promptPhrasing: 'Minimum commitment: {value} sessions (clients asking for one-off calls are not a fit)',
      },
    }),
    seed: {
      ideal_lead_description:
        'Mid-career professionals, operators, or founders looking for 1:1 coaching on career, leadership, or a specific skill area. Best fit: people who can commit to 8+ sessions, not one-off advice calls. Not a fit: anyone looking for free advice or expecting a single session to solve a deep problem.',
      min_budget: 1200,
      max_timeline_weeks: 8, // stored in weeks column, semantically "min sessions"
      qualification_score_threshold: 65,
      qualification_questions: [
        'What are you working on right now that you want coaching on?',
        'Have you worked with a coach before?',
        'How many sessions are you thinking?',
        'What outcome would make this worth it for you?',
      ],
    },
  },

  Consultant: {
    label: 'Consultant',
    labelPlural: 'Consultants',
    fields: makeFields({
      ideal_lead_description: {
        label: 'Ideal engagement profile',
        hint: 'What companies and what problems are you the right consultant for?',
        placeholder:
          'Senior leaders at mid-market companies who need strategy or transformation work. Multi-week engagements only.',
      },
      min_budget: {
        label: 'Min engagement value ($)',
        hint: 'Total contract value. Anything below this is below your floor.',
        placeholder: '10000',
        promptLabel: 'Minimum engagement value',
      },
      max_timeline_weeks: {
        label: 'Max engagement length (weeks)',
        hint: 'How long are you willing to be in one engagement?',
        placeholder: '16',
        promptPhrasing: 'Maximum engagement length: {value} weeks',
      },
    }),
    seed: {
      ideal_lead_description:
        'Senior leaders, founders, or operators at mid-market companies who need strategy, ops, or transformation work. Engagements are multi-week or multi-month, not pure advisory calls. Best fit: decision-makers with budget authority and a clearly scoped problem.',
      min_budget: 10000,
      max_timeline_weeks: 16,
      qualification_score_threshold: 75,
      qualification_questions: [
        'What problem are you trying to solve?',
        'Are you the decision-maker, or do you need to bring this to someone else?',
        "What's the budget range you're working with?",
        'When would you want to start?',
      ],
    },
  },

  Creator: {
    label: 'Creator',
    labelPlural: 'Creators',
    fields: makeFields({
      ideal_lead_description: {
        label: 'Ideal collab profile',
        hint: 'Who do you collaborate with? Brand stage, content type, working style.',
        placeholder:
          'Brands and agencies with existing content programs and clear briefs. Not a fit: first-time sponsors or "exposure-only" offers.',
      },
      min_budget: {
        label: 'Min deal value ($)',
        hint: 'Per sponsorship or collaboration.',
        placeholder: '1500',
        promptLabel: 'Minimum deal value',
      },
      max_timeline_weeks: {
        label: 'Max turnaround (weeks)',
        hint: 'From brief to delivery. Helps weed out impossible deadlines.',
        placeholder: '6',
        promptPhrasing: 'Maximum turnaround: {value} weeks from brief to delivery',
      },
    }),
    seed: {
      ideal_lead_description:
        'Brands, agencies, or fellow creators looking to collaborate on content, sponsorships, or production. Best fit: brands with an existing content program, a clear brief, and respect for creative direction. Not a fit: first-time sponsors who want full control over the script, or anyone offering "exposure" instead of a budget.',
      min_budget: 1500,
      max_timeline_weeks: 6,
      qualification_score_threshold: 60,
      qualification_questions: [
        'What kind of collaboration is this (sponsorship, content, production)?',
        "What's the deliverable and timeline?",
        'Do you have a brief I can review?',
        "What's the budget?",
      ],
    },
  },

  Freelancer: {
    label: 'Freelancer',
    labelPlural: 'Freelancers',
    fields: makeFields({
      ideal_lead_description: {
        label: 'Ideal project profile',
        hint: 'What scope of work, what kind of client, what working style.',
        placeholder:
          'Scoped project work for founders or product teams. Clear briefs, clear deliverables, respect for async work.',
      },
      min_budget: {
        label: 'Min project budget ($)',
        hint: 'Smallest project you\'d take on.',
        placeholder: '2500',
        promptLabel: 'Minimum project budget',
      },
      max_timeline_weeks: {
        label: 'Max timeline (weeks)',
        hint: 'How long are you willing to commit to one project?',
        placeholder: '10',
        promptPhrasing: 'Maximum project timeline: {value} weeks',
      },
    }),
    seed: {
      ideal_lead_description:
        'Founders, agencies, or product teams that need scoped project work — not headcount. Looking for clear briefs, clear deliverables, and a team that respects async work. Not a fit: open-ended exploration, equity-only offers, or projects where the scope is "we\'ll figure it out as we go".',
      min_budget: 2500,
      max_timeline_weeks: 10,
      qualification_score_threshold: 70,
      qualification_questions: [
        "What's the project scope?",
        'When does this need to be done?',
        'Who else is involved on your end?',
        "What's the budget range?",
      ],
    },
  },

  Founder: {
    label: 'Founder',
    labelPlural: 'Founders',
    fields: makeFields({
      ideal_lead_description: {
        label: 'Inbound triage profile',
        hint: 'Who are you trying to filter? Investor / hire / customer / partner / press? Be specific.',
        placeholder:
          'Inbound contacts about my company. Use this to triage real opportunities from time-wasters. Best fit: people who can clearly state which bucket they fall into.',
      },
      min_budget: { visible: false },          // founders triage by intent, not budget
      max_timeline_weeks: { visible: false },  // urgency isn't the gate either
      qualification_score_threshold: {
        label: 'Min priority score',
        hint: '0–100. Below this, the bot deprioritises them in your inbox.',
        placeholder: '60',
      },
    }),
    seed: {
      ideal_lead_description:
        'Inbound contacts about my company: investors, advisors, prospective hires, partners, customers, or press. Use this to separate real opportunities from time-wasters. Best fit: people who can clearly state which bucket they fall into and what specific next step they want. Not a fit: generic "let\'s grab coffee" or unsolicited pitch decks from service providers.',
      min_budget: 0,
      max_timeline_weeks: 0,
      qualification_score_threshold: 60,
      qualification_questions: [
        'Why are you reaching out?',
        'Are you an investor, prospective hire, customer, partner, or something else?',
        "What's the specific next step you have in mind?",
        'Have we been in touch before?',
      ],
    },
  },

  Other: {
    label: 'this role',
    labelPlural: 'operators',
    fields: makeFields(),
    seed: {
      ideal_lead_description: '',
      min_budget: 1000,
      max_timeline_weeks: 12,
      qualification_score_threshold: 70,
      qualification_questions: [],
    },
  },
}

export function getNichePreset(role) {
  return NICHE_PRESETS[role] || NICHE_PRESETS.Other
}

// Considered "empty" if the operator hasn't customised any of the
// substantive fields. We only auto-seed an empty knowledge base — never
// overwrite something the user has already typed.
export function isQualificationEmpty(settings) {
  if (!settings) return true
  const desc = (settings.ideal_lead_description || '').trim()
  const qs = Array.isArray(settings.qualification_questions)
    ? settings.qualification_questions
    : []
  return desc === '' && qs.length === 0
}
