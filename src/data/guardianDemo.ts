import { AIPrediction, TicPoint } from '../types/cdss';

// 보호자 플로우에서 사용하는 시연용 영상/AI 분석 데모 자산.
// 실제 영상 업로드 없이도 기존 VideoPlayer/타임라인/박스 어노테이션 기능을 그대로 보여주기 위해
// 지정된 YouTube 데모 영상에 틱 후보(TicPoint) 3건을 매핑해 사용한다.
// duration은 초기값이며, VideoPlayer가 YouTube IFrame API의 onReady에서 실제 길이로 자동 보정한다.
export const DEMO_YOUTUBE_ID = 'mXI75hPXles';
export const DEMO_VIDEO_DURATION = 300;

const buildDemoTicPoints = (): TicPoint[] => [
  {
    id: `demo-tp-${Date.now()}-1`,
    timeStr: '0:15',
    seconds: 15,
    label: 'TIC Point 0:15',
    evidence: ['어깨 거상 움직임', '동시적 머리 신전'],
    detectionBox: { label: 'face 95%', x: 30, y: 22, width: 40, height: 44 },
  },
  {
    id: `demo-tp-${Date.now()}-2`,
    timeStr: '2:11',
    seconds: 131,
    label: 'TIC Point 2:11',
    evidence: ['가슴 두드림', '어깨 거상 움직임', '동시적 머리 신전'],
    detectionBox: { label: 'face 91%', x: 28, y: 20, width: 42, height: 46 },
  },
  {
    id: `demo-tp-${Date.now()}-3`,
    timeStr: '3:54',
    seconds: 234,
    label: 'TIC Point 3:54',
    evidence: ['어깨 거상 움직임', '동시적 머리 신전'],
    detectionBox: { label: 'face 94%', x: 32, y: 21, width: 39, height: 45 },
  },
];

export const createDemoVideo = (title: string) => ({
  title,
  duration: DEMO_VIDEO_DURATION,
  videoUrl: `https://youtu.be/${DEMO_YOUTUBE_ID}`,
  youtubeId: DEMO_YOUTUBE_ID,
  ticPoints: buildDemoTicPoints(),
});

export const createDemoAiPrediction = (): AIPrediction => ({
  classification: '복합 틱',
  confidencePercent: 78,
  faceDetectionPercent: 96,
  summaryEvidence: ['어깨 및 경추 연동 움직임'],
  ticPoints: buildDemoTicPoints(),
});
