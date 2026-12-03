import {useRef, useState} from 'react'
import {api} from '../services/api'

export function useChat() {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const conversation = useRef(null)

  async function send(question = draft) {
    question = question.trim().slice(0, 1000)
    if (!question || busy.current) return
    busy.current = true
    conversation.current ||= crypto.randomUUID()
    const turn = {role:'user', content:question}
    const next = [...messages, turn]
    setMessages(next)
    setDraft('')
    setError('')
    setPending(true)
    try {
      const history = messages.slice(-8).map(message => ({...message, content:message.content.slice(0, 2500)}))
      const {answer} = await api('/chat', {method:'POST', data:{conversation_id:conversation.current, message:question, history}})
      setMessages([...next, {role:'assistant', content:answer}])
    } catch (error) {
      setMessages(messages)
      setDraft(question)
      setError(error.message)
    } finally {
      busy.current = false
      setPending(false)
    }
  }
  function clear() {
    if (busy.current) return
    conversation.current = null
    setMessages([])
    setDraft('')
    setError('')
  }
  return {messages,draft,setDraft,pending,error,send,clear}
}
