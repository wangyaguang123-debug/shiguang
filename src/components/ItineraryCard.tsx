import {
  CalendarDays,
  Check,
  Copy,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Save,
  Share2,
  Trash2,
  WalletCards,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { encodeSharedPlan, planToText, type AiPlan, type AiPlanStop } from '../lib/itinerary'
import TripMap from './TripMap'

interface Props {
  plan: AiPlan
  saved?: boolean
  onClose: () => void
  onSave: (plan: AiPlan) => void
}

const STOP_TYPES: AiPlanStop['type'][] = ['景点', '美食', '交通']

export default function ItineraryCard({ plan, saved = false, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<AiPlan>(plan)
  const [editing, setEditing] = useState(false)
  const [isSaved, setIsSaved] = useState(saved)
  const [copied, setCopied] = useState<'share' | 'text' | ''>('')

  useEffect(() => {
    setDraft(plan)
    setIsSaved(saved)
    setEditing(false)
  }, [plan, saved])

  const updateDay = (dayIndex: number, patch: Partial<AiPlan['days'][number]>) => {
    setDraft((current) => ({
      ...current,
      days: current.days.map((day, index) => index === dayIndex ? { ...day, ...patch } : day),
    }))
  }

  const updateStop = (dayIndex: number, stopIndex: number, patch: Partial<AiPlanStop>) => {
    setDraft((current) => ({
      ...current,
      days: current.days.map((day, index) => index === dayIndex
        ? { ...day, stops: day.stops.map((stop, itemIndex) => itemIndex === stopIndex ? { ...stop, ...patch } : stop) }
        : day),
    }))
  }

  const addStop = (dayIndex: number) => {
    setDraft((current) => ({
      ...current,
      days: current.days.map((day, index) => index === dayIndex
        ? {
            ...day,
            stops: [...day.stops, { time: '18:00', type: '景点', name: '新增地点', description: '', meta: '' }],
          }
        : day),
    }))
  }

  const removeStop = (dayIndex: number, stopIndex: number) => {
    setDraft((current) => ({
      ...current,
      days: current.days.map((day, index) => index === dayIndex
        ? { ...day, stops: day.stops.filter((_, itemIndex) => itemIndex !== stopIndex) }
        : day),
    }))
  }

  const save = () => {
    const finalPlan = { ...draft, id: draft.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }
    setDraft(finalPlan)
    onSave(finalPlan)
    setIsSaved(true)
    setEditing(false)
  }

  const copyShareLink = async () => {
    const code = encodeSharedPlan(draft)
    const url = `${window.location.origin}${window.location.pathname}#plan=${code}`
    await navigator.clipboard.writeText(url)
    setCopied('share')
    window.setTimeout(() => setCopied(''), 2200)
  }

  const copyText = async () => {
    await navigator.clipboard.writeText(planToText(draft))
    setCopied('text')
    window.setTimeout(() => setCopied(''), 2200)
  }

  return (
    <div className="plan-modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="plan-modal" role="dialog" aria-modal="true" aria-label={`${draft.title}行程卡`}>
        <header className="plan-modal-head">
          <div>
            <span>AI ITINERARY CARD</span>
            <h2>{editing ? '编辑行程' : draft.title}</h2>
          </div>
          <div className="plan-modal-actions">
            <button type="button" onClick={() => { setEditing((value) => !value) }}>
              <Pencil size={15} /> {editing ? '预览' : '编辑'}
            </button>
            {editing && <button type="button" className="primary" onClick={save}><Save size={15} /> 保存</button>}
            <button type="button" onClick={copyShareLink}>
              {copied === 'share' ? <Check size={15} /> : <Share2 size={15} />} 分享
            </button>
            <button type="button" onClick={copyText}>
              {copied === 'text' ? <Check size={15} /> : <Copy size={15} />} 复制
            </button>
            <button type="button" onClick={() => window.print()} aria-label="打印行程"><Printer size={15} /></button>
            <button type="button" className="close" onClick={onClose} aria-label="关闭行程卡"><X size={18} /></button>
          </div>
        </header>

        <div className="plan-modal-scroll">
          {editing ? (
            <div className="plan-editor">
              <label>
                <span>行程标题</span>
                <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
              </label>
              <label>
                <span>行程概述</span>
                <textarea value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} rows={3} />
              </label>
              <label>
                <span>城市（用中文逗号分隔）</span>
                <input
                  value={draft.cities.join('，')}
                  onChange={(event) => setDraft({ ...draft, cities: event.target.value.split(/[，,]/).map((city) => city.trim()).filter(Boolean) })}
                />
              </label>

              {draft.days.map((day, dayIndex) => (
                <div className="plan-editor-day" key={`${day.day}-${dayIndex}`}>
                  <div className="plan-editor-day-head">
                    <strong>第 {day.day} 天</strong>
                    <input value={day.city} onChange={(event) => updateDay(dayIndex, { city: event.target.value })} placeholder="城市" />
                    <input value={day.theme} onChange={(event) => updateDay(dayIndex, { theme: event.target.value })} placeholder="当天主题" />
                  </div>
                  {day.stops.map((stop, stopIndex) => (
                    <div className="plan-editor-stop" key={`${stop.name}-${stopIndex}`}>
                      <input type="time" value={stop.time} onChange={(event) => updateStop(dayIndex, stopIndex, { time: event.target.value })} />
                      <select value={stop.type} onChange={(event) => updateStop(dayIndex, stopIndex, { type: event.target.value as AiPlanStop['type'] })}>
                        {STOP_TYPES.map((type) => <option key={type}>{type}</option>)}
                      </select>
                      <input value={stop.name} onChange={(event) => updateStop(dayIndex, stopIndex, { name: event.target.value })} placeholder="地点名称" />
                      <input value={stop.meta} onChange={(event) => updateStop(dayIndex, stopIndex, { meta: event.target.value })} placeholder="时长 / 门票 / 交通" />
                      <textarea value={stop.description} onChange={(event) => updateStop(dayIndex, stopIndex, { description: event.target.value })} placeholder="推荐理由" rows={2} />
                      <button type="button" onClick={() => removeStop(dayIndex, stopIndex)} aria-label="删除这个地点"><Trash2 size={14} /></button>
                    </div>
                  ))}
                  <button type="button" className="add-stop" onClick={() => addStop(dayIndex)}><Plus size={14} /> 添加地点</button>
                </div>
              ))}

              <div className="plan-editor-budget">
                <label><span>预算下限</span><input type="number" value={draft.budget.min} onChange={(event) => setDraft({ ...draft, budget: { ...draft.budget, min: Number(event.target.value) } })} /></label>
                <label><span>预算上限</span><input type="number" value={draft.budget.max} onChange={(event) => setDraft({ ...draft, budget: { ...draft.budget, max: Number(event.target.value) } })} /></label>
              </div>
              <label>
                <span>旅行提示（每行一条）</span>
                <textarea value={draft.tips.join('\n')} onChange={(event) => setDraft({ ...draft, tips: event.target.value.split('\n').filter(Boolean) })} rows={5} />
              </label>
            </div>
          ) : (
            <>
              <div className="plan-card-intro">
                <div>
                  <div className="plan-card-cities">
                    {draft.cities.map((city) => <span key={city}><MapPin size={12} /> {city}</span>)}
                  </div>
                  <p>{draft.summary}</p>
                </div>
                <div className="plan-card-budget">
                  <WalletCards size={20} />
                  <span>预算参考<strong>¥{draft.budget.min}–{draft.budget.max}/人</strong></span>
                </div>
              </div>

              {draft.cities.length > 0 && <TripMap cities={draft.cities} />}

              <div className="plan-card-days">
                {draft.days.map((day) => (
                  <article className="plan-card-day" key={`${day.day}-${day.theme}`}>
                    <header>
                      <span><CalendarDays size={15} /> DAY {String(day.day).padStart(2, '0')}</span>
                      <h3>{day.city} · {day.theme}</h3>
                    </header>
                    <div className="plan-card-stops">
                      {day.stops.map((stop, index) => (
                        <div className="plan-card-stop" key={`${stop.time}-${stop.name}-${index}`}>
                          <time>{stop.time}</time>
                          <i className={`stop-dot stop-dot--${stop.type === '美食' ? 'food' : stop.type === '交通' ? 'transport' : 'sight'}`} />
                          <div>
                            <span>{stop.type}</span>
                            <h4>{stop.name}</h4>
                            <p>{stop.description}</p>
                            {stop.meta && <small>{stop.meta}</small>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>

              {draft.tips.length > 0 && (
                <div className="plan-card-tips">
                  <h3>出发前提示</h3>
                  <ul>{draft.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
                </div>
              )}
            </>
          )}
        </div>

        <footer className="plan-modal-footer">
          <span>{isSaved ? '已保存到「我的旅行」' : '可编辑、保存并通过链接分享'}</span>
          {!editing && <button type="button" className="primary" onClick={save}><Save size={15} /> 保存行程</button>}
        </footer>
      </section>
    </div>
  )
}
