import { useState, useEffect } from 'react'
import { Bell, Pin, FileText, ShieldAlert, ArrowRight, User } from 'lucide-react'
import { api, getFullMediaUrl } from '../../services/api'

const sampleNotices = [
  {
    id: 'cie-3-examinations',
    title: '3rd CIE examinations begin on 21 December',
    date: '21 Dec 2026',
    content: 'The 3rd Continuous Internal Evaluation (CIE) examinations are scheduled to begin on 21 December. Check with your department for the subject-wise timetable.',
  },
  {
    id: 'cie-timetable',
    title: '3rd CIE timetable update',
    date: '14 Dec 2026',
    content: 'The sample 3rd CIE timetable will be available from your department office. Please confirm exam rooms and timings with your faculty.',
  },
  {
    id: 'project-reviews',
    title: 'Semester project reviews',
    date: '16 Dec 2026',
    content: 'Semester project demonstrations are planned for 16 December. Bring your project report and have your presentation ready.',
  },
  {
    id: 'library-returns',
    title: 'Library book return reminder',
    date: '19 Dec 2026',
    content: 'Please return or renew borrowed library books by 19 December to avoid overdue charges.',
  },
  {
    id: 'placement-workshop',
    title: 'Placement preparation workshop',
    date: '17 Dec 2026',
    content: 'A sample resume and interview preparation workshop is scheduled in the seminar hall. Contact your placement coordinator for details.',
  },
  {
    id: 'campus-fest',
    title: 'Campus fest registration deadline',
    date: '20 Dec 2026',
    content: 'Student registrations for the campus fest close on 20 December. Sign up through your student club.',
  },
]

export default function AnnouncementsBoard({ onOpenAnnouncementChat }) {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchAnnouncements = async () => {
    try {
      setLoading(true)
      const data = await api.getConversations()
      const convs = data.conversations || []
      // Filter for ANNOUNCEMENT conversations
      const annConvs = convs.filter((c) => c.type === 'ANNOUNCEMENT')
      setAnnouncements(annConvs)
    } catch (err) {
      console.error('Error fetching announcements:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnnouncements()
  }, [])

  return (
    <div className="cc-directory-page">
      <div className="cc-directory-header">
        <div>
          <h2>Official College Announcements 📢</h2>
          <p>Verified department notices, assignment schedules, examination alerts, and circulars.</p>
        </div>
      </div>

      {loading ? (
        <div className="cc-loading-center">
          <div className="cc-spinner" />
          <p>Loading announcement bulletins...</p>
        </div>
      ) : announcements.length === 0 ? (
        <div className="cc-empty-state">
          <Bell size={40} className="text-emerald-400" />
          <h3>No Active Announcement Channels</h3>
          <p>Official faculty circulars and deadlines will appear here once published.</p>
        </div>
      ) : (
        <div className="cc-announcements-list">
          {announcements.map((ann) => {
            const latest = ann.latestMessage
            const pinned = ann.pinnedMessage

            return (
              <div key={ann.id} className="cc-announcement-card">
                <div className="cc-announcement-card-header">
                  <div className="cc-ann-title-wrap">
                    <div className="cc-ann-icon-box">
                      <ShieldAlert size={20} />
                    </div>
                    <div>
                      <h3>{ann.title}</h3>
                      <div className="cc-ann-meta-tags">
                        {ann.department && <span className="cc-mini-tag">{ann.department}</span>}
                        {ann.semester && <span className="cc-mini-tag">{ann.semester}</span>}
                        <span className="cc-mini-tag cc-official-tag">Official Channel</span>
                      </div>
                    </div>
                  </div>

                  <button
                    className="cc-btn cc-btn-primary cc-btn-sm"
                    onClick={() => onOpenAnnouncementChat(ann)}
                  >
                    <span>Open Channel</span>
                    <ArrowRight size={14} />
                  </button>
                </div>

                {pinned && (
                  <div className="cc-pinned-alert-strip">
                    <Pin size={15} />
                    <div>
                      <strong>PINNED NOTICE: </strong>
                      <span>{pinned.content}</span>
                    </div>
                  </div>
                )}

                {latest ? (
                  <div className="cc-ann-latest-message">
                    <div className="cc-ann-author-row">
                      <User size={14} />
                      <span>{latest.sender?.fullName || 'Faculty Member'}</span>
                      <small>• {new Date(latest.createdAt).toLocaleDateString()} at {new Date(latest.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                    </div>
                    <p className="cc-ann-text">{latest.content}</p>

                    {latest.attachments && latest.attachments.length > 0 && (
                      <div className="cc-ann-attachments">
                        {latest.attachments.map((att) => (
                          <a
                            key={att.id}
                            href={getFullMediaUrl(att.fileUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cc-ann-attachment-pill"
                          >
                            <FileText size={14} />
                            <span>{att.fileName}</span>
                            <small>({att.fileSize})</small>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="cc-text-muted">No messages posted in this channel yet.</p>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!loading && (
        <section className="cc-sample-notices" aria-labelledby="sample-notices-title">
          <div className="cc-sample-notices-heading">
            <h3 id="sample-notices-title">Sample notices</h3>
            <span className="cc-mini-tag">DEMO DATA</span>
          </div>
          <p className="cc-sample-notices-disclaimer">
            These fictional notices are for demonstration only. Confirm all schedules with your department.
          </p>
          <div className="cc-announcements-list">
            {sampleNotices.map((notice) => (
              <article className="cc-announcement-card" key={notice.id}>
                <div className="cc-announcement-card-header">
                  <div className="cc-ann-title-wrap">
                    <div className="cc-ann-icon-box">
                      <Bell size={19} />
                    </div>
                    <div>
                      <h3>{notice.title}</h3>
                      <div className="cc-ann-meta-tags">
                        <span className="cc-mini-tag">Sample</span>
                        <span className="cc-mini-tag">{notice.date}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="cc-ann-text">{notice.content}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
