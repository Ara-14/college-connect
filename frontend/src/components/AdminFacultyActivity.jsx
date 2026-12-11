import { useEffect, useState } from 'react'
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
} from 'lucide-react'
import { api } from '../services/api'
import './AdminFacultyActivity.css'

function AdminFacultyActivity() {
  const [facultyList, setFacultyList] = useState([])
  const [facultyId, setFacultyId] = useState('')
  const [activity, setActivity] = useState(null)
  const [listLoading, setListLoading] = useState(true)
  const [activityLoading, setActivityLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.getAdminUsers({ role: 'FACULTY' })
      .then(({ users }) => {
        if (!active) return
        setFacultyList(users)
        if (users.length) {
          setActivityLoading(true)
          setFacultyId((current) => current || users[0].id)
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Could not load faculty accounts.')
      })
      .finally(() => {
        if (active) setListLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!facultyId) return undefined

    let active = true
    api.getAdminFacultyActivity(facultyId)
      .then((data) => {
        if (active) setActivity(data)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Could not load faculty activity.')
      })
      .finally(() => {
        if (active) setActivityLoading(false)
      })

    return () => {
      active = false
    }
  }, [facultyId])

  const faculty = activity?.faculty
  const summary = activity?.summary
  const sections = activity
    ? [
        {
          title: 'Uploaded resources',
          records: activity.resources,
          empty: 'No resources uploaded.',
          icon: BookOpen,
          render: (item) => (
            <>
              <strong>{item.title}</strong>
              <span>{item.subject.name} · {item.category} · {new Date(item.createdAt).toLocaleDateString()}</span>
            </>
          ),
        },
        {
          title: 'Attendance sessions',
          records: activity.attendanceSessions,
          empty: 'No attendance sessions created.',
          icon: ClipboardCheck,
          render: (item) => (
            <>
              <strong>{item.subject} · {item.semester}</strong>
              <span>{item.department}{item.section ? ` · Section ${item.section}` : ''} · {new Date(item.classDate).toLocaleDateString()} · Period {item.period} · {item._count.marks} marks</span>
            </>
          ),
        },
        {
          title: 'Timetable entries',
          records: activity.timetableEntries,
          empty: 'No timetable entries created.',
          icon: CalendarDays,
          render: (item) => (
            <>
              <strong>{item.subject} · {item.semester}</strong>
              <span>{item.department}{item.section ? ` · Section ${item.section}` : ''} · Day {item.dayOfWeek} · {item.startTime}–{item.endTime} · {item.room}</span>
            </>
          ),
        },
        {
          title: 'Published results',
          records: activity.publishedResults,
          empty: 'No results published.',
          icon: GraduationCap,
          render: (item) => (
            <>
              <strong>{item.subject} · {item.examType}</strong>
              <span>{item.semester} · {new Date(item.publishedAt).toLocaleDateString()}</span>
            </>
          ),
        },
      ]
    : []

  return (
    <section className="admin-faculty-activity">
      <header className="admin-faculty-header">
        <div className="admin-eyebrow"><GraduationCap size={16} /> FACULTY ACTIVITY</div>
        <h2>Teaching activity</h2>
        <p>Review a faculty member's teaching materials and academic activity.</p>
      </header>

      <label className="admin-progress-student">
        Select faculty
        <select
          value={facultyId}
          onChange={(event) => {
            setActivity(null)
            setActivityLoading(true)
            setError('')
            setFacultyId(event.target.value)
          }}
        >
          {!facultyList.length && <option value="">No faculty found</option>}
          {facultyList.map((item) => (
            <option key={item.id} value={item.id}>
              {item.fullName} · {item.email}
            </option>
          ))}
        </select>
      </label>

      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      {listLoading || activityLoading ? (
        <p className="admin-list-message">Loading faculty activity...</p>
      ) : !faculty ? (
        <p className="admin-list-message">No faculty activity to show.</p>
      ) : (
        <>
          <article className="admin-progress-profile">
            <div>
              <strong>{faculty.fullName}</strong>
              <span>{faculty.email} · {faculty.department || 'Department not set'}</span>
              {faculty.officeHours && <span>Office hours: {faculty.officeHours}</span>}
            </div>
            <span className={`admin-status-pill ${faculty.isActive ? 'active' : 'inactive'}`}>
              {faculty.isActive ? 'Active' : 'Deactivated'}
            </span>
          </article>

          <div className="admin-progress-summary admin-faculty-summary">
            <article><span>Resources uploaded</span><strong>{summary.resourcesUploaded}</strong><small>Teaching materials</small></article>
            <article><span>Attendance sessions</span><strong>{summary.attendanceSessionsCreated}</strong><small>Sessions tracked</small></article>
            <article><span>Timetable entries</span><strong>{summary.timetableEntriesCreated}</strong><small>Entries created</small></article>
            <article><span>Results published</span><strong>{summary.resultsPublished}</strong><small>Academic records</small></article>
          </div>

          <div className="admin-faculty-records">
            {sections.map(({ title, records, empty, icon: Icon, render }) => (
              <section className="admin-progress-section" key={title}>
                <h3><Icon size={16} /> {title}</h3>
                {records.length ? (
                  <div className="admin-progress-records">
                    {records.map((item) => (
                      <article key={item.id}>
                        <div>{render(item)}</div>
                      </article>
                    ))}
                  </div>
                ) : <p className="admin-list-message">{empty}</p>}
              </section>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default AdminFacultyActivity
