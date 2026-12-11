import {
  AlertCircle,
  CalendarPlus,
  KeyRound,
  LoaderCircle,
  MapPin,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { buildCityDirectory, compactCityContext, getQuickPrompts, getWelcomeMessage, type ChatMessage } from '../lib/ai'
import type { AiPlan } from '../lib/itinerary'
import { describeWeather, fetchCityWeather, summarizeWeatherForAi, type WeatherData } from '../lib/weather'
import type { City } from '../lib/types'

type HealthState = 'checking' | 'ready' | 'missing' | 'offline'

interface UiMessage extends ChatMessage {
  id: string
  streaming?: boolean
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function formatAssistantText(content: string) {
  return content.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${index}-${part}`}>{part.slice(2, -2)}</strong>
    }
    return <span key={`${index}-${part}`}>{part}</span>
  })
}

export default function AiConcierge({ city, onPlanReady, embedded = false }: { city: City | null; onPlanReady: (plan: AiPlan) => void; embedded?: boolean }) {
  const [open, setOpen] = useState(embedded)
  const visible = embedded || open
  const [health, setHealth] = useState<HealthState>('checking')
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [messages, setMessages] = useState<UiMessage[]>(() => {
    try {
      const saved = localStorage.getItem('manman-ai-chat-v1')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {}
    return [{ id: newId(), role: 'assistant', content: getWelcomeMessage(city) }]
  })
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [isBuildingPlan, setIsBuildingPlan] = useState(false)
  const [planError, setPlanError] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const sendRef = useRef<(text: string) => void>(() => {})

  const checkHealth = async () => {
    setHealth('checking')
    try {
      const response = await fetch('/api/health')
      if (!response.ok) throw new Error('Health check failed')
      const data = await response.json()
      setHealth(data.aiConfigured ? 'ready' : 'missing')
    } catch {
      setHealth('offline')
    }
  }

  useEffect(() => {
    setWeather(null)
    const controller = new AbortController()
    if (city) {
      fetchCityWeather(city.id, controller.signal)
        .then(setWeather)
        .catch(() => {})
    }
    return () => controller.abort()
  }, [city?.id])

  useEffect(() => {
    const cleaned = messages.filter((message) => message.content.trim()).slice(-30)
    if (cleaned.length > 0) localStorage.setItem('manman-ai-chat-v1', JSON.stringify(cleaned))
  }, [messages])

  useEffect(() => {
    if (visible) void checkHealth()
  }, [visible])

  useEffect(() => {
    if (!visible || embedded) return
    window.setTimeout(() => inputRef.current?.focus(), 120)
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !embedded) setOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [visible, embedded])

  useEffect(() => () => abortRef.current?.abort(), [])

  useEffect(() => {
    const openFromPage = (event: Event) => {
      const prompt = (event as CustomEvent<{ prompt?: string }>).detail?.prompt?.trim()
      setOpen(true)
      if (prompt) window.setTimeout(() => sendRef.current(prompt), 180)
    }
    window.addEventListener('open-ai-chat', openFromPage)
    return () => window.removeEventListener('open-ai-chat', openFromPage)
  }, [])

  useEffect(() => {
    if (!visible) return
    const container = messagesRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [messages, visible])

  const updateMessage = (id: string, updater: (content: string) => string, streaming?: boolean) => {
    setMessages((current) =>
      current.map((message) =>
        message.id === id
          ? { ...message, content: updater(message.content), streaming: streaming ?? message.streaming }
          : message,
      ),
    )
  }

  const stopStreaming = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
  }

  const startNewChat = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
    setPlanError('')
    setInput('')
    setMessages([{ id: newId(), role: 'assistant', content: getWelcomeMessage(city) }])
    localStorage.removeItem('manman-ai-chat-v1')
  }

  const send = async (providedText?: string) => {
    const text = (providedText ?? input).trim()
    if (!text || isStreaming) return

    const assistantId = newId()
    const history: ChatMessage[] = [
      ...messages
        .filter((message) => !message.streaming && message.content.trim())
        .slice(-12)
        .map(({ role, content }) => ({ role, content })),
      { role: 'user', content: text },
    ]

    setMessages((current) => [
      ...current,
      { id: newId(), role: 'user', content: text },
      { id: assistantId, role: 'assistant', content: '', streaming: true },
    ])
    setInput('')
    setIsStreaming(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          cityContext: city ? compactCityContext(city) : null,
          cityDirectory: buildCityDirectory(),
          selectedCity: city?.name ?? null,
          weatherContext: weather ? summarizeWeatherForAi(weather) : null,
        }),
        signal: controller.signal,
      })

      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        if (response.status === 503) {
          setHealth('missing')
          updateMessage(
            assistantId,
            () => 'AI 服务还没有连接。请在项目根目录的 .env 文件里设置 OPENAI_API_KEY，保存后重启 npm run dev，我就可以正式回答旅行问题了。',
            false,
          )
        } else {
          if (response.status >= 500) setHealth('offline')
          updateMessage(
            assistantId,
            () => payload?.message || '这次请求没有成功，请稍后再试。',
            false,
          )
        }
        return
      }

      setHealth('ready')
      const reader = response.body?.getReader()
      if (!reader) throw new Error('Stream unavailable')
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        if (chunk) updateMessage(assistantId, (content) => content + chunk, true)
      }

      updateMessage(assistantId, (content) => content || '我暂时没有生成有效回答，请换个问法试试。', false)
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        updateMessage(assistantId, (content) => content || '已停止生成。', false)
      } else {
        setHealth('offline')
        updateMessage(
          assistantId,
          (content) => content || '无法连接 AI 服务，请确认开发服务器已经启动后再试。',
          false,
        )
      }
    } finally {
      abortRef.current = null
      setIsStreaming(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void send()
  }

  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void send()
    }
  }


  const createPlanCard = async () => {
    const lastUser = [...messages].reverse().find((message) => message.role === 'user')?.content
    if (!lastUser || isBuildingPlan) return
    setIsBuildingPlan(true)
    setPlanError('')
    try {
      const response = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.filter((message) => message.content.trim()).map(({ role, content }) => ({ role, content })),
          prompt: lastUser,
          selectedCity: city?.name ?? null,
          cityDirectory: buildCityDirectory(),
        }),
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        throw new Error(payload?.message || '行程卡生成失败')
      }
      const plan = await response.json() as AiPlan
      onPlanReady(plan)
    } catch (error) {
      setPlanError((error as Error).message || '行程卡生成失败')
    } finally {
      setIsBuildingPlan(false)
    }
  }

  sendRef.current = (text) => void send(text)

  const currentWeatherLabel = weather ? describeWeather(weather.current.weatherCode).label : ''

  const statusLabel = {
    checking: '检查中',
    ready: 'AI 已连接',
    missing: '待配置 Key',
    offline: '服务未启动',
  }[health]

  return (
    <>
      {!embedded && !open && (
        <button type="button" className="ai-fab" onClick={() => setOpen(true)} aria-label="打开 AI 旅行问答">
          <span className="ai-fab-icon"><MessageCircle size={21} /></span>
          <span><strong>AI 旅行搭子</strong><small>问美食 · 问路线 · 问避坑</small></span>
          <span className="ai-fab-dot" aria-hidden="true" />
        </button>
      )}

      {visible && (
        <section className={`ai-panel${embedded ? ' ai-panel--embedded' : ''}`} role="dialog" aria-label="AI 旅行问答" aria-modal="false">
          <header className="ai-panel-header">
            <div className="ai-title">
              <span className="ai-avatar"><Sparkles size={19} /></span>
              <span><strong>AI 旅行搭子</strong><small>结合目的地精选数据回答</small></span>
            </div>
            <div className="ai-header-actions">
              <button type="button" className="ai-close" onClick={startNewChat} aria-label="开始新对话">
                <RotateCcw size={16} />
              </button>
              <button
                type="button"
                className={`ai-health ai-health--${health}`}
                onClick={() => void checkHealth()}
                aria-label="重新检查 AI 服务状态"
              >
                <i /> {statusLabel}
              </button>
              {!embedded && (
                <button type="button" className="ai-close" onClick={() => setOpen(false)} aria-label="关闭 AI 问答">
                  <X size={18} />
                </button>
              )}
            </div>
          </header>

          {health === 'missing' && (
            <div className="ai-config-banner">
              <KeyRound size={18} />
              <div>
                <strong>需要配置 API Key</strong>
                <p>在项目根目录 <code>.env</code> 设置 <code>OPENAI_API_KEY</code>，重启后即可启用。密钥只由服务端读取。</p>
              </div>
            </div>
          )}

          {health === 'offline' && (
            <div className="ai-config-banner ai-config-banner--offline">
              <AlertCircle size={18} />
              <div>
                <strong>AI 服务未启动</strong>
                <p>请确认 <code>npm run dev</code> 同时启动了网站和 AI 代理。</p>
              </div>
              <button type="button" onClick={() => void checkHealth()} aria-label="重试连接">
                <RefreshCw size={14} />
              </button>
            </div>
          )}

          <div className="ai-context">
            <MapPin size={14} />
            <span>{city ? `当前浏览：${city.name}${weather ? ` · ${Math.round(weather.current.temperature)}° ${currentWeatherLabel}` : ''} · 可问任意城市` : '可问任意城市的美食、天气、交通与联游'}</span>
          </div>

          <div className="ai-messages" ref={messagesRef} aria-live="polite">
            {messages.map((message) => (
              <div key={message.id} className={`ai-message ai-message--${message.role}`}>
                <span className="ai-message-avatar">
                  {message.role === 'assistant' ? <Sparkles size={14} /> : '我'}
                </span>
                <div className="ai-message-content">
                  {message.content
                    ? message.role === 'assistant'
                      ? formatAssistantText(message.content)
                      : message.content
                    : message.streaming && <span className="ai-typing"><i /><i /><i /></span>}
                  {message.streaming && message.content && <span className="ai-cursor" aria-hidden="true" />}
                </div>
              </div>
            ))}

            {messages.length <= 2 && !isStreaming && (
              <div className="ai-quick-prompts">
                <span>你可以这样问</span>
                {getQuickPrompts(city).map((prompt) => (
                  <button key={prompt} type="button" onClick={() => void send(prompt)}>
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {messages.some((message) => message.role === 'user' && /(天|日游|行程|攻略|路线|怎么玩|联游|安排)/.test(message.content)) && !isStreaming && (
            <div className="ai-plan-action">
              <button type="button" onClick={() => void createPlanCard()} disabled={isBuildingPlan}>
                {isBuildingPlan ? <LoaderCircle className="spin" size={15} /> : <CalendarPlus size={15} />}
                {isBuildingPlan ? '正在整理行程卡…' : '生成可编辑行程卡'}
              </button>
              {planError && <small>{planError}</small>}
            </div>
          )}

          <form className="ai-input-form" onSubmit={submit}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="问任何城市、天气、交通或联游计划…"
              rows={1}
              maxLength={1000}
              aria-label="输入旅行问题"
            />
            {isStreaming ? (
              <button type="button" className="ai-stop" onClick={stopStreaming} aria-label="停止生成">
                <Square size={15} />
              </button>
            ) : (
              <button type="submit" className="ai-send" disabled={!input.trim()} aria-label="发送问题">
                <Send size={17} />
              </button>
            )}
          </form>
          <p className="ai-disclaimer">请勿输入身份证号、银行卡号、密码或验证码。AI 内容仅供参考，预约、票价与开放状态请以官方信息为准。</p>
        </section>
      )}
    </>
  )
}




