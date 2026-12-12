import { Router } from 'express'
import bcrypt from 'bcryptjs'
import prisma from '../config/prisma.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()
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
  createdAt: true,
}

const facultyCohort = (faculty) => ({
  role: 'STUDENT',
  department: faculty.department,
  ...(faculty.section ? { section: faculty.section } : {}),
  ...(faculty.collegeId ? { collegeId: faculty.collegeId } : {}),
  ...(!faculty.collegeId && faculty.collegeName ? { collegeName: faculty.collegeName } : {}),
})

const isValidEmail = (email) => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
const isValidUsername = (username) => typeof username === 'string' && /^[a-zA-Z0-9._-]{3,30}$/.test(username.trim())

router.use(authenticate, requireRole('FACULTY'))

router.get('/students', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const where = facultyCohort(req.user)
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { id: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
        { semester: { contains: search, mode: 'insensitive' } },
        { rollNumber: { contains: search, mode: 'insensitive' } },
      ]
    }

    const students = await prisma.user.findMany({
      where,
      select: userFields,
      orderBy: { fullName: 'asc' },
    })
    return res.json({ users: students })
  } catch (error) {
    return next(error)
  }
})

router.post('/students', async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const { email, username, fullName, password, semester = '', yearOfStudy = '', rollNumber = '' } = body

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' })
    }
    if (!isValidUsername(username)) {
      return res.status(400).json({ error: 'Username must be 3-30 characters and use letters, numbers, dots, underscores, or hyphens.' })
    }
    if (typeof fullName !== 'string' || !fullName.trim()) {
      return res.status(400).json({ error: 'Full name is required.' })
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' })
    }
    if (body.role !== undefined && body.role !== 'STUDENT') {
      return res.status(400).json({ error: 'Faculty can only create student accounts.' })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const student = await prisma.user.create({
      data: {
        email: email.trim().toLowerCase(),
        username: username.trim().toLowerCase(),
        fullName: fullName.trim(),
        passwordHash,
        role: 'STUDENT',
        collegeId: req.user.collegeId,
        collegeName: req.user.collegeName,
        department: req.user.department,
        section: req.user.section,
        semester: typeof semester === 'string' ? semester.trim() || null : null,
        yearOfStudy: typeof yearOfStudy === 'string' ? yearOfStudy.trim() || null : null,
        rollNumber: typeof rollNumber === 'string' ? rollNumber.trim() || null : null,
        isActive: true,
        isVerified: true,
      },
      select: userFields,
    })
    return res.status(201).json({ user: student })
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'That email or username is already in use.' })
    }
    return next(error)
  }
})

router.patch('/students/:id', async (req, res, next) => {
  try {
    const existing = await prisma.user.findFirst({
      where: { id: req.params.id, ...facultyCohort(req.user) },
      select: { id: true },
    })
    if (!existing) {
      return res.status(404).json({ error: 'Student account not found in your class.' })
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {}
    if (['role', 'collegeId', 'collegeName', 'department', 'section'].some((field) => body[field] !== undefined)) {
      return res.status(400).json({ error: "Faculty cannot change a student's role, college, department, or section." })
    }
    const data = {}
    for (const field of ['fullName', 'semester', 'yearOfStudy', 'rollNumber']) {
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
      if (!isValidEmail(body.email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' })
      }
      data.email = body.email.trim().toLowerCase()
    }
    if (body.username !== undefined) {
      if (!isValidUsername(body.username)) {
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
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') {
        return res.status(400).json({ error: 'Account status must be active or inactive.' })
      }
      data.isActive = body.isActive
    }
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Provide at least one field to update.' })
    }

    const student = await prisma.user.update({
      where: { id: existing.id },
      data,
      select: userFields,
    })
    return res.json({ user: student })
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'That email or username is already in use.' })
    }
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Student account not found in your class.' })
    }
    return next(error)
  }
})

router.delete('/students/:id', async (req, res, next) => {
  try {
    const existing = await prisma.user.findFirst({
      where: { id: req.params.id, ...facultyCohort(req.user) },
      select: { id: true },
    })
    if (!existing) {
      return res.status(404).json({ error: 'Student account not found in your class.' })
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
      return res.status(404).json({ error: 'Student account not found in your class.' })
    }
    return next(error)
  }
})

export default router
