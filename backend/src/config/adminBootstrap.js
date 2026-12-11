import bcrypt from 'bcryptjs'
import prisma from './prisma.js'
import { config } from './env.js'

export const ensureBootstrapAdmin = async () => {
  const username = config.adminUsername.trim().toLowerCase()
  const email = config.adminEmail.trim().toLowerCase()
  const [existingUsername, existingEmail] = await Promise.all([
    prisma.user.findUnique({
      where: { username },
      select: { id: true, role: true },
    }),
    prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true },
    }),
  ])

  if (existingUsername || existingEmail) {
    if (!existingUsername || !existingEmail ||
      existingUsername.id !== existingEmail.id ||
      existingUsername.role !== 'ADMIN') {
      throw new Error('Configured administrator username or email is already used by a non-admin account.')
    }
    return
  }

  await prisma.user.create({
    data: {
      username,
      email,
      fullName: 'College Connect Administrator',
      passwordHash: await bcrypt.hash(config.adminPassword, 12),
      role: 'ADMIN',
      department: 'Administration',
      collegeName: 'College Connect',
      isActive: true,
      isVerified: true,
    },
  })
  console.log(`Created development administrator account: ${username}`)
}
