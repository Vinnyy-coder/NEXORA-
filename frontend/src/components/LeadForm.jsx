import {useRef, useState} from 'react'
import {ArrowUpRight, CheckCircle2} from 'lucide-react'
import {api} from '../services/api'

const fields = [
  ['name', 'Full Name', 'text', 'e.g. Jordan Lee', 'name'],
  ['email', 'Email', 'email', 'you@company.com', 'email'],
  ['phone', 'Phone Number', 'tel', '+91 98765 43210', 'tel'],
  ['company', 'Company Name', 'text', 'Your company', 'organization'],
]
const services = ['AI chatbot', 'Lead management', 'Workflow automation', 'Training & courses', 'Other']

export function LeadForm() {
  const submission = useRef(null)
  const [state, setState] = useState({fields:{}})
  const working = useRef(false)
  async function submit(event) {
    event.preventDefault()
    if (working.current) return
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    const errors = Object.fromEntries([...fields.map(([name,label]) => [name,label]), ['service','Interested Service'], ['message','Message']]
      .filter(([name]) => !data[name]?.trim()).map(([name,label]) => [name, label + ' is required.']))
    if (data.email && !form.elements.email.validity.valid) errors.email = 'Enter a valid email address.'
    if (Object.keys(errors).length) {
      setState({fields:errors, error:'Check the highlighted fields.'})
      form.elements[Object.keys(errors)[0]]?.focus()
      return
    }
    working.current = true
    const submittedValues = JSON.stringify(data)
    if (submission.current?.values !== submittedValues) {
      submission.current = {values: submittedValues, id: crypto.randomUUID()}
    }
    setState({busy:true, fields:{}})
    try {
      const result = await api('/leads', {method:'POST', data:{...data, submission_id:submission.current.id}})
      form.reset()
      submission.current = null
      setState({receipt:result.id, fields:{}})
    } catch (error) {
      setState({error:error.message, fields:error.fields || {}})
      form.elements[Object.keys(error.fields || {})[0]]?.focus()
    } finally {
      working.current = false
    }
  }
  const fieldProps = name => ({id:name, name, required:true,
    'aria-invalid':!!state.fields[name], 'aria-describedby':state.fields[name] ? name+'-error' : undefined})
  const error = name => state.fields[name] && <span className="field-error" id={name+'-error'}>{state.fields[name]}</span>
  return <form className="lead-form panel" onSubmit={submit} noValidate>
    <h3>Tell us what you need</h3>
    <div className="form-grid">
      {fields.map(([name,label,type,placeholder,autoComplete]) => <label key={name} htmlFor={name}>{label}
        <input {...fieldProps(name)} type={type} placeholder={placeholder} autoComplete={autoComplete} maxLength={name === 'phone' ? 30 : name === 'email' ? 254 : 100}/>{error(name)}</label>)}
      <label className="full" htmlFor="service">Interested Service<select {...fieldProps('service')} defaultValue=""><option value="">Choose a service</option>{services.map(service => <option key={service}>{service}</option>)}</select>{error('service')}</label>
      <label className="full" htmlFor="message">Message<textarea {...fieldProps('message')} rows="4" maxLength="1500" placeholder="Tell us about your goals or questions." />{error('message')}</label>
    </div>
    {state.error && <p className="alert error" role="alert">{state.error}</p>}
    {state.receipt && <p className="alert success" role="status"><CheckCircle2 size={19}/>Inquiry received. Reference {state.receipt}.</p>}
    <button className="button" disabled={state.busy}>{state.busy ? 'Submitting…' : 'Send inquiry'} <ArrowUpRight size={17}/></button>
  </form>
}
