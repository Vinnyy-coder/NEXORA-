import {useEffect, useRef} from 'react'
import {ArrowUp, Bot, Sparkles, Trash2, UserRound} from 'lucide-react'
import {Header, Footer} from '../components/Layout'
import {useChat} from '../hooks/useChat'

const suggestions = ['What is business automation?', 'How can AI help my business?', 'How does lead management work?', 'What services does Nexora AI provide?']

export function Assistant() {
  const chat = useChat()
  const log = useRef(null)
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [chat.messages, chat.pending])
  return <><Header/><main className="app-bg"><div className="wrap app-content">
    <div className="page-title"><h1>AI Assistant</h1><p>Ask about business automation, lead management, or related courses.</p></div>
    <section className="panel chat-panel" aria-label="Nexora AI conversation">
      <header className="chat-top"><span className="feature-icon"><Bot size={22}/></span><div><strong>Nexora AI</strong><p>Business Automation Assistant</p></div><button className="button secondary chat-clear" onClick={chat.clear} disabled={chat.pending || (!chat.messages.length && !chat.draft)}><Trash2 size={16}/> Clear chat</button></header>
      <div ref={log} className="chat-log" role="log" aria-label="Conversation messages">
        {!chat.messages.length && <div className="chat-empty"><span className="feature-icon"><Sparkles size={24}/></span><h2>How can I help?</h2><div className="suggestions">{suggestions.map(question => <button key={question} onClick={() => chat.send(question)}>{question}</button>)}</div></div>}
        {chat.messages.map(({role,content}, index) => <div className={'message '+role} key={index}><span className="avatar">{role === 'user' ? <UserRound size={17}/> : <Bot size={17}/>}</span><div><strong>{role === 'user' ? 'You' : 'Nexora AI'}</strong><p>{content}</p></div></div>)}
        {chat.pending && <p className="thinking" role="status">Nexora AI is thinking<span>…</span></p>}
      </div>
      <form className="chat-form" onSubmit={event => {event.preventDefault(); chat.send()}}>
        {chat.error && <p className="alert error" role="alert">{chat.error}</p>}
        <label className="sr-only" htmlFor="question">Your question</label>
        <div className="composer"><input id="question" placeholder="Ask Nexora AI a question…" value={chat.draft} onChange={event => chat.setDraft(event.target.value)} maxLength={1000}/><button className="button" disabled={chat.pending || !chat.draft.trim()} aria-label="Send question"><ArrowUp size={20}/></button></div>
        <p>Avoid sharing personal or confidential information in chat.</p>
        <p><a href="/#contact">Send an inquiry to the Nexora team</a> if you’d like a follow-up.</p>
      </form>
    </section>
  </div></main><Footer/></>
}
