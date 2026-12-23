import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import PublicLayout from './components/layout/PublicLayout';
import CitizenLayout from './components/layout/CitizenLayout';
import GovernmentLayout from './components/layout/GovernmentLayout';
import OperationsLayout from './components/layout/OperationsLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import LandingPage from './pages/landing/LandingPage';
import CitizenLogin from './pages/citizen/Login';

// Each page is downloaded when it is first opened
const PrivacyPolicy = lazy(() => import('./pages/landing/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/landing/TermsOfService'));
const BetaGuide = lazy(() => import('./pages/landing/BetaGuide'));
const CitizenDashboard = lazy(() => import('./pages/citizen/Dashboard'));
const CitizenOnboarding = lazy(() => import('./pages/citizen/Onboarding'));
const CitizenProfile = lazy(() => import('./pages/citizen/Profile'));
const CitizenHousehold = lazy(() => import('./pages/citizen/Household'));
const CitizenBenefits = lazy(() => import('./pages/citizen/Benefits'));
const CitizenActionPlan = lazy(() => import('./pages/citizen/ActionPlan'));
const CitizenExplorer = lazy(() => import('./pages/citizen/Explorer'));
const CitizenSchemeDetail = lazy(() => import('./pages/citizen/SchemeDetail'));
const CitizenRecommendations = lazy(() => import('./pages/citizen/Recommendations'));
const CitizenCompare = lazy(() => import('./pages/citizen/Compare'));
const CitizenDocuments = lazy(() => import('./pages/citizen/Documents'));
const CitizenApplications = lazy(() => import('./pages/citizen/Applications'));
const CitizenAssistant = lazy(() => import('./pages/citizen/Assistant'));
const CitizenNotifications = lazy(() => import('./pages/citizen/Notifications'));
const CitizenSettings = lazy(() => import('./pages/citizen/Settings'));
const GovDashboard = lazy(() => import('./pages/government/Dashboard'));
const GovDistricts = lazy(() => import('./pages/government/Districts'));
const GovPolicyLab = lazy(() => import('./pages/government/PolicyLab'));
const GovGapAnalysis = lazy(() => import('./pages/government/GapAnalysis'));
const GovFraud = lazy(() => import('./pages/government/Fraud'));
const GovPerformance = lazy(() => import('./pages/government/Performance'));
const GovReports = lazy(() => import('./pages/government/Reports'));
const GovAudit = lazy(() => import('./pages/government/Audit'));
const GovSettings = lazy(() => import('./pages/government/Settings'));
const GovLogin = lazy(() => import('./pages/government/Login'));
const OpsDashboard = lazy(() => import('./pages/operations/Dashboard'));
const OpsRegistry = lazy(() => import('./pages/operations/Registry'));
const OpsSchemeDetail = lazy(() => import('./pages/operations/SchemeDetail'));
const OpsVerification = lazy(() => import('./pages/operations/Verification'));
const OpsAddScheme = lazy(() => import('./pages/operations/AddScheme'));
const OpsUsers = lazy(() => import('./pages/operations/Users'));
const OpsAuditLogs = lazy(() => import('./pages/operations/AuditLogs'));
const OpsSystemHealth = lazy(() => import('./pages/operations/SystemHealth'));
const OpsAnalytics = lazy(() => import('./pages/operations/Analytics'));
const OpsLogin = lazy(() => import('./pages/operations/Login'));

export default function App() {
  return (
    <>
    <Suspense fallback={<p className="page-loading" role="status">Loading…</p>}>
    <Routes>
      {/* 1. Public Landing & Legal */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/beta-guide" element={<BetaGuide />} />
      </Route>

      {/* 2. Citizen Portal — requires citizen role */}
      <Route path="/citizen/login" element={<CitizenLogin />} />
      <Route
        path="/citizen"
        element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <CitizenLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/citizen/dashboard" replace />} />
        <Route path="onboarding" element={<CitizenOnboarding />} />
        <Route path="dashboard" element={<CitizenDashboard />} />
        <Route path="profile" element={<CitizenProfile />} />
        <Route path="household" element={<CitizenHousehold />} />
        <Route path="documents" element={<CitizenDocuments />} />
        <Route path="benefits" element={<CitizenBenefits />} />
        <Route path="explorer" element={<CitizenExplorer />} />
        <Route path="scheme/:id" element={<CitizenSchemeDetail />} />
        <Route path="recommendations" element={<CitizenRecommendations />} />
        <Route path="compare" element={<CitizenCompare />} />
        <Route path="action-plan" element={<CitizenActionPlan />} />
        <Route path="applications" element={<CitizenApplications />} />
        <Route path="notifications" element={<CitizenNotifications />} />
        <Route path="assistant" element={<CitizenAssistant />} />
        <Route path="settings" element={<CitizenSettings />} />
      </Route>

      {/* 3. Government Portal — requires government or admin role */}
      <Route path="/government/login" element={<GovLogin />} />
      <Route
        path="/government"
        element={
          <ProtectedRoute allowedRoles={['government', 'admin']}>
            <GovernmentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/government/dashboard" replace />} />
        <Route path="dashboard" element={<GovDashboard />} />
        <Route path="districts" element={<GovDistricts />} />
        <Route path="gap-analysis" element={<GovGapAnalysis />} />
        <Route path="performance" element={<GovPerformance />} />
        <Route path="fraud" element={<GovFraud />} />
        <Route path="policy-lab" element={<GovPolicyLab />} />
        <Route path="reports" element={<GovReports />} />
        <Route path="audit" element={<GovAudit />} />
        <Route path="settings" element={<GovSettings />} />
      </Route>

      {/* 4. Operations Portal — requires admin role */}
      <Route path="/operations/login" element={<OpsLogin />} />
      <Route
        path="/operations"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <OperationsLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/operations/dashboard" replace />} />
        <Route path="dashboard" element={<OpsDashboard />} />
        <Route path="users" element={<OpsUsers />} />
        <Route path="registry" element={<OpsRegistry />} />
        <Route path="scheme/:id" element={<OpsSchemeDetail />} />
        <Route path="verification" element={<OpsVerification />} />
        <Route path="add-scheme" element={<OpsAddScheme />} />
        <Route path="analytics" element={<OpsAnalytics />} />
        <Route path="audit-logs" element={<OpsAuditLogs />} />
        <Route path="system-health" element={<OpsSystemHealth />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
    <Analytics />
    </>
  );
}
