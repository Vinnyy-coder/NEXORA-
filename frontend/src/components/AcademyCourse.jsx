import {ArrowRight, BarChart3, BrainCircuit, Braces, ChartPie, Cloud, Code2, Cpu, Database, Layers3, ShieldCheck, Sparkles} from 'lucide-react'
import {motion, useReducedMotion} from 'framer-motion'

const themes = {
  'Artificial Intelligence and Machine Learning': [BrainCircuit,'#5145b4','#ded9ff'],
  'Data Analytics': [BarChart3,'#06645c','#ccf0e9'],
  'Data Science': [Database,'#155fa5','#d3ecff'],
  'Generative AI': [Sparkles,'#6d399e','#ead8fd'],
  'Web Development': [Code2,'#174eae','#d9e7ff'],
  'Python Programming': [Braces,'#885023','#fce5cc'],
  'Cloud Computing': [Cloud,'#245698','#d9f0ff'],
  'Cybersecurity': [ShieldCheck,'#28664d','#ddf3df'],
  'Full Stack Development': [Layers3,'#443488','#e6e2ff'],
  'Business Intelligence': [ChartPie,'#854170','#fae1f0'],
}

export function CategoryIcon({category,size=22}) {
  const [Icon] = themes[category] || [Cpu]
  return <Icon size={size} aria-hidden="true"/>
}

export function CourseArt({category}) {
  const [,ink,paper] = themes[category] || [Cpu,'#235abd','#e0ecff']
  return <div className="academy-art" style={{'--art-ink':ink,'--art-paper':paper}} aria-hidden="true">
    <div className="academy-art-ring"/><div className="academy-art-icon"><CategoryIcon category={category} size={45}/></div>
  </div>
}

export const courseHref = course => '/academy/courses/' + course.id
export const lessonHref = (course, lesson) => courseHref(course) + '/lessons/' + lesson
export const duration = minutes => minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + minutes % 60 + ' min' : '')

export function ProgressBar({title, progress}) {
  return <div className="academy-progress">
    <span>{progress}% complete</span><progress aria-label={title + ' progress'} value={progress} max="100"/>
  </div>
}

export function CourseCard({course, enrollment, learning = false}) {
  const quiet = useReducedMotion()
  return <motion.article className="panel academy-card" whileHover={quiet ? undefined : {y:-3}}>
    <a href={courseHref(course)} tabIndex={-1} aria-hidden="true"><CourseArt category={course.category}/></a>
    <div className="academy-card-content">
      <span className="academy-category">{course.category}</span>
      <h3><a href={courseHref(course)}>{course.title}</a></h3>
      <p>{course.description}</p>
      <p className="academy-meta">{course.level} · {duration(course.minutes)} · {course.lesson_count} lessons</p>
      <p className="academy-provider">{course.provider}</p>
      {enrollment && <ProgressBar title={course.title} progress={enrollment.progress}/>}
      <a className="academy-card-link" href={learning && enrollment ? lessonHref(course,enrollment.resume) : courseHref(course)}>
        {learning && enrollment ? (enrollment.progress === 100 ? 'Review lessons' : 'Continue Learning') : 'View Course'} <ArrowRight size={16}/>
      </a>
    </div>
  </motion.article>
}
