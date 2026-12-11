import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, FileDown, Send, Sparkles } from 'lucide-react'
import { api, getFullMediaUrl } from '../../services/api'

export default function PersonalAI({ request, onRequestHandled }) {
  const [entries, setEntries] = useState([])
  const [prompt, setPrompt] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [subjects, setSubjects] = useState([])
  const [subjectsLoading, setSubjectsLoading] = useState(true)
  const [subjectsError, setSubjectsError] = useState('')
  const endRef = useRef(null)
  const handledRequestId = useRef(null)

  useEffect(() => {
    let active = true
    api.getCourses()
      .then(({ courses = [] }) => {
        if (active) setSubjects(courses)
      })
      .catch((error) => {
        if (active) setSubjectsError(error.message || 'Subject notes could not be loaded.')
      })
      .finally(() => {
        if (active) setSubjectsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const ask = useCallback(async (value) => {
    const question = value.trim()
    if (!question || submitting) return

    const id = `${Date.now()}-${Math.random()}`
    const subjectCodeCommand = question.match(/^\/([A-Za-z0-9][A-Za-z0-9._-]*)(?:\s+.*)?$/)
    setEntries((previous) => [...previous, {
      id,
      question,
      noteLookup: Boolean(subjectCodeCommand),
      loading: true,
    }])
    setPrompt('')
    setSubmitting(true)

    try {
      if (subjectCodeCommand) {
        const code = subjectCodeCommand[1]
        const result = await api.getCourses()
        const courses = Array.isArray(result.courses) ? result.courses : []
        const normalizedCode = code.toUpperCase()
        const exactSubject = courses.find((course) => course.code?.toUpperCase() === normalizedCode)
        const matchingSubjects = exactSubject
          ? [exactSubject]
          : courses.filter((course) => (
            course.code?.toUpperCase().startsWith(normalizedCode) ||
            course.name?.toLowerCase().includes(code.toLowerCase()) ||
            course.resources?.some((resource) => resource.title?.toLowerCase().includes(code.toLowerCase()))
          ))
        const resources = matchingSubjects.flatMap((subject) =>
          (subject.resources || []).map((resource) => ({
            ...resource,
            subjectCode: subject.code,
          }))
        )
        const availableCodes = courses.map((course) => course.code).filter(Boolean)
        const subjectNames = matchingSubjects.map((subject) => `${subject.code} — ${subject.name}`)
        const answer = matchingSubjects.length
          ? resources.length
            ? `I found ${resources.length} note${resources.length === 1 ? '' : 's'} for ${subjectNames.join(', ')}.`
            : `There are no notes available for ${subjectNames.join(', ')} yet.`
          : `I couldn't find subject code "${code}". Available subject codes: ${availableCodes.join(', ') || 'none yet'}.`

        setSubjects(courses)
        setSubjectsError('')
        setEntries((previous) => previous.map((entry) => entry.id === id
          ? { ...entry, answer, subjects: matchingSubjects, resources, loading: false }
          : entry))
        return
      }

      const result = await api.askPersonalAI(question)
      setEntries((previous) => previous.map((entry) => entry.id === id
        ? { ...entry, answer: result.answer, sources: result.sources || [], loading: false }
        : entry))
    } catch (error) {
      setEntries((previous) => previous.map((entry) => entry.id === id
        ? { ...entry, error: error.message || 'Personal AI could not respond.', loading: false }
        : entry))
    } finally {
      setSubmitting(false)
    }
  }, [submitting])

  useEffect(() => {
    if (!request || handledRequestId.current === request.id) return
    handledRequestId.current = request.id
    onRequestHandled?.()
    ask(request.prompt)
  }, [request, ask, onRequestHandled])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [entries])

  const handleSubmit = (event) => {
    event.preventDefault()
    ask(prompt)
  }

  const slashQuery = prompt.match(/^\/([A-Za-z0-9._-]+)$/)
  const slashSearch = slashQuery?.[1].toLowerCase()
  const suggestedSubjects = slashSearch
    ? subjects.filter((subject) => (
      subject.code?.toLowerCase().startsWith(slashSearch) ||
      subject.name?.toLowerCase().includes(slashSearch) ||
      subject.resources?.some((resource) => resource.title?.toLowerCase().includes(slashSearch))
    ))
    : []

  const recordResourceDownload = (resourceId) => {
    api.recordResourceDownload(resourceId).catch((error) => {
      console.error('Could not record resource download:', error)
    })
  }

  return (
    <section className="cc-personal-ai" aria-labelledby="cc-personal-ai-title">
      <header className="cc-personal-ai-header">
        <div className="cc-personal-ai-title">
          <span className="cc-personal-ai-icon"><Sparkles size={21} /></span>
          <div>
            <h2 id="cc-personal-ai-title">Personal AI</h2>
            <p>Ask for study help and find useful learning resources.</p>
          </div>
        </div>
        <span className="cc-personal-ai-badge">Private to you</span>
      </header>

      <div className="cc-personal-ai-thread" aria-live="polite">
        {entries.length === 0 ? (
          <div className="cc-personal-ai-empty">
            <Sparkles size={34} />
            <h3>Your personal study assistant</h3>
            <p>
              Ask for clear explanations or study links, or type <code>/SUBJECTCODE</code> to list notes for a subject.
              In a chat, type <code>@AI computer networks notes</code> to ask privately.
            </p>
          </div>
        ) : entries.map((entry) => (
          <article className="cc-personal-ai-entry" key={entry.id}>
            <div className="cc-personal-ai-question">
              <span>You</span>
              <p>{entry.question}</p>
            </div>
            <div className="cc-personal-ai-answer">
              <span><Sparkles size={14} /> Personal AI</span>
              {entry.loading ? (
                <p className="cc-personal-ai-status">Searching sources and preparing an answer…</p>
              ) : entry.error ? (
                <p className="cc-personal-ai-error" role="alert">{entry.error}</p>
              ) : (
                <>
                  <p className="cc-personal-ai-answer-text">{entry.answer}</p>
                  {entry.noteLookup && entry.resources?.length > 0 && (
                    <div className="cc-personal-ai-notes">
                      <h4>Notes for {entry.subjects.map((subject) => `${subject.code} · ${subject.name}`).join(', ')}</h4>
                      {entry.resources.map((resource) => (
                        <a
                          href={getFullMediaUrl(resource.fileUrl)}
                          key={resource.id}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cc-personal-ai-note"
                          onClick={() => recordResourceDownload(resource.id)}
                        >
                          {resource.fileFormat?.toUpperCase() === 'PDF'
                            ? <FileDown size={17} />
                            : <ExternalLink size={16} />}
                          <span className="cc-personal-ai-note-details">
                            <strong>{resource.title}</strong>
                            <small>
                              {[resource.subjectCode, resource.category?.replaceAll('_', ' '), resource.fileFormat, resource.fileSize]
                                .filter(Boolean)
                                .join(' · ')}
                            </small>
                            {resource.description && <small>{resource.description}</small>}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                  {entry.sources?.length > 0 && (
                    <div className="cc-personal-ai-sources">
                      <h4>Sources and study links</h4>
                      {entry.sources.map((source) => (
                        <a
                          href={source.url}
                          key={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cc-personal-ai-source"
                        >
                          {source.isPdf ? <FileDown size={16} /> : <ExternalLink size={15} />}
                          <span>{source.title}</span>
                          <small>{source.isPdf ? 'PDF' : 'Open link'}</small>
                        </a>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </article>
        ))}
        <div ref={endRef} />
      </div>

      <form className="cc-personal-ai-form" onSubmit={handleSubmit}>
        {slashQuery && (
          <div
            className="cc-personal-ai-suggestions"
            id="cc-personal-ai-suggestions"
            role="listbox"
            aria-label="Matching subjects and notes"
          >
            {subjectsLoading ? (
              <p className="cc-personal-ai-suggestions-status" role="status">Loading subjects and notes…</p>
            ) : subjectsError ? (
              <p className="cc-personal-ai-error" role="alert">{subjectsError}</p>
            ) : suggestedSubjects.length ? (
              suggestedSubjects.map((subject) => (
                <section className="cc-personal-ai-suggestion-group" key={subject.id}>
                  <button
                    type="button"
                    className="cc-personal-ai-subject-suggestion"
                    role="option"
                    aria-label={`Use ${subject.code} to list its notes`}
                    onClick={() => setPrompt(`/${subject.code}`)}
                  >
                    <strong>{subject.code}</strong>
                    <span>{subject.name}</span>
                    <small>{subject.resources?.length || 0} notes · select to list all</small>
                  </button>
                  {subject.resources?.length ? (
                    subject.resources.map((resource) => (
                      <a
                        key={resource.id}
                        role="option"
                        href={getFullMediaUrl(resource.fileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cc-personal-ai-note-suggestion"
                        onClick={() => recordResourceDownload(resource.id)}
                      >
                        {resource.fileFormat?.toUpperCase() === 'PDF'
                          ? <FileDown size={15} />
                          : <ExternalLink size={14} />}
                        <span>{resource.title}</span>
                      </a>
                    ))
                  ) : (
                    <p className="cc-personal-ai-suggestions-status">No notes are available for this subject yet.</p>
                  )}
                </section>
              ))
            ) : (
              <p className="cc-personal-ai-suggestions-status">
                No subjects or notes match “{slashQuery[1]}”.
              </p>
            )}
          </div>
        )}
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              handleSubmit(event)
            }
          }}
          placeholder="Ask for notes, explanations, or type /SUBJECTCODE to list course notes…"
          aria-label="Ask Personal AI"
          aria-autocomplete="list"
          aria-controls={slashQuery ? 'cc-personal-ai-suggestions' : undefined}
          maxLength={2000}
          rows={2}
          disabled={submitting}
        />
        <button type="submit" disabled={!prompt.trim() || submitting} aria-label="Ask Personal AI">
          <Send size={18} />
        </button>
      </form>
      <p className="cc-personal-ai-privacy">
        Regular questions send only your prompt to Google Gemini. Subject-code lookups search College Connect's academic resources. Chat history is never included; this AI session is not saved after you leave.
      </p>
    </section>
  )
}
