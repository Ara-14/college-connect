const DEMO_NOTIFICATIONS = [
  {
    recipientEmail: 'ananya@vtu.edu',
    actorEmail: 'ramesh@vtu.edu',
    type: 'ANNOUNCEMENT',
    title: 'Friday project review',
    message: 'Your CSE project review is set for Friday at 2:00 PM.',
  },
  {
    recipientEmail: 'ananya@vtu.edu',
    actorEmail: 'rahul@vtu.edu',
    type: 'MESSAGE',
    title: 'Message from Rahul',
    message: 'Could you share the Unix lab reference when you have a chance?',
  },
  {
    recipientEmail: 'ananya@vtu.edu',
    actorEmail: 'priya@vtu.edu',
    type: 'ACADEMIC_UPDATE',
    title: 'Study notes shared',
    message: 'Priya added Operating Systems revision notes for this week.',
  },
]

export async function upsertDemoNotifications(prisma) {
  const emails = [...new Set(DEMO_NOTIFICATIONS.flatMap(({ recipientEmail, actorEmail }) => [
    recipientEmail,
    actorEmail,
  ]))]
  const users = await prisma.user.findMany({
    where: { email: { in: emails } },
    select: { id: true, email: true },
  })
  const usersByEmail = new Map(users.map((user) => [user.email.toLowerCase(), user]))
  const missingEmails = emails.filter((email) => !usersByEmail.has(email))

  if (missingEmails.length > 0) {
    throw new Error(`Missing demo notification users: ${missingEmails.join(', ')}`)
  }

  let createdCount = 0

  for (const notification of DEMO_NOTIFICATIONS) {
    const recipient = usersByEmail.get(notification.recipientEmail)
    const actor = usersByEmail.get(notification.actorEmail)
    const existing = await prisma.notification.findFirst({
      where: {
        recipientId: recipient.id,
        actorId: actor.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
      },
      select: { id: true },
    })

    if (!existing) {
      await prisma.notification.create({
        data: {
          recipientId: recipient.id,
          actorId: actor.id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
        },
      })
      createdCount += 1
    }
  }

  return createdCount
}
