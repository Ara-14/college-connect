import { useEffect, useState } from 'react'
import {
  GraduationCap,
  KeyRound,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserRoundX,
  Users,
  X,
} from 'lucide-react'
import { api } from '../services/api'
import AdminFacultyActivity from './AdminFacultyActivity'
import AdminStudentActivity from './AdminStudentActivity'
import './AdminDashboard.css'

const emptyForm = {
  fullName: '',
  email: '',
  username: '',
  password: '',
  role: 'STUDENT',
  collegeName: '',
  department: '',
  semester: '',
  section: '',
  yearOfStudy: '',
  rollNumber: '',
  officeHours: '',
}

function AdminDashboard({ currentUser, onNavigate }) {
  const facultyMode = currentUser.role === 'FACULTY'
  const [role, setRole] = useState('STUDENT')
  const [view, setView] = useState('accounts')
  const [search, setSearch] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [editingUser, setEditingUser] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError('')
      const request = facultyMode
        ? api.getFacultyStudents({ search: search.trim() })
        : api.getAdminUsers({ role, search: search.trim() })
      request
        .then(({ users: results }) => {
          if (active) setUsers(results)
        })
        .catch((requestError) => {
          if (active) setError(requestError.message || 'Could not load accounts.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 180)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [facultyMode, role, search, refreshKey])

  const openCreate = (selectedRole = role) => {
    setEditingUser(null)
    setFormOpen(true)
    setForm({
      ...emptyForm,
      role: facultyMode ? 'STUDENT' : selectedRole,
      collegeName: facultyMode ? currentUser.collegeName || '' : '',
      department: facultyMode ? currentUser.department || '' : '',
      section: facultyMode ? currentUser.section || '' : '',
    })
    setFormError('')
    setNotice('')
  }

  const openEdit = (user) => {
    setEditingUser(user)
    setFormOpen(true)
    setForm({
      ...emptyForm,
      fullName: user.fullName || '',
      email: user.email || '',
      username: user.username || '',
      role: user.role,
      collegeName: user.collegeName || '',
      department: user.department || '',
      semester: user.semester || '',
      section: user.section || '',
      yearOfStudy: user.yearOfStudy || '',
      rollNumber: user.rollNumber || '',
      officeHours: user.officeHours || '',
    })
    setFormError('')
    setNotice('')
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingUser(null)
    setFormError('')
  }

  const updateForm = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      if (editingUser) {
        const changes = { ...form }
        if (!changes.password) delete changes.password
        if (facultyMode) {
          for (const field of ['role', 'collegeName', 'department', 'section', 'officeHours']) {
            delete changes[field]
          }
          await api.updateFacultyStudent(editingUser.id, changes)
        } else {
          await api.updateAdminUser(editingUser.id, changes)
        }
        setNotice(`${form.role === 'FACULTY' ? 'Faculty' : 'Student'} account updated.`)
      } else {
        if (facultyMode) {
          await api.createFacultyStudent({ ...form, role: 'STUDENT' })
        } else {
          await api.createAdminUser(form)
        }
        setNotice(`${form.role === 'FACULTY' ? 'Faculty' : 'Student'} account created.`)
      }
      closeForm()
      setRefreshKey((key) => key + 1)
    } catch (saveError) {
      setFormError(saveError.message || 'Could not save this account.')
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (user) => {
    setError('')
    setNotice('')
    try {
      if (facultyMode) {
        await api.updateFacultyStudent(user.id, { isActive: !user.isActive })
      } else {
        await api.updateAdminUser(user.id, { isActive: !user.isActive })
      }
      setNotice(`${user.fullName}'s account ${user.isActive ? 'deactivated' : 'reactivated'}.`)
      setRefreshKey((key) => key + 1)
    } catch (actionError) {
      setError(actionError.message || 'Could not update account status.')
    }
  }

  const deleteUser = async (user) => {
    const confirmed = window.confirm(
      `Permanently delete ${user.fullName}? This cannot be undone. If the account owns records that must be retained, deactivate it instead.`
    )
    if (!confirmed) return

    setError('')
    setNotice('')
    try {
      if (facultyMode) {
        await api.deleteFacultyStudent(user.id)
      } else {
        await api.deleteAdminUser(user.id)
      }
      setNotice(`${user.fullName}'s account was permanently deleted.`)
      setRefreshKey((key) => key + 1)
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this account.')
    }
  }

  const facultyCount = users.filter((user) => user.role === 'FACULTY').length
  const studentCount = users.filter((user) => user.role === 'STUDENT').length
  const inactiveCount = users.filter((user) => !user.isActive).length

  return (
    <section className="admin-dashboard" aria-labelledby="admin-dashboard-title">
      <header className="admin-dashboard-header">
        <div>
          <div className="admin-eyebrow">
            {facultyMode ? <GraduationCap size={16} /> : <ShieldCheck size={16} />}
            {facultyMode ? 'FACULTY TOOLS' : 'ADMINISTRATION'}
          </div>
          <h1 id="admin-dashboard-title">{facultyMode ? 'Student Management' : 'Admin Panel'}</h1>
          <p>
            {facultyMode
              ? 'Manage student accounts in your college, department, and section.'
              : 'Manage student and faculty accounts, roles, and access.'}
          </p>
        </div>
        {view === 'accounts' && (
          <button className="admin-primary-button" type="button" onClick={() => openCreate('STUDENT')}>
            <Plus size={17} /> {facultyMode ? 'Add student' : 'Add account'}
          </button>
        )}
      </header>

      {!facultyMode && <nav className="admin-dashboard-tabs" aria-label="Admin panel sections">
        <button
          type="button"
          className={view === 'accounts' ? 'active' : ''}
          aria-current={view === 'accounts' ? 'page' : undefined}
          onClick={() => setView('accounts')}
        >
          <Users size={16} /> Accounts
        </button>
        <button
          type="button"
          className={view === 'activity' ? 'active' : ''}
          aria-current={view === 'activity' ? 'page' : undefined}
          onClick={() => {
            setFormOpen(false)
            setView('activity')
          }}
        >
          <ShieldCheck size={16} /> Student activity
        </button>
        <button
          type="button"
          className={view === 'faculty-activity' ? 'active' : ''}
          aria-current={view === 'faculty-activity' ? 'page' : undefined}
          onClick={() => {
            setFormOpen(false)
            setView('faculty-activity')
          }}
        >
          <GraduationCap size={16} /> Faculty activity
        </button>
      </nav>}

      {view === 'activity' ? (
        <AdminStudentActivity onOpenWhisperModeration={() => onNavigate('messages')} />
      ) : view === 'faculty-activity' ? (
        <AdminFacultyActivity />
      ) : (
        <>
      <div className={`admin-summary-grid ${facultyMode ? 'faculty-mode' : ''}`}>
        <article className="admin-summary-card">
          <Users size={20} />
          <span>{facultyMode ? 'Students shown' : 'Total shown'}</span>
          <strong>{loading ? '—' : users.length}</strong>
        </article>
        {!facultyMode && <article className="admin-summary-card">
          <GraduationCap size={20} />
          <span>Faculty shown</span>
          <strong>{loading ? '—' : facultyCount}</strong>
        </article>}
        <article className="admin-summary-card">
          <UserCheck size={20} />
          <span>Active students</span>
          <strong>{loading ? '—' : facultyMode ? users.filter((user) => user.isActive).length : studentCount}</strong>
        </article>
        <article className="admin-summary-card">
          <UserRoundX size={20} />
          <span>{facultyMode ? 'Deactivated students' : 'Inactive shown'}</span>
          <strong>{loading ? '—' : inactiveCount}</strong>
        </article>
      </div>

      <div className="admin-user-toolbar">
        {!facultyMode && <div className="admin-role-tabs" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'STUDENT'}
            className={role === 'STUDENT' ? 'active' : ''}
            onClick={() => setRole('STUDENT')}
          >
            Students
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'FACULTY'}
            className={role === 'FACULTY' ? 'active' : ''}
            onClick={() => setRole('FACULTY')}
          >
            Faculty
          </button>
        </div>}
        <label className="admin-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, username, or ID..."
            aria-label="Search accounts"
          />
        </label>
      </div>

      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert-success" role="status">{notice}</div>}

      <div className="admin-user-list">
        {loading ? (
          <p className="admin-list-message">Loading accounts...</p>
        ) : users.length === 0 ? (
          <div className="admin-list-message">
            <Users size={24} />
            <p>No {role === 'FACULTY' ? 'faculty' : 'student'} accounts found.</p>
          </div>
        ) : (
          users.map((user) => (
            <article className={`admin-user-card ${!user.isActive ? 'inactive' : ''}`} key={user.id}>
              <div className="admin-user-main">
                <div className="admin-user-avatar">{user.fullName.slice(0, 1).toUpperCase()}</div>
                <div className="admin-user-details">
                  <div className="admin-user-title">
                    <strong>{user.fullName}</strong>
                    <span className={`admin-status-pill ${user.isActive ? 'active' : 'inactive'}`}>
                      {user.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </div>
                  <span>{user.email} · @{user.username}</span>
                  <small>
                    {[user.department, user.semester, user.section, user.rollNumber].filter(Boolean).join(' · ') || 'No academic details'}
                  </small>
                </div>
              </div>
              <div className="admin-user-actions">
                <button type="button" onClick={() => openEdit(user)} title="Edit account">
                  <Pencil size={16} /><span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleActive(user)}
                  title={user.isActive ? 'Deactivate account' : 'Reactivate account'}
                >
                  {user.isActive ? <UserRoundX size={16} /> : <UserCheck size={16} />}
                  <span>{user.isActive ? 'Deactivate' : 'Reactivate'}</span>
                </button>
                <button className="danger" type="button" onClick={() => deleteUser(user)} title="Permanently delete account">
                  <Trash2 size={16} /><span>Delete</span>
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {formOpen && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) closeForm()
        }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-form-title">
            <header className="admin-modal-header">
              <div>
                <span className="admin-eyebrow"><KeyRound size={15} /> ACCOUNT ACCESS</span>
                <h2 id="admin-form-title">{editingUser ? 'Edit account' : 'Create account'}</h2>
              </div>
              <button type="button" className="admin-modal-close" onClick={closeForm} aria-label="Close form">
                <X size={19} />
              </button>
            </header>
            {formError && <div className="admin-alert admin-alert-error" role="alert">{formError}</div>}
            <form className="admin-account-form" onSubmit={handleSave}>
              <label>
                Full name
                <input name="fullName" value={form.fullName} onChange={updateForm} required maxLength={120} />
              </label>
              <div className="admin-form-row">
                <label>
                  Email
                  <input name="email" type="email" value={form.email} onChange={updateForm} required />
                </label>
                <label>
                  Username
                  <input name="username" value={form.username} onChange={updateForm} required minLength={3} maxLength={30} pattern="[A-Za-z0-9._-]+" />
                </label>
              </div>
              {facultyMode && (
                <label>
                  {editingUser ? 'Reset password (optional)' : 'Initial password'}
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={updateForm}
                    required={!editingUser}
                    minLength={8}
                    autoComplete="new-password"
                  />
                </label>
              )}
              {!facultyMode && (
                <div className="admin-form-row">
                  <label>
                    Account type
                    <select name="role" value={form.role} onChange={updateForm}>
                      <option value="STUDENT">Student</option>
                      <option value="FACULTY">Faculty</option>
                    </select>
                  </label>
                  <label>
                    {editingUser ? 'Reset password (optional)' : 'Initial password'}
                    <input
                      name="password"
                      type="password"
                      value={form.password}
                      onChange={updateForm}
                      required={!editingUser}
                      minLength={8}
                      autoComplete="new-password"
                    />
                  </label>
                </div>
              )}
              <label>
                College
                <input name="collegeName" value={form.collegeName} onChange={updateForm} readOnly={facultyMode} />
              </label>
              <div className="admin-form-row">
                <label>
                  Department
                  <input name="department" value={form.department} onChange={updateForm} readOnly={facultyMode} />
                </label>
                <label>
                  Roll number
                  <input name="rollNumber" value={form.rollNumber} onChange={updateForm} />
                </label>
              </div>
              <div className="admin-form-row">
                <label>
                  Semester
                  <input name="semester" value={form.semester} onChange={updateForm} />
                </label>
                <label>
                  Section
                  <input name="section" value={form.section} onChange={updateForm} readOnly={facultyMode} />
                </label>
              </div>
              <div className="admin-form-row">
                <label>
                  Year of study
                  <input name="yearOfStudy" value={form.yearOfStudy} onChange={updateForm} />
                </label>
                {!facultyMode && form.role === 'FACULTY' && (
                  <label>
                    Office hours
                    <input name="officeHours" value={form.officeHours} onChange={updateForm} />
                  </label>
                )}
              </div>
              <footer className="admin-form-actions">
                <button className="admin-secondary-button" type="button" onClick={closeForm} disabled={saving}>Cancel</button>
                <button className="admin-primary-button" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : editingUser ? 'Save changes' : 'Create account'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
        </>
      )}
      <p className="admin-dashboard-footer">
        Signed in as {currentUser.fullName}. {facultyMode ? 'Faculty access is limited to your assigned student cohort.' : 'Admin actions are enforced by the server.'}
      </p>
    </section>
  )
}

export default AdminDashboard
