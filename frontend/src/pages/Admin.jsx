import {useEffect, useState} from 'react'
import {Activity, Inbox, LockKeyhole, LogOut, MessageSquare, Search, Users, X} from 'lucide-react'
import {Header, Footer} from '../components/Layout'
import {api} from '../services/api'

const statuses = ['New','Contacted','Closed']
const date = value => new Date(value).toLocaleString(undefined, {dateStyle:'medium',timeStyle:'short'})

function Login({onLogin}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const password = new FormData(event.currentTarget).get('password')
    setBusy(true)
    setError('')
    try {
      await api('/admin/login',{method:'POST',data:{password}})
      onLogin()
    } catch (error) { setError(error.message) }
    finally { setBusy(false) }
  }
  return <section className="panel login-panel"><div className="feature-icon"><LockKeyhole size={24}/></div><h1>Admin sign-in</h1><p>Sign in to review inquiries and activity.</p>
    <form onSubmit={submit}><label>Admin password<input type="password" name="password" required maxLength={256} autoComplete="current-password"/></label>
    {error && <p className="alert error" role="alert">{error}</p>}
    <button className="button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form>
  </section>
}

export function Admin() {
  const [session,setSession] = useState('checking')
  const [dashboard,setDashboard] = useState(null)
  const [query,setQuery] = useState('')
  const [status,setStatus] = useState('')
  const [selected,setSelected] = useState(null)
  const [error,setError] = useState('')
  const [loadError,setLoadError] = useState('')
  const [busy,setBusy] = useState(false)
  const [refresh,setRefresh] = useState(0)
  useEffect(() => {
    if (session === 'signed-out') return
    const controller = new AbortController()
    let timer
    async function loadDashboard() {
      const params = new URLSearchParams({q:query})
      if (status) params.set('status',status)
      try {
        const result = await api('/admin/dashboard?'+params,{signal:controller.signal})
        if (controller.signal.aborted) return
        setDashboard(result)
        setSession('signed-in')
        setLoadError('')
      } catch (error) {
        if (controller.signal.aborted) return
        if (error.status === 401) {
          setSession('signed-out'); setDashboard(null); setSelected(null)
          return
        }
        setLoadError(error.message)
      }
      if (session === 'signed-in') timer = setTimeout(refreshVisibleDashboard, 30000)
    }
    function refreshVisibleDashboard() {
      if (document.visibilityState === 'visible') loadDashboard()
      else timer = setTimeout(refreshVisibleDashboard, 30000)
    }
    timer = setTimeout(loadDashboard, query ? 200 : 0)
    return () => {clearTimeout(timer); controller.abort()}
  }, [session,query,status,refresh])

  async function update(next) {
    setBusy(true)
    setError('')
    try {
      const lead = await api('/admin/leads/'+selected.id,{method:'PATCH',data:{status:next}})
      setSelected(lead)
      setRefresh(value => value+1)
    } catch (error) { setError(error.message) }
    finally { setBusy(false) }
  }
  async function logout() {
    try {
      await api('/admin/logout',{method:'POST'})
      setDashboard(null); setSelected(null); setError(''); setSession('signed-out')
    } catch (error) {setError(error.message)}
  }

  return <><Header/><main className="app-bg"><div className="wrap app-content">
    {session === 'signed-out' ? <Login onLogin={() => {setError(''); setLoadError(''); setSession('checking')}}/> :
      <>
      <div className="page-title dashboard-title"><div><h1>Admin dashboard</h1><p>Review inquiries, update status, and track recent activity.</p></div>{session==='signed-in' && <button className="button secondary" onClick={logout}><LogOut size={17}/> Sign out</button>}</div>
      {error && <div className="alert error" role="alert">{error}</div>}
      {loadError && <div className="alert error" role="alert">{loadError} <button type="button" onClick={() => setRefresh(value => value+1)}>Retry</button></div>}
      {!dashboard && !loadError && <p role="status">Loading dashboard…</p>}
      {dashboard && <>
        <div className="metrics">
          {[[Users,'Total Leads',dashboard.total_leads],[Inbox,'Recent Leads',dashboard.recent_leads.length],[MessageSquare,'Total Chatbot Conversations',dashboard.total_conversations]].map(([Icon,title,value]) => <div className="panel metric" key={title}><span className="feature-icon"><Icon size={20}/></span><div><p>{title}</p><strong>{value}</strong></div></div>)}
        </div>
        <section className="panel admin-panel"><div className="section-head"><h2>Lead records</h2><div className="table-tools"><label className="search"><Search size={17}/><span className="sr-only">Search leads</span><input type="search" placeholder="Search leads…" value={query} maxLength={100} onChange={event => setQuery(event.target.value)}/></label><label><span className="sr-only">Filter status</span><select value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map(value => <option key={value}>{value}</option>)}</select></label><button className="link-button" type="button" onClick={() => setRefresh(value => value+1)}>Refresh</button></div></div>
          {dashboard.leads.length ? <div className="table-wrap"><table><thead><tr><th>Name</th><th>Company</th><th>Service</th><th>Status</th><th>Received</th><th>Details</th></tr></thead><tbody>
          {dashboard.leads.map(lead => <tr key={lead.id}><td><strong>{lead.name}</strong><br/><span>{lead.email}</span></td><td>{lead.company}</td><td>{lead.service}</td><td><span className="badge">{lead.status}</span></td><td>{date(lead.created_at)}</td><td><button className="link-button" onClick={() => setSelected(lead)}>View<span className="sr-only"> {lead.name}</span></button></td></tr>)}
          </tbody></table></div> : <p className="empty" role="status">{query || status ? 'No leads match these filters.' : 'No leads have been submitted yet.'}</p>}
        </section>
        {selected && <section className="panel admin-panel" aria-label="Lead details"><div className="section-head"><h2>{selected.name}</h2><button className="icon-btn" aria-label="Close lead details" onClick={() => setSelected(null)}><X size={20}/></button></div><dl className="lead-details">
          {Object.entries({Email:selected.email, Phone:selected.phone, Company:selected.company, Service:selected.service, Received:date(selected.created_at), Reference:selected.id, Message:selected.message}).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl><label className="status-field">Lead status<select value={selected.status} disabled={busy} onChange={event => update(event.target.value)}>{statuses.map(value => <option key={value}>{value}</option>)}</select></label></section>}
        <div className="recent-grid">
          <section className="panel admin-panel"><h2>Recent Leads</h2>{dashboard.recent_leads.length ? <ul className="timeline">{dashboard.recent_leads.map(lead => <li key={lead.id}><span className="feature-icon"><Inbox size={17}/></span><div><button className="link-button" onClick={() => setSelected(lead)}>{lead.name}</button><p>{lead.company} · {date(lead.created_at)}</p></div></li>)}</ul> : <p className="empty">No recent leads.</p>}</section>
          <section className="panel admin-panel"><h2>Recent Activities</h2>{dashboard.recent_activities.length ? <ul className="timeline">{dashboard.recent_activities.map(item => <li key={item.id}><span className="feature-icon"><Activity size={17}/></span><div><strong>{item.description}</strong><p>{date(item.created_at)}</p></div></li>)}</ul> : <p className="empty">No activity yet.</p>}</section>
        </div>
      </>}
      </>}
  </div></main><Footer/></>
}
