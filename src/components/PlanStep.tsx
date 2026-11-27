import type { PlanNotes, TopicItem } from '../types.ts';

interface PlanStepProps {
  topic: TopicItem;
  planNotes: PlanNotes;
  onChangePlan: (updated: PlanNotes) => void;
}

const PLAN_QUESTIONS: {
  key: keyof PlanNotes;
  title: string;
  ko: string;
  placeholder: string;
}[] = [
  {
    key: 'where',
    title: 'Where?',
    ko: '어디에서?',
    placeholder: 'e.g., at the school park / at home in my room',
  },
  {
    key: 'whoWith',
    title: 'Who with?',
    ko: '누구와?',
    placeholder: 'e.g., with my friends / with my sister / alone',
  },
  {
    key: 'whatDid',
    title: 'What did you do?',
    ko: '무엇을 했나요?',
    placeholder: 'e.g., play soccer / draw animals and flowers',
  },
  {
    key: 'howWas',
    title: 'How was it?',
    ko: '어땠나요? (이유/느낌)',
    placeholder: 'e.g., fun and relaxing / makes me happy',
  },
];

export function PlanStep({ topic, planNotes, onChangePlan }: PlanStepProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <p className="text-xs font-semibold text-blue-700">Step 1 · Plan</p>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
          {topic.title}
        </h1>
        <p className="text-sm text-slate-600 mt-1.5">
          Jot down short keywords or phrases in English or Korean before you write sentences.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {PLAN_QUESTIONS.map((q) => (
          <label
            key={q.key}
            className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-2 focus-within:border-blue-600 transition-colors"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-base font-bold text-slate-900">{q.title}</span>
              <span className="text-xs font-medium text-slate-500">{q.ko}</span>
            </div>
            <textarea
              rows={3}
              maxLength={300}
              value={planNotes[q.key]}
              onChange={(e) =>
                onChangePlan({
                  ...planNotes,
                  [q.key]: e.target.value,
                })
              }
              placeholder={q.placeholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 resize-none"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
