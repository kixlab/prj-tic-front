import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import Header from './components/common/Header';
import Sidebar from './components/layout/Sidebar';
import Footer from './components/common/Footer';
import DashboardView from './pages/DashboardPage';
import CaseListView from './pages/CaseListPage';
import PatientDashboardPage from './pages/PatientDashboardPage';
import Phase1InitialPage from './pages/Phase1InitialPage';
import Phase2ReviewPage from './pages/Phase2ReviewPage';
import Phase3FinalPage from './pages/Phase3FinalPage';
import VideoComparePage from './pages/VideoComparePage';
import { InterviewProvider } from './context/InterviewContext';
import InterviewModeSelectPage from './pages/interview/InterviewModeSelectPage';
import ClinicianFirstPhase1 from './pages/interview/ClinicianFirstPhase1';
import ClinicianFirstPhase2 from './pages/interview/ClinicianFirstPhase2';
import ClinicianFirstPhase3 from './pages/interview/ClinicianFirstPhase3';
import AiFirstStep1Page from './pages/interview/AiFirstStep1Page';
import AiFirstStep2Page from './pages/interview/AiFirstStep2Page';
import GuardianInfoPage from './pages/guardian/GuardianInfoPage';
import GuardianUploadPage from './pages/guardian/GuardianUploadPage';
import GuardianCandidatesPage from './pages/guardian/GuardianCandidatesPage';
import GuardianAgreementPage from './pages/guardian/GuardianAgreementPage';
import GuardianCompletePage from './pages/guardian/GuardianCompletePage';
import Phase0GuardianReviewPage from './pages/Phase0GuardianReviewPage';
import MultiVideoReviewPage from './pages/MultiVideoReviewPage';

// /guardian-interview, /clinician-interview 하위 화면에서만 모서리를 각지게(radius 0) 만드는 스코프 래퍼.
// 다른 화면에는 영향을 주지 않기 위해 CSS 스코프(.sharp-corners-scope, src/index.css)로만 적용한다.
const Sharp: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="sharp-corners-scope">{children}</div>
);

// Placeholder for Settings
const SettingsPage = () => (
  <div className="bg-white rounded-xl border border-gray-300 p-6 ">
    <h2 className="text-xl font-bold text-gray-900">설정</h2>
    <p className="text-sm text-gray-500 mt-1">시스템 환경설정 및 계정 관리</p>
  </div>
);

function ClinicianAccess({ onUnlock }: { onUnlock: () => void }) {
  const [hasError, setHasError] = React.useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (new FormData(event.currentTarget).get('password') === 'ticprj26') {
      onUnlock();
      return;
    }
    setHasError(true);
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-4 md:mt-12 max-w-sm rounded-xl border border-gray-300 bg-white p-6">
      <h1 className="text-xl font-bold text-gray-900">임상의 인터뷰</h1>
      <label htmlFor="clinician-password" className="mt-5 block text-sm font-medium text-gray-700">접근 비밀번호</label>
      <input id="clinician-password" name="password" type="password" required autoComplete="current-password"
        aria-invalid={hasError} aria-describedby={hasError ? 'password-error' : undefined}
        onChange={() => setHasError(false)}
        className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2" />
      {hasError && <p id="password-error" role="alert" className="mt-2 text-sm text-red-600">비밀번호가 일치하지 않습니다.</p>}
      <button type="submit" className="mt-5 w-full rounded-lg bg-gray-900 py-2.5 text-sm font-medium text-white hover:bg-gray-800">확인</button>
    </form>
  );
}

export default function App() {
  const [unlocked, setUnlocked] = React.useState(false);
  const basename = /^\/prototype(?:\/|$)/i.test(window.location.pathname) ? '/prototype' : '/';
  return (
    <BrowserRouter basename={basename}>
      <InterviewProvider>
        <PageLayout>
              <Routes>
                <Route path="/" element={<DashboardView />} />
                <Route path="/cases" element={unlocked ? <CaseListView /> : <ClinicianAccess onUnlock={() => setUnlocked(true)} />} />
                <Route path="/cases/:caseId" element={<PatientDashboardPage />} />
                <Route path="/cases/:caseId/phase0" element={<Phase0GuardianReviewPage />} />
                <Route path="/cases/:caseId/phase1" element={<Phase1InitialPage />} />
                <Route path="/cases/:caseId/phase2" element={<Phase2ReviewPage />} />
                <Route path="/cases/:caseId/phase3" element={<Phase3FinalPage />} />
                <Route path="/cases/:caseId/compare" element={<VideoComparePage />} />
                <Route path="/cases/:caseId/videos" element={<MultiVideoReviewPage />} />
                <Route path="/guardian-interview" element={<Sharp><GuardianInfoPage /></Sharp>} />
                <Route path="/guardian-interview/cases/:caseId/info" element={<Sharp><GuardianInfoPage /></Sharp>} />
                <Route path="/guardian-interview/cases/:caseId/upload" element={<Sharp><GuardianUploadPage /></Sharp>} />
                <Route path="/guardian-interview/cases/:caseId/candidates" element={<Sharp><GuardianCandidatesPage /></Sharp>} />
                <Route path="/guardian-interview/cases/:caseId/agreement" element={<Sharp><GuardianAgreementPage /></Sharp>} />
                <Route path="/guardian-interview/cases/:caseId/complete" element={<Sharp><GuardianCompletePage /></Sharp>} />
                <Route path="/interview/cases" element={<CaseListView />} />
                <Route path="/interview/cases/:caseId/mode" element={<InterviewModeSelectPage />} />
                <Route path="/interview/cases/:caseId/clinician-first/step1" element={<ClinicianFirstPhase1 />} />
                <Route path="/interview/cases/:caseId/clinician-first/step2" element={<ClinicianFirstPhase2 />} />
                <Route path="/interview/cases/:caseId/clinician-first/step3" element={<ClinicianFirstPhase3 />} />
                <Route path="/interview/cases/:caseId/ai-first/step1" element={<AiFirstStep1Page />} />
                <Route path="/interview/cases/:caseId/ai-first/step2" element={<AiFirstStep2Page />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
        </PageLayout>
      </InterviewProvider>
    </BrowserRouter>
  );
}

function PageLayout({ children }: React.PropsWithChildren) {
  const { pathname } = useLocation();
  const dashboard = pathname === "/";
  const interview = /^\/(guardian-interview|cases)(\/|$)/.test(pathname);
  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      <Header compact={interview || dashboard} />
      <div className={dashboard ? "flex-1 flex flex-col lg:flex-row" : "flex-1 flex"}>
        <div className={interview ? 'hidden lg:contents' : 'contents'}>
          <Sidebar />
        </div>
        <main className={`${/^\/cases(\/|$)/.test(pathname) ? "clinician" : ""} flex-1 max-w-7xl mx-auto w-full ${interview || dashboard ? 'min-w-0 p-4 md:p-6' : 'p-6'}`}>
          {children}
        </main>
      </div>
      <Footer />
    </div>
  );
}
