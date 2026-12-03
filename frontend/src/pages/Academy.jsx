import {useEffect, useRef, useState} from 'react'
import {motion, useReducedMotion} from 'framer-motion'
import {ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Clock3, GraduationCap, Search} from 'lucide-react'
import {Header, Footer} from '../components/Layout'
import {CategoryIcon, CourseArt, CourseCard, ProgressBar, courseHref, duration, lessonHref} from '../components/AcademyCourse'
import {api} from '../services/api'

const levels = ['Beginner','Intermediate','Advanced']
const initialFilters = {query:'',category:'',level:'',time:'',sort:'recommended'}
const academyApi = (path, options) => api('/academy' + path, options)

function useData(load, dependencies) {
  const [state,setState] = useState({loading:true})
  const [attempt,setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setState({loading:true})
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({data})
    }).catch(error => {
      if (!controller.signal.aborted) setState({error})
    })
    return () => controller.abort()
  }, [...dependencies,attempt])
  return {...state,retry:() => setAttempt(value => value+1)}
}

function RequestStatus({state}) {
  if (state.loading) return <p className="academy-status" role="status">Loading Academy…</p>
  if (!state.error) return null
  return <div className="alert error" role="alert">{state.error.message} <button className="link-button" onClick={state.retry}>Try again</button></div>
}

function AcademyNav({learning}) {
  return <div className="academy-subnav"><nav className="wrap" aria-label="Academy">
    <a className="academy-brand" href="/academy"><GraduationCap size={23}/> Nexora Academy</a>
    <a href="/academy" aria-current={!learning ? 'page' : undefined}>Explore</a>
    <a href="/academy/learning" aria-current={learning ? 'page' : undefined}>My Learning</a>
  </nav></div>
}

function Cards({courses,learning = false,enrollments = {}}) {
  return <div className="academy-cards">{courses.map(course => <CourseCard key={course.id} course={course} enrollment={enrollments[course.id]} learning={learning}/>)}</div>
}

function Hub({learning}) {
  const state = useData(async signal => {
    const [catalog,enrollments] = await Promise.all([academyApi('/catalog',{signal}),academyApi('/learning',{signal})])
    return {...catalog,enrollments}
  },[])
  const [filters,setFilters] = useState(initialFilters)
  const [tab,setTab] = useState('All enrolled')
  const catalogHeading = useRef(null)
  const loaded = Boolean(state.data)
  useEffect(() => {
    if (loaded && location.hash === '#catalog') catalogHeading.current?.scrollIntoView({block:'start'})
  },[loaded])
  const update = (name,value) => setFilters(current => ({...current,[name]:value}))
  if (!state.data) return <div className="wrap academy-section"><RequestStatus state={state}/></div>
  const {courses,categories,recent,enrollments} = state.data
  const enrolled = courses.filter(course => enrollments[course.id])
  const filtered = courses.filter(course =>
    course.title.toLowerCase().includes(filters.query.trim().toLowerCase()) &&
    (!filters.category || course.category === filters.category) &&
    (!filters.level || course.level === filters.level) &&
    (!filters.time || (filters.time === 'short' ? course.minutes <= 60 : course.minutes > 60)))
  if (filters.sort !== 'recommended') filtered.sort((a,b) => (filters.sort === 'az' ? 1 : -1) * a.title.localeCompare(b.title))

  if (learning) {
    const visible = enrolled.filter(course => tab === 'All enrolled' ||
      (tab === 'Completed' ? enrollments[course.id].progress === 100 : enrollments[course.id].progress < 100))
    return <div className="wrap academy-section"><div className="page-title"><h1>My Learning</h1><p>Pick up a course where you left off. Your progress is saved for this browser.</p></div>
      <div className="academy-tabs" aria-label="Filter enrolled courses">{['All enrolled','In progress','Completed'].map(item =>
        <button key={item} className="button secondary" aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}</div>
      {visible.length ? <Cards courses={visible} learning enrollments={enrollments}/> :
        <div className="panel academy-empty"><BookOpen size={26}/><p>{enrolled.length ? 'No courses match this view.' : 'You have not enrolled in a course yet.'}</p><a className="button" href="/academy#catalog">Browse courses</a></div>}
    </div>
  }

  return <>
    <section className="academy-hero"><div className="wrap academy-hero-inner"><div>
      <span className="hero-label"><GraduationCap size={17}/> Nexora Academy</span>
      <h1>Learn New Skills.<br/>Build Your Future.</h1>
      <p>Explore technology courses, develop practical skills and track your learning journey with Nexora Academy.</p>
      <div className="actions"><a className="button bright" href="#catalog">Explore courses <ArrowRight size={17}/></a><a className="button inverse" href="/academy/learning">My Learning</a></div>
    </div><div className="academy-hero-art" aria-hidden="true"><BookOpen size={92} strokeWidth={1.2}/></div></div></section>
    <div className="wrap">
      <section className="academy-section"><h2>Featured courses</h2><Cards courses={courses.filter(course => course.featured)} enrollments={enrollments}/></section>
      <section className="academy-section"><h2>Popular categories</h2><div className="academy-categories">
        {categories.map(category => <button className="panel" key={category} onClick={() => {
          setFilters({...initialFilters,category}); catalogHeading.current.focus(); catalogHeading.current.scrollIntoView({block:'start'})
        }}><CategoryIcon category={category}/>{category}</button>)}
      </div></section>
      <section className="academy-section"><h2>Recently added courses</h2><Cards courses={recent.map(id => courses.find(course => course.id === id)).filter(Boolean)}/></section>
      <section className="academy-section"><div className="section-head"><h2>My Learning</h2><a className="text-link" href="/academy/learning">Open My Learning <ArrowRight size={16}/></a></div>
        {enrolled.length ? <Cards courses={enrolled.slice(0,3)} learning enrollments={enrollments}/> : <p>Enroll in a course to track your progress here.</p>}
      </section>
      <section className="academy-section" id="catalog"><h2 ref={catalogHeading} tabIndex={-1}>Course catalog</h2>
        <div className="panel academy-filters">
          <label htmlFor="academy-search">Search courses<span className="search"><Search size={17}/><input id="academy-search" type="search" placeholder="Search by course name" value={filters.query} onChange={event => update('query',event.target.value)}/></span></label>
          <label>Category<select value={filters.category} onChange={event => update('category',event.target.value)}><option value="">All categories</option>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
          <label>Difficulty<select value={filters.level} onChange={event => update('level',event.target.value)}><option value="">All levels</option>{levels.map(level => <option key={level}>{level}</option>)}</select></label>
          <label>Duration<select value={filters.time} onChange={event => update('time',event.target.value)}><option value="">Any duration</option><option value="short">Up to 1 hour</option><option value="long">Over 1 hour</option></select></label>
          <label>Sort by<select value={filters.sort} onChange={event => update('sort',event.target.value)}><option value="recommended">Recommended</option><option value="az">Title A–Z</option><option value="za">Title Z–A</option></select></label>
        </div>
        <div className="academy-results"><p role="status">{filtered.length} {filtered.length === 1 ? 'course' : 'courses'}</p><button className="link-button" onClick={() => setFilters(initialFilters)}>Reset filters</button></div>
        {filtered.length ? <Cards courses={filtered} enrollments={enrollments}/> : <div className="panel academy-empty"><p>No courses match these filters.</p></div>}
      </section>
    </div>
  </>
}

function Outline({course,enrollment,active}) {
  return <div className="academy-outline">{course.modules.map(module => <div key={module.title}>
    <h3>{module.title}</h3><ul>{module.lessons.map(lesson =>
      <li key={lesson.id}>{enrollment ? <a href={lessonHref(course,lesson.id)} aria-current={active === lesson.id ? 'page' : undefined}>
        <span>{enrollment.completed.includes(lesson.id) ? <Check size={17}/> : <BookOpen size={17}/>}</span>{lesson.title}
      </a> : <span><BookOpen size={17}/>{lesson.title}</span>}</li>
    )}</ul></div>)}</div>
}

function CoursePage({courseId,lessonId}) {
  const state = useData(async signal => {
    const [course, records] = await Promise.all([academyApi('/courses/'+courseId,{signal}),academyApi('/learning',{signal})])
    const enrollment = records[courseId]
    if (!lessonId || !enrollment) return {course,enrollment}
    const path = '/courses/'+courseId+'/lessons/'+lessonId
    const lesson = await academyApi(path,{signal})
    const progress = await academyApi('/learning/'+courseId+'/lessons/'+lessonId,{method:'PUT',data:{},signal})
    return {course,enrollment:progress,lesson}
  },[courseId,lessonId])
  const [saved,setSaved] = useState(null)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function start() {
    setBusy(true);setError('')
    try {
      const enrollment = await academyApi('/learning/'+courseId,{method:'PUT',data:{}})
      location.assign(lessonHref({id:courseId},enrollment.resume))
    } catch (error) {setError(error.message);setBusy(false)}
  }
  async function complete(completed) {
    setBusy(true);setError('')
    try {
      setSaved(await academyApi('/learning/'+courseId+'/lessons/'+lessonId,{method:'PUT',data:{completed}}))
    } catch (error) {setError(error.message)}
    finally {setBusy(false)}
  }
  if (!state.data) return <div className="wrap academy-section"><a className="text-link" href="/academy"><ArrowLeft size={16}/> Back to Academy</a><RequestStatus state={state}/></div>
  const {course,lesson} = state.data
  const enrollment = saved || state.data.enrollment
  const lessons = course.modules.flatMap(module => module.lessons)
  const index = lessons.findIndex(item => item.id === lessonId)
  const next = lessons[index+1]
  const done = enrollment?.completed.includes(lessonId)
  return <div className="wrap academy-section">
    <a className="text-link academy-back" href={lesson ? courseHref(course) : '/academy#catalog'}><ArrowLeft size={16}/>{lesson ? 'Course details' : 'Course catalog'}</a>
    {!lesson ? <>
      <section className="panel academy-detail-hero"><div><span className="academy-category">{course.category}</span><h1>{course.title}</h1><p>{course.description}</p>
        <p className="academy-detail-meta"><Clock3 size={18}/> {duration(course.minutes)} · {course.level} · {course.lesson_count} lessons</p><p className="academy-provider">Course by {course.provider}</p>
        {enrollment && <ProgressBar title={course.title} progress={enrollment.progress}/>}
        {enrollment ? <a className="button" href={lessonHref(course,enrollment.resume)}>{enrollment.progress === 100 ? 'Review lessons' : 'Continue Learning'} <ArrowRight size={17}/></a> :
          <button className="button" disabled={busy} onClick={start}>{busy ? 'Enrolling…' : 'Start Learning'} <ArrowRight size={17}/></button>}
        {error && <p className="alert error" role="alert">{error}</p>}
      </div><CourseArt category={course.category}/></section>
      <div className="academy-detail-grid"><section className="panel academy-box"><h2>Learning objectives</h2><ul className="academy-objectives">
        {course.objectives.map(objective => <li key={objective}><Check size={17}/>{objective}</li>)}</ul></section>
        <section className="panel academy-box"><h2>Course syllabus</h2><Outline course={course} enrollment={enrollment}/></section></div>
    </> : <div className="academy-lesson-grid">
      <aside className="panel academy-box"><h2>Course lessons</h2><ProgressBar title={course.title} progress={enrollment.progress}/><Outline course={course} enrollment={enrollment} active={lessonId}/></aside>
      <article className="panel academy-box academy-lesson"><p className="academy-category">Lesson {index+1} of {course.lesson_count}</p><h1>{lesson.title}</h1><p>{lesson.body}</p>
        <div className="academy-example"><h2>Worked example</h2><p>{lesson.example}</p></div>
        <div className="academy-example"><h2>Practice</h2><p>{lesson.exercise}</p><details><summary>Show answer</summary><p>{lesson.answer}</p></details></div>
        {error && <p className="alert error" role="alert">{error}</p>}
        <p role="status" className="academy-meta">{done ? 'Lesson complete.' : ''}</p>
        <div className="actions"><button className="button" disabled={busy} onClick={() => complete(!done)}>{done ? 'Mark incomplete' : 'Mark complete'} <Check size={17}/></button>
        {next && <a className="button secondary" href={lessonHref(course,next.id)}>Next lesson <ChevronRight size={17}/></a>}
        {!next && <a className="button secondary" href="/academy/learning">My Learning</a>}</div>
      </article></div>}
  </div>
}

export function Academy() {
  const [, , segment, courseId,,lessonId] = location.pathname.split('/')
  const learning = segment === 'learning'
  const quiet = useReducedMotion()
  return <><Header/><AcademyNav learning={learning}/><motion.main className="academy-main" initial={quiet ? false : {opacity:0,y:5}} animate={{opacity:1,y:0}} transition={{duration:.2}}>
    {segment === 'courses' && courseId ? <CoursePage courseId={encodeURIComponent(courseId)} lessonId={lessonId && encodeURIComponent(lessonId)}/> : <Hub learning={learning}/>}
  </motion.main><Footer/></>
}
