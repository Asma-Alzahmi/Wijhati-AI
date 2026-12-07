import './App.css'
import { useEffect, useRef, useState } from 'react'

const STEP_TITLES = [
  'Education Background',
  'Skills & Experience',
  'Financial Goals',
  'Future Planning',
  'Personality & Interests',
]

const DEFAULT_FORM = {
  university: '',
  yearOfStudy: '',
  gpa: '',
  major: '',

  currentRole: '',
  technicalSkills: [],
  softSkills: [],
  tools: [],
  certifications: [],

  studyBudget: '',
  scholarshipNeeded: '',
  expectedSalary: '',

  timeline: '',
  preferredLocation: '',
  preferredField: '',
  futureGoals: '',
}

const DEFAULT_PERSONALITY = {
  q1: 3,
  q2: 3,
  q3: 3,
  q4: 3,
  q5: 3,
  q6: 3,
  q7: 3,
}

const EMPTY_RESULTS = {
  jobs: [],
  programs: [],
}

const YEAR_OF_STUDY_OPTIONS = [
  'Foundation',
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
  'Final Year',
  'Graduate',
]

const SKILL_CATEGORIES = {
  "Core Technical Skills": [
    "Algorithms & Data Structures",
    "Artificial Intelligence",
    "Cloud Computing",
    "Cloud Security",
    "Computer Vision",
    "Cybersecurity",
    "Data Analysis",
    "Data Engineering",
    "Data Mining",
    "Database Management",
    "Deep Learning",
    "DevOps",
    "Distributed Systems",
    "Generative AI",
    "Information Systems",
    "Linux",
    "Machine Learning",
    "Microservices",
    "Model Development",
    "Natural Language Processing",
    "Networking",
    "Network Security",
    "Object-Oriented Design",
    "Operating Systems",
    "Predictive Analytics",
    "Secure Coding",
    "Software Development",
    "Software Testing",
    "System Design",
  ],

  "Support & Applied Skills": [
    "Data Visualization",
    "Digital Transformation",
    "Embedded Systems",
    "Git",
    "Hardware Support",
    "IT Support",
    "Prototyping",
    "Robotics",
    "Troubleshooting",
    "UI/UX Design",
    "Wireframing",
  ]
}


const SOFT_SKILL_OPTIONS = [
  'Adaptability',
  'Analytical Thinking',
  'Client Management',
  'Communication',
  'Creativity',
  'Critical Thinking',
  'Customer Service',
  'Decision Making',
  'Leadership',
  'Presentation Skills',
  'Problem Solving',
  'Professionalism',
  'Project Coordination',
  'Responsibility',
  'Self Learning',
  'Systems Thinking',
  'Teamwork',
  'Time Management',
]

const TOOL_OPTIONS = [
  '.Net',
  'Adobe XD',
  'Airflow',
  'AI Tools',
  'AWS',
  'AWS Sagemaker',
  'Azure',
  'Azure AI',
  'Bash',
  'CI/CD Tools',
  'ClickHouse',
  'Collaboration Tools',
  'Data Tools',
  'Databricks',
  'Docker',
  'ETL Tools',
  'Figma',
  'Firewalls',
  'GCP',
  'Git',
  'Java',
  'Kubernetes',
  'Linux',
  'MLflow',
  'MongoDB',
  'Microsoft 365',
  'Microsoft Office',
  'MySQL',
  'Networking Tools',
  'Oracle',
  'Pinecone',
  'PostgreSQL',
  'Power BI',
  'Prototyping Tools',
  'PyTorch',
  'Python',
  'Routers',
  'Scikit-Learn',
  'Sketch',
  'Spark',
  'SQL',
  'Switches',
  'Tableau',
  'TensorFlow',
  'Terraform',
  'Ticketing Systems',
  'Vb',
  'Weaviate',
  'Windows',
]


const CERTIFICATION_OPTIONS = [
  'AI Certification',
  'AWS Certification',
  'CCNA',
  'CEH',
  'CISSP',
  'Cloud Certification',
  'CompTIA A+',
  'CompTIA Network+',
  'Data Analytics Certification',
  'Data Science Specialization',
  'Database Certification',
  'Deep Learning Specialization',
  'DevOps Certification',
  'Docker & Kubernetes',
  'Fortinet NSE',
  'Generative AI (LangChain & HF)',
  'GIAC',
  'Google Data Analytics',
  'IBM AI Engineering',
  'IBM Data Science',
  'Java Certification',
  'Kubernetes Certification',
  'Machine Learning A-Z',
  'Machine Learning Specialization',
  'MLOps Specialization',
  'Oracle',
  'Oracle Certification',
  'OSCP',
  'Professional Development Courses',
  'Python & R',
  'Python Certification',
  'Python for Data Science',
  'RHCE',
  'Security Certification',
  'UI Design Certification',
  'UX Certification',
]


const STUDY_BUDGET_OPTIONS = [
  'Below 50,000 AED',
  '50,000 - 100,000 AED',
  '100,000 - 200,000 AED',
  '200,000+ AED',
]

const SCHOLARSHIP_OPTIONS = ['Yes', 'No', 'Maybe']

const EXPECTED_SALARY_OPTIONS = [
  'Below 10,000 AED',
  '10,000 - 15,000 AED',
  '15,000 - 20,000 AED',
  '20,000+ AED',
]

const TIMELINE_OPTIONS = ['3 months', '6 months', '1 year']

const EMIRATE_OPTIONS = [
  'Abu Dhabi',
  'Dubai',
  'Sharjah',
  'Ajman',
  'Umm Al Quwain',
  'Ras Al Khaimah',
  'Fujairah',
]

const FIELD_OPTIONS = [
  'Software Engineering',
  'Computer Science',
  'Data Science',
  'Artificial Intelligence',
  'Data Engineering',
  'Cybersecurity',
  'Information Technology',
  'Information Systems',
  'Network Engineering',
  'Human-Computer Interaction (HCI)',
  'Internet of Things'
]



function App() {
  const [showAuthPage, setShowAuthPage] = useState(false)
  const [authName, setAuthName] = useState('')
  const [token, setToken] = useState('')
  const [user, setUser] = useState(null)
  const [authMode, setAuthMode] = useState('login')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [showResumeModal, setShowResumeModal] = useState(false)
  const [resumeProfile, setResumeProfile] = useState(null)    

  const SKILL_SECTIONS = [
    'technical',
    'soft',
    'tools',
    'certifications',
  ]

  const [activeSkillSection, setActiveSkillSection] = useState('technical')

  const skillPanelRef = useRef(null)
  const logoutTimerRef = useRef(null)

  const [step, setStep] = useState(0)
  const [formData, setFormData] = useState(DEFAULT_FORM)
  const [errors, setErrors] = useState({})

  const [personalityAnswers, setPersonalityAnswers] = useState(DEFAULT_PERSONALITY)

  const [showResultsPage, setShowResultsPage] = useState(false)
  const [showRoadmapPage, setShowRoadmapPage] = useState(false)

  const [showSavedRoadmapsPage, setShowSavedRoadmapsPage] = useState(false)
  const [savedRoadmaps, setSavedRoadmaps] = useState([])
  const [savingRoadmap, setSavingRoadmap] = useState(false)
  const [loadingSavedRoadmaps, setLoadingSavedRoadmaps] = useState(false)
  const [showDashboardPage, setShowDashboardPage] = useState(false)
  const [savedRoadmapsSource, setSavedRoadmapsSource] = useState('dashboard')

  const [resultData, setResultData] = useState(EMPTY_RESULTS)
  const [selectedJob, setSelectedJob] = useState(null)
  const [selectedProgram, setSelectedProgram] = useState(null)
  const [roadmapData, setRoadmapData] = useState(null)
  const [roadmapType, setRoadmapType] = useState('')
  const [activeRoadmapStep, setActiveRoadmapStep] = useState(0)

  const [loadingRecommendations, setLoadingRecommendations] = useState(false)
  const [loadingRoadmap, setLoadingRoadmap] = useState(false)

  const isLastStep = step === STEP_TITLES.length - 1

  function renderResourceItem(resource, key) {
    if (!resource) return null

    if (typeof resource === 'string') {
      const isUrl = /^https?:\/\//i.test(resource)
      return (
        <li key={key}>
          {isUrl ? (
            <a href={resource} target="_blank" rel="noreferrer" className="roadmap-course-link">
              {resource}
            </a>
          ) : resource}
        </li>
      )
    }

    const title = resource.title || resource.label || resource.name || resource.link || 'Resource'
    const note = resource.note || resource.reason || ''

    return (
      <li key={key}>
        {resource.link ? (
          <a href={resource.link} target="_blank" rel="noreferrer" className="roadmap-course-link">
            {title}
          </a>
        ) : title}
        {note ? ` — ${note}` : ''}
      </li>
    )
  }

  useEffect(() => {
    return () => {
      if (logoutTimerRef.current) {
        clearTimeout(logoutTimerRef.current)
      }
    }
  }, [])

  function clearLogoutTimer() {
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current)
      logoutTimerRef.current = null
    }
  }

  function clearAuthForm() {
    setAuthName('')
    setAuthEmail('')
    setAuthPassword('')
    setAuthError('')
    setAuthMode('login')
  }

  function resetUserJourney() {
    setStep(0)
    setFormData(DEFAULT_FORM)
    setPersonalityAnswers(DEFAULT_PERSONALITY)
    setActiveSkillSection('technical')
    setShowResultsPage(false)
    setShowRoadmapPage(false)
    setShowSavedRoadmapsPage(false)
    setShowDashboardPage(false)
    setResultData(EMPTY_RESULTS)
    setSelectedJob(null)
    setSelectedProgram(null)
    setRoadmapData(null)
    setRoadmapType('')
    setActiveRoadmapStep(0)
    setSavedRoadmaps([])
    setSavingRoadmap(false)
    setLoadingSavedRoadmaps(false)
    setLoadingRecommendations(false)
    setLoadingRoadmap(false)
  }

  function logoutUser() {
    clearLogoutTimer()
    setToken('')
    setUser(null)
    setResumeProfile(null)
    setShowResumeModal(false)
    resetUserJourney()
    clearAuthForm()
    setShowAuthPage(false)
  }

  function handleSessionExpired() {
    alert('Your session has expired. Please log in again.')
    logoutUser()
  }

  function scheduleAutoLogout(nextToken) {
    clearLogoutTimer()

    try {
      const payload = JSON.parse(atob(nextToken.split('.')[1]))
      const expiresAt = payload.exp * 1000
      const msLeft = expiresAt - Date.now()

      if (msLeft <= 0) {
        handleSessionExpired()
        return
      }

      logoutTimerRef.current = setTimeout(() => {
        handleSessionExpired()
      }, msLeft)
    } catch (err) {
      console.error('TOKEN TIMER ERROR:', err)
    }
  }

  function handleResumeYes() {
    setFormData(mapProfileToForm(resumeProfile))
    setPersonalityAnswers(
      normalizePersonalityAnswers(resumeProfile?.personality_answers)
    )

    const savedStep = Number(resumeProfile?.last_completed_step ?? 0)
    const resumeStep =
      resumeProfile?.is_draft === false
        ? 0
        : Math.min(savedStep, STEP_TITLES.length - 1)

    setStep(resumeStep)
    setShowResumeModal(false)
    setShowDashboardPage(false)
  }

  function handleResumeNo() {
    resetUserJourney()
    setShowResumeModal(false)
    setShowDashboardPage(false)
  }

  function openResumeFromDashboard() {
    handleResumeYes()
    setShowDashboardPage(false)
  }

  function startNewFromDashboard() {
    resetUserJourney()
    setShowDashboardPage(false)
  }

  async function openSavedRoadmapsFromDashboard() {
    setShowDashboardPage(false)
    await fetchSavedRoadmaps('dashboard')
  }

  function toArray(value) {
    if (Array.isArray(value)) return value
    if (!value) return []
    return [value]
  }

  function normalizePersonalityAnswers(value) {
    if (!value) return DEFAULT_PERSONALITY

    if (typeof value === 'string') {
      try {
        return { ...DEFAULT_PERSONALITY, ...JSON.parse(value) }
      } catch {
        return DEFAULT_PERSONALITY
      }
    }

    return { ...DEFAULT_PERSONALITY, ...value }
  }

  function mapProfileToForm(profile) {
    return {
      university: profile?.university || '',
      yearOfStudy: profile?.year_of_study || '',
      gpa: profile?.gpa ?? '',
      major: profile?.major || '',
      currentRole: profile?.current_rol || '',
      technicalSkills: toArray(profile?.technical_skills),
      softSkills: toArray(profile?.soft_skills),
      tools: toArray(profile?.tools),
      certifications: toArray(profile?.certifications),
      studyBudget: profile?.study_budget || '',
      scholarshipNeeded: profile?.scholarship_needed || '',
      expectedSalary: profile?.expected_salary || '',
      timeline: profile?.timeline || '',
      preferredLocation: profile?.preferred_location || '',
      preferredField: profile?.preferred_field || '',
      futureGoals: profile?.future_goals || '',
    }
  }

  async function tryResumePreviousProfile(nextToken) {
    try {
      const draftResponse = await fetch('http://localhost:4000/api/student-profile/draft', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${nextToken}`,
        },
      })

      if (draftResponse.ok) {
        const draftData = await draftResponse.json()

        if (draftData.ok && draftData.profile) {
          setResumeProfile(draftData.profile)
          return
        }
      }

      const latestResponse = await fetch('http://localhost:4000/api/student-profile/latest', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${nextToken}`,
        },
      })

      if (!latestResponse.ok) {
        setResumeProfile(null)
        return
      }

      const latestData = await latestResponse.json()

      if (latestData.ok && latestData.profile) {
        setResumeProfile(latestData.profile)
      } else {
        setResumeProfile(null)
      }
    } catch (err) {
      console.error('RESUME PROFILE ERROR:', err)
      setResumeProfile(null)
    }
  }

  async function fetchWithAuth(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    })

    if (response.status === 401) {
      handleSessionExpired()
      return null
    }

    return response
  }

  async function saveDraft(stepToSave = step) {
    if (!token) return true

    try {
      const payload = {
        ...formData,
        personalityAnswers,
        lastCompletedStep: stepToSave,
      }

      const response = await fetchWithAuth('http://localhost:4000/api/student-profile/draft', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!response) return false

      const data = await response.json()

      if (data.ok) {
        await tryResumePreviousProfile(token)
        return true
      }

      return false
    } catch (err) {
      console.error('SAVE DRAFT ERROR:', err)
      return false
    }
  }

  async function fetchSavedRoadmaps(source = 'dashboard') {
    try {
      setLoadingSavedRoadmaps(true)

      const response = await fetchWithAuth('http://localhost:4000/api/saved-roadmaps', {
        method: 'GET',
      })

      if (!response) return

      const data = await response.json()

      if (!data.ok) {
        alert(data.error || 'Could not load saved roadmaps')
        return
      }

      setSavedRoadmaps(data.roadmaps || [])
      setSavedRoadmapsSource(source)
      setShowResultsPage(false)
      setShowRoadmapPage(false)
      setShowSavedRoadmapsPage(true)
    } catch (err) {
      alert('Server error while loading saved roadmaps')
    } finally {
      setLoadingSavedRoadmaps(false)
    }
  } 

  async function saveCurrentRoadmap() {
    if (!roadmapData || !roadmapType) return

    try {
      setSavingRoadmap(true)

      const currentRoadmap =
        roadmapType === 'education'
          ? roadmapData.educationRoadmap
          : roadmapData.careerRoadmap

      const title =
        roadmapType === 'education'
          ? currentRoadmap?.programName || selectedProgram?.program_name || 'Education Roadmap'
          : currentRoadmap?.jobTitle || selectedJob?.title || 'Career Roadmap'

      const targetName =
        roadmapType === 'education'
          ? selectedProgram?.program_name || currentRoadmap?.programName || 'Education'
          : selectedJob?.title || currentRoadmap?.jobTitle || 'Career'

      const profileResponse = await fetchWithAuth('http://localhost:4000/api/student-profile/latest', {
        method: 'GET',
      })

      let profileId = null

      if (profileResponse) {
        const profileData = await profileResponse.json()
        if (profileData.ok && profileData.profile) {
          profileId = profileData.profile.id
        }
      }

      const response = await fetchWithAuth('http://localhost:4000/api/saved-roadmaps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          profileId,
          roadmapType,
          title,
          targetName,
          roadmapData,
        }),
      })

      if (!response) return

      const data = await response.json()

      if (!data.ok) {
        alert(data.error || 'Could not save roadmap')
        return
      }

      alert('Roadmap saved successfully')
    } catch (err) {
      alert('Server error while saving roadmap')
    } finally {
      setSavingRoadmap(false)
    }
  }

  function openSavedRoadmap(savedItem) {
    setRoadmapData(savedItem.roadmap_data)
    setRoadmapType(savedItem.roadmap_type)
    setSelectedJob(null)
    setSelectedProgram(null)
    setActiveRoadmapStep(0)
    setShowSavedRoadmapsPage(false)
    setShowResultsPage(false)
    setShowRoadmapPage(true)
  }

  async function deleteSavedRoadmap(savedId) {
    try {
      const response = await fetchWithAuth(`http://localhost:4000/api/saved-roadmaps/${savedId}`, {
        method: 'DELETE',
      })

      if (!response) return

      const data = await response.json()

      if (!data.ok) {
        alert(data.error || 'Could not delete roadmap')
        return
      }

      setSavedRoadmaps((current) => current.filter((item) => item.id !== savedId))
    } catch (err) {
      alert('Server error while deleting roadmap')
    }
  }

  async function handleNextStep() {
    if (step === STEP_TITLES.length - 1) return

    if (!validateStep()) return

    const nextStep = Math.min(step + 1, STEP_TITLES.length - 1)
    const saved = await saveDraft(nextStep)

    if (!saved) {
      alert('Could not save your draft. Please try again.')
      return
    }

    setStep(nextStep)
  }

  function updateField(field, value) {
    setFormData((current) => ({ ...current, [field]: value }))

    setErrors((current) => ({
      ...current,
      [field]: '',
    }))
  }

  function openSkillSection(section) {
    setActiveSkillSection(section)

    setTimeout(() => {
      skillPanelRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }, 50)
  }

  function validateStep() {
    const newErrors = {}

    if (step === 0) {
      if (!formData.university || !/^[A-Za-z\s]+$/.test(formData.university.trim())) {
        newErrors.university = 'University must contain only letters and spaces'
      }

      if (!formData.major || !/^[A-Za-z\s]+$/.test(formData.major.trim())) {
        newErrors.major = 'Major must contain only letters and spaces'
      }

      const gpaValue = Number(formData.gpa)
      if (formData.gpa === '' || Number.isNaN(gpaValue) || gpaValue < 0 || gpaValue > 4) {
        newErrors.gpa = 'GPA must be a number between 0 and 4'
      }
    }

    if (step === 1) {
      if (formData.currentRole && !/^[A-Za-z\s]+$/.test(formData.currentRole.trim())) {
        newErrors.currentRole = 'Current role must contain only letters and spaces'
      }
    }

    if (step === 3) {
      if (formData.futureGoals && formData.futureGoals.length > 300) {
        newErrors.futureGoals = 'Future goals must not exceed 300 characters'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }



  async function handleAuthSubmit() {
    setAuthError('')

    if (!authEmail || !authPassword) {
      setAuthError('Email and password are required')
      return
    }

    if (authMode === 'signup' && !authName) {
      setAuthError('Name is required')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail)) {
      setAuthError('Please enter a valid email')
      return
    }

    if (authMode === 'signup' && !/^[A-Za-z\s]+$/.test(authName)) {
      setAuthError('Name must contain only letters')
      return
    }

    if (authPassword.length < 6) {
      setAuthError('Password must be at least 6 characters')
      return
    }

    try {
      const url =
        authMode === 'signup'
          ? 'http://localhost:4000/api/auth/signup'
          : 'http://localhost:4000/api/auth/login'

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          authMode === 'signup'
            ? {
                email: authEmail,
                password: authPassword,
                name: authName,
              }
            : {
                email: authEmail,
                password: authPassword,
              }
        ),
      })

      const data = await response.json()

      if (!data.ok) {
        setAuthError(data.error || 'Authentication failed')
        return
      }

      resetUserJourney()
      setResumeProfile(null)
      setShowResumeModal(false)
      setUser(data.user)
      setToken(data.token)
      setShowAuthPage(false)
      scheduleAutoLogout(data.token)

      const currentMode = authMode
      clearAuthForm()

      if (currentMode === 'login') {
        await tryResumePreviousProfile(data.token)
        setShowDashboardPage(true)
      }
    } catch (err) {
      setAuthError('Server error')
    }
  }

  async function handleLogout() {
    await saveDraft(step)
    logoutUser()
  }

  async function submitProfile() {
    if (!formData.gpa || !formData.studyBudget || !formData.expectedSalary) {
      alert('Please fill all required fields')
      return
    }

    try {
      setLoadingRecommendations(true)

      const payload = {
        ...formData,
        personalityAnswers,
        lastCompletedStep: STEP_TITLES.length - 1,
      }

      const profileResponse = await fetchWithAuth('http://localhost:4000/api/student-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!profileResponse) return

      const profileData = await profileResponse.json()

      if (!profileData.ok) {
        alert('Error: ' + profileData.error)
        return
      }

      await tryResumePreviousProfile(token)

      const recommendationResponse = await fetchWithAuth('http://localhost:4000/api/recommend-jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!recommendationResponse) return

      const recommendationData = await recommendationResponse.json()

      if (!recommendationData.ok) {
        alert('Error: ' + recommendationData.error)
        return
      }

      const educationResponse = await fetchWithAuth('http://localhost:4000/api/recommend-education', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!educationResponse) return

      const educationData = await educationResponse.json()

      if (!educationData.ok) {
        alert('Error: ' + educationData.error)
        return
      }

      setResultData({
        jobs: recommendationData.jobs?.slice(0, 3) || [],
        programs: educationData.programs || [],
      })

      setSelectedJob(null)
      setSelectedProgram(null)
      setRoadmapData(null)
      setRoadmapType('')
      setShowRoadmapPage(false)
      setShowResultsPage(true)
    } catch (err) {
      alert('Server error')
    } finally {
      setLoadingRecommendations(false)
    }
  }

  async function generateRoadmapForJob(job) {
    try {
      setLoadingRoadmap(true)
      setSelectedJob(job)
      setSelectedProgram(null)
      setRoadmapType('career')

      const studentProfileForAI = {
        yearOfStudy: formData.yearOfStudy,
        major: formData.major,
        gpa: formData.gpa,
        currentRole: formData.currentRole,
        technicalSkills: formData.technicalSkills,
        softSkills: formData.softSkills,
        tools: formData.tools,
        certifications: formData.certifications,
        timeline: formData.timeline,
        preferredLocation: formData.preferredLocation,
        preferredField: formData.preferredField,
        futureGoals: formData.futureGoals,
      }

      const roadmapResponse = await fetchWithAuth('http://localhost:4000/api/generate-roadmaps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentProfile: studentProfileForAI,
          selectedJob: job,
        }),
      })

      if (!roadmapResponse) return

      const roadmapResult = await roadmapResponse.json()

      if (!roadmapResult.ok) {
        alert('Error: ' + roadmapResult.error)
        return
      }

      setRoadmapData(roadmapResult)
      setActiveRoadmapStep(0)
      setShowRoadmapPage(true)
    } catch (err) {
      alert('Server error while generating roadmap')
    } finally {
      setLoadingRoadmap(false)
    }
  }

  async function generateRoadmapForProgram(program) {
    try {
      setLoadingRoadmap(true)
      setSelectedProgram(program)
      setSelectedJob(null)
      setRoadmapType('education')

      const studentProfileForAI = {
        yearOfStudy: formData.yearOfStudy,
        major: formData.major,
        gpa: formData.gpa,
        technicalSkills: formData.technicalSkills,
        softSkills: formData.softSkills,
        timeline: formData.timeline,
        preferredLocation: formData.preferredLocation,
        preferredField: formData.preferredField,
        futureGoals: formData.futureGoals,
      }

      const roadmapResponse = await fetchWithAuth('http://localhost:4000/api/generate-education-roadmap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentProfile: studentProfileForAI,
          selectedProgram: program,
        }),
      })

      if (!roadmapResponse) return

      const roadmapResult = await roadmapResponse.json()

      if (!roadmapResult.ok) {
        alert('Error: ' + roadmapResult.error)
        return
      }

      setRoadmapData(roadmapResult)
      setActiveRoadmapStep(0)
      setShowRoadmapPage(true)
    } catch (err) {
      alert('Server error while generating education roadmap')
    } finally {
      setLoadingRoadmap(false)
    }
  }

  function getSkillSectionCount(section) {
    if (section === 'technical') return formData.technicalSkills.length
    if (section === 'soft') return formData.softSkills.length
    if (section === 'tools') return formData.tools.length
    if (section === 'certifications') return formData.certifications.length
    return 0
  }

  function goToNextSkillSection() {
    const currentIndex = SKILL_SECTIONS.indexOf(activeSkillSection)
    if (currentIndex < SKILL_SECTIONS.length - 1) {
      setActiveSkillSection(SKILL_SECTIONS[currentIndex + 1])
    }
  }

  function goToPreviousSkillSection() {
    const currentIndex = SKILL_SECTIONS.indexOf(activeSkillSection)
    if (currentIndex > 0) {
      setActiveSkillSection(SKILL_SECTIONS[currentIndex - 1])
    }
  }

  function getShortStepLabel(stepItem, index) {
    if (stepItem?.phase) return stepItem.phase
    if (stepItem?.title) return stepItem.title
    return `Step ${index + 1}`
  }

  function getStepPreviewTitle(stepItem) {
    if (!stepItem?.title) return ''
    if (stepItem.title.length <= 22) return stepItem.title
    return `${stepItem.title.slice(0, 22)}...`
  }

  function getStepPreviewText(stepItem) {
    const text = stepItem?.phase || stepItem?.details || ''
    if (!text) return 'Roadmap step'
    if (text.length <= 48) return text
    return `${text.slice(0, 48)}...`
  }

  function renderStepContent() {
    if (step === 0) {
      return (
        <section className="form-step">
          <div className="form-card">
            <h2>Education Background</h2>
            <p className="card-text">
              Tell us about your current studies so we can recommend suitable jobs and programs for you.
            </p>

            <div className="grid">
              <label>
                University
                <input
                  value={formData.university}
                  onChange={(event) => updateField('university', event.target.value)}
                  placeholder="e.g. United Arab Emirates University"
                />
                {errors.university && <p className="warning">{errors.university}</p>}
              </label>

              <label>
                Year of Study
                <select
                  value={formData.yearOfStudy}
                  onChange={(event) => updateField('yearOfStudy', event.target.value)}
                >
                  <option value="">Select your current year</option>
                  {YEAR_OF_STUDY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Major
                <input
                  value={formData.major}
                  onChange={(event) => updateField('major', event.target.value)}
                  placeholder="e.g. Computer Science"
                />
                {errors.major && <p className="warning">{errors.major}</p>}
              </label>

              <label>
                GPA
                <input
                  type="number"
                  min="0"
                  max="4"
                  step="0.1"
                  value={formData.gpa}
                  onChange={(event) => updateField('gpa', event.target.value)}
                  placeholder="e.g. 3.5"
                />
                {errors.gpa && <p className="warning">{errors.gpa}</p>}
              </label>
            </div>
          </div>
        </section>
      )
    }

    if (step === 1) {
      return (
        <section className="form-step">
          <div className="form-card">
            <h2>Skills & Experience</h2>

            <p className="card-text">
              Enter your current role, then choose a category below and select your skills. You can move between categories anytime.
            </p>

            <div className="grid">
              <label>
                Current Role
                <input
                  value={formData.currentRole}
                  onChange={(e) => updateField('currentRole', e.target.value)}
                  placeholder="Your current status (e.g. Student, Intern)"
                />
                {errors.currentRole && <p className="warning">{errors.currentRole}</p>}
              </label>
            </div>

            <div className="skill-section-cards">

              <button
                type="button"
                className={`skill-section-card ${activeSkillSection === 'technical' ? 'active' : ''} ${getSkillSectionCount('technical') > 0 ? 'done' : ''}`}
                onClick={() => openSkillSection('technical')}
              >
                <span className="skill-section-card-title">Technical Skills</span>
                <span className="skill-section-card-count">
                  {getSkillSectionCount('technical')} selected
                </span>
              </button>

              <button
                type="button"
                className={`skill-section-card ${activeSkillSection === 'soft' ? 'active' : ''} ${getSkillSectionCount('soft') > 0 ? 'done' : ''}`}
                onClick={() => openSkillSection('soft')}
              >
                <span className="skill-section-card-title">Soft Skills</span>
                <span className="skill-section-card-count">
                  {getSkillSectionCount('soft')} selected
                </span>
              </button>

              <button
                type="button"
                className={`skill-section-card ${activeSkillSection === 'tools' ? 'active' : ''} ${getSkillSectionCount('tools') > 0 ? 'done' : ''}`}
                onClick={() => openSkillSection('tools')}
              >
                <span className="skill-section-card-title">Tools & Technologies</span>
                <span className="skill-section-card-count">
                  {getSkillSectionCount('tools')} selected
                </span>
              </button>

              <button
                type="button"
                className={`skill-section-card ${activeSkillSection === 'certifications' ? 'active' : ''} ${getSkillSectionCount('certifications') > 0 ? 'done' : ''}`}
                onClick={() => openSkillSection('certifications')}
              >
                <span className="skill-section-card-title">Certifications & Courses</span>
                <span className="skill-section-card-count">
                  {getSkillSectionCount('certifications')} selected
                </span>
              </button>
            </div>

            <div className="skill-section-panel" ref={skillPanelRef}>
              {activeSkillSection === 'technical' && (
                <div>
                  {Object.entries(SKILL_CATEGORIES).map(([category, skills]) => (
                    <div key={category} style={{ marginBottom: '18px' }}>
                      <h3>{category}</h3>

                      <div className="tags">
                        {skills.map((skill) => (
                          <span
                            key={skill}
                            className={`tag ${formData.technicalSkills.includes(skill) ? 'active' : ''}`}
                            onClick={() => {
                              if (formData.technicalSkills.includes(skill)) {
                                updateField(
                                  'technicalSkills',
                                  formData.technicalSkills.filter((s) => s !== skill)
                                )
                              } else {
                                updateField('technicalSkills', [...formData.technicalSkills, skill])
                              }
                            }}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}

                  {formData.technicalSkills.length > 0 && (
                    <p className="selected-summary">
                      Selected: {formData.technicalSkills.join(', ')}
                    </p>
                  )}
                </div>
              )}

              {activeSkillSection === 'soft' && (
                <div>
                  <h3>Soft Skills</h3>

                  <div className="tags">
                    {SOFT_SKILL_OPTIONS.map((skill) => (
                      <span
                        key={skill}
                        className={`tag ${formData.softSkills.includes(skill) ? 'active' : ''}`}
                        onClick={() => {
                          if (formData.softSkills.includes(skill)) {
                            updateField(
                              'softSkills',
                              formData.softSkills.filter((s) => s !== skill)
                            )
                          } else {
                            updateField('softSkills', [...formData.softSkills, skill])
                          }
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  {formData.softSkills.length > 0 && (
                    <p className="selected-summary">
                      Selected: {formData.softSkills.join(', ')}
                    </p>
                  )}
                </div>
              )}

              {activeSkillSection === 'tools' && (
                <div>
                  <h3>Tools & Technologies</h3>

                  <div className="tags">
                    {TOOL_OPTIONS.map((tool) => (
                      <span
                        key={tool}
                        className={`tag ${formData.tools.includes(tool) ? 'active' : ''}`}
                        onClick={() => {
                          if (formData.tools.includes(tool)) {
                            updateField(
                              'tools',
                              formData.tools.filter((t) => t !== tool)
                            )
                          } else {
                            updateField('tools', [...formData.tools, tool])
                          }
                        }}
                      >
                        {tool}
                      </span>
                    ))}
                  </div>

                  {formData.tools.length > 0 && (
                    <p className="selected-summary">
                      Selected: {formData.tools.join(', ')}
                    </p>
                  )}
                </div>
              )}

              {activeSkillSection === 'certifications' && (
                <div>
                  <h3>Certifications & Courses</h3>

                  <div className="tags">
                    {CERTIFICATION_OPTIONS.map((cert) => (
                      <span
                        key={cert}
                        className={`tag ${formData.certifications.includes(cert) ? 'active' : ''}`}
                        onClick={() => {
                          if (formData.certifications.includes(cert)) {
                            updateField(
                              'certifications',
                              formData.certifications.filter((c) => c !== cert)
                            )
                          } else {
                            updateField('certifications', [...formData.certifications, cert])
                          }
                        }}
                      >
                        {cert}
                      </span>
                    ))}
                  </div>

                  {formData.certifications.length > 0 && (
                    <p className="selected-summary">
                      Selected: {formData.certifications.join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )
    }

    if (step === 2) {
      return (
        <section className="form-step">
          <div className="form-card">
            <h2>Financial Goals</h2>
            
            <p className="card-text" style={{ marginBottom: '10px' }}>
              If you plan to continue your education, tell us about your budget and whether you need a scholarship.
            </p>

            <div className="grid">
              <label>
                Study Budget
                <select
                  value={formData.studyBudget}
                  onChange={(e) => updateField('studyBudget', e.target.value)}
                >
                  <option value="">Select study budget</option>
                  {STUDY_BUDGET_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Scholarship Needed
                <select
                  value={formData.scholarshipNeeded}
                  onChange={(e) => updateField('scholarshipNeeded', e.target.value)}
                >
                  <option value="">Select option</option>
                  {SCHOLARSHIP_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <p
                  className="card-text"
                  style={{
                    gridColumn: '1 / -1',
                    marginTop: '24px',
                    marginBottom: '0px'
                  }}
                >
                If you plan to work, tell us your expected salary range.
              </p>

              <label>
                Expected Salary
                <select
                  value={formData.expectedSalary}
                  onChange={(e) => updateField('expectedSalary', e.target.value)}
                >
                  <option value="">Select expected salary</option>
                  {EXPECTED_SALARY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>
      )
    }

    if (step === 3) {
      return (
        <section className="form-step">
          <div className="form-card">
            <h2>Future Planning</h2>
            <p className="card-text">
              Choose your preferred timeline for the roadmap, along with your preferred location and field for studying or working.
            </p>

            <div className="grid">
              <label>
                Timeline
                <select
                  value={formData.timeline}
                  onChange={(e) => updateField('timeline', e.target.value)}
                >
                  <option value="">Select timeline</option>
                  {TIMELINE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Preferred Location
                <select
                  value={formData.preferredLocation}
                  onChange={(e) => updateField('preferredLocation', e.target.value)}
                >
                  <option value="">Select preferred location</option>
                  {EMIRATE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Preferred Field
                <select
                  value={formData.preferredField}
                  onChange={(e) => updateField('preferredField', e.target.value)}
                >
                  <option value="">Select preferred field </option>
                  {FIELD_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label style={{ marginTop: '20px' }}>
              Future Goals (Optional)
              <textarea
                rows={5}
                maxLength={300}
                value={formData.futureGoals}
                onChange={(e) => updateField('futureGoals', e.target.value)}
                placeholder="Write anything about your goals, plans, or what kind of future you want."
              />
              {errors.futureGoals && <p className="warning">{errors.futureGoals}</p>}
            </label>
          </div>
        </section>
      )
    }

    return (
      <section className="form-step">
        <div className="form-card">
          <h2>Personality & Interests</h2>
          <p className="card-text">
            This helps us understand your preferences and recommend the best path for you.
          </p>

          <p className="card-text">Rate each statement from 1 to 5.</p>

          <div className="riasec-list">
            <label className="riasec-item">
              <span className="riasec-question">
                I enjoy solving technical and logical problems.
              </span>

              <div className="slider-wrap">
                <input
                  className="custom-slider"
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={personalityAnswers.q1}
                  style={{
                    '--slider-progress': `${((personalityAnswers.q1 - 1) / 4) * 100}%`,
                  }}
                  onInput={(e) =>
                    setPersonalityAnswers({
                      ...personalityAnswers,
                      q1: Number(e.target.value),
                    })
                  }
                />

                <div className="slider-scale">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <span
                      key={value}
                      className={personalityAnswers.q1 === value ? 'active' : ''}
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            </label>

            <label className="riasec-item">
              <span className="riasec-question">
                I like working with people and collaborating in teams.
              </span>

              <div className="slider-wrap">
                <input
                  className="custom-slider"
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={personalityAnswers.q2}
                  style={{
                    '--slider-progress': `${((personalityAnswers.q2 - 1) / 4) * 100}%`,
                  }}
                  onInput={(e) =>
                    setPersonalityAnswers({
                      ...personalityAnswers,
                      q2: Number(e.target.value),
                    })
                  }
                />

                <div className="slider-scale">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <span
                      key={value}
                      className={personalityAnswers.q2 === value ? 'active' : ''}
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            </label>

            <label className="riasec-item">
              <span className="riasec-question">
                I prefer clear structure, routines, and step-by-step tasks.
              </span>

              <div className="slider-wrap">
                <input
                  className="custom-slider"
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={personalityAnswers.q3}
                  style={{
                    '--slider-progress': `${((personalityAnswers.q3 - 1) / 4) * 100}%`,
                  }}
                  onInput={(e) =>
                    setPersonalityAnswers({
                      ...personalityAnswers,
                      q3: Number(e.target.value),
                    })
                  }
                />

                <div className="slider-scale">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <span
                      key={value}
                      className={personalityAnswers.q3 === value ? 'active' : ''}
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            </label>

            <label className="riasec-item">
              <span className="riasec-question">
                I enjoy taking initiative and leading projects or ideas.
              </span>

              <div className="slider-wrap">
                <input
                  className="custom-slider"
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={personalityAnswers.q4}
                  style={{
                    '--slider-progress': `${((personalityAnswers.q4 - 1) / 4) * 100}%`,
                  }}
                  onInput={(e) =>
                    setPersonalityAnswers({
                      ...personalityAnswers,
                      q4: Number(e.target.value),
                    })
                  }
                />

                <div className="slider-scale">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <span
                      key={value}
                      className={personalityAnswers.q4 === value ? 'active' : ''}
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            </label>

            <label className="riasec-item">
              <span className="riasec-question">
                I am interested in continuing my education after graduation.
              </span>

              <div className="slider-wrap">
                <input
                  className="custom-slider"
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={personalityAnswers.q5}
                  style={{
                    '--slider-progress': `${((personalityAnswers.q5 - 1) / 4) * 100}%`,
                  }}
                  onInput={(e) =>
                    setPersonalityAnswers({
                      ...personalityAnswers,
                      q5: Number(e.target.value),
                    })
                  }
                />

                <div className="slider-scale">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <span
                      key={value}
                      className={personalityAnswers.q5 === value ? 'active' : ''}
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            </label>

            <label className="riasec-item">
              <span className="riasec-question">
                I enjoy academic learning, research, and studying advanced topics.
              </span>

              <div className="slider-wrap">
                <input
                  className="custom-slider"
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={personalityAnswers.q6}
                  style={{
                    '--slider-progress': `${((personalityAnswers.q6 - 1) / 4) * 100}%`,
                  }}
                  onInput={(e) =>
                    setPersonalityAnswers({
                      ...personalityAnswers,
                      q6: Number(e.target.value),
                    })
                  }
                />

                <div className="slider-scale">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <span
                      key={value}
                      className={personalityAnswers.q6 === value ? 'active' : ''}
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            </label>

            <label className="riasec-item">
              <span className="riasec-question">
                I am willing to spend extra time and effort on postgraduate study or certifications.
              </span>

              <div className="slider-wrap">
                <input
                  className="custom-slider"
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={personalityAnswers.q7}
                  style={{
                    '--slider-progress': `${((personalityAnswers.q7 - 1) / 4) * 100}%`,
                  }}
                  onInput={(e) =>
                    setPersonalityAnswers({
                      ...personalityAnswers,
                      q7: Number(e.target.value),
                    })
                  }
                />

                <div className="slider-scale">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <span
                      key={value}
                      className={personalityAnswers.q7 === value ? 'active' : ''}
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            </label>
          </div>
        </div>
      </section>
    )
  }

  if (!token && !showAuthPage) {
    return (
      <main
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
          fontFamily: 'Arial, sans-serif',
          color: '#2e1065',
        }}
      >
        <nav
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '24px 60px',
            backgroundColor: '#7c3aed',
            color: 'white',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '28px', fontWeight: 'bold' }}>
            Wijhati AI
          </h2>

          <div style={{ display: 'flex', gap: '30px', fontSize: '18px' }}>
            <a href="#about" style={{ color: 'white', textDecoration: 'none', fontWeight: '500' }}>
              About
            </a>
            <a href="#contact" style={{ color: 'white', textDecoration: 'none', fontWeight: '500' }}>
              Contact
            </a>
          </div>
        </nav>

        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            textAlign: 'center',
            padding: '120px 20px 80px',
          }}
        >
          <h1
            style={{
              fontSize: '54px',
              maxWidth: '850px',
              marginBottom: '20px',
              lineHeight: '1.2',
              color: '#4c1d95',
            }}
          >
            Your AI Career Guide for UAE Students
          </h1>

          <p
            style={{
              fontSize: '22px',
              maxWidth: '700px',
              marginBottom: '35px',
              color: '#5b21b6',
              lineHeight: '1.6',
            }}
          >
            Explore the best path for your future in both career and education.
          </p>

          <button
            type="button"
            onClick={() => setShowAuthPage(true)}
            style={{
              backgroundColor: '#7c3aed',
              color: 'white',
              border: 'none',
              padding: '16px 34px',
              fontSize: '18px',
              borderRadius: '12px',
              cursor: 'pointer',
              fontWeight: 'bold',
              boxShadow: '0 8px 20px rgba(124, 58, 237, 0.25)',
            }}
          >
            Start Your Journey
          </button>
        </section>
        <section
          style={{
            padding: '20px 20px 80px',
            textAlign: 'center',
          }}
        >
          <h2
            style={{
              fontSize: '34px',
              color: '#4c1d95',
              marginBottom: '14px',
            }}
          >
            Why Choose Wijhati AI?
          </h2>

          <p
            style={{
              fontSize: '18px',
              color: '#5b21b6',
              marginBottom: '40px',
            }}
          >
            Personalized support for your academic and career journey.
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '24px',
              flexWrap: 'wrap',
              alignItems: 'center',
              maxWidth: '1100px',
              margin: '0 auto',
            }}
          >
            <div
              className="feature-card"
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e9d5ff',
                padding: '28px 24px',
                borderRadius: '18px',
                boxShadow: '0 10px 24px rgba(124, 58, 237, 0.12)',
                width: '280px',
              }}
            >
              <div style={{ fontSize: '34px', marginBottom: '12px' }}>🎯</div>
              <h3 style={{ marginBottom: '10px', color: '#4c1d95' }}>Career Guidance</h3>
              <p style={{ color: '#5b21b6', margin: 0, lineHeight: '1.6' }}>
                Explore career options based on your profile, strengths, and goals.
              </p>
            </div>

            <div
              className="feature-card"
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e9d5ff',
                padding: '28px 24px',
                borderRadius: '18px',
                boxShadow: '0 10px 24px rgba(124, 58, 237, 0.12)',
                width: '280px',
              }}
            >
              <div style={{ fontSize: '34px', marginBottom: '12px' }}>🎓</div>
              <h3 style={{ marginBottom: '10px', color: '#4c1d95' }}>Education Planning</h3>
              <p style={{ color: '#5b21b6', margin: 0, lineHeight: '1.6' }}>
                Discover study paths, universities, and scholarship opportunities.
              </p>
            </div>
          </div>
        </section>

        <section id="about" className="about-section">
          <h2 className="about-title">About</h2>

          <div className="about-grid">
            <div className="about-card">
              <div className="about-icon">🧠</div>
              <div>
                <h3>AI-Powered Guidance</h3>
                <p>
                  Wijhati AI helps UAE students and graduates make smarter decisions
                  about their future through AI-powered career and education guidance.
                </p>
              </div>
            </div>

            <div className="about-card">
              <div className="about-icon">📊</div>
              <div>
                <h3>Personalized Analysis</h3>
                <p>
                  Our platform analyzes your academic background, skills, and
                  preferences to recommend suitable jobs and study programs tailored to
                  your goals.
                </p>
              </div>
            </div>

            <div className="about-card about-card-wide">
              <div className="about-icon">🗺️</div>
              <div>
                <h3>Clear Roadmaps to Success</h3>
                <p>
                  We provide personalized roadmaps to help you build a clear and
                  structured path toward your future success.
                </p>
              </div>
            </div>
          </div>
        </section>
          
        <section
          id="contact"
          style={{
            padding: '40px 20px 70px',
            textAlign: 'center',
            color: '#5b21b6',
          }}
        >
          <h2 style={{ fontSize: '30px', color: '#4c1d95', marginBottom: '16px' }}>
            Contact
          </h2>
          <p style={{ fontSize: '18px' }}>Email: support@wijhati.ai</p>
        </section>
      </main>
    )
  }

  if (!token && showAuthPage) {
    return (
      <main className="app-shell">
        <header>
          <h1>{authMode === 'signup' ? 'Create account' : 'Log in'}</h1>
          <p>Use email and password to continue.</p>
        </header>

        <section className="form-step" style={{ marginTop: '10px' }}>
          <div
            className="form-card"
            style={{
              maxWidth: '460px',
              margin: '0 auto',
              padding: '36px',
              borderRadius: '24px',
              boxShadow: '0 12px 30px rgba(124, 58, 237, 0.12)',
            }}
          >

            {authMode === 'signup' && (
              <label>
                Name
                <input
                  type="text"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Enter your full name"
                />
              </label>
            )}

            <label>
              Email
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Enter your email"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </label>

            {authError && <p className="warning">{authError}</p>}

            <button
              type="button"
              onClick={handleAuthSubmit}
              style={{ width: '100%', marginTop: '10px' }}
            >
              {authMode === 'signup' ? 'Create Account' : 'Log In'}
            </button>

            <div style={{ marginTop: '18px', textAlign: 'center' }}>
              <p style={{ marginBottom: '10px', color: '#5b21b6' }}>
                {authMode === 'signup' ? 'Already have an account?' : 'Don’t have an account?'}
              </p>

              <button
                type="button"
                onClick={() => setAuthMode(authMode === 'signup' ? 'login' : 'signup')}
                style={{ minWidth: '180px' }}
              >
                {authMode === 'signup' ? 'Log In' : 'Create one'}
              </button>
            </div>

            <div style={{ marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => {
                  clearAuthForm()
                  setShowAuthPage(false)
                }}
                className="secondary-button"
              >
                Back to Home
              </button>
            </div>

          </div>
        </section>
      </main>
    )
  }

  if (token && showDashboardPage) {
    return (
      <main className="app-shell dashboard-shell">
        <header className="dashboard-hero">
          <div>
            <h1 className="dashboard-hero-title">
              Welcome back{user?.name ? `, ${user.name}` : ''}
            </h1>
            <p className="dashboard-hero-subtitle">
              Choose how you want to continue your journey.
            </p>
          </div>

          <button
            type="button"
            className="dashboard-logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </header>

        <section className="dashboard-cards-grid">
          <article className="dashboard-option-card">
            <div className="dashboard-option-icon">📝</div>
            <h2 className="dashboard-option-title">Resume Previous Input</h2>
            <div className="dashboard-option-line" />
            <p className="dashboard-option-text">
              Continue with your latest saved input, whether it was unfinished or already submitted.
            </p>

            <button
              type="button"
              className="dashboard-option-button"
              onClick={openResumeFromDashboard}
              disabled={!resumeProfile}
            >
              Continue
            </button>
          </article>

          <article className="dashboard-option-card">
            <div className="dashboard-option-icon">📁</div>
            <h2 className="dashboard-option-title">View Saved Roadmaps</h2>
            <div className="dashboard-option-line" />
            <p className="dashboard-option-text">
              Open or delete the roadmaps you saved before without generating them again.
            </p>

            <button
              type="button"
              className="dashboard-option-button"
              onClick={openSavedRoadmapsFromDashboard}
            >
              Open Roadmaps
            </button>
          </article>

          <article className="dashboard-option-card">
            <div className="dashboard-option-icon">🚀</div>
            <h2 className="dashboard-option-title">Start New</h2>
            <div className="dashboard-option-line" />
            <p className="dashboard-option-text">
              Start a new input form from the beginning and create fresh recommendations.
            </p>

            <button
              type="button"
              className="dashboard-option-button"
              onClick={startNewFromDashboard}
            >
              Start New Input
            </button>
          </article>
        </section>

        <section className="dashboard-note">
          <span className="dashboard-note-icon">💡</span>
          <p>
            You can always save a roadmap after generating it and access it later from your saved list.
          </p>
        </section>
      </main>
    )
  }

  if (token && showRoadmapPage && roadmapData) {
    const currentRoadmap =
      roadmapType === 'education'
        ? roadmapData.educationRoadmap
        : roadmapData.careerRoadmap

    const roadmapSteps = Array.isArray(currentRoadmap?.steps)
      ? currentRoadmap.steps
      : []

    const safeActiveStep =
      roadmapSteps.length > 0
        ? roadmapSteps[Math.min(activeRoadmapStep, roadmapSteps.length - 1)]
        : null

    return (
    
      <main className="app-shell roadmap-page-shell">
        <header className="dashboard-header roadmap-page-header">
          <div>
            <h1>
              {roadmapType === 'education' ? 'Your Education Roadmap' : 'Your Career Roadmap'}
            </h1>
            <p>
              A personalized step-by-step plan to help you achieve your goal.
            </p>
          </div>

          <div className="roadmap-header-buttons">
            <button
              type="button"
              className="secondary-button roadmap-top-button"
              onClick={saveCurrentRoadmap}
              disabled={savingRoadmap}
            >
              {savingRoadmap ? 'Saving...' : 'Save Roadmap'}
            </button>

            <button
              type="button"
              className="secondary-button roadmap-top-button"
              onClick={() => fetchSavedRoadmaps('roadmap')}
            >
              View Saved Roadmaps
            </button>

            <button
              type="button"
              className="secondary-button roadmap-top-button"
              onClick={() => {
                setShowRoadmapPage(false)
                setShowResultsPage(true)
                setRoadmapData(null)
                setActiveRoadmapStep(0)
              }}
            >
              Back to Results
            </button>

            <button
              type="button"
              className="secondary-button roadmap-top-button"
              onClick={() => {
                setShowRoadmapPage(false)
                setRoadmapData(null)
                setSelectedJob(null)
                setSelectedProgram(null)
                setRoadmapType('')
                setActiveRoadmapStep(0)
                setShowResultsPage(false)
              }}
            >
              Start Over
            </button>
          </div>          
        </header>

        <section className="form-step">
          <div className="form-card roadmap-main-card">
            <div className="roadmap-hero">
              <div className="roadmap-chip">
                {roadmapType === 'education'
                  ? currentRoadmap?.programName || selectedProgram?.program_name || 'Education Roadmap'
                  : currentRoadmap?.jobTitle || selectedJob?.title || 'Career Roadmap'}
              </div>

              <p className="roadmap-hero-text">
                {currentRoadmap?.explanation || 'No explanation available.'}
              </p>
            </div>

            <div className="roadmap-overview-bar">
              <div className="roadmap-meta-pill">
                <span className="roadmap-meta-label">Overall Duration</span>
                <strong>{currentRoadmap?.overallDuration || 'Not specified'}</strong>
              </div>

              {roadmapType === 'career' && roadmapData?.selectedJob && (
                <>
                  <div className="roadmap-meta-pill">
                    <span className="roadmap-meta-label">Target Role</span>
                    <strong>{roadmapData.selectedJob.title || 'Not specified'}</strong>
                  </div>

                  <div className="roadmap-meta-pill">
                    <span className="roadmap-meta-label">Location</span>
                    <strong>{roadmapData.selectedJob.city || 'Not specified'}</strong>
                  </div>
                </>
              )}

              {roadmapType === 'education' && roadmapData?.selectedProgram && (
                <>
                  <div className="roadmap-meta-pill">
                    <span className="roadmap-meta-label">Program</span>
                    <strong>{roadmapData.selectedProgram.program_name || 'Not specified'}</strong>
                  </div>

                  <div className="roadmap-meta-pill">
                    <span className="roadmap-meta-label">University</span>
                    <strong>{roadmapData.selectedProgram.university || 'Not specified'}</strong>
                  </div>
                </>
              )}
            </div>

            {roadmapSteps.length > 0 && (
              <>
                <div
                  className="roadmap-top-strip"
                  style={{ '--roadmap-step-count': roadmapSteps.length }}
                >
                  <div className="roadmap-strip-line" />

                  {roadmapSteps.map((stepItem, index) => {
                    const isActive = index === activeRoadmapStep
                    const isDone = index < activeRoadmapStep
                    const isTop = index % 2 === 0

                    return (
                      <div
                        key={index}
                        className={`roadmap-step-node ${isTop ? 'top' : 'bottom'} ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                      >
                        <button
                          type="button"
                          className="roadmap-step-node-button"
                          onClick={() => setActiveRoadmapStep(index)}
                          title={stepItem.title || `Step ${index + 1}`}
                        >
                          <div className="roadmap-step-connector" />

                          <div className="roadmap-step-circle">
                            {index + 1}
                          </div>

                          <div className="roadmap-step-card-mini">
                            <div className="roadmap-step-mini-title">
                              {stepItem.title || `Step ${index + 1}`}
                            </div>
                          </div>
                        </button>
                      </div>
                    )
                  })}
                </div>

                <div className="roadmap-body">
                  <aside className="roadmap-sidebar">
                    {roadmapSteps.map((stepItem, index) => (
                      <button
                        key={index}
                        type="button"
                        className={`roadmap-sidebar-item ${index === activeRoadmapStep ? 'active' : ''}`}
                        onClick={() => setActiveRoadmapStep(index)}
                      >
                        <span className="roadmap-sidebar-number">{index + 1}</span>
                        <span className="roadmap-sidebar-text">
                          {stepItem.title || `Step ${index + 1}`}
                        </span>
                      </button>
                    ))}
                  </aside>

                  {safeActiveStep && (
                    <div className="roadmap-detail-card">
                      <div className="roadmap-detail-topline">
                        <span className="roadmap-detail-stepcount">
                          STEP {activeRoadmapStep + 1} OF {roadmapSteps.length}
                        </span>
                      </div>

                      <h3 className="roadmap-detail-title">
                        {safeActiveStep.title || 'Roadmap Step'}
                      </h3>

                      <p style={{ fontWeight: '600', color: '#7c3aed', marginBottom: '10px' }}>
                        ⏱ {safeActiveStep.duration || 'Duration not specified'}
                      </p>

                      <p className="roadmap-detail-description">
                        {safeActiveStep.details || 'No details available.'}
                      </p>

                      <div className="roadmap-detail-grid">
                        {Array.isArray(safeActiveStep.actions) && safeActiveStep.actions.length > 0 && (
                          <div className="roadmap-section-card">
                            <h4>What to do</h4>
                            <ul className="roadmap-detail-list">
                              {safeActiveStep.actions.map((action, actionIndex) => (
                                <li key={actionIndex}>{action}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {Array.isArray(safeActiveStep.recommendedResources) &&
                          safeActiveStep.recommendedResources.length > 0 && (
                            <div className="roadmap-section-card">
                                <h4>Recommended Resources</h4>
                                <ul className="roadmap-detail-list">
                                  {safeActiveStep.recommendedResources.map((resource, resourceIndex) => (
                                    renderResourceItem(resource, resourceIndex)
                                  ))}
                                </ul>
                              </div>
                            )}
                      </div>

                      {roadmapType === 'career' &&
                        Array.isArray(safeActiveStep.courses) &&
                        safeActiveStep.courses.length > 0 && (
                          <div className="roadmap-section-card roadmap-courses-section">
                            <h4>Recommended Courses</h4>

                            <div className="roadmap-course-grid">
                              {safeActiveStep.courses.map((course, courseIndex) => (
                                <div key={courseIndex} className="roadmap-course-card">
                                  <p className="roadmap-course-title">
                                    {course.title}
                                    {course.provider ? ` — ${course.provider}` : ''}
                                  </p>

                                  {course.reason && (
                                    <p className="roadmap-course-reason">{course.reason}</p>
                                  )}

                                  {course.link && (
                                    <a
                                      href={course.link}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="roadmap-course-link"
                                    >
                                      Open course / certificate
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    )
  }

  if (token && showSavedRoadmapsPage) {
    return (
      <main className="app-shell">
        <header className="dashboard-header">
          <div>
            <h1>View Saved Roadmaps</h1>
            <p>Open a previously saved roadmap or delete one to make space for a new save.</p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setShowSavedRoadmapsPage(false)

                if (savedRoadmapsSource === 'roadmap') {
                  setShowRoadmapPage(true)
                } else {
                  setShowDashboardPage(true)
                }
              }}
            >
              {savedRoadmapsSource === 'roadmap' ? 'Back to Roadmap' : 'Back to Dashboard'}
            </button>

            <button type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <section className="recommendation-section">
          {loadingSavedRoadmaps ? (
            <div className="roadmap-card compact-card">
              <h2>Loading saved roadmaps...</h2>
            </div>
          ) : savedRoadmaps.length > 0 ? (
            <div className="recommendation-grid">
              {savedRoadmaps.map((item) => (
                <div key={item.id} className="roadmap-card compact-card">
                  <h2>{item.title || 'View Saved Roadmaps'}</h2>

                  <div className="compact-meta">
                    <span>{item.roadmap_type === 'education' ? 'Education' : 'Career'}</span>
                    <span className="compact-score">{item.target_name}</span>
                  </div>

                  <div className="insight-box">
                    <p>
                      <strong>Saved on:</strong>{' '}
                      {item.created_at
                        ? new Date(item.created_at).toLocaleDateString()
                        : 'Unknown date'}
                    </p>
                  </div>

                  <div className="card-spacer" />

                  <div className="actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => deleteSavedRoadmap(item.id)}
                    >
                      Delete
                    </button>

                    <button
                      type="button"
                      onClick={() => openSavedRoadmap(item)}
                    >
                      Open Roadmap
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="roadmap-card compact-card">
              <h2>No saved roadmaps yet</h2>
              <div className="insight-box">
                Save a roadmap after generating it, and it will appear here.
              </div>
            </div>
          )}
        </section>
      </main>
    )
  }

  if (token && showResultsPage) {
    return (
      <main className="app-shell">
        <header className="dashboard-header">
          <div>
            <h1>Your Recommendations</h1>
            <p>
              Review the recommended jobs and programs, then choose one to generate a personalized roadmap.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowResultsPage(false)
              setSelectedJob(null)
              setSelectedProgram(null)
              setRoadmapData(null)
            }}
          >
            Back to Form
          </button>
        </header>

        <section className="recommendation-section">
          <h2 className="recommendation-title">Recommended Jobs</h2>

          <div className="recommendation-grid">
            {resultData.jobs.length > 0 ? (
              resultData.jobs.map((job, index) => (
                <div key={job.id || index} className="roadmap-card compact-card career-card">
                  <h2>{job.title || 'Untitled Job'}</h2>

                  <div className="compact-meta">
                    <span>Rank #{index + 1}</span>
                    <span className="compact-score">{job.match_score ?? 0}% Match</span>
                  </div>

                  <div className="insight-box">
                    <p><strong>All Matching Points:</strong></p>
                    <ul className="insight-list">
                      {Array.isArray(job.topMatches) && job.topMatches.length > 0 ? (
                        job.topMatches.map((item, i) => (
                          <li key={i}>
                            {item.label} ({item.score}%)
                          </li>
                        ))
                      ) : (
                        <li>No strong matching points found</li>
                      )}
                    </ul>
                  </div>

                  <div className="insight-box">
                    <p><strong>All Weak Points:</strong></p>
                    <ul className="insight-list">
                      {Array.isArray(job.topMismatches) && job.topMismatches.length > 0 ? (
                        job.topMismatches.map((item, i) => (
                          <li key={i}>
                            {item.label} ({item.score}%)
                          </li>
                        ))
                      ) : (
                        <li>No weak points found</li>
                      )}
                    </ul>
                  </div>

                  <div className="card-spacer" />

                  <div className="actions">
                    <button
                      type="button"
                      onClick={() => generateRoadmapForJob(job)}
                      disabled={loadingRoadmap}
                    >
                      {loadingRoadmap && selectedJob?.id === job.id
                        ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div className="spinner"></div>
                            <span>Generating...</span>
                          </div>
                        )
                        : 'Generate Career Roadmap'}
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="roadmap-card compact-card career-card">
                <h2>No jobs found</h2>
                <div className="insight-box">
                  No matching jobs were returned by the system.
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="recommendation-section">
          <h2 className="recommendation-title">Recommended Educational Programs</h2>

          <div className="recommendation-grid">
            {resultData.programs && resultData.programs.length > 0 ? (
              resultData.programs.map((program, index) => (
                <div key={program.id || index} className="roadmap-card compact-card education-card">
                  <h2>{program.program_name || 'Program'}</h2>

                  <p
                    style={{
                      marginTop: '-4px',
                      marginBottom: '10px',
                      color: '#7c3aed',
                      fontWeight: 600,
                    }}
                  >
                    {program.university || 'University not specified'}
                  </p>

                  <div className="compact-meta">
                    <span>Rank #{index + 1}</span>
                    <span className="compact-score">{program.match_score ?? 0}% Match</span>
                  </div>

                  <div className="insight-box">
                    <p><strong>All Matching Points:</strong></p>
                    <ul className="insight-list">
                      {Array.isArray(program.topMatches) && program.topMatches.length > 0 ? (
                        program.topMatches.map((item, i) => (
                          <li key={i}>
                            {item.label} ({item.score}%)
                          </li>
                        ))
                      ) : (
                        <li>No strong matching points found</li>
                      )}
                    </ul>
                  </div>

                  <div className="insight-box">
                    <p><strong>All Weak Points:</strong></p>
                    <ul className="insight-list">
                      {Array.isArray(program.topMismatches) && program.topMismatches.length > 0 ? (
                        program.topMismatches.map((item, i) => (
                          <li key={i}>
                            {item.label} ({item.score}%)
                          </li>
                        ))
                      ) : (
                        <li>No weak points found</li>
                      )}
                    </ul>
                  </div>

                  <div className="card-spacer" />

                  <div className="actions">
                    <button
                      type="button"
                      onClick={() => generateRoadmapForProgram(program)}
                      disabled={loadingRoadmap}
                    >
                      {loadingRoadmap && selectedProgram?.id === program.id
                        ? 'Generating...'
                        : 'Generate Education Roadmap'}
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="roadmap-card compact-card education-card">
                <h2>No programs found</h2>
                <div className="insight-box">
                  No matching programs were returned by the system.
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    )
  }
    
  return (
    <main className="app-shell">
      <header className="dashboard-header">
        <div>
          <h1>Welcome{user?.name ? `, ${user.name}` : ''}</h1>
          <p>Complete your profile to get the best tech career and education recommendations.</p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              setShowDashboardPage(true)
              setShowResultsPage(false)
              setShowRoadmapPage(false)
              setShowSavedRoadmapsPage(false)
            }}
          >
            Back to Dashboard
          </button>

          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <div className="app-layout">
        <aside className="sidebar-stepper">
          {STEP_TITLES.map((title, index) => (
            <div key={title} className="sidebar-step">
              <div
                className={`sidebar-step-circle ${
                  index === step ? 'active' : index < step ? 'done' : ''
                }`}
              >
                {index + 1}
              </div>

              <div className="sidebar-step-content">
                <span
                  className={`sidebar-step-title ${
                    index === step ? 'active' : index < step ? 'done' : ''
                  }`}
                >
                  {title}
                </span>

                {index < STEP_TITLES.length - 1 && (
                  <div className={`sidebar-step-line ${index < step ? 'done' : ''}`} />
                )}
              </div>
            </div>
          ))}
        </aside>

        <section className="main-form-content">
          {renderStepContent()}
        </section>
      </div>

      <footer className="actions">
        <button
          type="button"
          onClick={() => setStep((current) => Math.max(0, current - 1))}
          disabled={step === 0}
        >
          Back
        </button>

        <button
          type="button"
          onClick={handleNextStep}
          disabled={isLastStep}
        >
          Next
        </button>

        {isLastStep && (
          <button type="button" onClick={submitProfile} disabled={loadingRecommendations}>
            {loadingRecommendations ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="spinner"></div>
                <span>Generating recommendations...</span>
              </div>
            ) : 'Submit Profile'}
          </button>
        )}
      </footer>
    </main>
  )
}

export default App
