import {motion, useReducedMotion} from 'framer-motion'
import {Braces, Cpu, GitBranch, Sparkles, Zap} from 'lucide-react'

const points = [[89,121],[150,58],[204,124],[125,216],[213,267],[301,81],[331,185],[386,107],[428,225],[318,298],[457,151],[273,171],[281,231]]
const edges = [[0,1],[0,2],[0,3],[1,2],[1,5],[2,3],[2,5],[2,11],[3,4],[3,11],[4,9],[4,12],[5,7],[5,11],[6,7],[6,8],[6,9],[6,11],[6,12],[7,10],[8,9],[8,10],[9,12],[11,12]]
const floaters = [
  {icon: Braces, style: 'chip-code', label: null},
  {icon: Cpu, style: 'chip-core', label: null},
  {icon: Sparkles, style: 'chip-response', label: 'AI response'},
  {icon: GitBranch, style: 'chip-flow', label: null},
  {icon: Zap, style: 'chip-action', label: 'Lead captured'},
]
export function Network() {
  const quiet = useReducedMotion()
  return <div className="network" aria-hidden="true">
    <div className="network-grid"/>
    <svg viewBox="0 0 530 360" className="mesh" preserveAspectRatio="xMidYMid meet">
      <defs><radialGradient id="nexora-glow"><stop stopColor="#6592ff" stopOpacity=".56"/><stop offset="1" stopColor="#6592ff" stopOpacity="0"/></radialGradient></defs>
      <ellipse cx="276" cy="172" rx="213" ry="147" fill="url(#nexora-glow)"/>
      {edges.map(([a,b], index) => <motion.line key={index} x1={points[a][0]} y1={points[a][1]} x2={points[b][0]} y2={points[b][1]} stroke="#87b5ff" strokeWidth="1.25" strokeDasharray={index % 3 === 0 ? '5 5' : undefined} opacity=".45"
        animate={quiet ? undefined : {opacity:[.25,.85,.25], strokeDashoffset: [0,-20]}} transition={{repeat:Infinity,duration:3 + index % 4,delay:index * .1}} />)}
      {points.map(([x,y], index) => <g key={index}><circle cx={x} cy={y} r="13" fill="#4d91ff" opacity=".20"/><circle cx={x} cy={y} r="4" fill={index % 3 === 0 ? '#c6e0ff' : '#78acff'}/></g>)}
      {[0,1,2,3,4,5,6,7,8,9].map(i => <motion.circle key={i} cx={45 + (i*71)%460} cy={38 + (i*53)%280} r={i%3 === 0 ? 2.2 : 1.2} fill="#a4caff" opacity=".6" animate={quiet ? undefined : {y:[0,-8,0],opacity:[.3,.9,.3]}} transition={{duration:4,delay:i*.35,repeat:Infinity}}/>)}
    </svg>
    {floaters.map(({icon:Icon,style,label}, index) => <motion.div key={style} className={'network-chip '+style}
      animate={quiet ? undefined : {y:[0,index % 2 ? 7 : -7,0]}} transition={{duration:4+index*.5,delay:index*.3,repeat:Infinity,ease:'easeInOut'}}>
      <Icon size={style === 'chip-core' ? 29 : 18}/>{label && <span>{label}</span>}
    </motion.div>)}
  </div>
}
