import type { TicPoint, TicCase } from '../types/cdss';
export const target = 'C-77821';
export const stamp = (s: number) =>
  Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const symptoms = [
  '눈 깜빡임',
  '코 움직임',
  '어깨 으쓱임',
  '헛기침',
  '머리 움직임',
];
const categories = ['운동', '단순', '복합', '음성', '운동'];
const times = [35, 80, 111, 195, 240];
const scores = [95, 93, 62, 73, 91];
export const demoPatient = {
  id: target,
  videos: 1,
  events: times.map((seconds, i) => ({
    id: 'demo-' + i,
    seconds,
    timeStr: stamp(seconds),
    score: scores[i],
    symptom: symptoms[i],
    labels: ['틱 의심', categories[i] + ' 틱 의심', symptoms[i] + ' (틱 의심)'],
  })),
};

export type Patient = {
  id: string;
  videos: number;
  events: Array<Omit<typeof demoPatient.events[number], 'score'> & { score?: number }>;
};

export function reviewPatient(record: TicCase): Patient {
  if (record.id === target) return demoPatient;
  const points = record.currentVideo.ticPoints;
  return {
    id: record.id,
    videos: record.multiVideoReview?.videos.length || (points.length || record.currentVideo.youtubeId || record.currentVideo.videoUrl ? 1 : 0),
    events: points.map(({ id, seconds, timeStr, evidence, label }) => {
      const symptom = evidence[0] || (/^tic point/i.test(label) ? '틱 의심' : label);
      return { id, seconds, timeStr, symptom, labels: [symptom, symptom, symptom] };
    }),
  };
}
export const choices = ['Tic', 'Not Tic', 'Uncertain'] as const;
export type Decision = (typeof choices)[number];
export type Review = { decisions: Record<string, Decision>; added: TicPoint[] };
export const key = (id: string) => 'tic-assist:demo:v1:' + id;
export function readReview(p: Patient, fallback?: Review): Review {
  const saved = sessionStorage.getItem(key(p.id));
  if (saved) {
    const review: Review = JSON.parse(saved);
    for (const event of review.added) {
      event.label = event.label.replace(
        /^Doctor-added Event · /,
        '임상의 직접 추가 · ',
      );
    }
    return review;
  }
  return fallback ?? { added: [], decisions: {} };
}
