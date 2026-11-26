import type { GoalTag, LibraryTask } from './types'

type StarterTask = Pick<LibraryTask, 'goal_tag' | 'title' | 'size' | 'xp' | 'description'>

const STARTERS: Partial<Record<GoalTag, StarterTask[]>> = {
  student: [
    { goal_tag: 'student', title: 'Check the deadline calendar', size: 'small', xp: 5, description: 'One glance. Then you can stop panicking about the thing you forgot.' },
    { goal_tag: 'student', title: 'Email one professor or tutor', size: 'small', xp: 5, description: 'They are not scary. They are people who read email slowly.' },
    { goal_tag: 'student', title: 'Do 20 minutes of admin', size: 'medium', xp: 10, description: 'Forms, enrolments, the portal nobody explains. Chip at it.' },
    { goal_tag: 'student', title: 'Push one assignment forward', size: 'big', xp: 20, description: 'Not finish it. Move it. Momentum counts as progress.' },
    { goal_tag: 'student', title: 'Plan the week around your classes', size: 'medium', xp: 10, description: 'Know where your hours go before they go.' },
    { goal_tag: 'student', title: 'Attend one lecture with notes open', size: 'medium', xp: 10, description: 'Physically there is half of it. Notes are the other half.' },
    { goal_tag: 'student', title: 'Sort out one group project thing', size: 'small', xp: 5, description: 'Somebody has to be the adult in the group chat. Wear the cape.' },
    { goal_tag: 'student', title: 'Find one scholarship or bursary', size: 'medium', xp: 10, description: 'Free money exists. It hides behind a form.' },
  ],
  study: [
    { goal_tag: 'study', title: 'Deep block: 45 minutes, phone away', size: 'big', xp: 20, description: 'One block. Do not check anything. The internet will wait.' },
    { goal_tag: 'study', title: 'Make 10 flashcards', size: 'small', xp: 5, description: 'Ten cards is ten facts you keep forever.' },
    { goal_tag: 'study', title: 'Test yourself instead of rereading', size: 'medium', xp: 10, description: 'Rereading feels like learning. Testing actually is.' },
    { goal_tag: 'study', title: 'Summarise one chapter in 5 bullets', size: 'small', xp: 5, description: 'If it will not fit in five lines, it is not in your head yet.' },
    { goal_tag: 'study', title: 'Clear the topic you keep dodging', size: 'medium', xp: 10, description: 'It is only hard because you have been avoiding it.' },
    { goal_tag: 'study', title: 'Set up tomorrow’s study block', size: 'small', xp: 5, description: 'Pick the time, open the page, leave the chair ready.' },
    { goal_tag: 'study', title: 'Explain one topic out loud', size: 'small', xp: 5, description: 'The wall is a surprisingly strict examiner.' },
    { goal_tag: 'study', title: 'Review yesterday’s notes', size: 'small', xp: 5, description: 'Five minutes of review saves an hour of relearning.' },
  ],
  food: [
    { goal_tag: 'food', title: 'Cook one real meal', size: 'medium', xp: 10, description: 'Something with a vegetable in it. That is the bar.' },
    { goal_tag: 'food', title: 'Plan three meals for the week', size: 'small', xp: 5, description: 'Deciding once beats deciding while hungry.' },
    { goal_tag: 'food', title: 'Buy groceries from a list', size: 'medium', xp: 10, description: 'A list is a budget with better manners.' },
    { goal_tag: 'food', title: 'Eat one vegetable on purpose', size: 'small', xp: 5, description: 'On purpose. Not as a garnish you ignored.' },
    { goal_tag: 'food', title: 'Prep a snack so takeaway loses', size: 'small', xp: 5, description: 'The 9pm you is a goblin. Leave them a better option.' },
    { goal_tag: 'food', title: 'Try a recipe you have never made', size: 'big', xp: 20, description: 'Worst case it is edible. Best case it is a new favourite.' },
    { goal_tag: 'food', title: 'Drink a glass of water before eating', size: 'small', xp: 5, description: 'Cheapest health upgrade on the menu.' },
    { goal_tag: 'food', title: 'Use up what is about to go off', size: 'medium', xp: 10, description: 'Fridge rescue mission. Zero waste, smug dinner.' },
  ],
  selfcare: [
    { goal_tag: 'selfcare', title: 'Do your skin routine', size: 'small', xp: 5, description: 'Wash, moisturise, done. Glow is a habit, not a purchase.' },
    { goal_tag: 'selfcare', title: 'Wash and care for your hair', size: 'small', xp: 5, description: 'Clean hair, clear head. Weirdly reliable combo.' },
    { goal_tag: 'selfcare', title: 'Log your cycle and how you feel', size: 'small', xp: 5, description: 'Patterns show up in the log long before they show up in your mood.' },
    { goal_tag: 'selfcare', title: 'Take your vitamins or iron with water', size: 'small', xp: 5, description: 'Tired-all-the-time has a few boring causes. Start there.' },
    { goal_tag: 'selfcare', title: 'Wear the outfit that makes you feel good', size: 'small', xp: 5, description: 'Not for anyone. For the mirror and the walk past it.' },
    { goal_tag: 'selfcare', title: 'Full reset night', size: 'medium', xp: 10, description: 'Shower, comfy clothes, early bed. Tomorrow-you says thanks.' },
    { goal_tag: 'selfcare', title: 'Book the appointment you keep postponing', size: 'medium', xp: 10, description: 'The dread lasts days. The booking takes four minutes.' },
    { goal_tag: 'selfcare', title: 'Move your body gently for 10 minutes', size: 'small', xp: 5, description: 'Stretch, dance, walk. Nothing that feels like punishment.' },
  ],
}

export function starterTasks(goals: GoalTag[]): LibraryTask[] {
  return goals.flatMap((goal) =>
    (STARTERS[goal] ?? []).map((task) => ({ id: `starter:${goal}:${task.title}`, ...task })),
  )
}
