import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Home,
  Search,
  MessageCircle,
  Heart,
  PlusSquare,
  User,
  Settings,
  Bell,
  LogOut,
  Image as ImageIcon,
  Video,
  Globe,
  Send,
  Bookmark,
  Hash,
  Users,
  Menu,
  X,
  Camera,
  GraduationCap,
  Smile,
  Check,
  BookOpen,
  Eye,
  Target,
  Code,
  Cloud,
  Database,
  Sparkles,
  Calendar,
  MapPin,
  ChevronRight,
  ChevronDown,
  Download,
  UploadCloud,
  FileText,
  ArrowRight,
  Lock,
  Paperclip,
  Award,
  EyeOff,
  RefreshCw,
  ClipboardCheck,
  Circle,
  Trash2,
  ShieldCheck,
} from 'lucide-react'

import './App.css'
import CommunicationDashboard from './components/communication/CommunicationDashboard'
import CommunityChannels from './components/CommunityChannels'
import ThemeToggle from './components/ThemeToggle'
import AcademicHub from './components/AcademicHub'
import AdminDashboard from './components/AdminDashboard'
import './components/communication/communication.css'
import { api, getDefaultAvatar, getFullMediaUrl } from './services/api'
import { connectSocket, disconnectSocket } from './services/socket'

const communities = [
  { id: 1, name: 'general', icon: Hash },
  { id: 2, name: 'announcements', icon: Bell },
  { id: 3, name: 'coding-club', icon: Hash },
  { id: 4, name: 'campus-events', icon: Hash },
  { id: 5, name: 'memes', icon: Smile },
]

function App() {
  const drawerRef = useRef(null)
  const menuToggleRef = useRef(null)
  const postsRequestRef = useRef(0)
  const postPreviewReaderRef = useRef(null)
  const avatarPreviewReaderRef = useRef(null)
  const [theme, setTheme] = useState(() =>
    localStorage.getItem('cc_theme') === 'dark' ? 'dark' : 'light'
  )
  const [showTideIntro, setShowTideIntro] = useState(true)
  const [authUser, setAuthUser] = useState(() => {
    const saved = localStorage.getItem('cc_auth_user')
    try {
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return Boolean(localStorage.getItem('cc_auth_token') && localStorage.getItem('cc_auth_user'))
  })

  const [isRegistering, setIsRegistering] = useState(false)
  const [isAdminLogin, setIsAdminLogin] = useState(false)
  const [userRole, setUserRole] = useState(() => {
    const saved = localStorage.getItem('cc_auth_user')
    try {
      return saved ? JSON.parse(saved).role : 'STUDENT'
    } catch {
      return 'STUDENT'
    }
  })

  // Auth form states
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fullName, setFullName] = useState('')
  const [college, setCollege] = useState('Visvesvaraya Technological University')
  const [department, setDepartment] = useState('Computer Science & Engineering')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [showQuickSwitchMenu, setShowQuickSwitchMenu] = useState(false)

  // Real in-app notifications
  const [realNotifications, setRealNotifications] = useState([])
  const [unreadNotifCount, setUnreadNotifCount] = useState(0)

  // Demo accounts for instant two-way testing
  const demoAccounts = [
    { name: 'Aarav Sharma', role: 'STUDENT', email: 'aarav@vtu.edu', tag: 'Student (CSE 5th Sem)' },
    { name: 'Priya Reddy', role: 'STUDENT', email: 'priya@vtu.edu', tag: 'Student (CSE 5th Sem)' },
    { name: 'Prof. Ramesh Kulkarni', role: 'FACULTY', email: 'ramesh@vtu.edu', tag: 'HOD (Faculty)' },
    { name: 'Dr. Ananya Sharma', role: 'FACULTY', email: 'ananya@vtu.edu', tag: 'Assistant Prof' },
    { name: 'Prof. Sunitha Rao', role: 'FACULTY', email: 'sunitha@vtu.edu', tag: 'Faculty (DMs Restricted)' },
  ]

  // Socket & Notification Sync
  useEffect(() => {
    if (!isLoggedIn || !authUser?.id) return undefined

    let active = true
    connectSocket()
    api.getNotifications()
      .then((data) => {
        if (!active) return
        setRealNotifications(data.notifications || [])
        setUnreadNotifCount(data.unreadCount || 0)
      })
      .catch((error) => {
        if (active) console.error('Could not load notifications:', error)
      })

    return () => {
      active = false
    }
  }, [isLoggedIn, authUser?.id])

  useEffect(() => {
    localStorage.setItem('cc_theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!isLoggedIn) return undefined

    let active = true
    api.getMe()
      .then(({ user }) => {
        if (!active || !user) return
        setAuthUser(user)
        setUserRole(user.role)
        localStorage.setItem('cc_auth_user', JSON.stringify(user))
      })
      .catch((error) => {
        if (!active) return
        if (error.status === 401) {
          localStorage.removeItem('cc_auth_token')
          localStorage.removeItem('cc_auth_user')
          disconnectSocket()
          setAuthUser(null)
          setIsLoggedIn(false)
          setAuthError('Your session has expired. Please log in again.')
          return
        }
        console.error('Could not verify the saved session:', error)
      })

    return () => {
      active = false
    }
  }, [isLoggedIn])

  // Navigation & Feed state
  const [activePage, setActivePage] = useState('messages')
  const [personalAIRequest, setPersonalAIRequest] = useState(null)
  const [feedMode, setFeedMode] = useState('learning')
  const [searchQuery, setSearchQuery] = useState('')
  const [vaultSearch, setVaultSearch] = useState('')
  const [vaultCategory, setVaultCategory] = useState('ALL')
  const [scheduleSemester, setScheduleSemester] = useState('')
  const [scheduleSearch, setScheduleSearch] = useState('')
  const [scheduleData, setScheduleData] = useState({ semester: null, timetable: [], error: '' })
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [posts, setPosts] = useState([])
  const [postsLoading, setPostsLoading] = useState(false)
  const [deletingPostIds, setDeletingPostIds] = useState(() => new Set())
  const [postError, setPostError] = useState('')
  const [postActionError, setPostActionError] = useState('')
  const [createPostError, setCreatePostError] = useState('')
  const [feedReloadKey, setFeedReloadKey] = useState(0)
  const [postSubmitting, setPostSubmitting] = useState(false)
  const [newImage, setNewImage] = useState(null)
  const [newImagePreview, setNewImagePreview] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const [commentSubmitting, setCommentSubmitting] = useState({})
  const [bioDraftState, setBioDraftState] = useState(() => ({
    userId: authUser?.id,
    value: authUser?.bio || '',
  }))
  const [bioSaving, setBioSaving] = useState(false)
  const [bioError, setBioError] = useState('')
  const [bioSaved, setBioSaved] = useState(false)

  // Academic Courses & Resources
  const [courses, setCourses] = useState([])
  const [coursesLoadError, setCoursesLoadError] = useState('')
  const [coursesLoadedUserId, setCoursesLoadedUserId] = useState(null)
  const [learningData, setLearningData] = useState({ userId: null, dashboard: null, quizzes: [], error: '' })
  const [studentDirectoryData, setStudentDirectoryData] = useState({ userId: null, students: [], error: '' })
  const [resourceUploading, setResourceUploading] = useState(false)
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [showCourseDrawer, setShowCourseDrawer] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)

  // Teacher Upload Resource Form
  const [newResourceTitle, setNewResourceTitle] = useState('')
  const [newResourceSubject, setNewResourceSubject] = useState('')
  const [newResourceType, setNewResourceType] = useState('NOTES')
  const [newResourceFile, setNewResourceFile] = useState(null)

  // Social & Posts state
  const [showCreatePost, setShowCreatePost] = useState(false)
  const [newCaption, setNewCaption] = useState('')
  const [showPostVibes, setShowPostVibes] = useState(false)
  const [commentInputs, setCommentInputs] = useState({})
  const [activeChannel, setActiveChannel] = useState('general')

  const displayName = authUser?.fullName || fullName.trim() || (userRole === 'FACULTY' ? 'Prof. Ramesh' : 'Aarav Sharma')

  const myAvatar = getFullMediaUrl(authUser?.avatarUrl) || getDefaultAvatar(displayName, userRole)
  const coursesLoading = Boolean(isLoggedIn && authUser?.id && coursesLoadedUserId !== authUser.id)
  const currentLearningData = learningData.userId === authUser?.id ? learningData : null
  const learningDashboard = currentLearningData?.dashboard || null
  const learningDashboardError = currentLearningData?.error || ''
  const unixQuizzes = currentLearningData?.quizzes || []
  const currentStudentDirectory = studentDirectoryData.userId === authUser?.id ? studentDirectoryData : null
  const students = currentStudentDirectory?.students || []
  const studentsLoadError = currentStudentDirectory?.error || ''

  const bioDraft = bioDraftState.userId === authUser?.id
    ? bioDraftState.value
    : authUser?.bio || ''
  const setBioDraft = (value) => setBioDraftState({ userId: authUser?.id, value })

  const saveBio = async (event) => {
    event.preventDefault()
    setBioSaving(true)
    setBioError('')
    setBioSaved(false)
    try {
      const { user } = await api.updateProfile({ bio: bioDraft.trim() })
      const updatedUser = { ...authUser, ...user }
      setAuthUser(updatedUser)
      localStorage.setItem('cc_auth_user', JSON.stringify(updatedUser))
      setBioDraft(user.bio || '')
      setBioSaved(true)
    } catch (error) {
      setBioError(error.message || 'Could not save your bio.')
    } finally {
      setBioSaving(false)
    }
  }

  useEffect(() => {
    let active = true
    const requestId = ++postsRequestRef.current

    if (!isLoggedIn) {
      Promise.resolve().then(() => {
        if (active && requestId === postsRequestRef.current) {
          setPosts([])
          setPostsLoading(false)
          setPostError('')
        }
      })
      return () => {
        active = false
        postsRequestRef.current += 1
      }
    }

    Promise.resolve()
      .then(() => {
        if (!active || requestId !== postsRequestRef.current) return null
        setPostsLoading(true)
        setPostError('')
        return api.getPosts()
      })
      .then((data) => {
        if (!data) return
        if (!Array.isArray(data.posts)) {
          throw new Error('The server returned an invalid feed response.')
        }
        if (active && requestId === postsRequestRef.current) setPosts(data.posts)
      })
      .catch((error) => {
        if (active && requestId === postsRequestRef.current) {
          setPosts([])
          setPostError(error.message || 'Could not load posts. Please try again.')
        }
      })
      .finally(() => {
        if (active && requestId === postsRequestRef.current) setPostsLoading(false)
      })

    return () => {
      active = false
      postsRequestRef.current += 1
    }
  }, [isLoggedIn, authUser?.id, feedReloadKey])

  useEffect(() => {
    if (!isLoggedIn || !authUser?.id) return undefined
    let active = true
    api.getCourses()
      .then(({ courses: records }) => {
        if (!active) return
        const mappedCourses = (records || []).map((course, index) => {
          const lowerName = (course.name || '').toLowerCase()
          const courseIcon = /cloud|aws/.test(lowerName)
            ? 'cloud'
            : /database|dbms/.test(lowerName)
              ? 'database'
              : 'code'
          return {
            id: course.id,
            title: course.name,
            code: course.code,
            department: course.department,
            semester: course.semester,
            description: `${course.department} · ${course.semester}`,
            icon: courseIcon,
            status: course.resources?.length ? `${course.resources.length} Notes` : 'New',
            colorScheme: index % 2 ? 'mint' : 'sage',
            progress: course.resources?.length ? Math.min(100, course.resources.length * 35) : 0,
            doodle: '',
            resources: (course.resources || []).map((resource) => ({
              id: resource.id,
              title: resource.title,
              description: resource.description || '',
              type: resource.category,
              format: resource.fileFormat,
              size: resource.fileSize || '',
              downloads: resource.downloads || 0,
              uploadedBy: resource.uploader?.fullName || 'Faculty',
              date: new Date(resource.createdAt).toLocaleDateString(),
              fileUrl: resource.fileUrl,
            })),
          }
        })
        setCourses(mappedCourses)
        setNewResourceSubject((current) =>
          mappedCourses.some((course) => course.id === current) ? current : mappedCourses[0]?.id || ''
        )
        setCoursesLoadError('')
        setCoursesLoadedUserId(authUser.id)
      })
      .catch((error) => {
        if (active) {
          console.error('Failed to load academic courses:', error)
          setCourses([])
          setCoursesLoadError(error.message || 'Academic resources could not be loaded.')
          setCoursesLoadedUserId(authUser.id)
        }
      })
    return () => {
      active = false
    }
  }, [isLoggedIn, authUser?.id])

  useEffect(() => {
    if (!isLoggedIn || !authUser?.id) return undefined

    let active = true
    Promise.allSettled([
      api.getLearningDashboard(authUser.semester || '5th Sem'),
      api.getUnixQuizzes(),
    ])
      .then(([dashboardResult, quizzesResult]) => {
        if (!active) return
        let dashboard = null
        let quizzes = []
        const errors = []
        if (dashboardResult.status === 'fulfilled') {
          dashboard = dashboardResult.value
        } else {
          console.error('Could not load learning dashboard:', dashboardResult.reason)
          errors.push(dashboardResult.reason?.message || 'Learning progress could not be loaded.')
        }
        if (quizzesResult.status === 'fulfilled') {
          const quizList = quizzesResult.value.quizzes
          quizzes = Array.isArray(quizList) ? quizList : []
        } else {
          console.error('Could not load quiz modules:', quizzesResult.reason)
          errors.push(quizzesResult.reason?.message || 'Quiz modules could not be loaded.')
        }
        setLearningData({ userId: authUser.id, dashboard, quizzes, error: errors.join(' ') })
      })

    return () => {
      active = false
    }
  }, [isLoggedIn, authUser?.id, authUser?.semester])

  const activeScheduleSemester = scheduleSemester || authUser?.semester || '5th Sem'

  useEffect(() => {
    if (!isLoggedIn || !authUser?.id) return undefined
    if (activePage !== 'schedule' && activePage !== 'home') return undefined

    let active = true
    api.getLearningDashboard(activeScheduleSemester)
      .then((data) => {
        if (!active) return
        setScheduleData({
          semester: activeScheduleSemester,
          timetable: Array.isArray(data?.timetable) ? data.timetable : [],
          error: '',
        })
      })
      .catch((error) => {
        if (!active) return
        setScheduleData({
          semester: activeScheduleSemester,
          timetable: [],
          error: error.message || 'Could not load class timetable.',
        })
      })

    return () => {
      active = false
    }
  }, [isLoggedIn, authUser?.id, activePage, activeScheduleSemester])

  useEffect(() => {
    if (!isLoggedIn || !authUser?.id) return undefined

    let active = true
    api.getUsers({ role: 'STUDENT' })
      .then(({ users: studentRecords }) => {
        if (!active) return
        setStudentDirectoryData({
          userId: authUser.id,
          students: Array.isArray(studentRecords) ? studentRecords : [],
          error: '',
        })
      })
      .catch((error) => {
        if (!active) return
        console.error('Could not load students:', error)
        setStudentDirectoryData({
          userId: authUser.id,
          students: [],
          error: error.message || 'Student list could not be loaded.',
        })
      })

    return () => {
      active = false
    }
  }, [isLoggedIn, authUser?.id])

  useEffect(() => {
    if (!mobileMenuOpen) return undefined

    const menuToggle = menuToggleRef.current
    const handleResize = () => {
      if (window.innerWidth > 768) setMobileMenuOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
        return
      }

      if (event.key !== 'Tab') return
      const focusableElements = drawerRef.current?.querySelectorAll(
        'button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])'
      )
      if (!focusableElements?.length) return

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    drawerRef.current?.querySelector('.mobile-drawer-close')?.focus()
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
      menuToggle?.focus()
    }
  }, [mobileMenuOpen])

  const navigation = [
    { id: 'messages', label: 'Communication Hub', icon: MessageCircle },
    { id: 'home', label: 'Home Feed', icon: Home },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'vault', label: 'Academic Vault', icon: Sparkles },
    { id: 'communities', label: 'Communities', icon: Users },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
    ...(authUser?.role === 'ADMIN'
      ? [{ id: 'admin', label: 'Admin Panel', icon: ShieldCheck }]
      : []),
    ...(authUser?.role === 'FACULTY'
      ? [{ id: 'student-management', label: 'Student Management', icon: Users }]
      : []),
  ]

  const navigate = (page) => {
    setActivePage(page)
    if (page !== 'messages') setPersonalAIRequest(null)
    setMobileMenuOpen(false)
  }

  const handleAskPersonalAI = (prompt) => {
    setPersonalAIRequest((current) => ({ id: (current?.id || 0) + 1, prompt }))
    setActivePage('messages')
    setMobileMenuOpen(false)
  }

  const handlePersonalAIRequestHandled = useCallback(() => {
    setPersonalAIRequest(null)
  }, [])

  const handleAuth = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    try {
      if (isRegistering) {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match!')
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters!')
        }
        const res = await api.register({
          email: email.trim(),
          username: email.split('@')[0],
          fullName: fullName.trim() || (userRole === 'FACULTY' ? 'Prof. Faculty' : 'Student User'),
          password,
          role: userRole,
          department: department.trim(),
          college: college.trim(),
        })
        localStorage.setItem('cc_auth_token', res.token)
        localStorage.setItem('cc_auth_user', JSON.stringify(res.user))
        setAuthUser(res.user)
        setUserRole(res.user.role)
        setIsLoggedIn(true)
        setActivePage('messages')
      } else {
        const res = isAdminLogin
          ? await api.adminLogin(email.trim(), password)
          : await api.login(email.trim(), password)
        localStorage.setItem('cc_auth_token', res.token)
        localStorage.setItem('cc_auth_user', JSON.stringify(res.user))
        setAuthUser(res.user)
        setUserRole(res.user.role)
        setIsLoggedIn(true)
        setActivePage(res.user.role === 'ADMIN' ? 'admin' : 'messages')
      }
    } catch (err) {
      setAuthError(err.message || 'Authentication failed. Please check credentials.')
    } finally {
      setAuthLoading(false)
    }
  }

  const quickLoginAs = async (emailToUse) => {
    setAuthLoading(true)
    setAuthError('')
    try {
      const res = await api.login(emailToUse, 'college123')
      localStorage.setItem('cc_auth_token', res.token)
      localStorage.setItem('cc_auth_user', JSON.stringify(res.user))
      setAuthUser(res.user)
      setUserRole(res.user.role)
      setIsLoggedIn(true)
      setActivePage('messages')
      connectSocket()
      setShowQuickSwitchMenu(false)
    } catch (err) {
      setAuthError(err.message || 'Quick login failed')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('cc_auth_token')
    localStorage.removeItem('cc_auth_user')
    disconnectSocket()
    setAuthUser(null)
    setUserRole('STUDENT')
    setIsAdminLogin(false)
    setIsLoggedIn(false)
    setShowQuickSwitchMenu(false)
    setMobileMenuOpen(false)
  }

  const handleMarkAllNotifsRead = async () => {
    try {
      await api.markAllNotificationsRead()
      setRealNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadNotifCount(0)
    } catch (e) {
      console.error(e)
    }
  }

  const handleTeacherUpload = async (e) => {
    e.preventDefault()

    if (!newResourceTitle.trim() || !newResourceSubject || !newResourceFile) {
      alert('Choose a subject, enter a title, and select a resource file.')
      return
    }

    setResourceUploading(true)
    try {
      const { resource } = await api.uploadAcademicResource({
        title: newResourceTitle.trim(),
        category: newResourceType,
        subjectId: newResourceSubject,
      }, newResourceFile)
      if (!resource?.id) throw new Error('The server did not confirm the resource upload.')
      const savedResource = {
        id: resource.id,
        title: resource.title,
        description: resource.description || '',
        type: resource.category,
        format: resource.fileFormat,
        size: resource.fileSize || '',
        downloads: resource.downloads || 0,
        uploadedBy: resource.uploader?.fullName || displayName,
        date: new Date(resource.createdAt).toLocaleDateString(),
        fileUrl: resource.fileUrl,
      }
      setCourses((prevCourses) => prevCourses.map((course) => {
        if (course.id !== newResourceSubject) return course
        const updatedResources = [savedResource, ...course.resources]
        return {
          ...course,
          status: `${updatedResources.length} Notes`,
          progress: Math.min(100, updatedResources.length * 35),
          resources: updatedResources,
        }
      }))
      setNewResourceTitle('')
      setNewResourceFile(null)
      setShowUploadModal(false)
      alert(`Resource uploaded successfully to the ${newResourceType} vault.`)
    } catch (error) {
      alert(`Resource upload failed: ${error.message}`)
    } finally {
      setResourceUploading(false)
    }
  }

  const toggleLike = async (id) => {
    setPostActionError('')
    try {
      const result = await api.toggleLike(id)
      setPosts((current) => current.map((post) => (
        post.id === id
          ? { ...post, liked: result.liked, likes: result.likesCount }
          : post
      )))
    } catch (error) {
      setPostActionError(error.message || 'Could not update the like. Please try again.')
    }
  }

  const toggleSave = async (id) => {
    setPostActionError('')
    try {
      const result = await api.toggleSave(id)
      setPosts((current) => current.map((post) => (
        post.id === id ? { ...post, saved: result.saved } : post
      )))
    } catch (error) {
      setPostActionError(error.message || 'Could not save the post. Please try again.')
    }
  }

  const handleDeletePost = async (id) => {
    if (deletingPostIds.has(id) || !window.confirm('Delete this post? This cannot be undone.')) return

    setPostActionError('')
    setDeletingPostIds((current) => new Set(current).add(id))
    try {
      const result = await api.deletePost(id)
      if (result.success !== true) throw new Error('The server did not confirm that the post was deleted.')

      postsRequestRef.current += 1
      setPostsLoading(false)
      setPosts((current) => current.filter((post) => post.id !== id))
    } catch (error) {
      setPostActionError(error.message || 'Could not delete the post. Please try again.')
    } finally {
      setDeletingPostIds((current) => {
        const next = new Set(current)
        next.delete(id)
        return next
      })
    }
  }

  const addComment = async (id) => {
    const text = (commentInputs[id] || '').trim()
    if (!text || commentSubmitting[id]) return

    setPostActionError('')
    setCommentSubmitting((current) => ({ ...current, [id]: true }))
    try {
      const result = await api.addComment(id, text)
      if (!result.comment) throw new Error('The server did not confirm the comment.')
      setPosts((current) => current.map((post) => (
        post.id === id
          ? { ...post, comments: [...post.comments, result.comment] }
          : post
      )))
      setCommentInputs((current) => ({ ...current, [id]: '' }))
    } catch (error) {
      setPostActionError(error.message || 'Could not add your comment. Please try again.')
    } finally {
      setCommentSubmitting((current) => ({ ...current, [id]: false }))
    }
  }

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setCreatePostError('Choose a JPG, JPEG, PNG, or WebP image.')
      e.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setCreatePostError('Images must be 5 MB or smaller.')
      e.target.value = ''
      return
    }

    setCreatePostError('')
    setNewImage(file)
    postPreviewReaderRef.current?.abort()
    const reader = new FileReader()
    postPreviewReaderRef.current = reader
    reader.onload = () => {
      if (postPreviewReaderRef.current === reader) setNewImagePreview(String(reader.result))
    }
    reader.onerror = () => {
      if (postPreviewReaderRef.current === reader) setCreatePostError('Could not preview the selected image.')
    }
    reader.readAsDataURL(file)
  }

  const createPost = async (e) => {
    e.preventDefault()

    if (!newCaption.trim() && !newImage) {
      setCreatePostError('Add a caption or select an image to create a post.')
      return
    }

    const formData = new FormData()
    formData.append('caption', newCaption.trim())
    formData.append('location', college.trim())
    if (newImage) formData.append('image', newImage)

    setPostSubmitting(true)
    setCreatePostError('')
    try {
      const result = await api.createPost(formData)
      if (!result.post?.id) throw new Error('The server did not confirm that the post was created.')

      postsRequestRef.current += 1
      setPosts((current) => [result.post, ...current]
        .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt)))
      setNewCaption('')
      setNewImage(null)
      setNewImagePreview('')
      setShowPostVibes(false)
      postPreviewReaderRef.current?.abort()
      postPreviewReaderRef.current = null
      setShowCreatePost(false)
      setFeedMode('social')
      setActivePage('home')
      setMobileMenuOpen(false)
    } catch (error) {
      setCreatePostError(error.message || 'Could not create your post. Please try again.')
    } finally {
      setPostSubmitting(false)
    }
  }

  const handleAvatarSelection = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarError('Choose a JPG, JPEG, PNG, or WebP image.')
      e.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Profile pictures must be 5 MB or smaller.')
      e.target.value = ''
      return
    }

    setAvatarError('')
    setSelectedAvatar(file)
    avatarPreviewReaderRef.current?.abort()
    const reader = new FileReader()
    avatarPreviewReaderRef.current = reader
    reader.onload = () => {
      if (avatarPreviewReaderRef.current === reader) setAvatarPreview(String(reader.result))
    }
    reader.onerror = () => {
      if (avatarPreviewReaderRef.current === reader) setAvatarError('Could not preview the selected image.')
    }
    reader.readAsDataURL(file)
  }

  const saveAvatar = async () => {
    if (!selectedAvatar || !avatarPreview || avatarUploading) return

    setAvatarUploading(true)
    setAvatarError('')
    try {
      const result = await api.uploadAvatar(selectedAvatar)
      if (!result.user?.avatarUrl) {
        throw new Error('The server did not confirm the profile picture update.')
      }

      const updatedUser = { ...authUser, ...result.user }
      setAuthUser(updatedUser)
      localStorage.setItem('cc_auth_user', JSON.stringify(updatedUser))
      setPosts((current) => current.map((post) => ({
        ...post,
        ...(post.userId === updatedUser.id ? { avatar: updatedUser.avatarUrl } : {}),
        comments: post.comments.map((comment) => (
          comment.userId === updatedUser.id
            ? { ...comment, avatar: updatedUser.avatarUrl }
            : comment
        )),
      })))
      setSelectedAvatar(null)
      setAvatarPreview('')
      avatarPreviewReaderRef.current?.abort()
      avatarPreviewReaderRef.current = null
    } catch (error) {
      setAvatarError(error.message || 'Could not update your profile picture. Please try again.')
    } finally {
      setAvatarUploading(false)
    }
  }

  // Filter courses, notes & timetable based on search
  const normalizedSearchQuery = searchQuery.trim().toLowerCase()
  const filteredCourses = courses.flatMap((course) => {
    if (!normalizedSearchQuery) return [course]

    const matchesCourse = [course.title, course.code, course.description, course.department, course.semester]
      .some((value) => String(value || '').toLowerCase().includes(normalizedSearchQuery))
    const matchingResources = course.resources.filter((resource) =>
      `${resource.title} ${resource.description || ''} ${resource.type} ${resource.format} ${resource.uploadedBy}`
        .toLowerCase()
        .includes(normalizedSearchQuery)
    )

    return matchesCourse
      ? [course]
      : matchingResources.length
        ? [{ ...course, resources: matchingResources }]
        : []
  })
  const matchingResources = normalizedSearchQuery
    ? courses.flatMap((course) =>
        course.resources
          .filter((resource) =>
            `${resource.title} ${resource.description || ''} ${resource.type} ${resource.format} ${resource.uploadedBy} ${course.title} ${course.code}`
              .toLowerCase()
              .includes(normalizedSearchQuery)
          )
          .map((resource) => ({
            ...resource,
            courseId: course.id,
            courseTitle: course.title,
            courseCode: course.code,
            courseObject: course,
          }))
      )
    : []
  const userPosts = posts.filter((post) => post.userId === authUser?.id)
  const userPostLikes = userPosts.reduce((total, post) => total + Number(post.likes || 0), 0)
  const userPostComments = userPosts.reduce((total, post) => total + (post.comments?.length || 0), 0)
  const completedQuizModules = new Set(
    (learningDashboard?.quizAttempts || []).map((attempt) => attempt.quizId)
  ).size
  const quizModuleCount = unixQuizzes.length
  const progressPercent = quizModuleCount
    ? Math.min(100, Math.round((completedQuizModules / quizModuleCount) * 100))
    : 0
  const studentsToShow = students
    .filter((student) => student.id !== authUser?.id)
    .sort((first, second) => {
      const statusOrder = { ONLINE: 0, AWAY: 1, OFFLINE: 2 }
      return (statusOrder[first.status] ?? 3) - (statusOrder[second.status] ?? 3)
        || first.fullName.localeCompare(second.fullName)
    })
    .slice(0, 5)
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const semesterOptions = ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem']
  const activeTimetable = scheduleData.semester === activeScheduleSemester
    ? scheduleData.timetable
    : (learningDashboard?.timetable || [])
  const matchingSchedule = normalizedSearchQuery
    ? activeTimetable.filter((entry) => {
        const dayName = weekdays[entry.dayOfWeek - 1] || ''
        return `${entry.subject} ${entry.room} ${dayName} ${entry.startTime}`
          .toLowerCase()
          .includes(normalizedSearchQuery)
      })
    : []
  const normalizedScheduleSearch = scheduleSearch.trim().toLowerCase()
  const filteredTimetable = normalizedScheduleSearch
    ? activeTimetable.filter((entry) => {
        const dayName = weekdays[entry.dayOfWeek - 1] || ''
        return `${entry.subject} ${entry.room} ${dayName} ${entry.startTime}`
          .toLowerCase()
          .includes(normalizedScheduleSearch)
      })
    : activeTimetable
  const timetableByDay = filteredTimetable.reduce((groups, entry) => {
    const day = weekdays[entry.dayOfWeek - 1] || 'Other'
    groups[day] = [...(groups[day] || []), entry]
    return groups
  }, {})
  const [todayJsDay] = useState(() => new Date().getDay())
  const todayWeekdayName = todayJsDay >= 1 && todayJsDay <= 6 ? weekdays[todayJsDay - 1] : null
  const todaysClasses = todayJsDay >= 1 && todayJsDay <= 6
    ? activeTimetable.filter((entry) => entry.dayOfWeek === todayJsDay)
    : []
  const vaultCategories = [
    { id: 'ALL', label: 'All' },
    { id: 'NOTES', label: 'Notes' },
    { id: 'QUESTION_PAPER', label: 'Question Papers' },
    { id: 'LAB_MANUAL', label: 'Lab Manuals' },
    { id: 'SYLLABUS', label: 'Syllabus' },
  ]
  const normalizedVaultSearch = vaultSearch.trim().toLowerCase()
  const filteredVaultCourses = courses
    .map((course) => {
      const courseMatches = !normalizedVaultSearch || [course.title, course.code, course.department, course.semester]
        .some((value) => String(value || '').toLowerCase().includes(normalizedVaultSearch))
      const resources = course.resources.filter((resource) => {
        const categoryMatches = vaultCategory === 'ALL'
          || String(resource.type || '').toUpperCase() === vaultCategory
        const queryMatches = courseMatches || `${resource.title} ${resource.description || ''} ${resource.type} ${resource.uploadedBy}`
          .toLowerCase()
          .includes(normalizedVaultSearch)
        return categoryMatches && queryMatches
      })
      return { ...course, resources }
    })
    .filter((course) =>
      vaultCategory === 'ALL' && !normalizedVaultSearch
        ? true
        : course.resources.length > 0
    )

  // ==========================================
  // LOGIN AND REGISTRATION SCREEN
  // ==========================================
  if (!isLoggedIn) {
    return (
      <div className="login-page" data-theme={theme}>
        <div className="login-atmosphere" aria-hidden="true">
          <span className="login-bubble login-bubble-one" />
          <span className="login-bubble login-bubble-two" />
          <span className="login-bubble login-bubble-three" />
          <span className="login-bubble login-bubble-four" />
          <span className="login-bubble login-bubble-five" />
          <span className="login-bubble login-bubble-six" />
          <span className="login-bubble login-bubble-seven" />
          <span className="login-glint login-glint-one" />
          <span className="login-glint login-glint-two" />
          <span className="login-glint login-glint-three" />
          <span className="login-glint login-glint-four" />
          <span className="login-glint login-glint-five" />
        </div>
        {/* Animated Mascots Preserved */}
        <div className="cute-pets" aria-hidden="true">
          <div className="white-cat" title="College Connect Mascot">
            <span className="kitty-ears">♡</span>
            <span className="kitty-face">ᴗ ᴗ</span>
            <span className="kitty-nose">ᴥ</span>
            <span className="kitty-tail" />
          </div>
          <div className="cute-owl" title="Study Buddy">
            <span className="owl-ears" />
            <span className="owl-eyes">
              <span>●</span>
              <span>●</span>
            </span>
            <span className="owl-beak">▼</span>
            <span className="owl-wing" />
          </div>
        </div>

        <div className="login-card">
          <img
            src="/cc-logo.png"
            alt="College Connect C.C logo"
            className="college-logo"
          />

          <h1>College Connect</h1>
          <p className="subtitle">Connect. Share. Learn. Belong.</p>

          {!isAdminLogin && (
            <div className="role-switch-container">
              <button
                type="button"
                className={`role-tab ${userRole === 'STUDENT' ? 'active' : ''}`}
                onClick={() => setUserRole('STUDENT')}
              >
                <BookOpen size={16} aria-hidden="true" />
                <span>Student Portal</span>
              </button>
              <button
                type="button"
                className={`role-tab ${userRole === 'FACULTY' ? 'active' : ''}`}
                onClick={() => setUserRole('FACULTY')}
              >
                <GraduationCap size={16} aria-hidden="true" />
                <span>Faculty / Teacher</span>
              </button>
            </div>
          )}

          {!isRegistering && (
            <button
              type="button"
              className="admin-login-switch"
              onClick={() => {
                setIsAdminLogin((current) => !current)
                setUserRole(isAdminLogin ? 'STUDENT' : 'ADMIN')
                setAuthError('')
                setPassword('')
              }}
            >
              {isAdminLogin ? <BookOpen size={16} /> : <ShieldCheck size={16} />}
              {isAdminLogin ? 'Back to student / faculty login' : 'Administrator login'}
            </button>
          )}

          <h2>
            {isAdminLogin
              ? 'Administrator Sign In'
              : isRegistering
              ? `Create ${userRole === 'FACULTY' ? 'Faculty' : 'Student'} Account`
              : `Welcome Back, ${userRole === 'FACULTY' ? 'Professor!' : 'Pal!'}`}
          </h2>

          {isAdminLogin && import.meta.env.DEV && (
            <p className="admin-dev-hint">Development demo: admin / admin123</p>
          )}

          {authError && <div className="cc-error-box cc-mb-2">{authError}</div>}

          <form onSubmit={handleAuth}>
            {isRegistering && (
              <>
                <input
                  placeholder={userRole === 'FACULTY' ? 'Full Name (e.g. Prof. Ramesh)' : 'Full Name (e.g. Aarav Sharma)'}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />

                <input
                  placeholder="College Name"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  required
                />

                <input
                  placeholder="Department (e.g. Computer Science)"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                />
              </>
            )}

            <input
              type={isAdminLogin ? 'text' : 'email'}
              placeholder={isAdminLogin
                ? 'Administrator username or email'
                : userRole === 'FACULTY'
                  ? 'Faculty Email (e.g. ramesh@vtu.edu)'
                  : 'College Student Email (e.g. aarav@vtu.edu)'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="login-password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder={isAdminLogin ? 'Administrator password' : 'Password (Default: college123)'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-visibility-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {isRegistering && (
              <div className="login-password-field">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-visibility-toggle"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            )}

            {!isRegistering && (
              <div className="login-options">
                <label>
                  <input type="checkbox" defaultChecked />
                  Remember me
                </label>

                <a
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault()
                    alert('Password recovery link sent to your college email!')
                  }}
                >
                  Forgot password?
                </a>
              </div>
            )}

            <button type="submit" className="login-submit-btn" disabled={authLoading}>
              {authLoading
                ? 'Connecting...'
                : isRegistering
                ? 'Create Account'
                : isAdminLogin
                  ? 'Log In as Administrator'
                  : `Log In as ${userRole === 'FACULTY' ? 'Faculty' : 'Student'}`}
            </button>
          </form>

          {!isAdminLogin && <details className="demo-accounts-box">
            <summary className="demo-accounts-summary">
              <Sparkles size={15} aria-hidden="true" />
              <span>Quick demo access</span>
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <div className="demo-accounts-grid">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="demo-account-chip"
                  onClick={() => quickLoginAs(acc.email)}
                  disabled={authLoading}
                >
                  <strong>{acc.name}</strong>
                  <small>{acc.tag}</small>
                </button>
              ))}
            </div>
          </details>}

          <p className="signup-text">
            {isAdminLogin
              ? 'Administrator access is limited to authorized accounts.'
              : isRegistering
              ? 'Already have an account? '
              : "Don't have an account? "}

            {!isAdminLogin && (
              <a
                href="#switch"
                onClick={(e) => {
                  e.preventDefault()
                  setIsRegistering(!isRegistering)
                  setPassword('')
                  setConfirmPassword('')
                  setAuthError('')
                }}
              >
                {isRegistering ? 'Log In' : 'Register'}
              </a>
            )}
          </p>
        </div>

        {showTideIntro && (
          <div
            className="login-tide-intro"
            aria-hidden="true"
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget) setShowTideIntro(false)
            }}
          >
            <svg className="tide-water" viewBox="0 0 1440 900" preserveAspectRatio="none">
              <defs>
                <linearGradient id="tide-water-gradient" x1="0" y1="0" x2="0.6" y2="1">
                  <stop offset="0%" stopColor="#18A45B" />
                  <stop offset="55%" stopColor="#52C878" />
                  <stop offset="100%" stopColor="#107744" />
                </linearGradient>
              </defs>
              <path
                className="tide-wave-shadow"
                d="M0 900V520c117-24 177-107 239-230C315 139 430 128 508 217c79 91 77 223 177 303 174 140 422-79 755-2v382H0Z"
              />
              <path
                className="tide-wave-body"
                d="M0 900V555c117-24 177-107 239-230C315 174 430 163 508 252c79 91 77 223 177 303 174 140 422-79 755-2v347H0Z"
              />
              <path
                className="tide-wave-curl"
                d="M294 342c47-97 127-127 196-63 47 44 63 119 91 181-46-42-58-97-99-134-53-49-108-29-146 30-42 65-66 138-156 190 55-56 81-131 114-204Z"
              />
              <path
                className="tide-wave-foam"
                d="M0 526c109-25 163-107 221-220 62-122 170-174 263-106 50 37 74 100 94 164-37-55-56-117-102-149-69-48-145-2-194 89C221 432 165 523 0 562Z"
              />
              <path
                className="tide-wave-detail"
                d="M26 538c102-29 152-112 207-220m-112 239c88-44 121-112 164-195m-8-26c48-71 108-85 154-46 29 25 44 64 57 101"
              />
              <path
                className="tide-wave-ripples"
                d="M74 590c96-15 172-73 235-166m-167 188c115-21 185-81 249-172m-176 195c111-9 192-58 271-146m72 126c161 38 321 1 489-66m-397 104c174 28 324-8 480-71"
              />
              <path
                className="tide-wave-scroll"
                d="M345 331c29-60 79-88 126-60 28 17 39 53 49 86-24-35-42-58-65-59-37-1-55 42-34 67 16 19 43 14 48-6 4-14-8-27-21-22"
              />
              <path
                className="tide-wave-spray"
                d="M452 181c12-25 27-44 46-54m-25 79c19-34 40-57 67-69m-28 101c19-24 36-40 58-47"
              />
              <circle className="tide-bubble tide-bubble-one" cx="560" cy="540" r="11" />
              <circle className="tide-bubble tide-bubble-two" cx="630" cy="580" r="7" />
              <circle className="tide-bubble tide-bubble-three" cx="500" cy="492" r="6" />
            </svg>
            <span className="tide-splash tide-splash-one" />
            <span className="tide-splash tide-splash-two" />
            <span className="tide-splash tide-splash-three" />
            <span className="tide-splash tide-splash-four" />
            <img className="tide-brand" src="/cc-logo.png" alt="" />
          </div>
        )}
      </div>
    )
  }

  // ==========================================
  // MAIN APPLICATION DASHBOARD
  // ==========================================
  return (
    <div className="app-layout" data-theme={theme}>
      {mobileMenuOpen && (
        <button
          type="button"
          className="mobile-drawer-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* LEFT NAVIGATION SIDEBAR */}
      <aside
        id="mobile-navigation"
        className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}
        ref={drawerRef}
        role={mobileMenuOpen ? 'dialog' : undefined}
        aria-modal={mobileMenuOpen || undefined}
        aria-label="Main navigation"
      >
        <button
          type="button"
          className="mobile-drawer-close"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        >
          <X size={22} />
        </button>

        <div className="brand" onClick={() => navigate('home')}>
          <img src="/cc-logo.png" alt="College Connect logo" />
          <div>
            <strong>College Connect</strong>
            <span>CAMPUS LEARNING & SOCIAL</span>
          </div>
        </div>

        {/* Role Identity Tag */}
        <div className="user-role-badge">
          {userRole === 'ADMIN' ? (
            <span className="badge-admin">
              <ShieldCheck size={15} /> Administrator
            </span>
          ) : userRole === 'FACULTY' ? (
            <span className="badge-faculty">
              <Award size={15} /> Verified Faculty
            </span>
          ) : (
            <span className="badge-student">
              <GraduationCap size={15} /> Student
            </span>
          )}
        </div>

        <div className="sidebar-section-label">MENU</div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${activePage === id ? 'active' : ''}`}
              onClick={() => navigate(id)}
              aria-current={activePage === id ? 'page' : undefined}
            >
              <Icon size={20} />
              <span>{label}</span>
              {id === 'home' && <span className="nav-pip" />}
              {id === 'vault' && (
                <span className="vault-pill">Vault</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-section-label">ACADEMICS</div>
        <nav className="sidebar-nav" aria-label="Academic navigation">
          <button
            className={`nav-item ${activePage === 'academic' ? 'active' : ''}`}
            onClick={() => navigate('academic')}
            aria-current={activePage === 'academic' ? 'page' : undefined}
          >
            <ClipboardCheck size={20} />
            <span>Academic Hub</span>
          </button>
        </nav>

        <div className="sidebar-section-label">COMMUNITY CHANNELS</div>

        <div className="sidebar-channels">
          {communities.map((channel) => (
            <button
              key={channel.id}
              className={activeChannel === channel.name ? 'active-channel' : ''}
              onClick={() => {
                setActiveChannel(channel.name)
                navigate('communities')
              }}
            >
              <Hash size={16} />
              {channel.name}
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <img src={myAvatar} alt="" className="avatar" />
          <div className="sidebar-user-info">
            <strong>{displayName}</strong>
            <small className="sidebar-user-status">
              {userRole === 'ADMIN' ? 'Administrator' : userRole === 'FACULTY' ? 'Professor' : 'Student'} ·
              <span className={`account-status account-status-${(authUser?.status || 'OFFLINE').toLowerCase()}`}>
                <span className="account-status-dot" aria-hidden="true" />
                {(authUser?.status || 'Offline').toLowerCase()}
              </span>
            </small>
          </div>
          <button
            className="icon-button"
            title="Log out"
            aria-label="Log out"
            onClick={handleLogout}
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* MAIN SCREEN AREA */}
      <div className="main-area">
        {/* RESPONSIVE TOP HEADER / APP BAR */}
        <header className="feed-header-bar">
          <div className="header-user-profile">
            <button
              className="icon-button mobile-menu"
              ref={menuToggleRef}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <div className="avatar-ring-container" onClick={() => navigate('profile')}>
              <img src={myAvatar} alt={displayName} className="header-avatar" />
            </div>

            <div className="header-greeting-box">
              <span className="greeting-sub">Hello,</span>
              <h2 className="greeting-name">{displayName.split(' ')[0]}</h2>
            </div>
          </div>

          <div className="header-action-group">
            {/* Quick Demo Switcher for Pair Testing */}
            <div className="profile-switcher-wrapper">
              <button
                type="button"
                className="profile-switcher-btn"
                onClick={() => setShowQuickSwitchMenu(!showQuickSwitchMenu)}
                title="Switch User Role to test real-time communication"
              >
                <RefreshCw size={13} className="text-emerald-400" />
                <span className="role-user-name">{displayName}</span>
                <span className={`cc-role-badge ${authUser?.role === 'ADMIN' ? 'badge-admin' : authUser?.role === 'FACULTY' ? 'badge-faculty' : 'badge-student'}`}>
                  {authUser?.role === 'ADMIN' ? 'Admin' : authUser?.role === 'FACULTY' ? 'Faculty' : 'Student'}
                </span>
              </button>

              {showQuickSwitchMenu && (
                <div className="quick-switch-dropdown">
                  <div className="dropdown-header">Switch User / Test Roles:</div>
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className={`switch-item ${authUser?.email === acc.email ? 'current' : ''}`}
                      onClick={() => quickLoginAs(acc.email)}
                    >
                      <span className="switch-name">{acc.name}</span>
                      <small className="switch-tag">{acc.tag}</small>
                    </button>
                  ))}
                  <div className="dropdown-divider" />
                  <button type="button" className="switch-item logout" onClick={handleLogout}>
                    <LogOut size={14} />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>

            {/* Faculty Exclusive Upload Button */}
            {userRole === 'FACULTY' ? (
              <button
                className="faculty-upload-trigger-btn"
                onClick={() => setShowUploadModal(true)}
              >
                <UploadCloud size={18} />
                <span>Upload Notes / Papers</span>
              </button>
            ) : (
              <button
                className="feed-switch-btn"
                onClick={() => {
                  setFeedMode(feedMode === 'learning' ? 'social' : 'learning')
                  navigate('home')
                }}
                title={`Viewing ${feedMode === 'learning' ? 'Learning & Vault' : 'Campus Moments'}. Click to switch feeds.`}
              >
                {feedMode === 'learning' ? (
                  <>
                    <BookOpen size={16} />
                    <span>Learning &amp; Vault</span>
                  </>
                ) : (
                  <>
                    <Camera size={16} />
                    <span>Campus Moments</span>
                  </>
                )}
              </button>
            )}

            <button
              className="notification-bell-btn"
              onClick={() => navigate('notifications')}
              aria-label="Notifications"
            >
              <Bell size={21} />
              {unreadNotifCount > 0 && (
                <span className="bell-red-badge">{unreadNotifCount}</span>
              )}
            </button>
          </div>
        </header>

        {/* FEED / CONTENT CONTAINER */}
        <div className={`dashboard-content ${activePage === 'messages' ? 'communication-page' : ''}`}>
          <main className="content-column">

            {activePage === 'academic' && <AcademicHub currentUser={authUser} />}
            {activePage === 'admin' && authUser?.role === 'ADMIN' && (
              <AdminDashboard currentUser={authUser} onNavigate={navigate} />
            )}
            {activePage === 'student-management' && authUser?.role === 'FACULTY' && (
              <AdminDashboard currentUser={authUser} onNavigate={navigate} />
            )}

            {/* ======================================================== */}
            {/* HOME VIEW: EXACT RECREATION OF USER'S INSPIRATION DESIGN */}
            {/* ======================================================== */}
            {activePage === 'home' && (
              <>
                {/* SEARCH BAR (Matching mockup: "Search subjects, notes, or ask AI...") */}
                <div className="modern-search-bar">
                  <Search size={19} className="search-icon-svg" />
                  <input
                    type="text"
                    placeholder="Search subjects, notes, or ask AI..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !coursesLoading && normalizedSearchQuery && filteredCourses.length === 0) {
                        event.preventDefault()
                        handleAskPersonalAI(searchQuery.trim())
                      }
                    }}
                  />
                  {searchQuery && (
                    <button
                      className="search-clear-btn"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery('')}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                {normalizedSearchQuery && (
                  <section className="home-search-results" aria-label="Search results">
                    <div className="home-search-results-header">
                      <div>
                        <strong>Search results for &ldquo;{searchQuery.trim()}&rdquo;</strong>
                        <small>
                          {matchingResources.length} notes · {matchingSchedule.length} classes · {filteredCourses.length} subjects
                        </small>
                      </div>
                      <button
                        type="button"
                        className="ask-ai-inline-btn"
                        onClick={() => handleAskPersonalAI(searchQuery.trim())}
                      >
                        <Sparkles size={14} />
                        <span>Ask Personal AI</span>
                      </button>
                    </div>

                    {matchingResources.length > 0 && (
                      <div className="search-result-group">
                        <h4>Notes &amp; Study Materials</h4>
                        <div className="search-result-list">
                          {matchingResources.map((res) => (
                            <div className="search-result-item" key={res.id}>
                              <div className="search-result-icon">
                                <FileText size={18} />
                              </div>
                              <div className="search-result-copy">
                                <strong>{res.title}</strong>
                                <span>
                                  {res.courseCode} · {res.courseTitle} · {res.type} · {res.size || res.format} · {res.uploadedBy}
                                </span>
                              </div>
                              <div className="search-result-actions">
                                <a
                                  className="download-pill-btn"
                                  href={getFullMediaUrl(res.fileUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => api.recordResourceDownload(res.id).catch(() => {})}
                                >
                                  <Download size={14} />
                                  <span>Open PDF</span>
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {matchingSchedule.length > 0 && (
                      <div className="search-result-group">
                        <h4>Matching Timetable Classes</h4>
                        <div className="search-result-list">
                          {matchingSchedule.map((entry) => (
                            <div className="search-result-item" key={entry.id}>
                              <div className="search-result-icon">
                                <Calendar size={18} />
                              </div>
                              <div className="search-result-copy">
                                <strong>{entry.subject}</strong>
                                <span>
                                  {weekdays[entry.dayOfWeek - 1] || 'Class'} · {entry.startTime}–{entry.endTime} · {entry.room}
                                </span>
                              </div>
                              <button
                                type="button"
                                className="open-vault-btn"
                                onClick={() => navigate('schedule')}
                              >
                                <span>Timetable</span>
                                <ChevronRight size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {matchingResources.length === 0 && matchingSchedule.length === 0 && filteredCourses.length === 0 && (
                      <p className="search-no-match">
                        No matching notes, subjects, or timetable classes found. Click <strong>Ask Personal AI</strong> above to search study help!
                      </p>
                    )}
                  </section>
                )}

                {/* 1. LEARNING FEED (Matching the exact mobile UI screenshot) */}
                {feedMode === 'learning' && (
                  <div className="learning-feed-view">
                    {/* FEATURED HERO CARD: "YOUR LEARNING JOURNEY" */}
                    <div className="learning-hero-card">
                      <div className="hero-content-col">
                        <span className="hero-tag">YOUR LEARNING JOURNEY</span>
                        <h1 className="hero-title">
                          Learn today, <br />
                          build tomorrow
                        </h1>
                        <p className="hero-desc">
                          Study smarter with personalized plans, resources and AI support.
                        </p>

                        <button
                          className="continue-btn"
                          disabled={!courses.length}
                          onClick={() => {
                            if (courses[0]) {
                              setSelectedCourse(courses[0])
                              setShowCourseDrawer(true)
                            }
                          }}
                        >
                          <span>Continue learning</span>
                          <ArrowRight size={16} />
                        </button>
                      </div>

                      {/* Subtle academic accent */}
                      <div className="hero-visual-col" aria-hidden="true">
                        <div className="hero-campus-mark">
                          <GraduationCap size={52} strokeWidth={1.5} />
                        </div>
                      </div>

                      {/* Progress Bar at bottom of card */}
                      <div className="hero-card-progress">
                        <div className="hero-progress-track">
                          <div
                            className="hero-progress-bar"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <span className="hero-progress-label">
                          {learningDashboardError
                            ? 'Progress unavailable'
                            : !learningDashboard
                              ? 'Loading progress...'
                              : quizModuleCount
                                ? `${completedQuizModules} / ${quizModuleCount} modules`
                                : `${completedQuizModules} completed modules`}
                        </span>
                      </div>
                    </div>

                    {/* QUICK FILTER CHIPS (Learn, Visual, Focus) */}
                    <div className="quick-chips-row">
                      <button
                        className="chip-button"
                        onClick={() => navigate('vault')}
                      >
                        <div className="chip-icon-box blue-chip">
                          <BookOpen size={16} />
                        </div>
                        <span className="chip-label">Learn</span>
                        <ChevronRight size={15} className="chip-arrow" />
                      </button>

                      <button
                        className="chip-button"
                        onClick={() => setFeedMode('social')}
                      >
                        <div className="chip-icon-box green-chip">
                          <Eye size={16} />
                        </div>
                        <span className="chip-label">Visual</span>
                        <ChevronRight size={15} className="chip-arrow" />
                      </button>

                      <button
                        className="chip-button"
                        onClick={() => navigate('academic')}
                      >
                        <div className="chip-icon-box mint-chip">
                          <Target size={16} />
                        </div>
                        <span className="chip-label">Focus</span>
                        <ChevronRight size={15} className="chip-arrow" />
                      </button>
                    </div>

                    {/* "MY COURSES" SECTION HEADER */}
                    <div className="courses-section-header">
                      <h3>My Courses</h3>
                      <button
                        className="view-all-link"
                        onClick={() => navigate('vault')}
                      >
                        <span>View all</span>
                        <ChevronRight size={15} />
                      </button>
                    </div>

                    {/* COURSES CARDS (Horizontal Scroll / Grid) */}
                    <div className="courses-grid-container">
                      {coursesLoadError && <p className="academic-load-error" role="alert">{coursesLoadError}</p>}
                      {coursesLoading && <p className="academic-empty-state" role="status">Loading courses and notes...</p>}
                      {!coursesLoading && !courses.length && !coursesLoadError && !normalizedSearchQuery && (
                        <p className="academic-empty-state">No courses or uploaded resources are available yet.</p>
                      )}
                      {normalizedSearchQuery && !coursesLoading && !filteredCourses.length && !coursesLoadError && (
                        <div className="academic-empty-state">
                          <p>No courses or notes match “{searchQuery.trim()}”.</p>
                          <button
                            type="button"
                            className="view-all-link"
                            onClick={() => handleAskPersonalAI(searchQuery.trim())}
                          >
                            <Sparkles size={15} />
                            <span>Ask Personal AI</span>
                          </button>
                        </div>
                      )}
                      {filteredCourses.map((course) => (
                        <div
                          key={course.id}
                          className={`course-card ${course.colorScheme}`}
                          onClick={() => {
                            setSelectedCourse(course)
                            setShowCourseDrawer(true)
                          }}
                        >
                          <div className="course-card-top">
                            <div className="course-icon-square">
                              {course.icon === 'code' && <Code size={20} />}
                              {course.icon === 'cloud' && <Cloud size={20} />}
                              {course.icon === 'database' && <Database size={20} />}
                            </div>

                            <span className="status-pill">{course.status}</span>
                            <span className="course-doodle-icon">{course.doodle}</span>
                          </div>

                          <div className="course-card-content">
                            <h4 className="course-title">{course.title}</h4>
                            <p className="course-desc">{course.description}</p>
                          </div>

                          <div className="course-card-footer">
                            <div className="course-progress-track">
                              <div
                                className="course-progress-fill"
                                style={{ width: `${course.progress}%` }}
                              />
                            </div>
                            <span className="course-percent">{course.progress}%</span>
                          </div>

                          <div className="course-resources-footer">
                            <FileText size={13} />
                            <span>{course.resources.length} verified resources</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. CAMPUS SOCIAL MOMENTS (Instagram-style Posts & Stories) */}
                {feedMode === 'social' && (
                  <div className="social-feed-view">
                    {/* Quick post action instead of a non-functional stories placeholder. */}
                    <div className="stories">
                      <button
                        type="button"
                        className="story"
                        onClick={() => setShowCreatePost(true)}
                      >
                        <div className="story-ring own-story">
                          <img src={myAvatar} alt="" />
                        </div>
                        <span>Share a moment</span>
                      </button>
                    </div>

                    <div className="section-heading">
                      <h3>Campus Moments</h3>
                      <button
                        className="create-post-pill-btn"
                        onClick={() => setShowCreatePost(true)}
                      >
                        <PlusSquare size={16} />
                        <span>Share Post</span>
                      </button>
                    </div>

                    {postActionError && (
                      <p className="feed-error" role="alert">{postActionError}</p>
                    )}

                    {postsLoading ? (
                      <div className="feed-loading" role="status">Loading posts...</div>
                    ) : postError ? (
                      <div className="feed-error" role="alert">
                        <p>{postError}</p>
                        <button type="button" onClick={() => setFeedReloadKey((key) => key + 1)}>
                          Try again
                        </button>
                      </div>
                    ) : posts.length === 0 ? (
                      <div className="feed-empty-state">
                        <Camera size={36} />
                        <p>No campus posts yet. Be the first to share a moment.</p>
                      </div>
                    ) : (
                      posts.map((post) => (
                        <article className="post-card" key={post.id}>
                          <div className="post-header">
                            <img
                              src={getFullMediaUrl(post.avatar) || getDefaultAvatar(post.user, post.userRole)}
                              alt={`${post.user}'s profile`}
                              className="avatar"
                            />

                            <div className="post-author">
                              <strong>{post.user}</strong>
                              <small>@{post.username}</small>
                              <span>
                                {post.location} ·{' '}
                                <time dateTime={post.createdAt}>
                                  {post.createdAt ? new Date(post.createdAt).toLocaleString() : post.time}
                                </time>
                              </span>
                            </div>

                            {(post.userId === authUser?.id || authUser?.role === 'ADMIN') && (
                              <button
                                type="button"
                                className="post-delete-button"
                                onClick={() => handleDeletePost(post.id)}
                                disabled={deletingPostIds.has(post.id)}
                                aria-label="Delete post"
                                title={deletingPostIds.has(post.id) ? 'Deleting post' : 'Delete post'}
                              >
                                <Trash2 size={18} />
                              </button>
                            )}
                          </div>

                          {post.image && (
                            <img
                              src={getFullMediaUrl(post.image)}
                              alt={`Photo shared by ${post.user}`}
                              className="post-image"
                            />
                          )}

                          <div className="post-actions">
                            <div className="post-actions-left">
                              <button
                                type="button"
                                className={post.liked ? 'icon-button liked' : 'icon-button'}
                                onClick={() => toggleLike(post.id)}
                                aria-label={post.liked ? 'Unlike post' : 'Like post'}
                                aria-pressed={post.liked}
                              >
                                <Heart size={24} fill={post.liked ? 'currentColor' : 'none'} />
                              </button>

                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => document.getElementById(`comment-${post.id}`)?.focus()}
                                aria-label="Write a comment"
                              >
                                <MessageCircle size={24} />
                              </button>

                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => {
                                  if (navigator.share) {
                                    navigator.share({
                                      title: 'College Connect',
                                      text: post.caption,
                                    }).catch(() => {})
                                  } else {
                                    alert('Sharing is not supported in this browser.')
                                  }
                                }}
                                aria-label="Share post"
                              >
                                <Send size={22} />
                              </button>
                            </div>

                            <button
                              type="button"
                              className="icon-button"
                              onClick={() => toggleSave(post.id)}
                              aria-label={post.saved ? 'Unsave post' : 'Save post'}
                              aria-pressed={post.saved}
                            >
                              <Bookmark
                                size={22}
                                fill={post.saved ? 'currentColor' : 'none'}
                              />
                            </button>
                          </div>

                          <div className="post-details">
                            <strong>{Number(post.likes || 0).toLocaleString()} likes</strong>
                            {post.caption && (
                              <p>
                                <strong>@{post.username}</strong> {post.caption}
                              </p>
                            )}
                            <span className="comment-count">
                              {post.comments.length} comments
                            </span>

                            {post.comments.map((comment) => (
                              <div className="comment-line" key={comment.id}>
                                <img
                                  src={getFullMediaUrl(comment.avatar) || getDefaultAvatar(comment.user, comment.userRole)}
                                  alt=""
                                  className="comment-avatar"
                                />
                                <p><strong>{comment.user}</strong> {comment.text}</p>
                              </div>
                            ))}
                          </div>

                          <form
                            className="comment-form"
                            onSubmit={(e) => {
                              e.preventDefault()
                              addComment(post.id)
                            }}
                          >
                            <input
                              id={`comment-${post.id}`}
                              placeholder="Add a comment..."
                              value={commentInputs[post.id] || ''}
                              onChange={(e) =>
                                setCommentInputs((curr) => ({
                                  ...curr,
                                  [post.id]: e.target.value,
                                }))
                              }
                            />
                            <button type="submit" disabled={!commentInputs[post.id]?.trim() || commentSubmitting[post.id]}>
                              {commentSubmitting[post.id] ? 'Posting...' : 'Post'}
                            </button>
                          </form>
                        </article>
                      ))
                    )}
                  </div>
                )}
              </>
            )}

            {/* ======================================================== */}
            {/* ACADEMIC VAULT (Teacher Uploads & Question Papers) */}
            {/* ======================================================== */}
            {activePage === 'vault' && (
              <div className="page-panel">
                <div className="vault-header-row">
                  <div>
                    <h2 className="page-title">
                      <BookOpen size={21} aria-hidden="true" />
                      Academic Resource Vault
                    </h2>
                    <p>Verified notes, previous VTU question papers & lab manuals.</p>
                  </div>

                  {userRole === 'FACULTY' ? (
                    <button
                      className="primary-button"
                      onClick={() => setShowUploadModal(true)}
                    >
                      <UploadCloud size={18} />
                      <span>Upload New Resource</span>
                    </button>
                  ) : (
                    <span className="vault-info-tag">
                      <Lock size={14} /> Teacher Verified Only
                    </span>
                  )}
                </div>

                <div className="vault-filter-bar">
                  <div className="vault-search-input-wrap">
                    <Search size={17} aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="Search notes, question papers, subjects, or faculty..."
                      value={vaultSearch}
                      onChange={(e) => setVaultSearch(e.target.value)}
                    />
                    {vaultSearch && (
                      <button
                        type="button"
                        className="search-clear-btn"
                        aria-label="Clear vault search"
                        onClick={() => setVaultSearch('')}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  <div className="vault-category-pills" role="tablist" aria-label="Filter resource categories">
                    {vaultCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`vault-cat-pill ${vaultCategory === cat.id ? 'active' : ''}`}
                        onClick={() => setVaultCategory(cat.id)}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="vault-categories-grid">
                  {filteredVaultCourses.length === 0 ? (
                    <div className="academic-empty-state">
                      <p>No notes or materials match your current search/filter.</p>
                      {(vaultSearch || vaultCategory !== 'ALL') && (
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => {
                            setVaultSearch('')
                            setVaultCategory('ALL')
                          }}
                        >
                          Show all notes
                        </button>
                      )}
                    </div>
                  ) : filteredVaultCourses.map((course) => (
                    <div key={course.id} className="vault-course-card">
                      <div className="vault-course-header">
                        <div>
                          <span className="vault-subject-code">{course.code}</span>
                          <h3>{course.title}</h3>
                          <small>{course.department} · {course.semester}</small>
                        </div>

                        <button
                          className="open-vault-btn"
                          onClick={() => {
                            setSelectedCourse(course)
                            setShowCourseDrawer(true)
                          }}
                        >
                          View {course.resources.length} Resources <ChevronRight size={15} />
                        </button>
                      </div>

                      <div className="vault-resource-list">
                        {course.resources.map((res) => (
                          <div key={res.id} className="vault-resource-item">
                            <div className="res-file-icon">
                              <FileText size={20} />
                            </div>

                            <div className="res-details">
                              <strong>{res.title}</strong>
                              {res.description && <p className="res-desc-line">{res.description}</p>}
                              <span>
                                {res.type} · {res.size || res.format} · {res.downloads || 0} downloads · Uploaded by {res.uploadedBy}
                              </span>
                            </div>

                            <a
                              className="download-pill-btn"
                              href={getFullMediaUrl(res.fileUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => api.recordResourceDownload(res.id).catch((error) => {
                                console.error('Could not record resource download:', error)
                              })}
                            >
                              <Download size={14} />
                              <span>Open PDF</span>
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SCHEDULE TAB */}
            {activePage === 'schedule' && (
              <div className="page-panel">
                <div className="vault-header-row">
                  <div>
                    <h2 className="page-title">
                      <Calendar size={21} aria-hidden="true" />
                      Class Schedule
                    </h2>
                    <p>
                      {authUser?.department || 'Computer Science & Engineering'} · {activeScheduleSemester} weekly timetable
                    </p>
                  </div>
                  <div className="schedule-header-actions">
                    <select
                      aria-label="Select semester"
                      className="schedule-semester-select"
                      value={activeScheduleSemester}
                      onChange={(e) => setScheduleSemester(e.target.value)}
                    >
                      {semesterOptions.map((sem) => (
                        <option key={sem} value={sem}>{sem}</option>
                      ))}
                    </select>
                    <button type="button" className="primary-button" onClick={() => navigate('academic')}>
                      <ClipboardCheck size={17} />
                      <span>Open Academic Hub</span>
                    </button>
                  </div>
                </div>

                <div className="vault-filter-bar">
                  <div className="vault-search-input-wrap">
                    <Search size={17} aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="Search classes by subject, room, or day (e.g. Unix, Lab 2, Monday)..."
                      value={scheduleSearch}
                      onChange={(e) => setScheduleSearch(e.target.value)}
                    />
                    {scheduleSearch && (
                      <button
                        type="button"
                        className="search-clear-btn"
                        aria-label="Clear schedule search"
                        onClick={() => setScheduleSearch('')}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {todayWeekdayName && !normalizedScheduleSearch && (
                  <div className="today-schedule-banner">
                    <div className="today-schedule-head">
                      <strong>Today&apos;s Classes ({todayWeekdayName})</strong>
                      <span className="schedule-status live">{todaysClasses.length} scheduled</span>
                    </div>
                    {todaysClasses.length === 0 ? (
                      <p>No classes scheduled for today in {activeScheduleSemester}.</p>
                    ) : (
                      <div className="today-classes-pills">
                        {todaysClasses.map((entry) => (
                          <div className="today-class-chip" key={entry.id}>
                            <span className="today-class-time">{entry.startTime}–{entry.endTime}</span>
                            <strong>{entry.subject}</strong>
                            <small>{entry.room}</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {scheduleData.error || learningDashboardError ? (
                  <p className="academic-load-error" role="alert">{scheduleData.error || learningDashboardError}</p>
                ) : scheduleData.semester !== activeScheduleSemester && !learningDashboard ? (
                  <p className="academic-empty-state" role="status">Loading your timetable...</p>
                ) : !activeTimetable.length ? (
                  <div className="academic-empty-state">
                    <p>No timetable entries are available for {activeScheduleSemester} yet.</p>
                    <button type="button" className="secondary-button" onClick={() => navigate('academic')}>
                      Manage timetable in Academic Hub
                    </button>
                  </div>
                ) : !filteredTimetable.length ? (
                  <div className="academic-empty-state">
                    <p>No classes match &ldquo;{scheduleSearch}&rdquo;.</p>
                  </div>
                ) : (
                  <div className="schedule-card-list">
                    {weekdays.filter((day) => timetableByDay[day]?.length).map((day) => (
                      <section className={`schedule-day ${day === todayWeekdayName ? 'is-today' : ''}`} key={day}>
                        <h3>
                          {day}
                          {day === todayWeekdayName && <span className="schedule-status live">Today</span>}
                        </h3>
                        {timetableByDay[day].map((entry) => (
                          <div className="schedule-item" key={entry.id}>
                            <div className="schedule-time">{entry.startTime}–{entry.endTime}</div>
                            <div className="schedule-info">
                              <strong>{entry.subject}</strong>
                              <span>{entry.room} · {entry.section || authUser?.section || 'All sections'}</span>
                            </div>
                          </div>
                        ))}
                      </section>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* COMMUNICATION MODULE (FULL SUITE) */}
            {activePage === 'messages' && (
              <CommunicationDashboard
                currentUser={
                  authUser || {
                    id: 'guest',
                    fullName: displayName,
                    role: userRole,
                    department: department,
                    avatarUrl: myAvatar,
                    allowStudentDMs: true,
                  }
                }
                onProfileUpdated={(updated) => {
                  setAuthUser(updated)
                  localStorage.setItem('cc_auth_user', JSON.stringify(updated))
                }}
                personalAIRequest={personalAIRequest}
                onAskPersonalAI={handleAskPersonalAI}
                onPersonalAIRequestHandled={handlePersonalAIRequestHandled}
              />
            )}

            {/* NOTIFICATIONS TAB */}
            {activePage === 'notifications' && (
              <div className="page-panel">
                <div className="vault-header-row">
                  <div>
                    <h2 className="page-title">
                      <Bell size={21} aria-hidden="true" />
                      Notifications &amp; Bulletins
                    </h2>
                    <p>Messages, announcements, and academic updates.</p>
                  </div>
                  {unreadNotifCount > 0 && (
                    <button
                      className="primary-button"
                      onClick={handleMarkAllNotifsRead}
                    >
                      <Check size={16} />
                      <span>Mark all as read</span>
                    </button>
                  )}
                </div>

                {realNotifications.length === 0 ? (
                  <div className="cc-empty-state">
                    <Bell size={44} className="text-emerald-400" />
                    <h3>No new notifications</h3>
                    <p>You are all caught up on announcements, deadlines, and messages!</p>
                  </div>
                ) : (
                  <div className="notifications-list-container">
                    {realNotifications.map((note) => (
                      <div
                        className={`notification-item ${!note.isRead ? 'unread-notif' : ''}`}
                        key={note.id}
                        onClick={async () => {
                          if (!note.isRead) {
                            await api.markNotificationRead(note.id)
                            setRealNotifications((prev) =>
                              prev.map((n) => (n.id === note.id ? { ...n, isRead: true } : n))
                            )
                            setUnreadNotifCount((prev) => Math.max(0, prev - 1))
                          }
                          if (note.entityId) {
                            navigate('messages')
                          }
                        }}
                      >
                        <div className="notification-icon">
                          <Bell size={18} />
                        </div>
                        <div className="notif-text-box">
                          <div className="cc-flex-between">
                            <strong>{note.title || 'Campus Notification'}</strong>
                            <small className="cc-text-muted">
                              {new Date(note.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </small>
                          </div>
                          <p>{note.message}</p>
                        </div>
                        {!note.isRead && <span className="notif-unread-dot" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* COMMUNITIES TAB */}
            {activePage === 'communities' && (
              <CommunityChannels
                currentUser={authUser}
                selectedChannel={activeChannel}
                onSelectChannel={setActiveChannel}
                onAskPersonalAI={handleAskPersonalAI}
              />
            )}

            {/* PROFILE TAB */}
            {activePage === 'profile' && (
              <div className="page-panel">
                <div className="profile-header">
                  <div className="profile-avatar-editor">
                    <img src={avatarPreview || myAvatar} alt={`${displayName}'s profile`} />
                    <label className="avatar-change-button">
                      <Camera size={16} />
                      <span>Change picture</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleAvatarSelection}
                        onClick={(event) => {
                          event.currentTarget.value = ''
                        }}
                        disabled={avatarUploading}
                      />
                    </label>
                  </div>

                  <div>
                    <h2>{displayName}</h2>
                    <p>{authUser?.department || 'Department not set'} · {authUser?.collegeName || 'College not set'}</p>
                    <span className="profile-role-tag">
                      {userRole === 'FACULTY' ? (
                        <><GraduationCap size={14} aria-hidden="true" /> Verified Faculty</>
                      ) : (
                        <><BookOpen size={14} aria-hidden="true" /> College Student</>
                      )}
                    </span>

                    <div className="profile-stats">
                      <span>
                        <strong>{userPosts.length}</strong> Posts
                      </span>
                      <span><strong>{userPostLikes}</strong> Likes received</span>
                      <span><strong>{userPostComments}</strong> Comments received</span>
                    </div>
                  </div>
                </div>

                {avatarError && <p className="profile-avatar-error" role="alert">{avatarError}</p>}
                <form className="profile-bio-editor" onSubmit={saveBio}>
                  <label htmlFor="profile-bio">About you</label>
                  <textarea
                    id="profile-bio"
                    value={bioDraft}
                    onChange={(event) => {
                      setBioDraft(event.target.value)
                      setBioSaved(false)
                    }}
                    maxLength={500}
                    rows={3}
                    placeholder="Share a little about yourself..."
                  />
                  <div className="profile-bio-actions">
                    <small>{bioDraft.length}/500</small>
                    <button type="submit" className="primary-button" disabled={bioSaving}>
                      {bioSaving ? 'Saving...' : 'Save bio'}
                    </button>
                  </div>
                  {bioError && <p className="profile-avatar-error" role="alert">{bioError}</p>}
                  {bioSaved && <p className="profile-bio-saved" role="status">Bio saved.</p>}
                </form>
                {selectedAvatar && (
                  <div className="avatar-save-actions">
                    <span>Preview your new profile picture before saving.</span>
                    <button
                      type="button"
                      className="primary-button"
                      onClick={saveAvatar}
                      disabled={avatarUploading || !avatarPreview}
                    >
                      {avatarUploading ? 'Saving...' : 'Save picture'}
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => {
                        setSelectedAvatar(null)
                        setAvatarError('')
                        setAvatarPreview('')
                        avatarPreviewReaderRef.current?.abort()
                        avatarPreviewReaderRef.current = null
                      }}
                      disabled={avatarUploading}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <h3>Your Shared Moments</h3>
                {postActionError && (
                  <p className="feed-error" role="alert">{postActionError}</p>
                )}
                {postsLoading ? (
                  <p className="feed-loading" role="status">Loading your posts...</p>
                ) : postError ? (
                  <div className="feed-error" role="alert">
                    <p>{postError}</p>
                    <button type="button" onClick={() => setFeedReloadKey((key) => key + 1)}>
                      Try again
                    </button>
                  </div>
                ) : userPosts.length === 0 ? (
                  <div className="empty-state">
                    <Camera size={40} />
                    <p>Share your campus moments, study groups, or project updates.</p>
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => setShowCreatePost(true)}
                    >
                      Create Post
                    </button>
                  </div>
                ) : (
                  <div className="profile-posts">
                    {userPosts.map((post) => (
                      <article className="post-card" key={post.id}>
                        <div className="post-header">
                          <img
                            src={getFullMediaUrl(post.avatar) || getDefaultAvatar(post.user, post.userRole)}
                            alt={`${post.user}'s profile`}
                            className="avatar"
                          />
                          <div className="post-author">
                            <strong>{post.user}</strong>
                            <small>@{post.username}</small>
                            <span>
                              {post.location} ·{' '}
                              <time dateTime={post.createdAt}>
                                {post.createdAt ? new Date(post.createdAt).toLocaleString() : post.time}
                              </time>
                            </span>
                          </div>
                          {(post.userId === authUser?.id || authUser?.role === 'ADMIN') && (
                            <button
                              type="button"
                              className="post-delete-button"
                              onClick={() => handleDeletePost(post.id)}
                              disabled={deletingPostIds.has(post.id)}
                              aria-label="Delete post"
                              title={deletingPostIds.has(post.id) ? 'Deleting post' : 'Delete post'}
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                        {post.image && (
                          <img
                            src={getFullMediaUrl(post.image)}
                            alt={`Photo shared by ${post.user}`}
                            className="post-image"
                          />
                        )}
                        <div className="post-details">
                          <strong>{Number(post.likes || 0).toLocaleString()} likes</strong>
                          {post.caption && <p>{post.caption}</p>}
                          <span className="comment-count">{post.comments?.length || 0} comments</span>
                          {(post.comments || []).map((comment) => (
                            <div className="comment-line" key={comment.id}>
                              <img
                                src={getFullMediaUrl(comment.avatar) || getDefaultAvatar(comment.user, comment.userRole)}
                                alt=""
                                className="comment-avatar"
                              />
                              <p><strong>{comment.user}</strong> {comment.text}</p>
                            </div>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SETTINGS TAB */}
            {activePage === 'settings' && (
              <div className="page-panel">
                <h2 className="page-title">
                  <Settings size={21} aria-hidden="true" />
                  Settings
                </h2>
                <div className="settings-item theme-setting-item">
                  <div className="theme-setting-copy">
                    <strong>Appearance</strong>
                    <span>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
                  </div>
                  <ThemeToggle
                    theme={theme}
                    onToggle={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
                  />
                </div>
                <div className="settings-item">
                  <strong>Account Name</strong>
                  <span>{displayName}</span>
                </div>
                <div className="settings-item">
                  <strong>Role</strong>
                  <span>{userRole === 'FACULTY' ? 'Faculty Member' : 'Student'}</span>
                </div>
                <div className="settings-item">
                  <strong>College</strong>
                  <span>{authUser?.collegeName || college}</span>
                </div>
                <div className="settings-item">
                  <strong>Email</strong>
                  <span>{authUser?.email}</span>
                </div>

              <button
                className="logout-button"
                onClick={handleLogout}
              >
                <LogOut size={18} />
                Log Out
              </button>
              </div>
            )}
          </main>

          {/* RIGHT SIDEBAR (Desktop Widgets) */}
          <aside className="right-sidebar">
            {/* Quick Mascot Study Companion */}
            <div className="right-card study-companion-card">
              <div className="companion-header">
                <GraduationCap size={24} />
                <strong>Study Companion</strong>
              </div>
              <p>
                {userRole === 'FACULTY'
                  ? `Your courses currently have ${courses.reduce((total, course) => total + course.resources.length, 0)} learning resources.`
                  : learningDashboardError
                    ? 'Learning progress could not be loaded.'
                    : learningDashboard
                      ? `${completedQuizModules} of ${quizModuleCount} quiz modules completed this semester.`
                      : 'Loading your learning progress...'}
              </p>
            </div>

            {/* Online Students Card */}
            <div className="right-card">
              <div className="right-heading">
                <h3>Online Students</h3>
                <span className="live-label"><Circle size={8} fill="currentColor" aria-hidden="true" /> Live</span>
              </div>

              {studentsLoadError ? (
                <p className="academic-load-error" role="alert">{studentsLoadError}</p>
              ) : studentsToShow.length === 0 ? (
                <p className="academic-empty-state">No other students are available yet.</p>
              ) : studentsToShow.map((student) => (
                  <div className="online-student" key={student.id}>
                    <div className="avatar-wrapper">
                      <img
                        src={getFullMediaUrl(student.avatarUrl) || getDefaultAvatar(student.fullName, student.role)}
                        alt=""
                        className="avatar"
                      />
                      <span className={`online-dot status-${(student.status || 'OFFLINE').toLowerCase()}`} />
                    </div>
                    <div>
                      <strong>{student.fullName}</strong>
                      <small>{(student.status || 'OFFLINE').toLowerCase()}</small>
                    </div>
                  </div>
                ))}
            </div>

            {/* Academic Announcements */}
            <div className="right-card campus-card">
              <Sparkles size={28} />
              <h3>Academic Notes Vault</h3>
              <p>
                Teacher verified syllabus notes and previous VTU question papers are ready.
              </p>
              <button onClick={() => navigate('vault')}>
                Browse Vault
              </button>
            </div>

            <p className="footer-note">
              College Connect © 2026
              <br />
              Made for Students &amp; Teachers
            </p>
          </aside>
        </div>

        {/* ======================================================== */}
        {/* MOBILE BOTTOM NAVIGATION BAR (Matching screenshot exactly) */}
        {/* ======================================================== */}
        <nav className="mobile-bottom-nav">
          <button
            className={`bottom-nav-item ${activePage === 'home' ? 'active' : ''}`}
            onClick={() => navigate('home')}
          >
            <Home size={22} />
            <span>Home</span>
          </button>

          <button
            className={`bottom-nav-item ${activePage === 'schedule' ? 'active' : ''}`}
            onClick={() => navigate('schedule')}
          >
            <Calendar size={22} />
            <span>Schedule</span>
          </button>

          <button
            className={`bottom-nav-item ${activePage === 'vault' ? 'active' : ''}`}
            onClick={() => navigate('vault')}
          >
            <Sparkles size={22} />
            <span>Vault</span>
          </button>

          <button
            className={`bottom-nav-item ${activePage === 'messages' ? 'active' : ''}`}
            onClick={() => navigate('messages')}
          >
            <MessageCircle size={22} />
            <span>Chat</span>
          </button>

          <button
            className={`bottom-nav-item ${activePage === 'profile' ? 'active' : ''}`}
            onClick={() => navigate('profile')}
          >
            <User size={22} />
            <span>Profile</span>
          </button>
        </nav>
      </div>

      {/* ======================================================== */}
      {/* MODAL 1: TEACHER RESOURCE UPLOAD (FACULTY ONLY) */}
      {/* ======================================================== */}
      {showUploadModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowUploadModal(false)}
        >
          <div
            className="create-modal upload-resource-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-with-badge">
                <UploadCloud size={24} />
                <div>
                  <h2>Upload Academic Resource</h2>
                  <span>Faculty Verified Publisher Portal</span>
                </div>
              </div>

              <button
                className="icon-button"
                onClick={() => setShowUploadModal(false)}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleTeacherUpload}>
              <div className="form-group">
                <label>Subject</label>
                <select
                  value={newResourceSubject}
                  required
                  disabled={!courses.length}
                  onChange={(e) => setNewResourceSubject(e.target.value)}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Resource Category</label>
                <select
                  value={newResourceType}
                  onChange={(e) => setNewResourceType(e.target.value)}
                >
                  <option value="NOTES">Study Notes / Lecture Modules</option>
                  <option value="QUESTION_PAPER">Previous Exam Question Paper</option>
                  <option value="LAB_MANUAL">Lab Manual &amp; Code Solutions</option>
                  <option value="SYLLABUS">VTU Syllabus &amp; Scheme</option>
                </select>
              </div>

              <div className="form-group">
                <label>Resource Title</label>
                <input
                  placeholder="e.g. Module 3: Binary Trees & Graph Traversal Notes"
                  value={newResourceTitle}
                  onChange={(e) => setNewResourceTitle(e.target.value)}
                  required
                />
              </div>

              <div className="file-drop-zone">
                <FileText size={32} />
                <strong>Select File from Computer</strong>
                <small>Supports PDF, PPTX, DOCX (Max 25 MB)</small>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx"
                  onChange={(e) => setNewResourceFile(e.target.files?.[0])}
                  required
                />
                {newResourceFile && (
                  <span className="file-chosen-name">
                    <Paperclip size={14} aria-hidden="true" />
                    <span>Selected: {newResourceFile.name}</span>
                  </span>
                )}
              </div>

              <div className="faculty-verification-note">
                <Lock size={15} />
                <span>
                  This resource will be signed by <strong>{displayName}</strong> and published to the Student Vault.
                </span>
              </div>

              <button type="submit" className="primary-button full-width" disabled={resourceUploading || !courses.length}>
                {resourceUploading ? 'Uploading...' : 'Publish to Campus Vault'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: COURSE RESOURCES DRAWER (FOR STUDENTS TO VIEW & DOWNLOAD) */}
      {/* ======================================================== */}
      {showCourseDrawer && selectedCourse && (
        <div
          className="modal-overlay"
          onClick={() => setShowCourseDrawer(false)}
        >
          <div
            className="create-modal course-detail-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="drawer-code-tag">{selectedCourse.code}</span>
                <h2>{selectedCourse.title}</h2>
                <small>{selectedCourse.department} · {selectedCourse.semester}</small>
              </div>

              <button
                className="icon-button"
                onClick={() => setShowCourseDrawer(false)}
              >
                <X size={22} />
              </button>
            </div>

            <div className="drawer-body">
              <div className="drawer-progress-box">
                <div className="progress-labels">
                  <span>Your Study Progress</span>
                  <strong>{selectedCourse.progress}%</strong>
                </div>
                <div className="course-progress-track">
                  <div
                    className="course-progress-fill"
                    style={{ width: `${selectedCourse.progress}%` }}
                  />
                </div>
              </div>

              <h3>Verified Subject Resources ({selectedCourse.resources.length})</h3>

              <div className="drawer-resource-list">
                {selectedCourse.resources.map((res) => (
                  <div key={res.id} className="drawer-resource-card">
                    <div className="res-icon-wrap">
                      <FileText size={22} />
                    </div>

                    <div className="res-text-wrap">
                      <strong>{res.title}</strong>
                      <p>
                        <span className="res-badge">{res.type}</span> · {res.size} · Uploaded by {res.uploadedBy}
                      </p>
                    </div>

                    <a
                      className="download-file-btn"
                      href={getFullMediaUrl(res.fileUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => api.recordResourceDownload(res.id).catch((error) => {
                        console.error('Could not record resource download:', error)
                      })}
                    >
                      <Download size={16} />
                      <span>Download</span>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: CREATE POST MODAL (CAMPUS SOCIAL MOMENTS) */}
      {/* ======================================================== */}
      {showCreatePost && (
        <div
          className="modal-overlay post-composer-overlay"
          onClick={() => setShowCreatePost(false)}
        >
          <div
            className="create-modal post-composer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-composer-title"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="post-composer-header">
              <div className="post-composer-brand">
                <div className="post-composer-brand-icon">
                  <div className="post-composer-mascots" aria-hidden="true">
                    <div className="white-cat">
                      <span className="kitty-ears">♡</span>
                      <span className="kitty-face">ᴗ ᴗ</span>
                      <span className="kitty-nose">ᴥ</span>
                      <span className="kitty-tail" />
                    </div>
                    <div className="cute-owl shadow-owl">
                      <span className="owl-ears" />
                      <span className="owl-eyes">
                        <span>●</span>
                        <span>●</span>
                      </span>
                      <span className="owl-beak">▼</span>
                      <span className="owl-wing" />
                    </div>
                  </div>
                </div>
                <span className="post-composer-heading">
                  <strong id="post-composer-title">Create a Post</strong>
                  <small>Share what's on your mind...</small>
                </span>
              </div>
              <button
                type="button"
                className="post-composer-close"
                aria-label="Close create post"
                onClick={() => setShowCreatePost(false)}
              >
                <X size={22} />
              </button>
            </header>

            <form onSubmit={createPost}>
              <div className="post-composer-main">
                <div className={`post-composer-preview ${newImagePreview ? 'has-image' : ''}`}>
                  {newImagePreview ? (
                    <>
                      <img src={newImagePreview} alt="Selected post photo preview" />
                      <button
                        type="button"
                        className="post-composer-remove-photo"
                        aria-label="Remove selected photo"
                        onClick={() => {
                          postPreviewReaderRef.current?.abort()
                          postPreviewReaderRef.current = null
                          setNewImage(null)
                          setNewImagePreview('')
                        }}
                        disabled={postSubmitting}
                      >
                        <X size={17} />
                      </button>
                      <span className="post-composer-photo-badge"><ImageIcon size={15} /> Photo added</span>
                    </>
                  ) : (
                    <div className="post-composer-empty-preview">
                      <span><ImageIcon size={25} /></span>
                      <strong>Your photo will appear here</strong>
                      <small>Add a photo to bring your post to life</small>
                    </div>
                  )}
                </div>

                <div className="post-composer-editor">
                  <div className="post-composer-caption">
                    <textarea
                      placeholder="What's happening on campus?"
                      value={newCaption}
                      onChange={(e) => setNewCaption(e.target.value)}
                      maxLength={220}
                      rows={5}
                      aria-label="Post caption"
                    />
                    <span className="post-composer-character-count">{newCaption.length} / 220</span>
                  </div>

                  <div className="post-composer-tools" aria-label="Post attachments">
                    <label className="post-composer-tool post-composer-tool-active">
                      <ImageIcon size={21} />
                      <span>Photo</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleImageUpload}
                        onClick={(event) => {
                          event.currentTarget.value = ''
                        }}
                        hidden
                        disabled={postSubmitting}
                      />
                    </label>
                    <button type="button" className="post-composer-tool" disabled title="Video posts are coming soon">
                      <Video size={21} />
                      <span>Video</span>
                    </button>
                    <button type="button" className="post-composer-tool" disabled title="Event posts are coming soon">
                      <Calendar size={21} />
                      <span>Event</span>
                    </button>
                    <button type="button" className="post-composer-tool" disabled title="Location tags are coming soon">
                      <MapPin size={21} />
                      <span>Location</span>
                    </button>
                  </div>

                  <div className="post-composer-public">
                    <span className="post-composer-public-icon"><Globe size={21} /></span>
                    <span className="post-composer-public-copy">
                      <strong>Public Post</strong>
                      <small>Visible to everyone in College Connect</small>
                    </span>
                    <span className="post-composer-public-switch" role="img" aria-label="Public posting is on">
                      <span />
                    </span>
                  </div>
                </div>
              </div>

              {createPostError && <p className="post-composer-error" role="alert">{createPostError}</p>}

              <footer className="post-composer-footer">
                <div className="post-composer-vibes">
                  <button
                    type="button"
                    className="post-composer-vibe-toggle"
                    aria-expanded={showPostVibes}
                    onClick={() => setShowPostVibes((shown) => !shown)}
                  >
                    <Sparkles size={19} />
                    <span>Add a vibe?</span>
                    <ChevronDown size={16} className={showPostVibes ? 'is-open' : ''} />
                  </button>
                  {showPostVibes && (
                    <div className="post-composer-vibe-menu" aria-label="Choose a vibe">
                      {['✨', '🎉', '📚', '💡', '🌿'].map((vibe) => (
                        <button
                          type="button"
                          key={vibe}
                          aria-label={`Add ${vibe} vibe`}
                          onClick={() => {
                            setNewCaption((caption) => `${caption}${caption ? ' ' : ''}${vibe}`.slice(0, 220))
                            setShowPostVibes(false)
                          }}
                        >
                          {vibe}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button type="submit" className="post-composer-submit" disabled={postSubmitting}>
                  <Send size={19} />
                  {postSubmitting ? 'Sharing...' : 'Share Post'}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default App