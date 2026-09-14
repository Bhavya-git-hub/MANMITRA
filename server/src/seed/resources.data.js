/**
 * The starter psychoeducational library.
 *
 * This content does double duty: it is what students browse in the Resource Hub,
 * and it is the corpus Mitra's RAG retriever grounds answers in (see
 * services/ai/retriever.js — it searches `title`/`summary`/`body`/`tags` via the
 * `$text` index). So `body` is written to be *retrievable*: plain language,
 * concrete steps, and the words a student would actually type when distressed
 * ("can't sleep", "panic", "exam", "no motivation") rather than clinical jargon.
 *
 * Everything here is general self-help psychoeducation — coping skills and
 * signposting. Nothing in it diagnoses, and nothing replaces a clinician.
 */

export const SEED_RESOURCES = [
  // ── Anxiety ────────────────────────────────────────────────────────────────
  {
    title: 'Box breathing: a 4-minute reset for a racing mind',
    type: 'exercise',
    topic: 'anxiety',
    language: 'en',
    durationMin: 4,
    summary: 'A slow, even breathing pattern that calms the body when anxiety spikes.',
    tags: ['breathing', 'panic', 'grounding', 'calm down', 'anxious'],
    body: `When you are anxious your breathing gets fast and shallow, which keeps your body in alarm mode. Box breathing interrupts that loop by making the out-breath as long as the in-breath.

Sit with both feet on the floor. Breathe in through your nose for a count of four. Hold for four. Breathe out through your mouth for four. Hold empty for four. That is one box. Do six to eight of them, which takes about four minutes.

Two things to expect. It will feel like nothing is happening for the first minute — that is normal, the body takes time to come down. And your mind will wander; when it does, just count the next breath. You are not doing it wrong.

Use it before an exam or presentation, when you wake up with a tight chest, or any time your thoughts are running faster than you can follow.`,
  },
  {
    title: '5-4-3-2-1 grounding when you feel panicky or unreal',
    type: 'exercise',
    topic: 'anxiety',
    language: 'en',
    durationMin: 3,
    summary: 'Use your five senses to pull attention out of a spiral and back into the room.',
    tags: ['panic attack', 'grounding', 'dissociation', 'overwhelmed', 'five senses'],
    body: `Panic pulls your attention inward, onto your heartbeat and your worst thought. Grounding works by giving your attention somewhere else concrete to go.

Name five things you can see. Four things you can physically feel — the chair, your sleeve, the floor under your feet. Three things you can hear. Two things you can smell. One thing you can taste.

Say them silently or out loud, slowly. If you lose track, start again; restarting is part of it, not a failure.

A panic attack peaks and falls, usually within ten to twenty minutes. It feels dangerous and is deeply unpleasant, but it is not harmful in itself. You do not have to stop it — you only have to get through it. If panic attacks are happening often, or you are avoiding places because of them, that is worth talking to a counsellor about.`,
  },
  {
    title: 'Worry time: giving anxious thoughts a container',
    type: 'article',
    topic: 'anxiety',
    language: 'en',
    durationMin: 5,
    summary: 'Instead of fighting worry all day, schedule it — a simple CBT technique that works.',
    tags: ['worry', 'overthinking', 'cbt', 'rumination', 'cant stop thinking'],
    body: `Telling yourself to stop worrying does not work; the thought comes back louder. A technique from cognitive behavioural therapy takes a different angle: you do not stop the worry, you postpone it.

Pick a fixed fifteen-minute window each day — say 6:00 to 6:15 pm, not right before bed. During the day, when a worry arrives, write it down in one line and tell yourself you will deal with it at six. You are not dismissing it; you have an appointment with it.

At six, read the list. For each worry ask: is this something I can act on? If yes, write the single next step. If no, sit with it for its share of the fifteen minutes and then stop.

Most people find two things happen. Many worries look much smaller in writing than they felt in their head, and a good number have simply stopped mattering by six o'clock.`,
  },

  // ── Depression / low mood ─────────────────────────────────────────────────
  {
    title: 'When you have no motivation: act first, feel later',
    type: 'article',
    topic: 'depression',
    language: 'en',
    durationMin: 6,
    summary: 'Behavioural activation — why waiting to feel like it keeps you stuck, and what to do instead.',
    tags: ['motivation', 'low mood', 'depressed', 'cant get out of bed', 'behavioural activation'],
    body: `Low mood tells a convincing lie: that you should wait until you feel like doing something before you do it. But motivation usually follows action rather than preceding it. Waiting for it is how weeks disappear.

Behavioural activation flips the order. You schedule a small activity and do it at the scheduled time regardless of how you feel, and the feeling catches up afterwards — sometimes only slightly, which still counts.

Make it genuinely small. Not "start the assignment" but "open the document and write the title". Not "go to the gym" but "put on shoes and walk to the end of the street". A task you can do on your worst day is the right size.

Pick two a day. Do them at a set time. Note afterwards, in a word, how it felt. Over a week you are looking for a pattern, not a transformation.

If you have felt low, flat or hopeless nearly every day for more than two weeks, please take the PHQ-9 self-check and consider booking a counsellor. This is treatable, and it responds much better to help than to willpower.`,
  },
  {
    title: 'Talking to your inner critic',
    type: 'exercise',
    topic: 'depression',
    language: 'en',
    durationMin: 7,
    summary: 'A structured way to answer the harsh voice that says you are a failure.',
    tags: ['self esteem', 'self criticism', 'failure', 'worthless', 'not good enough'],
    body: `"I'm useless." "Everyone else has it figured out." "I've let everyone down." These thoughts feel like observations, but they are claims — and claims can be examined.

Take one thought and write it down exactly as it arrives. Then answer four questions. What is the evidence for it? What is the evidence against it, including small things you are discounting? What would you say to a friend who said this about themselves? And what is a more accurate, less brutal version of the sentence?

The goal is not fake positivity. "I'm doing fine!" will not convince you. Aim for something true and kinder: "I failed this test and I'm scared about the semester. That's real. It doesn't make me useless."

Doing this on paper matters. In your head the critic gets to move the goalposts; on paper it has to hold still.`,
  },

  // ── Sleep ─────────────────────────────────────────────────────────────────
  {
    title: 'Fixing a student sleep cycle that has drifted',
    type: 'article',
    topic: 'sleep',
    language: 'en',
    durationMin: 6,
    summary: 'What actually resets a 4am body clock — and what to do when you cannot fall asleep.',
    // Both spellings on purpose — students type the apostrophe as often as not.
    tags: ["insomnia", "can't sleep", 'cant sleep', 'sleep schedule', 'tired', 'awake at night'],
    body: `If you can't sleep — falling asleep at 4am and waking at noon — the strongest lever is not bedtime — it is your wake time and morning light. Set one wake time and keep it every day, weekends included, and get bright light (ideally outdoors) within an hour of waking. The body clock anchors to when light arrives, not to when you got into bed.

Then protect the wind-down. No caffeine after early afternoon; it has a half-life of around five hours, so an evening chai is still working at midnight. Dim screens for the last hour, and keep the bed for sleep so your brain stops associating it with scrolling and studying.

If you are lying awake more than about twenty minutes, get up and do something quiet and boring in dim light until you feel sleepy, then return. Staying in bed frustrated teaches your brain that bed is where you lie awake.

Expect a week of feeling worse before it settles. That is the cycle shifting, not the plan failing.`,
  },

  // ── Academic stress ───────────────────────────────────────────────────────
  {
    title: 'Exam stress: a plan for the two weeks before',
    type: 'article',
    topic: 'exam-stress',
    language: 'en',
    durationMin: 7,
    summary: 'Turning panic about exams into a schedule you can actually follow.',
    tags: ['exam', 'exams', 'study', 'procrastination', 'pressure', 'results'],
    body: `Exam panic is usually less about the material than about the size of the unknown. Shrinking the unknown is most of the work.

Start by listing every topic on the syllabus and marking each one confident, shaky, or blank. That list alone often halves the dread, because "everything" becomes about nine things.

Schedule in blocks, not hours of vague studying: fifty minutes on one shaky topic, ten minutes off, repeat. Put the blank topics early in the fortnight when your energy is best. Practise by testing yourself — past papers, closed book — rather than re-reading notes, which feels productive and isn't.

Protect sleep and one daily thing that isn't studying. An all-nighter costs you more in recall than the hours gain you.

And keep the stakes honest. An exam measures a slice of what you knew on one morning. It is not a verdict on your intelligence, your family's sacrifice, or your future — even when everyone around you is talking as though it is.`,
  },
  {
    title: 'Procrastination is not laziness',
    type: 'article',
    topic: 'exam-stress',
    language: 'en',
    durationMin: 5,
    summary: 'Why you avoid the task you care most about, and the two-minute way in.',
    tags: ['procrastination', 'avoidance', 'deadline', 'assignment', 'stuck'],
    body: `People rarely procrastinate on tasks they feel neutral about. They procrastinate on the ones that carry a threat — of doing it badly, of finding out they cannot, of being judged. Avoiding the task relieves that feeling instantly, which is exactly why the habit sticks.

So the useful question is not "why am I so lazy" but "what does starting this make me feel?" Usually the honest answer is fear or shame, and naming it takes some of its charge away.

Then make starting trivially easy. Commit to two minutes: open the file, write one bad sentence, solve one problem. You are allowed to stop after two minutes. Most of the time you won't, because starting was the expensive part.

If a deadline has already slipped, tell someone early — a professor, a tutor, an advisor. Late-but-communicated is almost always recoverable. The spiral comes from hiding.`,
  },

  // ── Relationships / loneliness ────────────────────────────────────────────
  {
    title: 'Homesick and lonely in a new city',
    type: 'article',
    topic: 'relationships',
    language: 'en',
    durationMin: 5,
    summary: 'Loneliness at university is common, temporary, and responds to structure.',
    tags: ['lonely', 'homesick', 'friends', 'hostel', 'new city', 'isolated'],
    body: `Most students feel lonely in their first months, and almost none of them say so — which is why everyone else looks settled and you appear to be the exception. You are not.

Friendship is built by repetition more than by chemistry. One long conversation rarely makes a friend; showing up to the same thing weekly usually does. So pick something that recurs — a club, a study group, a sport, a volunteering slot — and attend it more than twice, even the weeks you don't feel like it.

Keep a steady line home, but be careful that video-calling family every evening is not quietly replacing building a life where you are.

If loneliness has tipped into dreading people, avoiding the mess, or eating alone in your room for weeks, that is worth talking to a counsellor about. It is a very common reason students come in, and it is not a trivial one.`,
  },
  {
    title: 'How to ask a friend if they are okay',
    type: 'article',
    topic: 'peer-support',
    language: 'en',
    durationMin: 5,
    summary: 'What to say when you are worried about someone — including asking directly about suicide.',
    tags: ['help a friend', 'worried about someone', 'suicide', 'listening', 'support'],
    body: `If someone has gone quiet, stopped attending, or seems different, say what you noticed rather than asking a general "you okay?" — "You haven't been in class this week and you seem low. What's going on?" is much harder to deflect.

Then mostly listen. Resist fixing, comparing ("I felt that way in first year"), or rushing to advice. "That sounds really heavy" does more than a solution.

If you are worried they may be suicidal, ask directly: "Are you thinking about ending your life?" Research is consistent on this — asking does not plant the idea. It usually brings relief, because they no longer have to carry it alone.

If the answer is yes, stay with them, help them contact a helpline or counsellor now, and do not promise secrecy you cannot keep. Tell them plainly that you care too much to keep this one quiet.

Afterwards, check on yourself too. Supporting someone in crisis is heavy, and you are allowed to need support for it.`,
  },

  // ── Self-care / general wellbeing ─────────────────────────────────────────
  {
    title: 'Progressive muscle relaxation before bed',
    type: 'exercise',
    topic: 'self-care',
    language: 'en',
    durationMin: 10,
    summary: 'Tense and release each muscle group to let a wound-up body switch off.',
    tags: ['relaxation', 'tension', 'sleep', 'stress', 'body'],
    body: `Stress lives in the body — a clenched jaw, tight shoulders, a stomach that won't settle. Progressive muscle relaxation works from the body inward, which helps on nights when talking yourself calm has failed.

Lie down. Starting at your feet, tense one muscle group hard for five seconds, then let go completely for ten and notice the difference. Feet, calves, thighs, stomach, hands, arms, shoulders, jaw, face. Work upward without rushing.

The contrast is the point. Most people are carrying tension they have stopped noticing, and releasing a muscle deliberately is how you find it.

It takes about ten minutes. Done nightly for a week or two it also becomes a cue — your body learns that this sequence means the day is over.`,
  },
  {
    title: 'A daily check-in habit that actually sticks',
    type: 'article',
    topic: 'self-care',
    language: 'en',
    durationMin: 4,
    summary: 'Why tracking your mood for a few seconds a day is worth more than it sounds.',
    tags: ['mood', 'journal', 'habit', 'tracking', 'routine'],
    body: `Memory is a poor narrator of your own mood. After a hard week you will remember the week as uniformly hard, which makes everything feel more hopeless and less changeable than it is.

A daily check-in fixes this cheaply. Rate the day one to five, add a tag or two for what was going on, and if you want, one line about it. Ten seconds is enough; the value is in the streak, not the depth.

After a few weeks you get something you cannot get any other way: a pattern. Sunday nights are always low. Your mood drops the day after a late night. You have been better since you started walking in the mornings. Those are actionable in a way that "I've been stressed lately" never is.

It is also the most useful thing to bring to a first counselling session — far more concrete than trying to reconstruct the last month from memory.`,
  },
  {
    title: 'Caffeine, alcohol and cannabis: the honest version',
    type: 'article',
    topic: 'substance-use',
    language: 'en',
    durationMin: 6,
    summary: 'How common student substances interact with anxiety, sleep and low mood.',
    tags: ['alcohol', 'smoking', 'weed', 'caffeine', 'energy drinks', 'coping'],
    body: `This is not a lecture, just the mechanics — because the short-term and long-term effects often point in opposite directions, and that is easy to miss from the inside.

Caffeine produces the same physical state as anxiety: raised heart rate, jitteriness, shallow breathing. If you are anxious and running on four coffees or energy drinks, a meaningful slice of the anxiety may be pharmacological. Cutting back for a fortnight is a cheap experiment.

Alcohol is a sedative that fragments the second half of your sleep, so you wake unrested and with higher baseline anxiety the next day — the "hangxiety" effect. It reliably worsens low mood over weeks even while it relieves it over hours.

Cannabis relaxes acutely for many people, but regular use is associated with lower motivation and, for some, more anxiety and paranoia over time.

The pattern worth watching is not how much, but what for. Using something to get through a feeling — to sleep, to socialise, to stop thinking — is the signal that it is worth talking to someone about, long before it looks like a problem from outside.`,
  },

  // ── Hindi ─────────────────────────────────────────────────────────────────
  {
    title: 'घबराहट होने पर: 4-4-4-4 साँस लेने की तकनीक',
    type: 'exercise',
    topic: 'anxiety',
    language: 'hi',
    durationMin: 4,
    summary: 'जब मन बेचैन हो, तो साँस को धीमा करके शरीर को शांत करने का आसान तरीका।',
    tags: ['घबराहट', 'चिंता', 'साँस', 'तनाव', 'शांत'],
    body: `जब हम घबराते हैं तो साँस तेज़ और उथली हो जाती है, और शरीर को लगता है कि ख़तरा है। साँस को धीमा करना इस चक्र को तोड़ता है।

दोनों पैर ज़मीन पर रखकर बैठ जाइए। नाक से चार तक गिनते हुए साँस लीजिए। चार तक रोकिए। मुँह से चार तक गिनते हुए छोड़िए। चार तक रुकिए। यह एक चक्र हुआ — ऐसे छह से आठ चक्र कीजिए, लगभग चार मिनट।

पहले मिनट में शायद कुछ महसूस न हो; यह सामान्य है, शरीर को शांत होने में समय लगता है। ध्यान भटके तो बस अगली साँस गिनना शुरू कर दीजिए।

परीक्षा से पहले, रात में नींद न आने पर, या जब विचार बहुत तेज़ चल रहे हों — तब यह तकनीक इस्तेमाल कीजिए।`,
  },
  {
    title: 'परीक्षा का तनाव और घर की उम्मीदें',
    type: 'article',
    topic: 'exam-stress',
    language: 'hi',
    durationMin: 6,
    summary: 'पढ़ाई के दबाव और परिवार की अपेक्षाओं के बीच ख़ुद को संभालने के तरीके।',
    tags: ['परीक्षा', 'पढ़ाई', 'दबाव', 'परिवार', 'उम्मीद', 'तनाव'],
    body: `भारत में पढ़ाई का तनाव अक्सर अकेले अंकों का नहीं होता — उसमें परिवार की उम्मीदें, तुलना और "सबने तुम्हारे लिए क्या-क्या किया" का बोझ भी जुड़ा होता है। यह बोझ असली है, और इसे नज़रअंदाज़ करने से यह हल्का नहीं होता।

सबसे पहले पाठ्यक्रम के सारे विषय लिखकर तीन हिस्सों में बाँटिए: जो आते हैं, जो अधूरे हैं, और जो बिल्कुल नहीं आते। "सब कुछ बाकी है" का डर अक्सर आठ-दस विषयों में सिमट जाता है।

पचास मिनट पढ़ाई और दस मिनट विश्राम — इस तरह ब्लॉक में पढ़िए। नोट्स दोबारा पढ़ने से बेहतर है ख़ुद से प्रश्न पूछना या पुराने पेपर हल करना।

नींद और दिन में एक ऐसा काम ज़रूर रखिए जो पढ़ाई न हो। रातभर जागने से याददाश्त घटती है, बढ़ती नहीं।

और एक बात याद रखिए: परीक्षा एक सुबह की जाँच है — यह आपकी क़ीमत या आपके पूरे भविष्य का फ़ैसला नहीं है, भले ही आसपास सब ऐसे ही बात कर रहे हों।`,
  },
  {
    title: 'मन उदास रहता है: कहाँ से शुरू करें',
    type: 'article',
    topic: 'depression',
    language: 'hi',
    durationMin: 5,
    summary: 'लगातार उदासी और मन न लगने पर छोटे, व्यावहारिक कदम — और मदद कब लें।',
    tags: ['उदासी', 'डिप्रेशन', 'मन नहीं लगता', 'थकान', 'अकेलापन'],
    body: `उदास मन एक झूठ बोलता है — कि पहले मन करेगा, तभी कुछ कर पाओगे। असल में अक्सर उल्टा होता है: काम शुरू करने के बाद मन बनता है। इंतज़ार करने में हफ़्ते बीत जाते हैं।

इसलिए काम इतना छोटा चुनिए कि सबसे बुरे दिन भी हो सके। "असाइनमेंट पूरा करना" नहीं, बल्कि "फ़ाइल खोलकर शीर्षक लिखना"। "व्यायाम करना" नहीं, बल्कि "जूते पहनकर गली के अंत तक जाना"।

दिन में ऐसे दो काम तय कीजिए, समय तय कीजिए, और बाद में एक शब्द में लिखिए कि कैसा लगा। एक हफ़्ते बाद आप बदलाव नहीं, दिशा देख पाएँगे।

अगर दो हफ़्ते से ज़्यादा समय से लगभग हर दिन मन भारी, ख़ाली या निराश रहता है, तो कृपया PHQ-9 स्व-जाँच कीजिए और काउंसलर से बात करने पर विचार कीजिए। यह इलाज-योग्य है, और अकेले हिम्मत से लड़ने की तुलना में मदद से कहीं बेहतर ठीक होता है।`,
  },
];
