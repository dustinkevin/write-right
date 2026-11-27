import type { TopicItem } from '../types.ts';

export const WRITING_TOPICS: TopicItem[] = [
  {
    id: 'favorite-hobby',
    title: 'My Favorite Hobby',
    titleKo: '내가 가장 좋아하는 취미',
    prompt: 'Write 5–6 sentences about your favorite hobby. Try using and, but, because, or so.',
    level1Frames: [
      'My favorite hobby is ________.',
      'I usually ________ with ________ after school.',
      'I like ________ because ________.',
      'Sometimes it is ________, but I still enjoy it.',
      'I want to ________ in the future.',
    ],
    level1Questions: [
      'What is your favorite hobby?',
      'When and where do you do it?',
      'Why do you like this hobby?',
      'What do you want to do next?',
    ],
    level2Keywords: [
      'hobby',
      'usually',
      'after school',
      'weekend',
      'because',
      'so',
      'but',
      'enjoy',
      'relaxing',
      'want to',
    ],
    level2Questions: [
      'Start by naming your favorite hobby.',
      'Explain when, where, and who you do it with.',
      'Give one clear reason using because or so.',
    ],
    level3Guide:
      'Write 5–6 connected sentences independently. Share what your hobby is, when you do it, why you like it, and your future goal.',
    sampleParagraph:
      'My favorite hobby is drawing. I usually draw pictures after school. I like drawing because it helps me relax. Sometimes, I draw animals and flowers with my sister. I want to improve my drawing skills and become a better artist.',
  },
  {
    id: 'happy-weekend',
    title: 'A Happy Weekend',
    titleKo: '행복했던 주말',
    prompt: 'Write 5–6 sentences about a fun weekend memory. Try using and, but, because, or so.',
    level1Frames: [
      'Last weekend, I went to ________.',
      'I went there with ________.',
      'We ________ and ________ together.',
      'I felt very ________ because ________.',
      'I hope to go there again soon.',
    ],
    level1Questions: [
      'Where did you go last weekend?',
      'Who was with you?',
      'What did you do together?',
      'How did you feel and why?',
    ],
    level2Keywords: [
      'last weekend',
      'went to',
      'together',
      'and',
      'but',
      'because',
      'so',
      'delicious',
      'excited',
      'again',
    ],
    level2Questions: [
      'Use past tense verbs (went, ate, played, saw).',
      'Include who you spent time with and what happened.',
      'End with how you felt about the day.',
    ],
    level3Guide:
      'Write a 5–6 sentence story about your weekend in the past tense. Connect your ideas naturally with and, but, because, and so.',
    sampleParagraph:
      'Last weekend, I went to a quiet park near my town. I rode my bike with my best friend and talked a lot. The weather was windy, but we still had a great time. After riding, we drank cold juice because we were tired. I felt very happy, so I want to visit the park again.',
  },
  {
    id: 'favorite-food',
    title: 'My Favorite Food',
    titleKo: '내가 가장 좋아하는 음식',
    prompt: 'Write 5–6 sentences about your favorite food. Try using and, but, because, or so.',
    level1Frames: [
      'My favorite food is ________.',
      'I usually eat it at ________ with ________.',
      'It tastes ________ and ________.',
      'I love it because ________.',
      'I want to learn how to cook it someday.',
    ],
    level1Questions: [
      'What food do you like most?',
      'How does it taste or look?',
      'Who do you eat it with?',
      'Why is it special to you?',
    ],
    level2Keywords: [
      'favorite food',
      'tastes',
      'sweet',
      'spicy',
      'warm',
      'because',
      'and',
      'so',
      'together',
      'happy',
    ],
    level2Questions: [
      'Describe the taste and smell of the food.',
      'Mention when or with whom you eat it.',
      'Explain why you like it using because.',
    ],
    level3Guide:
      'Write 5–6 sentences describing your favorite food, its taste, when you eat it, and why it makes you happy.',
    sampleParagraph:
      'My favorite food is spicy rice cakes. I usually eat them with my friends after school. They are very spicy, but they taste sweet and chewy too. I like this food because it makes me feel warm and cheerful. Sometimes we eat fish cake soup together, so our snack time is always fun.',
  },
  {
    id: 'best-friend',
    title: 'My Best Friend',
    titleKo: '나의 가장 친한 친구',
    prompt: 'Write 5–6 sentences about a good friend. (Use a nickname or "my friend", not a real full name!)',
    level1Frames: [
      'My best friend is very ________ and ________.',
      'We met ________ and became close.',
      'After class, we often ________ together.',
      'I like spending time together because ________.',
      'I am thankful to have such a good friend.',
    ],
    level1Questions: [
      'What is your friend like? (kind, funny, helpful)',
      'What do you enjoy doing together?',
      'Why do you like your friend?',
      'Remember: Do not write your friend’s real full name or school!',
    ],
    level2Keywords: [
      'kind',
      'funny',
      'helpful',
      'often',
      'together',
      'laugh',
      'because',
      'and',
      'but',
      'thankful',
    ],
    level2Questions: [
      'Describe your friend’s personality.',
      'Share one activity you do together.',
      'Avoid real full names or school names for privacy.',
    ],
    level3Guide:
      'Write 5–6 sentences about your best friend’s personality, what you do together, and why they mean a lot to you. Use a nickname or "my friend" instead of a real name.',
    sampleParagraph:
      'My best friend is very kind and funny. We like listening to music and playing board games together. Sometimes we do not agree on games, but we never fight for long. I enjoy talking with my friend because they always listen carefully. I feel lucky to have a friend who makes me laugh every day.',
  },
];
