import { useState } from 'react';

const questions = [
  '카메라를 의식하면 증상이 멈추지는 않았나요?',
  '갑자기 평소와 달리 틱이 더 강하게 나타나지는 않았나요?',
  '조명이 어둡지는 않았나요?',
  '음성 틱의 경우 주변 소음이 함께 녹음되지는 않았나요?',
];

export function RecordingGuide() {
  return (
    <section className="space-y-3 rounded-2xl border border-gray-300 bg-white p-5">
      <h2 className="text-sm font-bold">촬영 전 안내</h2>
      <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-gray-700">
        <li>아이가 카메라를 의식하지 않고 평소처럼 행동할 수 있는 환경을 만들어 주세요.</li>
        <li>얼굴과 몸의 움직임이 잘 보이도록 촬영해 주세요.</li>
        <li>주변이 충분히 밝은지 확인해 주세요.</li>
        <li>음성 증상을 촬영할 때는 주변 소음을 줄여 주세요.</li>
      </ul>
    </section>
  );
}

export function RecordingQuestions({ caseId }: { caseId: string }) {
  const key = 'tic-assist:recording:v1:' + caseId;
  const [answers, setAnswers] = useState<Record<number, string>>(() =>
    JSON.parse(sessionStorage.getItem(key) || '{}')
  );

  return (
    <section className="rounded-2xl border border-gray-300 bg-white p-5 text-sm">
      <h2 className="font-bold">촬영 후 확인 질문 (선택)</h2>
      <p className="mt-1 mb-3 text-xs text-gray-600">답하지 않아도 다음 단계로 넘어갈 수 있습니다.</p>
      <div className="divide-y">
        {questions.map((question, index) => (
          <div key={question} role="group" aria-label={question}
            className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span>{index + 1}. {question}</span>
            <div className="flex gap-1">
              {Object.entries({ Yes: '예', No: '아니오', 'Not sure': '정확하지 않음' }).map(([answer, label]) => (
                <button key={answer} type="button" aria-pressed={answers[index] === answer}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold hover:border-gray-900 aria-pressed:bg-gray-900 aria-pressed:text-white"
                  onClick={() => {
                    const next = { ...answers, [index]: answers[index] === answer ? '' : answer };
                    setAnswers(next);
                    sessionStorage.setItem(key, JSON.stringify(next));
                  }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
