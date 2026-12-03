import {ArrowRight, ArrowUpRight, Bot, ClipboardList, GitBranch, MessageSquare, ShieldCheck, Sparkles, Zap} from 'lucide-react'
import {Header, Footer} from '../components/Layout'
import {Network} from '../components/Network'
import {LeadForm} from '../components/LeadForm'

const features = [
  [Bot,'AI that answers','Get practical answers about AI, business automation, and related courses from one assistant.'],
  [ClipboardList,'Lead capture','Collect contact details and service preferences in one form, with a reference for every inquiry.'],
  [GitBranch,'Automatic activity log','Every new inquiry generates an activity record immediately, ready for the admin team to review.'],
]
const steps = [
  [MessageSquare,'Ask a question','Use the assistant to clarify a concept or explore a service.'],
  [ClipboardList,'Send an inquiry','Share your details and the service you are interested in.'],
  [Zap,'Follow up','The inquiry and its activity appear in the admin dashboard.'],
]
export function Landing() {
  return <><Header/><main>
    <section className="hero"><div className="wrap hero-inner">
      <div className="hero-copy"><span className="hero-label"><Sparkles size={15}/> Your Intelligent Business Assistant.</span>
        <h1>Make Your Business <span>Smarter with AI.</span></h1>
        <p>Meet Nexora AI, your intelligent business assistant for answering questions, capturing leads and simplifying business workflows.</p>
        <div className="actions"><a className="button bright" href="/assistant">Get Started <ArrowUpRight size={18}/></a><a className="button inverse" href="#features">Explore Features <ArrowRight size={17}/></a></div>
      </div>
      <Network/>
    </div></section>
    <section className="wrap section" id="features">
      <div className="section-title"><h2>From a question to a lead</h2><p>Answer questions, capture inquiries, and give your team the information they need to follow up.</p></div>
      <div className="features">{features.map(([Icon,title,description]) => <article className="panel feature" key={title}><div className="feature-icon"><Icon size={24}/></div><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>
    <section id="about" className="soft"><div className="wrap section split">
      <div><div className="feature-icon"><ShieldCheck size={24}/></div><h2>About Nexora AI</h2><p>Nexora AI is a business automation assistant that gives visitors a place to ask questions and turns their service inquiries into organized records your team can act on.</p><a className="text-link" href="/assistant">Try the assistant <ArrowRight size={17}/></a></div>
      <div className="panel steps"><h3>How It Works</h3>{steps.map(([Icon,title,detail]) => <div className="step" key={title}><span><Icon size={18}/></span><div><strong>{title}</strong><p>{detail}</p></div></div>)}</div>
    </div></section>
    <section id="contact" className="wrap section split contact"><div><h2>Talk to us</h2><p>Tell us where you need help. Select a service and leave a message so the team can follow up.</p></div><LeadForm/></section>
  </main><Footer/></>
}
