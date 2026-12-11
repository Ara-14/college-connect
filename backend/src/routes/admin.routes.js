import { Router } from 'express'
import bcrypt from 'bcryptjs'
import prisma from '../config/prisma.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { unixQuizzes } from './academic-quizzes.js'

const router = Router()
const allowedRoles = ['STUDENT', 'FACULTY']
const userFields = {
  id: true,
  email: true,
  username: true,
  fullName: true,
  collegeName: true,
  role: true,
  isActive: true,
  department: true,
  semester: true,
  section: true,
  yearOfStudy: true,
  rollNumber: true,
  officeHours: true,
  createdAt: true,
}

router.use(authenticate, requireRole('ADMIN'))

router.get('/users', async (req, res, next) => {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role.toUpperCase() : ''
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({ error: 'Role must be STUDENT or FACULTY.' })
    }

    const where = {
      role: role ? { equals: role } : { in: allowedRoles },
    }
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { id: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
        { department: { contains: search, mode: 'insensitive' } },
        { rollNumber: { contains: search, mode: 'insensitive' } },
      ]
    }

    const users = await prisma.user.findMany({
      where,
      select: userFields,
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
    })
    return res.json({ users })
  } catch (error) {
    return next(error)
  }
})

router.get('/students/:id/progress', async (req, res, next) => {
  try {
    const student = await prisma.user.findFirst({
      where: { id: req.params.id, role: 'STUDENT' },
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        department: true,
        semester: true,
        section: true,
        rollNumber: true,
        isActive: true,
      },
    })
    if (!student) {
      return res.status(404).json({ error: 'Student account not found.' })
    }

    const [attendanceMarks, results, quizAttempts] = await Promise.all([
      prisma.academicAttendanceMark.findMany({
        where: { studentId: student.id },
        include: {
          session: {
            select: { subject: true, semester: true, classDate: true },
          },
        },
        orderBy: { session: { classDate: 'desc' } },
      }),
      prisma.academicResult.findMany({
        where: { studentId: student.id },
        orderBy: [{ publishedAt: 'desc' }, { subject: 'asc' }],
        select: {
          id: true,
          subject: true,
          semester: true,
          examType: true,
          score: true,
          maxScore: true,
          publishedAt: true,
        },
      }),
      prisma.quizAttempt.findMany({
        where: { userId: student.id },
        orderBy: { completedAt: 'desc' },
        select: {
          id: true,
          quizId: true,
          semester: true,
          score: true,
          totalQuestions: true,
          completedAt: true,
        },
      }),
    ])

    const attendanceBySubject = new Map()
    for (const mark of attendanceMarks) {
      const key = `${mark.session.semester}:${mark.session.subject}`
      const subject = attendanceBySubject.get(key) || {
        subject: mark.session.subject,
        semester: mark.session.semester,
        attended: 0,
        total: 0,
      }
      subject.total += 1
      if (mark.attended) subject.attended += 1
      attendanceBySubject.set(key, subject)
    }
    const attendance = [...attendanceBySubject.values()].map((subject) => ({
      ...subject,
      percentage: subject.total ? Math.round((subject.attended / subject.total) * 100) : 0,
    }))

    return res.json({
      student,
      summary: {
        attendanceClasses: attendanceMarks.length,
        attendedClasses: attendanceMarks.filter((mark) => mark.attended).length,
        completedQuizModules: new Set(quizAttempts.map((attempt) => attempt.quizId)).size,
        totalQuizModules: unixQuizzes.length,
        publishedResults: results.length,
      },
      attendance,
      results,
      quizAttempts,
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/faculty/:id/activity', async (req, res, next) => {
  try {
    const faculty = await prisma.user.findFirst({
      where: { id: req.params.id, role: 'FACULTY' },
      select: {
        id: true,
        fullName: true,
        email: true,
        department: true,
        officeHours: true,
        isActive: true,
      },
    })
    if (!faculty) {
      return res.status(404).json({ error: 'Faculty account not found.' })
    }

    const facultyId = faculty.id
    const [
      resourcesUploaded,
      attendanceSessionsCreated,
      timetableEntriesCreated,
      resultsPublished,
      resources,
      attendanceSessions,
      timetableEntries,
      publishedResults,
    ] = await Promise.all([
      prisma.academicResource.count({ where: { uploaderId: facultyId } }),
      prisma.academicAttendanceSession.count({ where: { markedById: facultyId } }),
      prisma.academicTimetableEntry.count({ where: { createdById: facultyId } }),
      prisma.academicResult.count({ where: { publishedById: facultyId } }),
      prisma.academicResource.findMany({
        where: { uploaderId: facultyId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          title: true,
          category: true,
          createdAt: true,
          subject: { select: { code: true, name: true } },
        },
      }),
      prisma.academicAttendanceSession.findMany({
        where: { markedById: facultyId },
        orderBy: { classDate: 'desc' },
        take: 10,
        select: {
          id: true,
          subject: true,
          semester: true,
          department: true,
          section: true,
          classDate: true,
          period: true,
          _count: { select: { marks: true } },
        },
      }),
      prisma.academicTimetableEntry.findMany({
        where: { createdById: facultyId },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        take: 10,
        select: {
          id: true,
          department: true,
          semester: true,
          section: true,
          dayOfWeek: true,
          startTime: true,
          endTime: true,
          subject: true,
          room: true,
        },
      }),
      prisma.academicResult.findMany({
        where: { publishedById: facultyId },
        orderBy: { publishedAt: 'desc' },
        take: 10,
        select: {
          id: true,
          subject: true,
          semester: true,
          examType: true,
          publishedAt: true,
        },
      }),
    ])

    return res.json({
      faculty,
      summary: {
        resourcesUploaded,
        attendanceSessionsCreated,
        timetableEntriesCreated,
        resultsPublished,
      },
      resources,
      attendanceSessions,
      timetableEntries,
      publishedResults,
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/users', async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const {
      email,
      username,
      fullName,
      password,
      role,
      collegeName = '',
      department = '',
      semester = '',
      section = '',
      yearOfStudy = '',
      rollNumber = '',
      officeHours = '',
    } = body

    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Enter a valid email address.' })
    }
    if (typeof username !== 'string' || !/^[a-zA-Z0-9._-]{3,30}$/.test(username.trim())) {
      return res.status(400).json({ error: 'Username must be 3-30 characters and use letters, numbers, dots, underscores, or hyphens.' })
    }
    if (typeof fullName !== 'string' || !fullName.trim()) {
      return res.status(400).json({ error: 'Full name is required.' })
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' })
    }
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ error: 'Role must be STUDENT or FACULTY.' })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({
      data: {
        email: email.trim().toLowerCase(),
        username: username.trim().toLowerCase(),
        fullName: fullName.trim(),
        passwordHash,
        role,
        collegeName: typeof collegeName === 'string' ? collegeName.trim() || null : null,
        department: typeof department === 'string' ? department.trim() || null : null,
        semester: typeof semester === 'string' ? semester.trim() || null : null,
        section: typeof section === 'string' ? section.trim() || null : null,
        yearOfStudy: typeof yearOfStudy === 'string' ? yearOfStudy.trim() || null : null,
        rollNumber: typeof rollNumber === 'string' ? rollNumber.trim() || null : null,
        officeHours: typeof officeHours === 'string' ? officeHours.trim() || null : null,
        isActive: true,
        isVerified: true,
      },
      select: userFields,
    })
    return res.status(201).json({ user })
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'That email or username is already in use.' })
    }
    return next(error)
  }
})

router.patch('/users/:id', async (req, res, next) => {
  try {
    const existing = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, role: true },
    })
    if (!existing || !allowedRoles.includes(existing.role)) {
      return res.status(404).json({ error: 'Student or faculty account not found.' })
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const data = {}
    if (body.role !== undefined) {
      if (!allowedRoles.includes(body.role)) {
        return res.status(400).json({ error: 'Role must be STUDENT or FACULTY.' })
      }
      data.role = body.role
    }
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') {
        return res.status(400).json({ error: 'Account status must be active or inactive.' })
      }
      data.isActive = body.isActive
    }
    for (const field of ['fullName', 'department', 'semester', 'section', 'yearOfStudy', 'rollNumber', 'officeHours', 'collegeName']) {
      if (body[field] !== undefined) {
        if (typeof body[field] !== 'string') {
          return res.status(400).json({ error: `${field} must be a string.` })
        }
        if (field === 'fullName' && !body[field].trim()) {
          return res.status(400).json({ error: 'Full name is required.' })
        }
        data[field] = body[field].trim() || null
      }
    }
    if (body.email !== undefined) {
      if (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
        return res.status(400).json({ error: 'Enter a valid email address.' })
      }
      data.email = body.email.trim().toLowerCase()
    }
    if (body.username !== undefined) {
      if (typeof body.username !== 'string' || !/^[a-zA-Z0-9._-]{3,30}$/.test(body.username.trim())) {
        return res.status(400).json({ error: 'Username must be 3-30 characters and use letters, numbers, dots, underscores, or hyphens.' })
      }
      data.username = body.username.trim().toLowerCase()
    }
    if (body.password !== undefined && body.password !== '') {
      if (typeof body.password !== 'string' || body.password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters.' })
      }
      data.passwordHash = await bcrypt.hash(body.password, 10)
    }
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Provide at least one field to update.' })
    }

    const user = await prisma.user.update({
      where: { id: existing.id },
      data,
      select: userFields,
    })
    return res.json({ user })
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'That email or username is already in use.' })
    }
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Student or faculty account not found.' })
    }
    return next(error)
  }
})

router.delete('/users/:id', async (req, res, next) => {
  try {
    const existing = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, role: true },
    })
    if (!existing || !allowedRoles.includes(existing.role)) {
      return res.status(404).json({ error: 'Student or faculty account not found.' })
    }

    await prisma.user.delete({ where: { id: existing.id } })
    return res.json({ success: true })
  } catch (error) {
    if (error.code === 'P2003' || error.code === 'P2014') {
      return res.status(409).json({
        error: 'This account has records that must be retained. Deactivate it instead of permanently deleting it.',
      })
    }
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Student or faculty account not found.' })
    }
    return next(error)
  }
})

export default router
