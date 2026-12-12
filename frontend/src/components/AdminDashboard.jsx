import { ShieldCheck, Users, Settings } from 'lucide-react'

export default function AdminDashboard({ currentUser }) {
  return (
    <div className="page-panel">
      <div className="vault-header-row">
        <div>
          <h2 className="page-title">Administrator Dashboard</h2>
          <p className="vault-subtitle">System administrator controls</p>
        </div>
        <ShieldCheck size={30} aria-hidden="true" />
      </div>

      <div className="admin-dashboard-grid">
        <section className="page-panel">
          <Users size={22} aria-hidden="true" />
          <h3>User Management</h3>
          <p>Signed in as {currentUser.fullName || currentUser.username}.</p>
        </section>
        <section className="page-panel">
          <Settings size={22} aria-hidden="true" />
          <h3>System Access</h3>
          <p>This account has administrator privileges.</p>
        </section>
      </div>
    </div>
  )
}
