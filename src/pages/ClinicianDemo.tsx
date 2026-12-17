import { useState, useRef } from 'react';
import {
  Bot,
  User,
  CheckCircle2,
  Clock,
  XCircle,
  HelpCircle,
} from 'lucide-react';
import {
  demoPatient,
  target,
  key,
  readReview,
  choices,
  stamp,
  type Patient,
  type Decision,
  type Review,
} from '../data/clinicianDemo';
import VideoPlayer from '../components/video/VideoPlayer';
import type { TicCase } from '../types/cdss';

const button =
  'rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold hover:border-blue-600 aria-pressed:bg-blue-700 aria-pressed:text-white';
const decisionLabels: Record<Decision, string> = {
  Tic: '틱',
  'Not Tic': '틱 아님',
  Uncertain: '불확실',
};

function Status({ value }: { value?: Decision }) {
  const Icon = !value
    ? Clock
    : value === 'Tic'
      ? CheckCircle2
      : value === 'Not Tic'
        ? XCircle
        : HelpCircle;
  return (
    <span
      className={
        'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs ' +
        (!value
          ? 'bg-yellow-100 text-yellow-900'
          : value === 'Tic'
            ? 'bg-green-100 text-green-900'
            : value === 'Not Tic'
              ? 'bg-gray-200 text-gray-700'
              : 'border border-slate-400 text-slate-700')
      }
    >
      <Icon size={14} />
      {value === 'Tic'
        ? '틱으로 확인'
        : value
          ? decisionLabels[value]
          : '검토 필요'}
    </span>
  );
}
export function Scene({ time }: { time: number }) {
  const near = (s: number) => time >= s && time < s + 4;
  return (
    <div className="absolute inset-0 bg-slate-800 text-center text-xs text-white">
      <svg viewBox="0 0 300 160" className="h-4/5 w-full">
        <path
          d="M70 160 Q75 115 150 115 T230 160"
          fill="#7499bf"
          transform={near(111) ? 'rotate(-8 150 135)' : undefined}
        />
        <g transform={near(240) ? 'rotate(10 150 80)' : undefined}>
          <ellipse cx="150" cy="71" rx="46" ry="55" fill="#f6d2b6" />
          {[130, 170].map((x) => (
            <ellipse
              key={x}
              cx={x}
              cy="65"
              rx="5"
              ry={near(35) || (near(155) && time % 2 === 1) ? 1 : 6}
              fill="#293347"
            />
          ))}
          <path
            d="M150 72 l-4 12 h8"
            transform={near(80) ? 'translate(3 0)' : undefined}
            stroke="#a66"
            fill="none"
          />
          <ellipse
            cx="150"
            cy="101"
            rx="10"
            ry={near(195) ? 5 : 1}
            fill="#965454"
          />
        </g>
        {near(35) && (
          <path
            d="M72 149 L130 65"
            stroke="#eebc98"
            strokeWidth="28"
            strokeLinecap="round"
          >
            <animateTransform
              attributeName="transform"
              type="translate"
              values="-5 0;5 0;-5 0"
              dur=".6s"
              repeatCount="indefinite"
            />
          </path>
        )}
      </svg>
      인터뷰용 동작 예시 · 모의 재생
    </div>
  );
}
export function DemoReview({
  patient = demoPatient,
  video,
  initialRecord,
  reviewActions,
  savedReview,
  renderRecommendation,
}: {
  savedReview?: Review;
  reviewActions?: React.ReactNode;
  initialRecord?: React.ReactNode;
  renderRecommendation?: (level: number, controls: React.ReactNode, details: React.ReactNode) => React.ReactNode;
  patient?: Patient;
  video?: TicCase['currentVideo'];
}) {
  const demo = patient.id === target;
  const duration = video?.duration ?? 300;
  const [high, setHigh] = useState(false);
  const [level, setLevel] = useState(demo ? 0 : 2);
  const [review, setReview] = useState(() => readReview(patient, savedReview));
  const [time, setTime] = useState<{ minutes: string; seconds: string } | null>(null);
  const current = useRef(0);
  const seek = useRef<(seconds: number) => void>(() => {});
  function save(next: Review) {
    sessionStorage.setItem(key(patient.id), JSON.stringify(next));
    setReview(next);
  }
  const events = patient.events
    .filter((e) => !high || (e.score ?? 0) >= 90)
    .map((e) => {
      const original = video?.ticPoints.find((p) => p.seconds === e.seconds);
      return {
        ...e,
        label: e.labels[renderRecommendation ? 0 : level],
        evidence: original?.evidence ?? [],
        detectionBox: original?.detectionBox,
      };
    });
  function assessment(id: string) {
    return (
      <span className="relative inline-flex">
        <select
          aria-label={'임상의 판단 ' + id}
          className="appearance-none rounded-md border py-2 pl-2 pr-8"
          value={review.decisions[id] || ''}
          onChange={(e) =>
            save({
              ...review,
              decisions: {
                ...review.decisions,
                [id]: e.target.value as Decision,
              },
            })
          }
        >
          <option disabled value="">
            판단 선택
          </option>
          {choices.map((c) => (
            <option key={c} value={c}>
              {decisionLabels[c]}
            </option>
          ))}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-2 w-2 -translate-y-[70%] rotate-45 border-b-2 border-r-2 border-current"
        />
      </span>
    );
  }
  const controls = demo && (
    <div className={renderRecommendation ? "flex gap-2 mb-4" : "flex gap-2"}>
      {[0, 1, 2].map((i) => (
        <button
          key={i}
          className={button}
          aria-pressed={level === i}
          onClick={() => setLevel(i)}
        >
          {i + 1}단계
        </button>
      ))}
    </div>
  );
  const timelineButton = (e: (typeof events)[number]) => (
    <button
      className="font-bold text-blue-800 underline"
      onClick={() => seek.current(e.seconds)}
    >
      {e.timeStr} · {e.labels[level]}
    </button>
  );
  const details = events.map((e) => (
    <div
      key={e.id}
      className="rounded-lg border bg-white p-3 space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {timelineButton(e)}
        {e.score != null && <span>AI 신뢰도 {e.score}%</span>}
      </div>
      {e.evidence.length > 0 && <p>{e.evidence.join(' · ')}</p>}
      <Status value={review.decisions[e.id]} />
    </div>
  ));

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-2 text-xs">
      <div className="min-w-0 space-y-5">
        <section className="rounded-2xl border border-gray-300 bg-white p-5 space-y-3">
          <h3 className="text-sm font-bold">환자 영상 및 AI 탐지 포인트</h3>
          {demo && (
            <div className="flex flex-wrap justify-end gap-1">
              {['모든 의심 이벤트 보기', '신뢰도가 높은 이벤트만 보기'].map(
                (s, i) => (
                  <button
                    key={s}
                    className={button}
                    aria-pressed={high === !!i}
                    onClick={() => setHigh(!!i)}
                  >
                    {s}
                  </button>
                ),
              )}
            </div>
          )}
          <p>
            인터뷰용 시뮬레이션 · 실제 모델 성능이 아닙니다.{' '}
            {high ? '90% 이상' : '전체'} 후보 {events.length}개
          </p>
          <VideoPlayer
            duration={duration}
            youtubeId={video?.youtubeId}
            showAI
            ticPoints={[
              ...events.map((e) => ({
                ...e,
                label: e.timeStr + ' ' + (renderRecommendation ? e.symptom : e.label),
              })),
              ...review.added,
            ].sort((a, b) => a.seconds - b.seconds)}
            controlsRef={seek}
            onPosition={(s) => (current.current = s)}
            placeholder={(s) => {
              return demo ? <Scene time={s} /> : <span className="text-white">영상 미리보기 없음</span>;
            }}
          />
        </section>
        {renderRecommendation ? (
          renderRecommendation(level, controls, details)
        ) : (
          <section className="space-y-3 rounded-2xl border-2 border-blue-300 bg-blue-50 p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-blue-800">
              <Bot size={18} />
              AI 추천
            </h3>
            {controls}
            {details}
          </section>
        )}
      </div>
      <div className="min-w-0 space-y-6">
      <section className="space-y-3 rounded-2xl border border-green-300 bg-green-50 p-5">
        <h3 className="flex items-center gap-2 font-bold text-sm text-green-900">
          <User size={18} />
          {reviewActions && 'A. '}임상의 검토
        </h3>
        {initialRecord ? (
          <>
            <details open className="space-y-3">
              <summary className="cursor-pointer font-bold text-green-800">
                임상의 초기 판단 기록 (원본 보존)
              </summary>
              {initialRecord}
            </details>
            <h4 className="border-t border-green-300 pt-3 font-bold text-green-800">AI 제안 검토</h4>
          </>
        ) : demo && (
          <p>사례 1 · 오탐 검토 — 0:35 눈 비비기와 AI 제안을 비교하세요.</p>
        )}
        {[...events, ...review.added].map((e, index) => (
          <div key={e.id} className="space-y-2 rounded-lg border bg-white p-3">
            {index < events.length ? (
              timelineButton(events[index])
            ) : (
              <button
                className="text-left font-bold underline break-words"
                onClick={() => seek.current(e.seconds)}
              >
                {e.label}
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {assessment(e.id)}
              <Status value={review.decisions[e.id]} />
              {review.decisions[e.id] && '검토 완료'}
            </div>
          </div>
        ))}
        {demo && (
          <>
            {!initialRecord && (
              <p>
                사례 2 · 미탐 검토 —{' '}
                <button className="underline" onClick={() => seek.current(153)}>
                  2:33부터 재생
                </button>
                하여 미세한 움직임을 확인하세요.
              </p>
            )}
            <button
              className={button}
              onClick={() => {
                const position = Math.floor(current.current);
                setTime({
                  minutes: String(Math.floor(position / 60)).padStart(2, '0'),
                  seconds: String(position % 60).padStart(2, '0'),
                });
              }}
            >
              + 누락된 이벤트 추가
            </button>
            {time !== null && (
              <form
                className="grid gap-3 rounded-lg bg-white p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  const description = String(data.get('description')).trim();
                  if (!description) return;
                  const position = Number(time.minutes) * 60 + Number(time.seconds);
                  if (position > duration) return;
                  const id = 'doctor-' + review.added.length;
                  save({
                    added: [
                      ...review.added,
                      {
                        id,
                        seconds: position,
                        timeStr: stamp(position),
                        label:
                          '임상의 직접 추가 · ' +
                          stamp(position) +
                          ' · ' +
                          description,
                        evidence: [],
                      },
                    ],
                    decisions: {
                      ...review.decisions,
                      [id]: data.get('decision') as Decision,
                    },
                  });
                  setTime(null);
                }}
              >
                <fieldset>
                  <legend>발생 시점</legend>
                  <div className="flex items-center gap-2 tabular-nums">
                    {(['minutes', 'seconds'] as const).map((unit) => (
                      <label key={unit} className="flex items-center gap-1">
                        {unit === 'seconds' && <span aria-hidden="true">:</span>}
                        <input
                          required
                          aria-label={unit === 'minutes' ? '발생 시점 분' : '발생 시점 초'}
                          inputMode="numeric"
                          maxLength={2}
                          pattern={unit === 'seconds' ? '[0-5]?[0-9]' : '[0-9]{1,2}'}
                          title={unit === 'seconds' ? '00~59초' : '분'}
                          placeholder="00"
                          value={time[unit]}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (/^[0-9]*$/.test(value)) setTime({ ...time, [unit]: value });
                          }}
                          onBlur={() => setTime({ ...time, [unit]: time[unit].padStart(2, '0') })}
                          className="w-12 rounded-md border p-2 text-center"
                        />
                        {unit === 'minutes' ? 'M' : 'S'}
                      </label>
                    ))}
                  </div>
                  {Number(time.minutes) * 60 + Number(time.seconds) > duration && (
                    <p role="alert" className="text-red-700">
                      영상 길이({stamp(duration)}) 이내로 입력하세요.
                    </p>
                  )}
                </fieldset>
                <label>
                  이벤트 설명
                  <input
                    required
                    pattern=".*\S.*"
                    name="description"
                    className="block w-full border p-2"
                  />
                </label>
                <label>
                  임상의 판단
                  <select
                    required
                    name="decision"
                    className="block border p-2"
                    defaultValue=""
                  >
                    <option disabled value="">
                      판단 선택
                    </option>
                    {choices.map((c) => (
                      <option key={c} value={c}>
                        {decisionLabels[c]}
                      </option>
                    ))}
                  </select>
                </label>
                <div>
                  <button className={button}>저장</button>{' '}
                  <button
                    type="button"
                    className={button}
                    onClick={() => setTime(null)}
                  >
                    취소
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </section>
      {reviewActions}
      </div>
    </div>
  );
}
