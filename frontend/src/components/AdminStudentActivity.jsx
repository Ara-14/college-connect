import { useEffect, useState } from 'react'
import {
  Activity,
  BookOpen,
  MessageSquareText,
  Newspaper,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { api, getFullMediaUrl } from '../services/api'
import './AdminStudentActivity.css'

function AdminStudentActivity({ onOpenWhisperModeration }) {
  const [view, setView] = useState('posts')
  const [posts, setPosts] = useState([])
  const [students, setStudents] = useState([])
  const [studentId, setStudentId] = useState('')
  const [progress, setProgress] = useState(null)
  const [search, setSearch] = useState('')
  const [postRole, setPostRole] = useState('ALL')
  const [postsLoading, setPostsLoading] = useState(true)
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [progressLoading, setProgressLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (view !== 'posts') return undefined

    let active = true
    api.getPosts()
      .then(({ posts: results }) => {
        if (active) setPosts(results)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Could not load student posts.')
      })
      .finally(() => {
        if (active) setPostsLoading(false)
      })

    return () => {
      active = false
    }
  }, [view])

  useEffect(() => {
    if (view !== 'progress' || students.length) return undefined

    let active = true
    api.getAdminUsers({ role: 'STUDENT' })
      .then(({ users }) => {
        if (!active) return
        setStudents(users)
        if (users.length) {
          setProgressLoading(true)
          setStudentId((current) => current || users[0].id)
        } else {
          setProgressLoading(false)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Could not load student accounts.')
          setProgressLoading(false)
        }
      })
      .finally(() => {
        if (active) setStudentsLoading(false)
      })

    return () => {
      active = false
    }
  }, [view, students.length])

  useEffect(() => {
    if (view !== 'progress' || !studentId) return undefined

    let active = true
    api.getAdminStudentProgress(studentId)
      .then((data) => {
        if (active) setProgress(data)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Could not load study progress.')
      })
      .finally(() => {
        if (active) setProgressLoading(false)
      })

    return () => {
      active = false
    }
  }, [view, studentId])

  const deletePost = async (post) => {
    if (!window.confirm(`Permanently remove the public post by ${post.user}?`)) return

    setError('')
    setNotice('')
    try {
      await api.deletePost(post.id)
      setPosts((current) => current.filter((item) => item.id !== post.id))
      setNotice('Public post removed.')
    } catch (requestError) {
      setError(requestError.message || 'Could not remove this post.')
    }
  }

  const visiblePosts = posts.filter((post) => {
    const query = search.trim().toLowerCase()
    const matchesRole = postRole === 'ALL' || post.userRole === postRole
    const matchesSearch = !query || [post.user, post.username, post.caption]
      .some((value) => value?.toLowerCase().includes(query))
    return matchesRole && matchesSearch
  })

  const student = progress?.student
  const summary = progress?.summary
  const attendancePercent = summary?.attendanceClasses
    ? Math.round((summary.attendedClasses / summary.attendanceClasses) * 100)
    : 0

  return (
    <section className="admin-activity">
      <header className="admin-activity-header">
        <div>
          <div className="admin-eyebrow"><Activity size={16} /> STUDENT ACTIVITY</div>
          <h2>Public posts & study progress</h2>
          <p>Review public posts and student attendance, results, and quiz attempts.</p>
        </div>
      </header>

      <div className="admin-activity-tabs" role="tablist" aria-label="Student activity">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'posts'}
          className={view === 'posts' ? 'active' : ''}
          onClick={() => {
            if (view !== 'posts') setPostsLoading(true)
            setError('')
            setView('posts')
          }}
        >
          <Newspaper size={16} /> Public posts
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'progress'}
          className={view === 'progress' ? 'active' : ''}
          onClick={() => {
            setProgress(null)
            setProgressLoading(true)
            setStudentsLoading(!students.length)
            setError('')
            setView('progress')
          }}
        >
          <BookOpen size={16} /> Study progress
        </button>
      </div>

      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert-success" role="status">{notice}</div>}

      {view === 'posts' ? (
        <>
          <div className="admin-post-filters">
            <label className="admin-search admin-activity-search">
              <Newspaper size={17} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search post text or author..."
                aria-label="Search public posts"
              />
            </label>
            <label className="admin-post-role">
              Filter by author
              <select value={postRole} onChange={(event) => setPostRole(event.target.value)}>
                <option value="ALL">All roles</option>
                <option value="STUDENT">Students</option>
                <option value="FACULTY">Faculty</option>
              </select>
            </label>
          </div>

          {postsLoading ? (
            <p className="admin-list-message">Loading public posts...</p>
          ) : visiblePosts.length === 0 ? (
            <p className="admin-list-message">No public posts match this search.</p>
          ) : (
            <div className="admin-post-list">
              {visiblePosts.map((post) => {
                const image = post.image || post.media?.[0]?.mediaUrl
                return (
                  <article className="admin-post-card" key={post.id}>
                    <div className="admin-post-heading">
                      <div className="admin-user-avatar">{post.user?.slice(0, 1).toUpperCase() || 'S'}</div>
                      <div className="admin-post-author">
                        <strong>{post.user}</strong>
                        <span>@{post.username} · {post.userRole}</span>
                        <time dateTime={post.createdAt}>
                          {post.createdAt ? new Date(post.createdAt).toLocaleString() : post.time}
                        </time>
                      </div>
                      <button
                        type="button"
                        className="admin-post-delete"
                        onClick={() => deletePost(post)}
                        aria-label={`Delete post by ${post.user}`}
                        title="Remove public post"
                      >
                        <Trash2 size={16} /><span>Remove</span>
                      </button>
                    </div>
                    {post.caption && <p className="admin-post-caption">{post.caption}</p>}
                    {image && (
                      <img className="admin-post-image" src={getFullMediaUrl(image)} alt="Public campus post" />
                    )}
                    <div className="admin-post-meta">
                      <span>{post.likes} likes</span>
                      <span>{post.comments?.length || 0} comments</span>
                      {post.location && <span>{post.location}</span>}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <label className="admin-progress-student">
            Select student
            <select
              value={studentId}
              onChange={(event) => {
                setProgress(null)
                setProgressLoading(true)
                setError('')
                setStudentId(event.target.value)
              }}
            >
              {!students.length && <option value="">No students found</option>}
              {students.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.fullName} · {item.email}
                </option>
              ))}
            </select>
          </label>

          {studentsLoading || progressLoading ? (
            <p className="admin-list-message">Loading academic progress...</p>
          ) : !student ? (
            <p className="admin-list-message">Select a student to view their study progress.</p>
          ) : (
            <>
              <article className="admin-progress-profile">
                <div>
                  <strong>{student.fullName}</strong>
                  <span>{student.email} · {student.department || 'Department not set'} · {student.semester || 'Semester not set'}</span>
                </div>
                <span className={`admin-status-pill ${student.isActive ? 'active' : 'inactive'}`}>
                  {student.isActive ? 'Active' : 'Deactivated'}
                </span>
              </article>

              <div className="admin-progress-summary">
                <article><span>Attendance</span><strong>{attendancePercent}%</strong><small>{summary.attendedClasses}/{summary.attendanceClasses} classes</small></article>
                <article><span>Quiz modules</span><strong>{summary.completedQuizModules}/{summary.totalQuizModules}</strong><small>Modules attempted</small></article>
                <article><span>Published results</span><strong>{summary.publishedResults}</strong><small>Academic records</small></article>
              </div>

              <section className="admin-progress-section">
                <h3>Attendance by subject</h3>
                {progress.attendance.length ? (
                  <div className="admin-progress-records">
                    {progress.attendance.map((item) => (
                      <article key={`${item.semester}-${item.subject}`}>
                        <div><strong>{item.subject}</strong><span>{item.semester}</span></div>
                        <strong>{item.percentage}% · {item.attended}/{item.total}</strong>
                      </article>
                    ))}
                  </div>
                ) : <p className="admin-list-message">No attendance records yet.</p>}
              </section>

              <section className="admin-progress-section">
                <h3>Results</h3>
                {progress.results.length ? (
                  <div className="admin-progress-records">
                    {progress.results.map((item) => (
                      <article key={item.id}>
                        <div><strong>{item.subject} · {item.examType}</strong><span>{item.semester}</span></div>
                        <strong>{item.score}/{item.maxScore}</strong>
                      </article>
                    ))}
                  </div>
                ) : <p className="admin-list-message">No published results yet.</p>}
              </section>

              <section className="admin-progress-section">
                <h3>Quiz attempts</h3>
                {progress.quizAttempts.length ? (
                  <div className="admin-progress-records">
                    {progress.quizAttempts.map((attempt) => (
                      <article key={attempt.id}>
                        <div><strong>{attempt.quizId.replaceAll('_', ' ')}</strong><span>{attempt.semester} · {new Date(attempt.completedAt).toLocaleDateString()}</span></div>
                        <strong>{attempt.score}/{attempt.totalQuestions}</strong>
                      </article>
                    ))}
                  </div>
                ) : <p className="admin-list-message">No quiz attempts yet.</p>}
              </section>
            </>
          )}
        </>
      )}

      <aside className="admin-whisper-notice">
        <ShieldAlert size={18} />
        <div>
          <strong>Whisper privacy is preserved</strong>
          <p>Anonymous messages are not listed here. Review reported messages in Communication Hub; identity disclosure requires an investigation reason and is audit-logged.</p>
        </div>
        <button type="button" onClick={onOpenWhisperModeration}>
          Open moderation
          <MessageSquareText size={15} />
        </button>
      </aside>
    </section>
  )
}

export default AdminStudentActivity
