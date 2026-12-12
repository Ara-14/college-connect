import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { config } from '../src/config/env.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const escapePdfText = (text) =>
  String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ')

/**
 * Build a minimal, standards-compliant PDF 1.4 buffer with exact xref byte offsets
 * so browsers and PDF readers open it cleanly without warnings.
 */
function buildPdfBuffer({ title, subtitle, lines }) {
  const commands = [
    'BT',
    '/F1 18 Tf',
    '54 748 Td',
    `(${escapePdfText(title)}) Tj`,
    '0 -22 Td',
    '/F2 11 Tf',
    `(${escapePdfText(subtitle)}) Tj`,
    '0 -18 Td',
    '/F1 11 Tf',
    '(______________________________________________________________________) Tj',
    '0 -22 Td',
  ]

  for (const line of lines) {
    if (line === '') {
      commands.push('0 -14 Td')
    } else {
      commands.push(`(${escapePdfText(line)}) Tj`)
      commands.push('0 -17 Td')
    }
  }
  commands.push('ET')

  const streamContent = commands.join('\n')
  const streamLength = Buffer.byteLength(streamContent, 'utf8')

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = [0]

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'))
    pdf += obj
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8')
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(pdf, 'utf8')
}

const BASE_SAMPLE_SUBJECTS = [
  {
    code: '21CS51',
    name: 'Unix System Programming',
    department: 'Computer Science & Engineering',
    semester: '5th Sem',
    resources: [
      {
        filename: 'USP_Module_1_Unix_Architecture_Notes.pdf',
        title: 'Module 1: UNIX Architecture, File System & Shell Basics',
        description: 'Complete lecture notes on POSIX standards, UNIX kernel vs shell, inode structure, and basic system calls.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: '21CS51 - Unix System Programming (Module 1 Notes)',
        pdfSubtitle: 'College Connect Academic Vault | Prof. Ramesh Kulkarni (CSE HOD)',
        pdfLines: [
          '1. UNIX Operating System Architecture',
          '   - Hardware -> Kernel -> System Call Interface -> Shell & Utilities -> User Apps',
          '   - Kernel manages process scheduling, virtual memory, file I/O, and device drivers.',
          '',
          '2. POSIX & ANSI Standards',
          '   - POSIX.1 defines standard C APIs: open(), read(), write(), close(), fork(), exec().',
          '   - Feature test macros: _POSIX_SOURCE, _POSIX_C_SOURCE.',
          '',
          '3. UNIX File System & Inodes',
          '   - Every file has a unique inode storing permissions, owner UID, size, timestamps,',
          '     link count, and direct/indirect data block pointers.',
          '   - Directories map human-readable filenames to inode numbers.',
          '',
          '4. Key Commands & Exam Tips',
          '   - ls -li (show inode), chmod 755 file, stat(), fstat(), lstat().',
          '   - Hard links share the same inode; symbolic links point to pathname.',
        ],
      },
      {
        filename: 'USP_IPC_Signals_Notes.pdf',
        title: 'Module 4: Signals, Pipes, FIFOs & IPC Mechanisms',
        description: 'Revision notes on signal handling (sigaction), unnamed pipes, named FIFOs, message queues, and semaphores.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: '21CS51 - UNIX IPC, Pipes & Signals Notes',
        pdfSubtitle: 'College Connect Academic Vault | Prof. Ramesh Kulkarni (CSE HOD)',
        pdfLines: [
          '1. Signals in UNIX',
          '   - Software interrupts delivered to a process: SIGINT, SIGTERM, SIGKILL, SIGCHLD.',
          '   - SIGKILL (9) and SIGSTOP cannot be caught, blocked, or ignored.',
          '   - Prefer sigaction() over signal() for portable, reliable signal handlers.',
          '',
          '2. Unnamed Pipes (pipe())',
          '   - Unidirectional byte stream between related processes (parent <-> child).',
          '   - fd[0] is read end, fd[1] is write end. Close unused ends after fork().',
          '',
          '3. Named Pipes (FIFOs)',
          '   - Created with mkfifo(path, mode). Allows unrelated processes to communicate.',
          '',
          '4. System V IPC Summary',
          '   - Message Queues (msgget/msgsnd/msgrcv), Semaphores, Shared Memory (shmget/shmat).',
        ],
      },
    ],
  },
  {
    code: '21CS32',
    name: 'Data Structures & Algorithms',
    department: 'Computer Science & Engineering',
    semester: '3rd Sem',
    resources: [
      {
        filename: 'DSA_Module_1_2_Notes.pdf',
        title: 'Module 1 & 2: Stacks, Queues & Linked Lists Notes',
        description: 'Comprehensive notes covering stack operations, infix-to-postfix conversion, circular queues, and linked lists.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: '21CS32 - Data Structures & Algorithms (Modules 1 & 2)',
        pdfSubtitle: 'College Connect Academic Vault | Prof. Ramesh Kulkarni (CSE HOD)',
        pdfLines: [
          '1. Stacks (LIFO - Last In, First Out)',
          '   - Core operations: push(), pop(), peek(), isEmpty() -> O(1) time complexity.',
          '   - Applications: Function call stack, undo/redo, balanced parentheses,',
          '     infix to postfix conversion, and postfix expression evaluation.',
          '',
          '2. Queues (FIFO - First In, First Out)',
          '   - Simple Queue, Circular Queue (avoids wasted slots using (rear + 1) % size),',
          '     Double-Ended Queue (Deque), and Priority Queue (implemented via heaps).',
          '',
          '3. Linked Lists',
          '   - Singly Linked List: dynamic size, O(1) insert at head, O(n) search.',
          '   - Doubly Linked List: prev + next pointers for two-way traversal.',
          '   - Circular Linked List: tail->next points back to head node.',
        ],
      },
      {
        filename: 'DSA_Model_Question_Paper_2025.pdf',
        title: 'VTU Model Question Paper 2025 (Solved Key Points)',
        description: 'Important 10-mark and 8-mark VTU exam questions with structured solution outlines.',
        category: 'QUESTION_PAPER',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: '21CS32 - VTU Model Question Paper & Key Points',
        pdfSubtitle: 'College Connect Exam Prep | Prof. Ramesh Kulkarni',
        pdfLines: [
          'Part A (Module 1 & 2) - 20 Marks Each',
          'Q1. Define Stack. Write C functions for push, pop, and display using arrays.',
          'Q2. Convert the infix expression ((A + B) * C - D) / E into postfix form.',
          '    Answer: A B + C * D - E /',
          '',
          'Part B (Module 3 & 4)',
          'Q3. Explain Circular Queue overflow/underflow conditions with C code.',
          'Q4. Write an algorithm to reverse a Singly Linked List iteratively.',
          '',
          'Part C (Module 5 - Trees & Graphs)',
          'Q5. Construct a Binary Search Tree for: 45, 20, 60, 10, 30, 50, 75.',
          '    Inorder traversal yields sorted output: 10, 20, 30, 45, 50, 60, 75.',
          'Q6. Compare BFS (Queue) and DFS (Stack/Recursion) with time complexities.',
        ],
      },
    ],
  },
  {
    code: '21CS52',
    name: 'Cloud Computing (AWS)',
    department: 'Computer Science & Engineering',
    semester: '5th Sem',
    resources: [
      {
        filename: 'AWS_Cloud_Computing_Lab_Manual.pdf',
        title: 'AWS EC2, S3, IAM & Serverless Lab Manual',
        description: 'Step-by-step cloud lab exercises covering IAM roles, EC2 web hosting, S3 static buckets, and Lambda.',
        category: 'LAB_MANUAL',
        uploaderEmail: 'ananya@vtu.edu',
        pdfTitle: '21CS52 - Cloud Computing (AWS) Lab Manual',
        pdfSubtitle: 'College Connect Academic Vault | Dr. Ananya Sharma (Assistant Prof)',
        pdfLines: [
          'Lab 1: AWS IAM & Least-Privilege Security',
          '   - Create IAM user groups, attach managed policies, enable MFA for root.',
          '',
          'Lab 2: Launching an Amazon EC2 Linux Instance',
          '   - Select Amazon Linux 2023 AMI, t2.micro, configure Security Group (22, 80, 443).',
          '   - Connect via SSH using .pem key pair and deploy a Node.js/Nginx server.',
          '',
          'Lab 3: Amazon S3 Object Storage',
          '   - Create bucket, configure lifecycle rules (Standard -> Glacier), versioning.',
          '',
          'Lab 4: Serverless Architecture with AWS Lambda & API Gateway',
          '   - Trigger Node.js Lambda on HTTP GET/POST without managing servers.',
        ],
      },
    ],
  },
  {
    code: '21CS42',
    name: 'Database Management Systems',
    department: 'Information Science',
    semester: '4th Sem',
    resources: [
      {
        filename: 'DBMS_Normalization_SQL_Notes.pdf',
        title: 'DBMS Normalization (1NF to BCNF) & SQL Cheat Sheet',
        description: 'Quick study guide on functional dependencies, 1NF/2NF/3NF/BCNF, ACID properties, and SQL joins.',
        category: 'NOTES',
        uploaderEmail: 'sunitha@vtu.edu',
        pdfTitle: '21CS42 - DBMS Normalization & SQL Study Guide',
        pdfSubtitle: 'College Connect Academic Vault | Prof. Sunitha Rao',
        pdfLines: [
          '1. Normalization Forms',
          '   - 1NF: Atomic attribute values, no repeating groups.',
          '   - 2NF: In 1NF + no partial dependency on a composite primary key.',
          '   - 3NF: In 2NF + no transitive dependency (non-key -> non-key).',
          '   - BCNF: For every functional dependency X -> Y, X must be a superkey.',
          '',
          '2. Transaction ACID Properties',
          '   - Atomicity (all or nothing), Consistency, Isolation, Durability.',
          '',
          '3. Essential SQL Patterns',
          '   - INNER JOIN, LEFT JOIN, GROUP BY ... HAVING COUNT(*) > 1.',
          '   - Indexes speed up SELECT queries while adding minor write overhead.',
        ],
      },
    ],
  },
]

export const ADDITIONAL_SUBJECTS = [
  {
    code: 'LINUX',
    name: 'Linux Fundamentals',
    department: 'Computer Science & Engineering',
    semester: '5th Sem',
    resources: [
      {
        filename: 'Linux_Module_1_Foundations.pdf',
        title: 'Module 1: Linux Foundations and Filesystem',
        description: 'Original study notes on Linux architecture, distributions, paths, files, and essential shell commands.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: 'Linux Fundamentals - Module 1',
        pdfSubtitle: 'College Connect Study Notes | Linux Foundations',
        pdfLines: [
          '1. Linux System Layers',
          '   - Hardware, kernel, system libraries, shell, utilities, and applications.',
          '   - The kernel manages processes, memory, devices, and filesystems.',
          '',
          '2. Distributions and the Shell',
          '   - A distribution combines the Linux kernel with package tools and utilities.',
          '   - Bash and other shells interpret commands and connect programs.',
          '',
          '3. Filesystem and Navigation',
          '   - The filesystem starts at /; common directories include /home, /etc, and /var.',
          '   - pwd shows the current path; cd changes directory; ls lists entries.',
          '',
          '4. Everyday File Tools',
          '   - mkdir, cp, mv, rm, cat, less, head, and tail help manage and inspect files.',
          '   - Use quoting for paths with spaces and check a command before removing files.',
        ],
      },
      {
        filename: 'Linux_Module_2_Permissions_Processes.pdf',
        title: 'Module 2: Permissions, Processes and Shell Tools',
        description: 'Original notes covering file permissions, users and groups, processes, pipes, and package management.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: 'Linux Fundamentals - Module 2',
        pdfSubtitle: 'College Connect Study Notes | Permissions and Processes',
        pdfLines: [
          '1. Ownership and Permissions',
          '   - Permissions apply to owner, group, and other users.',
          '   - chmod 640 file grants owner read/write, group read, and no access to others.',
          '   - chown changes ownership; sudo runs a permitted command with elevated rights.',
          '',
          '2. Processes and Jobs',
          '   - ps and top inspect processes; kill sends a signal to a process ID.',
          '   - & starts a job in the background; jobs, fg, and bg manage shell jobs.',
          '',
          '3. Pipes and Redirection',
          '   - > writes output to a file; >> appends; 2> redirects standard error.',
          '   - The pipe | sends one command output to the next command input.',
          '',
          '4. Packages and Safe Administration',
          '   - Use the distribution package manager to install and update software.',
          '   - Review package changes and avoid running untrusted commands as root.',
        ],
      },
    ],
  },
  {
    code: 'JAVA',
    name: 'Java Programming',
    department: 'Computer Science & Engineering',
    semester: '5th Sem',
    resources: [
      {
        filename: 'Java_Module_1_Language_Basics.pdf',
        title: 'Module 1: Java Language Basics and Classes',
        description: 'Original notes on Java program structure, types, control flow, classes, objects, and methods.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: 'Java Programming - Module 1',
        pdfSubtitle: 'College Connect Study Notes | Language Basics',
        pdfLines: [
          '1. Java Program Structure',
          '   - Source files use the .java extension and are compiled to bytecode.',
          '   - The JVM executes bytecode; the main entry point is public static void main.',
          '',
          '2. Types and Expressions',
          '   - Primitive types include int, long, double, boolean, and char.',
          '   - Reference variables point to objects; use clear names and explicit types.',
          '',
          '3. Control Flow',
          '   - if/else selects a branch; for, while, and enhanced for repeat work.',
          '   - break exits a loop; continue skips to its next iteration.',
          '',
          '4. Classes and Objects',
          '   - A class defines fields and methods; an object is an instance of a class.',
          '   - Constructors initialize objects; this refers to the current instance.',
        ],
      },
      {
        filename: 'Java_Module_2_OOP_Collections.pdf',
        title: 'Module 2: OOP, Collections and Exceptions',
        description: 'Original study notes on inheritance, interfaces, collections, generics, and exception handling.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: 'Java Programming - Module 2',
        pdfSubtitle: 'College Connect Study Notes | OOP and Collections',
        pdfLines: [
          '1. Object-Oriented Design',
          '   - Encapsulation protects state behind methods and access modifiers.',
          '   - Inheritance specializes a class; composition connects collaborating objects.',
          '   - Interfaces describe behavior that different classes can implement.',
          '',
          '2. Collections and Generics',
          '   - List preserves order; Set stores unique elements; Map associates keys and values.',
          '   - Generics provide compile-time type safety, such as List<String>.',
          '',
          '3. Exceptions',
          '   - Handle expected failures with try/catch and release resources with try-with-resources.',
          '   - Use checked exceptions for recoverable conditions and avoid empty catch blocks.',
          '',
          '4. Good Practice',
          '   - Prefer small methods, meaningful names, and immutable values where appropriate.',
          '   - Test normal cases, boundary cases, and invalid input.',
        ],
      },
    ],
  },
  {
    code: 'PYTHON',
    name: 'Python Programming',
    department: 'Computer Science & Engineering',
    semester: '5th Sem',
    resources: [
      {
        filename: 'Python_Module_1_Syntax_Collections.pdf',
        title: 'Module 1: Python Syntax, Types and Collections',
        description: 'Original notes on Python syntax, core data types, collections, conditions, and loops.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: 'Python Programming - Module 1',
        pdfSubtitle: 'College Connect Study Notes | Syntax and Collections',
        pdfLines: [
          '1. Python Basics',
          '   - Python uses indentation to define blocks; keep indentation consistent.',
          '   - Assignments bind names to values; use type() to inspect a value type.',
          '',
          '2. Core Collections',
          '   - Lists are ordered and mutable; tuples are ordered and immutable.',
          '   - Dictionaries map keys to values; sets contain unique elements.',
          '',
          '3. Conditions and Loops',
          '   - if/elif/else selects a branch; for iterates over an iterable.',
          '   - range(stop) produces integer values from zero up to, but not including, stop.',
          '',
          '4. Working with Data',
          '   - Use enumerate() for an index and value; use zip() to combine iterables.',
          '   - Prefer clear comprehensions for simple transforms, not complex side effects.',
        ],
      },
      {
        filename: 'Python_Module_2_Functions_Files.pdf',
        title: 'Module 2: Functions, Files and Error Handling',
        description: 'Original notes on functions, modules, file handling, exceptions, and introductory classes.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: 'Python Programming - Module 2',
        pdfSubtitle: 'College Connect Study Notes | Functions and Files',
        pdfLines: [
          '1. Functions',
          '   - def defines a function; return sends a result to its caller.',
          '   - Use default and keyword arguments to make calls clear.',
          '',
          '2. Modules',
          '   - import reuses code from modules; protect script entry points with __main__.',
          '   - Keep related functions together and avoid relying on mutable global state.',
          '',
          '3. Files and Exceptions',
          '   - with open(path, encoding="utf-8") closes a file reliably.',
          '   - Catch specific exceptions and provide helpful recovery or error messages.',
          '',
          '4. Introductory Classes',
          '   - A class groups data and behavior; __init__ initializes each instance.',
          '   - Use small, focused classes and test their public behavior.',
        ],
      },
    ],
  },
  {
    code: 'SEPM',
    name: 'Software Engineering and Project Management',
    department: 'Computer Science & Engineering',
    semester: '5th Sem',
    resources: [
      {
        filename: 'SEPM_Module_1_Requirements_Lifecycle.pdf',
        title: 'Module 1: Requirements and Software Lifecycle',
        description: 'Original notes on software lifecycle models, requirements gathering, and software design.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: 'SEPM - Module 1',
        pdfSubtitle: 'College Connect Study Notes | Requirements and Lifecycle',
        pdfLines: [
          '1. Software Engineering',
          '   - Applies a disciplined process to build, test, deliver, and maintain software.',
          '   - Quality goals include correctness, usability, reliability, and maintainability.',
          '',
          '2. Lifecycle Models',
          '   - Waterfall uses ordered phases; iterative models refine a solution in cycles.',
          '   - Agile plans short increments and incorporates frequent stakeholder feedback.',
          '',
          '3. Requirements',
          '   - Functional requirements describe behavior; non-functional ones describe qualities.',
          '   - Validate requirements for clarity, consistency, testability, and traceability.',
          '',
          '4. Design',
          '   - Decompose a system into components with clear responsibilities and interfaces.',
          '   - Low coupling and high cohesion make changes easier to manage.',
        ],
      },
      {
        filename: 'SEPM_Module_2_Planning_Risk_Testing.pdf',
        title: 'Module 2: Planning, Risk and Software Quality',
        description: 'Original study notes on project planning, estimation, risk management, testing, and maintenance.',
        category: 'NOTES',
        uploaderEmail: 'ramesh@vtu.edu',
        pdfTitle: 'SEPM - Module 2',
        pdfSubtitle: 'College Connect Study Notes | Planning and Quality',
        pdfLines: [
          '1. Project Planning',
          '   - Break work into tasks, estimate effort, assign owners, and track milestones.',
          '   - Estimates are assumptions; record uncertainty and revisit them as evidence changes.',
          '',
          '2. Risk Management',
          '   - Identify risks, estimate likelihood and impact, and prepare responses.',
          '   - Review risks regularly; mitigation reduces probability or consequence.',
          '',
          '3. Software Testing',
          '   - Unit tests check small components; integration tests check their interactions.',
          '   - System and acceptance tests validate behavior against user requirements.',
          '',
          '4. Quality and Maintenance',
          '   - Reviews, automated tests, and continuous integration help find defects early.',
          '   - Maintenance may fix defects, adapt software, or improve its design.',
        ],
      },
    ],
  },
]

export const SAMPLE_SUBJECTS = [...BASE_SAMPLE_SUBJECTS, ...ADDITIONAL_SUBJECTS]

export const SAMPLE_TIMETABLE = [
  // 5th Sem - Computer Science & Engineering (Visible to Aarav, Priya, Rahul, Prof. Ramesh, Dr. Ananya)
  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 1, startTime: '09:00', endTime: '10:00', subject: 'Unix System Programming (21CS51)', room: 'Room 302' },
  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 1, startTime: '10:15', endTime: '11:15', subject: 'Cloud Computing - AWS (21CS52)', room: 'Room 304' },
  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 1, startTime: '14:00', endTime: '16:00', subject: 'Unix & Shell Programming Lab', room: 'Lab 2' },

  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 2, startTime: '09:00', endTime: '10:00', subject: 'Software Engineering & PM', room: 'Room 301' },
  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 2, startTime: '11:15', endTime: '12:15', subject: 'Computer Networks', room: 'Room 305' },

  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 3, startTime: '10:15', endTime: '11:15', subject: 'Unix System Programming (21CS51)', room: 'Room 302' },
  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 3, startTime: '14:00', endTime: '16:00', subject: 'AWS Cloud Computing Lab', room: 'Lab 4' },

  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 4, startTime: '09:00', endTime: '10:00', subject: 'Computer Networks', room: 'Room 305' },
  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 4, startTime: '11:15', endTime: '12:15', subject: 'Database Management Systems', room: 'Room 301' },

  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 5, startTime: '09:00', endTime: '10:00', subject: 'Cloud Computing - AWS (21CS52)', room: 'Room 304' },
  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 5, startTime: '10:15', endTime: '11:15', subject: 'Unix System Programming (21CS51)', room: 'Room 302' },

  { department: 'Computer Science & Engineering', semester: '5th Sem', section: null, dayOfWeek: 6, startTime: '09:30', endTime: '11:30', subject: 'Mini Project & Coding Club Review', room: 'Seminar Hall' },

  // 3rd Sem - Information Science (Visible to Sneha & Prof. Sunitha)
  { department: 'Information Science', semester: '3rd Sem', section: null, dayOfWeek: 1, startTime: '09:00', endTime: '10:00', subject: 'Data Structures & Algorithms (21CS32)', room: 'Room 204' },
  { department: 'Information Science', semester: '3rd Sem', section: null, dayOfWeek: 3, startTime: '10:15', endTime: '11:15', subject: 'Database Management Systems (21CS42)', room: 'Room 206' },
  { department: 'Information Science', semester: '3rd Sem', section: null, dayOfWeek: 5, startTime: '14:00', endTime: '16:00', subject: 'DSA Programming Lab', room: 'ISE Lab 1' },
]

export function ensureSamplePdfFiles(subjects = SAMPLE_SUBJECTS) {
  const uploadsDir = path.join(__dirname, '..', config.uploadDir)
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true })
  }

  const fileSizes = new Map()
  for (const subject of subjects) {
    for (const resource of subject.resources) {
      const targetPath = path.join(uploadsDir, resource.filename)
      const buffer = buildPdfBuffer({
        title: resource.pdfTitle,
        subtitle: resource.pdfSubtitle,
        lines: resource.pdfLines,
      })
      fs.writeFileSync(targetPath, buffer)
      const kb = Math.max(1, Math.round(buffer.length / 1024))
      fileSizes.set(resource.filename, `${kb} KB`)
    }
  }
  return fileSizes
}

export async function upsertDemoAcademicContent(
  prisma,
  facultyByEmail,
  defaultFacultyId,
  { subjects = SAMPLE_SUBJECTS, includeTimetable = true } = {}
) {
  const fileSizes = ensureSamplePdfFiles(subjects)

  for (const subjectData of subjects) {
    const subject = await prisma.subject.upsert({
      where: { code: subjectData.code },
      update: {
        name: subjectData.name,
        department: subjectData.department,
        semester: subjectData.semester,
      },
      create: {
        code: subjectData.code,
        name: subjectData.name,
        department: subjectData.department,
        semester: subjectData.semester,
      },
    })

    for (const resData of subjectData.resources) {
      const fileUrl = `/uploads/${resData.filename}`
      const existing = await prisma.academicResource.findFirst({
        where: { subjectId: subject.id, fileUrl },
      })

      const uploaderId = facultyByEmail.get(resData.uploaderEmail)?.id || defaultFacultyId
      if (!existing && uploaderId) {
        await prisma.academicResource.create({
          data: {
            title: resData.title,
            description: resData.description,
            category: resData.category,
            fileUrl,
            fileFormat: 'PDF',
            fileSize: fileSizes.get(resData.filename) || '2 KB',
            subjectId: subject.id,
            uploaderId,
          },
        })
      }
    }
  }

  if (!includeTimetable) return

  for (const entry of SAMPLE_TIMETABLE) {
    const existingEntry = await prisma.academicTimetableEntry.findFirst({
      where: {
        department: entry.department,
        semester: entry.semester,
        dayOfWeek: entry.dayOfWeek,
        startTime: entry.startTime,
        subject: entry.subject,
      },
    })

    if (!existingEntry && defaultFacultyId) {
      await prisma.academicTimetableEntry.create({
        data: {
          ...entry,
          createdById: defaultFacultyId,
        },
      })
    }
  }
}
