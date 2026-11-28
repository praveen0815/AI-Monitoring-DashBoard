import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AIAssistant } from './pages/AIAssistant'
import { BranchOverview } from './pages/BranchOverview'
import { Collections } from './pages/Collections'
import { ExecutiveDashboard } from './pages/ExecutiveDashboard'
import { LoanPipeline } from './pages/LoanPipeline'
import { Notifications } from './pages/Notifications'
import { Reports } from './pages/Reports'
import { Settings } from './pages/Settings'
import { TeamPerformance } from './pages/TeamPerformance'
import { Workflows } from './pages/Workflows'
import { EmployeeCallHistory } from './pages/employee/EmployeeCallHistory'
import { EmployeeCustomers } from './pages/employee/EmployeeCustomers'
import { EmployeeDashboard } from './pages/employee/EmployeeDashboard'
import { EmployeeFollowUps } from './pages/employee/EmployeeFollowUps'
import { EmployeePerformance } from './pages/employee/EmployeePerformance'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<ExecutiveDashboard />} />
        <Route path="branches" element={<BranchOverview />} />
        <Route path="collections" element={<Collections />} />
        <Route path="loans" element={<LoanPipeline />} />
        <Route path="team" element={<TeamPerformance />} />
        <Route path="assistant" element={<AIAssistant />} />
        <Route path="reports" element={<Reports />} />
        <Route path="workflows" element={<Workflows />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<Settings />} />
        <Route path="workspace" element={<EmployeeDashboard />} />
        <Route path="workspace/customers" element={<EmployeeCustomers />} />
        <Route path="workspace/calling" element={<Navigate to="/workspace/customers" replace />} />
        <Route path="workspace/call-history" element={<EmployeeCallHistory />} />
        <Route path="workspace/follow-ups" element={<EmployeeFollowUps />} />
        <Route path="workspace/performance" element={<EmployeePerformance />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
