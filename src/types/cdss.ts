export type PrimaryTicClassification = '틱' | '틱 아님' | '부정확 / 판단 보류';
export type SecondaryTicClassification = '행동 틱' | '음성 틱' | '복합 틱';
export type TicClassification = '행동 틱' | '음성 틱' | '복합 틱' | '해당 없음';
export type ConfidenceLevel = '높음' | '중간' | '낮음';
export type ReviewActionType = 'confirm' | 'edit' | 'reject'; // 확인, 수정, 거부

export interface ScheduleEvent {
  id: string;
  patientId: string;
  patientName: string;
  caseId?: string;
  date: string;       // "YYYY-MM-DD" or "2026-10-21"
  time: string;       // "14:00"
  endTime?: string;   // "15:00"
  visitType: '초진' | '재진' | '정기 검진' | '경과 관찰';
  notes?: string;
}

export interface TicPoint {
  id: string;
  timeStr: string;      // "1:20", "4:00"
  seconds: number;      // 80, 240
  label: string;        // "TIC Point 1:20"
  evidence: string[];   // ["반복적인 움직임", "짧은 지속시간", "얼굴에서 확인"]
  detectionBox?: {
    label: string;      // "face 99%"
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

// 1. 임상의 초기 판단 (AI 공개 전 순수 판단 - 영구 보존)
export interface InitialAssessment {
  primaryClassification: PrimaryTicClassification;
  secondaryClassification?: SecondaryTicClassification[];
  classification?: TicClassification; // 이전 호환성
  confidence: ConfidenceLevel;
  evidence: string;
  notes: string;
  submittedAt: string;
}

// 2. 가상 AI 분석 예측 데이터 (불변 참조 데이터)
export interface AIPrediction {
  classification: TicClassification;
  confidencePercent: number;    // 83%
  faceDetectionPercent: number; // 99%
  ticPoints: TicPoint[];
  summaryEvidence: string[];
}

// 3. 임상의의 검토 작업 (Audit Trail)
export interface ReviewAction {
  action: ReviewActionType;     // 'confirm' | 'edit' | 'reject'
  decidedAt?: string;
  note?: string;
}

// 4. 임상의 최종 판단 (최종 저장 기록)
export interface FinalDecision {
  eventReview?: import('../data/clinicianDemo').Review;
  primaryClassification: PrimaryTicClassification;
  secondaryClassification?: SecondaryTicClassification[];
  classification?: TicClassification; // 이전 호환성
  confidence: ConfidenceLevel;
  evidence: string;
  notes: string;
  savedAt?: string;
}

// 5. 보호자 제출 정보 (증상 입력 + 영상 업로드 + AI 결과 검토)
export interface GuardianSymptomInfo {
  childName: string;
  preSymptomDetails?: string;
  hasPreSymptom: boolean | null;       // 전조 증상 유무
  onsetAge: string;                    // 발병 연령
  durationDescription: string;         // 지속기간
  otherDepartmentOpinion: string;      // 다른 진료과의 소견
  suspectedTicType: string;            // 의심되는 틱의 종류
}

export interface GuardianPointReview {
  pointId: string;
  accurate?: boolean;
  additional?: boolean;
  status?: '확정' | '수정' | '해당없음';
  note: string;
}

export interface GuardianReview {
  confirmedTicPoints: TicPoint[];
  pointReviews?: GuardianPointReview[]; // 틱 후보별 독립 검토 결과(확정/수정/해당없음 + 메모) — 전체 후보 비교용
  overallComment: string;
  agreement?: '동의' | '일부 동의' | '동의하지 않음';
  reviewedAt: string;
}

export interface GuardianSubmission {
  symptomInfo: GuardianSymptomInfo;
  uploadedFileName?: string;           // 장식용 — 실제 업로드는 수행하지 않음
  aiPredictionOriginal: AIPrediction;
  recordingAnswersV2?: Record<number, string>;
  recordingAnswers?: Record<number, string>;
  memoDrafts?: Record<string, string>;
  guardianReview?: GuardianReview;
  submittedAt: string;
}

// 6. Multi-video Review (업로드된 다수 영상 일괄 분석 데모) — 특정 케이스에서만 존재
export interface MultiVideoItem {
  id: string;                          // "mv-01"
  label: string;                       // "영상 01"
  uploadedAt: string;                  // "2026.11.02"
  duration: number;                    // 초 단위
  observationCount: number;            // 빈도/관찰 횟수 — TOP4 선정 기준
  ticTypes: ('운동 틱' | '음성 틱')[]; // 해당 영상에서 발견된 후보 유형(복수 가능)
}

export interface MultiVideoSummary {
  videos: MultiVideoItem[];
  motorTicCandidateCount: number;      // 탐지된 운동 틱 후보 개수
  vocalTicCandidateCount: number;      // 탐지된 음성 틱 후보 개수
}

export interface PriorVideoItem {
  id: string;
  visitDate: string;          // "2026.08.15"
  title: string;
  duration: number;
  videoUrl?: string;
  ticPoints: TicPoint[];
  symptomChanges: string[];   // ["빈도 증가 ↑", "지속 시간 증가 ↑", "New vocal tic"]
  notes?: string;
}

// 환자 방문 케이스 엔티티
export interface TicCase {
  id: string;                   // 예: "C-77821"
  patientId: string;            // 예: "P-1002"
  patientName: string;          // 예: "이*민"
  visitDate: string;            // 예: "2026.10.01"
  priorVisitDate?: string;      // 예: "2026.08.15"
  symptomSummary: string;       // 예: "반복적인 얼굴 경련 증상"
  symptomDetail: string;        // 예: "코 끝을 미세하게 움직임"
  status: 'pending' | 'in_review' | 'completed';
  currentPhase: 1 | 2 | 3;
  updatedAt?: string;           // 최근 업데이트 날짜 (예: "2026.10.21 15:30")

  // 현재 비디오
  currentVideo: {
    title: string;
    duration: number;           // 300초 (5분)
    videoUrl?: string;
    youtubeId?: string;
    ticPoints: TicPoint[];
  };

  // 이전 방문 비디오 목록 및 변화 요약 (단일 priorVideo도 호환)
  priorVideo?: PriorVideoItem;
  priorVideos?: PriorVideoItem[];

  // 이전 영상 비교 메모
  comparisonNotes?: string;

  // 4단계 독립 데이터 레이어
  initialAssessment?: InitialAssessment;
  aiPrediction: AIPrediction;
  reviewAction?: ReviewAction;
  finalDecision?: FinalDecision;

  // 보호자 제출 정보 (존재할 경우에만 임상의 화면에 요약 노출)
  guardianSubmission?: GuardianSubmission;

  // 다수 업로드 영상 일괄 분석 데모 (존재할 경우에만 Phase0에 안내 및 상세 페이지 노출)
  multiVideoReview?: MultiVideoSummary;
}

export interface DashboardMetrics {
  totalReviewProgress: number;  // 80%
  completedCasesCount: number;  // 3
  remainingVideoCount: number;  // 8
  totalVideoCount: number;      // 10
  thisWeekPatients: number;     // 1
}
