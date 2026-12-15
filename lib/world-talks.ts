/**
 * World Talks: real TED talks from speakers around the world, used for listening,
 * shadowing and summary practice. Slugs were checked against ted.com (all return 200);
 * `sec` is the talk length from TED. Embedded with https://embed.ted.com/talks/<slug>.
 */
export type WorldTalk = {
  slug: string; speaker: string; title: string; sec: number; from: string; topic: string;
  /** Suggested course level (5 = Intermediate … 8 = IELTS & PTE). */
  level: 5 | 6 | 7 | 8;
  /** A question to answer in the spoken summary. */
  ask: string;
};

export const WORLD_TALKS: WorldTalk[] = [
  // ── Level 5 · Intermediate: clear speakers, everyday topics ──
  { slug: "matt_cutts_try_something_new_for_30_days", speaker: "Matt Cutts", title: "Try something new for 30 days", sec: 190, from: "🇺🇸 USA", topic: "Habits", level: 5, ask: "What would you try for 30 days, and why?" },
  { slug: "derek_sivers_how_to_start_a_movement", speaker: "Derek Sivers", title: "How to start a movement", sec: 172, from: "🇺🇸 USA", topic: "Leadership", level: 5, ask: "Why is the first follower so important?" },
  { slug: "arianna_huffington_how_to_succeed_get_more_sleep", speaker: "Arianna Huffington", title: "How to succeed? Get more sleep", sec: 233, from: "🇬🇷 Greece", topic: "Health", level: 5, ask: "How much do you sleep, and would you change it?" },
  { slug: "graham_hill_less_stuff_more_happiness", speaker: "Graham Hill", title: "Less stuff, more happiness", sec: 332, from: "🇨🇦 Canada", topic: "Lifestyle", level: 5, ask: "What are his three rules for living with less?" },
  { slug: "william_kamkwamba_how_i_harnessed_the_wind", speaker: "William Kamkwamba", title: "How I harnessed the wind", sec: 342, from: "🇲🇼 Malawi", topic: "Invention", level: 5, ask: "What did William build, and how did it help his family?" },
  { slug: "angela_lee_duckworth_grit_the_power_of_passion_and_perseverance", speaker: "Angela Lee Duckworth", title: "Grit: the power of passion and perseverance", sec: 359, from: "🇺🇸 USA", topic: "Education", level: 5, ask: "What is grit, and do you have it?" },
  { slug: "tom_wujec_build_a_tower_build_a_team", speaker: "Tom Wujec", title: "Build a tower, build a team", sec: 394, from: "🇨🇦 Canada", topic: "Teamwork", level: 5, ask: "Why do children do better than business students in this game?" },
  { slug: "rita_pierson_every_kid_needs_a_champion", speaker: "Rita Pierson", title: "Every kid needs a champion", sec: 454, from: "🇺🇸 USA", topic: "Teaching", level: 5, ask: "Describe a teacher who was a champion for you." },
  { slug: "chris_anderson_ted_s_secret_to_great_public_speaking", speaker: "Chris Anderson", title: "TED's secret to great public speaking", sec: 466, from: "🇬🇧 UK", topic: "Speaking", level: 5, ask: "What is the one idea a speaker must give the audience?" },
  { slug: "bill_gates_the_next_outbreak_we_re_not_ready", speaker: "Bill Gates", title: "The next outbreak? We're not ready", sec: 503, from: "🇺🇸 USA", topic: "Health", level: 5, ask: "What did Bill Gates say the world needed to prepare?" },
  // ── Level 6 · Upper-Intermediate: 10–15 minute talks ──
  { slug: "julian_treasure_how_to_speak_so_that_people_want_to_listen", speaker: "Julian Treasure", title: "How to speak so that people want to listen", sec: 584, from: "🇬🇧 UK", topic: "Speaking", level: 6, ask: "Name two 'deadly sins' of speaking and one tool for a better voice." },
  { slug: "nigel_marsh_how_to_make_work_life_balance_work", speaker: "Nigel Marsh", title: "How to make work-life balance work", sec: 588, from: "🇦🇺 Australia", topic: "Work", level: 6, ask: "Whose job is it to create your work-life balance?" },
  { slug: "diana_laufenberg_how_to_learn_from_mistakes", speaker: "Diana Laufenberg", title: "How to learn? From mistakes", sec: 589, from: "🇺🇸 USA", topic: "Education", level: 6, ask: "Why should students be allowed to fail?" },
  { slug: "john_mcwhorter_4_reasons_to_learn_a_new_language", speaker: "John McWhorter", title: "4 reasons to learn a new language", sec: 591, from: "🇺🇸 USA", topic: "Language", level: 6, ask: "Which of the four reasons matters most to you?" },
  { slug: "carol_dweck_the_power_of_believing_that_you_can_improve", speaker: "Carol Dweck", title: "The power of believing that you can improve", sec: 610, from: "🇺🇸 USA", topic: "Mindset", level: 6, ask: "What is the power of 'not yet'?" },
  { slug: "ron_finley_a_guerrilla_gardener_in_south_central_la", speaker: "Ron Finley", title: "A guerrilla gardener in South Central LA", sec: 629, from: "🇺🇸 USA", topic: "Community", level: 6, ask: "Why did Ron start growing food on the street?" },
  { slug: "celeste_headlee_10_ways_to_have_a_better_conversation", speaker: "Celeste Headlee", title: "10 ways to have a better conversation", sec: 680, from: "🇺🇸 USA", topic: "Conversation", level: 6, ask: "Which three of her ten rules will you use?" },
  { slug: "hyeonseo_lee_my_escape_from_north_korea", speaker: "Hyeonseo Lee", title: "My escape from North Korea", sec: 718, from: "🇰🇷 Korea", topic: "Life story", level: 6, ask: "Retell her journey in five sentences." },
  { slug: "shawn_achor_the_happy_secret_to_better_work", speaker: "Shawn Achor", title: "The happy secret to better work", sec: 723, from: "🇺🇸 USA", topic: "Happiness", level: 6, ask: "Why does happiness come before success?" },
  { slug: "robert_waldinger_what_makes_a_good_life_lessons_from_the_longest_study_on_happiness", speaker: "Robert Waldinger", title: "What makes a good life?", sec: 757, from: "🇺🇸 USA", topic: "Happiness", level: 6, ask: "What did the 75-year study find about a good life?" },
  { slug: "margaret_heffernan_dare_to_disagree", speaker: "Margaret Heffernan", title: "Dare to disagree", sec: 759, from: "🇬🇧 UK", topic: "Work", level: 6, ask: "Why is good disagreement important at work?" },
  { slug: "tim_urban_inside_the_mind_of_a_master_procrastinator", speaker: "Tim Urban", title: "Inside the mind of a master procrastinator", sec: 834, from: "🇺🇸 USA", topic: "Habits", level: 6, ask: "Explain the monkey and the panic monster." },
  { slug: "lera_boroditsky_how_language_shapes_the_way_we_think", speaker: "Lera Boroditsky", title: "How language shapes the way we think", sec: 842, from: "🇧🇾 Belarus", topic: "Language", level: 6, ask: "Give one example of how a language changes thinking." },
  { slug: "kelly_mcgonigal_how_to_make_stress_your_friend", speaker: "Kelly McGonigal", title: "How to make stress your friend", sec: 855, from: "🇺🇸 USA", topic: "Health", level: 6, ask: "How can the way we think about stress change our health?" },
  // ── Level 7 · Advanced: 15–20 minute talks ──
  { slug: "adam_grant_the_surprising_habits_of_original_thinkers", speaker: "Adam Grant", title: "The surprising habits of original thinkers", sec: 915, from: "🇺🇸 USA", topic: "Creativity", level: 7, ask: "Why can procrastination help creativity?" },
  { slug: "tim_harford_how_frustration_can_make_us_more_creative", speaker: "Tim Harford", title: "How frustration can make us more creative", sec: 922, from: "🇬🇧 UK", topic: "Creativity", level: 7, ask: "Summarise one story he tells about a 'mess' that helped." },
  { slug: "luis_von_ahn_massive_scale_online_collaboration", speaker: "Luis von Ahn", title: "Massive-scale online collaboration", sec: 982, from: "🇬🇹 Guatemala", topic: "Technology", level: 7, ask: "How do CAPTCHAs help digitise books?" },
  { slug: "ernesto_sirolli_want_to_help_someone_shut_up_and_listen", speaker: "Ernesto Sirolli", title: "Want to help someone? Shut up and listen!", sec: 1012, from: "🇮🇹 Italy", topic: "Development", level: 7, ask: "What went wrong with the tomatoes in Zambia?" },
  { slug: "guy_winch_why_we_all_need_to_practice_emotional_first_aid", speaker: "Guy Winch", title: "Why we all need to practise emotional first aid", sec: 1034, from: "🇮🇱 Israel", topic: "Health", level: 7, ask: "What is emotional first aid?" },
  { slug: "simon_sinek_how_great_leaders_inspire_action", speaker: "Simon Sinek", title: "How great leaders inspire action", sec: 1067, from: "🇬🇧 UK", topic: "Leadership", level: 7, ask: "Explain the golden circle: why, how, what." },
  { slug: "dan_pink_the_puzzle_of_motivation", speaker: "Dan Pink", title: "The puzzle of motivation", sec: 1102, from: "🇺🇸 USA", topic: "Work", level: 7, ask: "Why don't rewards always work?" },
  { slug: "chimamanda_ngozi_adichie_the_danger_of_a_single_story", speaker: "Chimamanda Ngozi Adichie", title: "The danger of a single story", sec: 1112, from: "🇳🇬 Nigeria", topic: "Culture", level: 7, ask: "What is a 'single story'? Give an example from your country." },
  { slug: "pamela_meyer_how_to_spot_a_liar", speaker: "Pamela Meyer", title: "How to spot a liar", sec: 1113, from: "🇺🇸 USA", topic: "Psychology", level: 7, ask: "Name three signs that someone may be lying." },
  { slug: "susan_cain_the_power_of_introverts", speaker: "Susan Cain", title: "The power of introverts", sec: 1127, from: "🇺🇸 USA", topic: "Psychology", level: 7, ask: "Are you an introvert or an extrovert? Use her ideas." },
  { slug: "ken_robinson_do_schools_kill_creativity", speaker: "Sir Ken Robinson", title: "Do schools kill creativity?", sec: 1151, from: "🇬🇧 UK", topic: "Education", level: 7, ask: "Do you agree that schools kill creativity?" },
  { slug: "elizabeth_gilbert_your_elusive_creative_genius", speaker: "Elizabeth Gilbert", title: "Your elusive creative genius", sec: 1154, from: "🇺🇸 USA", topic: "Creativity", level: 7, ask: "How did the ancient Greeks and Romans think about genius?" },
  { slug: "hans_rosling_the_best_stats_you_ve_ever_seen", speaker: "Hans Rosling", title: "The best stats you've ever seen", sec: 1176, from: "🇸🇪 Sweden", topic: "Data & graphs", level: 7, ask: "Describe one graph he shows – great practice for IELTS Task 1!" },
  // ── Level 8 · IELTS & PTE: long, fast, academic talks ──
  { slug: "daniel_kahneman_the_riddle_of_experience_vs_memory", speaker: "Daniel Kahneman", title: "The riddle of experience vs. memory", sec: 1189, from: "🇮🇱 Israel", topic: "Psychology", level: 8, ask: "Explain the experiencing self and the remembering self." },
  { slug: "brene_brown_the_power_of_vulnerability", speaker: "Brené Brown", title: "The power of vulnerability", sec: 1202, from: "🇺🇸 USA", topic: "Psychology", level: 8, ask: "What do 'wholehearted' people have in common?" },
  { slug: "sal_khan_let_s_use_video_to_reinvent_education", speaker: "Sal Khan", title: "Let's use video to reinvent education", sec: 1210, from: "🇺🇸 USA", topic: "Education", level: 8, ask: "How does 'flipping the classroom' work?" },
  { slug: "benjamin_zander_the_transformative_power_of_classical_music", speaker: "Benjamin Zander", title: "The transformative power of classical music", sec: 1213, from: "🇬🇧 UK", topic: "Music", level: 8, ask: "What does 'one-buttock playing' mean?" },
  { slug: "amy_cuddy_your_body_language_may_shape_who_you_are", speaker: "Amy Cuddy", title: "Your body language may shape who you are", sec: 1245, from: "🇺🇸 USA", topic: "Psychology", level: 8, ask: "What are 'power poses', and when would you use one?" },
  { slug: "dan_gilbert_the_surprising_science_of_happiness", speaker: "Dan Gilbert", title: "The surprising science of happiness", sec: 1251, from: "🇺🇸 USA", topic: "Happiness", level: 8, ask: "What is 'synthetic happiness'?" },
  { slug: "jamie_oliver_teach_every_child_about_food", speaker: "Jamie Oliver", title: "Teach every child about food", sec: 1291, from: "🇬🇧 UK", topic: "Health", level: 8, ask: "What changes does Jamie want in schools and homes?" },
  { slug: "sugata_mitra_build_a_school_in_the_cloud", speaker: "Sugata Mitra", title: "Build a school in the cloud", sec: 1334, from: "🇮🇳 India", topic: "Education", level: 8, ask: "What happened in the 'hole in the wall' experiment?" },
  { slug: "sebastian_wernicke_lies_damned_lies_and_statistics_about_tedtalks", speaker: "Sebastian Wernicke", title: "Lies, damned lies and statistics (about TED talks)", sec: 342, from: "🇩🇪 Germany", topic: "Data & graphs", level: 8, ask: "Describe the numbers he uses to make the 'perfect' talk." },
];

export const fmtLen = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
