import { PrismaClient } from '@prisma/client'
import { upsertDemoNotifications } from './demoNotificationData.js'

const prisma = new PrismaClient()

async function main() {
  const createdCount = await upsertDemoNotifications(prisma)
  console.log(`Added ${createdCount} sample notifications without deleting existing data.`)
}

main()
  .catch((error) => {
    console.error('Failed to populate sample notifications:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
