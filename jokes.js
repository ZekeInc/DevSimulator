// Every joke and flavour line, grouped by where it shows.
// To add a joke, add a line of text to the right list. No DOM code.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Jokes = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Dev Tube video titles. {type} becomes the Coding Type's name.
  const VIDEO_TITLES = {
    short: [
      'Learn {type} in 60 seconds (you will not)',
      '{type} tip that senior devs DON\'T want you to know',
      'POV: you finally understand {type} (for one minute)',
      '{type} explained by a guy in a car',
      'Stop doing {type} like this!!! (part 1 of 47)',
    ],
    tutorial: [
      '{type} for absolute beginners (the beginner is me)',
      'The same beginner project in {type}. Again.',
      '{type} crash course, sponsored by a VPN',
      'I tried {type} for 30 days (it was 2 days)',
      'Every {type} concept explained with cats',
    ],
    course: [
      'The complete {type} bootcamp, 2025 edition (it\'s later than 2025)',
      '{type} from zero to hero to zero again',
      '12-hour {type} masterclass, no music, one webcam',
      'College lecture on {type}, filmed from the back row',
      '{type}: the hard parts, by a man who sighs a lot',
    ],
  };

  // After a Dev Tube video.
  const VIDEO_DONE = [
    'You nodded along. Some of it went in.',
    'You paused it 30 times to type along. XP gained.',
    'The comments taught you more than the video.',
    'Like, comment and subscribe. You did all three.',
    'You watched it. Your brain is now slightly warmer.',
  ];

  // When a Coding Type moves up a rarity. {type} and {rarity} are filled in.
  const RARITY_UP = [
    'Your {type} is now {rarity}. Put it on your LinkedIn.',
    '{type} reached {rarity}! Recruiters can sense it.',
    '{rarity} {type} unlocked. Your imposter syndrome is unchanged.',
  ];

  // When a Coding Type is maxed and its "Develop Skills for AI" tasks open.
  const AI_UNLOCKED = '{type} maxed out. You know it well enough to teach the AI. Check the AI skill tasks.';

  // The first time an AI skill is developed for a Coding Type.
  const AI_SKILL_LEARNED = [
    'The AI now knows {type}. It already thinks it knows it better than you.',
    '{type} skill shipped. The AI says "Great question!" and does it in four seconds.',
    'The AI learned {type}. You can now automate {type} tasks.',
  ];

  // When an action doesn't fit in the time left today.
  const OUT_OF_TIME = [
    "That won't fit before 5. End the day.",
    'Not enough time left. Even you can\'t pretend to work that fast.',
    'The day is nearly over. Your motivation already left.',
  ];

  // End of day pop-up, one picked at random.
  const END_OF_DAY = [
    'You closed 37 tabs. 12 were Dev Tube.',
    'You set your status to "Away" with real conviction.',
    'Another day closer to the robots doing this.',
    'You left a TODO comment. Future you will handle it.',
    'Your rubber duck has heard enough for one day.',
  ];

  // End of day when the AI did work.
  const AI_REPORT = [
    'The AI worked all day. It did not take a lunch break, and it judged you for yours.',
    'The AI finished its tasks and left a note: "you\'re welcome".',
    'The AI put in a full day. You put in a full day of watching it.',
  ];

  // End of day when you're below $0.
  const CREDIT_CARD = [
    'You are now paying for coffee with a credit card that charges for coffee.',
    'Your bank sent a "just checking in" email. It was not checking in.',
    'Your credit score has entered the chat. And left.',
  ];

  // The ending: every Coding Type has an AI skill.
  const ENDING = {
    title: 'Fully automated',
    lines: [
      'The AI now does every task you ever learned. You are paid to watch it.',
      'Your manager calls you "incredibly productive". You were asleep during that call.',
      'You open your laptop only to click "approve". Sometimes the AI does that too.',
    ],
    keepPlaying: 'Keep collecting money',
  };

  // The first message of a new game.
  const WELCOME = 'Day 1. You know nothing. Dev Tube knows everything. Start there, or start a task.';

  return {
    VIDEO_TITLES, VIDEO_DONE, RARITY_UP, AI_UNLOCKED, AI_SKILL_LEARNED, OUT_OF_TIME, END_OF_DAY,
    AI_REPORT, CREDIT_CARD, ENDING, WELCOME,
  };
});
