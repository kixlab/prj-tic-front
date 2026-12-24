import { AlertTriangle } from 'lucide-react';
import { useRef, useState } from 'react';

export const answerLabels: Record<string, string> = { Yes: '예', No: '아니요', 'Not sure': '잘 모르겠습니다' };
export const legacyQuestions = [
  '카메라를 의식하면 증상이 멈추지는 않았나요?',
  '갑자기 평소와 달리 틱이 더 강하게 나타나지는 않았나요?',
  '조명이 어둡지는 않았나요?',
  '음성 틱의 경우 주변 소음이 함께 녹음되지는 않았나요?',
];

const recordingChecks = [
  { question: '아이가 카메라를 의식하지 않고 평소처럼 행동했나요?', condition: '아이가 카메라를 의식해 평소와 다르게 행동했다면' },
  { question: '아이의 틱이 평소와 비슷한 강도로 나타났나요?', condition: '아이의 틱 강도가 평소와 달랐다면' },
  { question: '아이의 움직임과 표정이 잘 보일 정도로 조명이 충분했나요?', condition: '조명이 어두웠다면' },
  { question: '주변 소음과 구분하여 아이의 소리를 명확하게 들을 수 있나요?', condition: '주변 소음 때문에 아이의 소리가 명확하게 들리지 않았다면' },
];
export const questions = recordingChecks.map(item => item.question);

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

export function RecordingQuestions({ answers, onChange, count }: {
  answers: Record<number, string>;
  onChange: (answers: Record<number, string>) => void;
  count: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<number | null>(null);

  function saveAnswer(index: number, answer: string) {
    const next = { ...answers, [index]: answer };
    onChange(next);
  }

  return (
    <section className="rounded-2xl border border-gray-300 bg-white p-5 text-sm">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold"><span className="mr-2 text-xs text-blue-700">필수</span>촬영 후 확인 질문</h2>
        <span role="status" className="text-xs font-bold text-gray-600">{count} / {questions.length} 답변 완료</span>
      </div>
      <div className="divide-y">
        {recordingChecks.map(({ question }, index) => (
          <div key={question} role="group" aria-label={question}
            className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span>{index + 1}. {question}</span>
            <div className="flex gap-1">
              {Object.entries(answerLabels).map(([answer, label]) => (
                <button key={answer} type="button" aria-pressed={answers[index] === answer}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold hover:border-gray-900 aria-pressed:bg-gray-900 aria-pressed:text-white"
                  onClick={() => {
                    const value = answers[index] === answer ? '' : answer;
                    if (value === 'No') {
                      setPending(index);
                      dialog.current?.showModal();
                    } else {
                      saveAnswer(index, value);
                    }
                  }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <dialog ref={dialog} aria-labelledby="recording-warning" aria-describedby="recording-impact"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl backdrop:bg-gray-950/50">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center">
          <AlertTriangle aria-hidden="true" size={38} className="fill-yellow-400 text-yellow-900" />
        </div>
        <h3 id="recording-warning" className="text-base font-bold leading-6 text-gray-900 break-keep">
          {pending !== null && recordingChecks[pending].condition} 영상을 다시 확인해주세요.
        </h3>
        <p id="recording-impact" className="mt-2 text-sm leading-6 text-gray-600 break-keep">
          영상이 흐리거나 잘못 촬영되면 AI 분석에 영향을 줄 수 있습니다.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3 text-sm font-bold">
          <button type="button" className="rounded-lg border border-gray-300 py-3 hover:bg-gray-50"
            onClick={() => dialog.current?.close()}>취소</button>
          <button type="button" className="rounded-lg bg-gray-900 py-3 text-white hover:bg-black"
            onClick={() => {
              if (pending !== null) saveAnswer(pending, 'No');
              dialog.current?.close();
            }}>확인</button>
        </div>
      </dialog>
    </section>
  );
}
