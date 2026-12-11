import { PrismaClient } from '@prisma/client'
import { ADDITIONAL_SUBJECTS, upsertDemoAcademicContent } from './demoAcademicData.js'

const prisma = new PrismaClient()

async function main() {
  const facultyUsers = await prisma.user.findMany({
    where: { role: { in: ['FACULTY', 'ADMIN'] } },
    select: { id: true, email: true },
  })

  if (!facultyUsers.length) {
    throw new Error('No faculty users found in the database; create a faculty account before adding sample notes.')
  }

  const facultyByEmail = new Map(facultyUsers.map((user) => [user.email.toLowerCase(), user]))
  const defaultFaculty = facultyByEmail.get('ramesh@vtu.edu') || facultyUsers[0]

  await upsertDemoAcademicContent(prisma, facultyByEmail, defaultFaculty.id, {
    subjects: ADDITIONAL_SUBJECTS,
    includeTimetable: false,
  })
  console.log(`Added or verified ${ADDITIONAL_SUBJECTS.length} subjects and their sample notes.`)
}

main()
  .catch((error) => {
    console.error('Failed to populate sample subjects:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
