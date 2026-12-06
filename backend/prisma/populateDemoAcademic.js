import { PrismaClient } from '@prisma/client'
import { upsertDemoAcademicContent } from './demoAcademicData.js'

const prisma = new PrismaClient()

async function main() {
  const facultyUsers = await prisma.user.findMany({
    where: { role: { in: ['FACULTY', 'ADMIN'] } },
    select: { id: true, email: true, fullName: true },
  })

  if (!facultyUsers.length) {
    console.error('No faculty users found in database. Run `node prisma/seed.js` first.')
    process.exit(1)
  }

  const facultyByEmail = new Map(facultyUsers.map((u) => [u.email.toLowerCase(), u]))
  const defaultFaculty = facultyByEmail.get('ramesh@vtu.edu') || facultyUsers[0]

  await upsertDemoAcademicContent(prisma, facultyByEmail, defaultFaculty.id)
  console.log('✅ Real timetable entries and sample PDF notes added without deleting existing data!')
}

main()
  .catch((error) => {
    console.error('❌ Failed to populate demo academic data:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
