import { CalendarDays, Heart, MapPin, Route, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import type { AiPlan } from '../lib/itinerary'
import type { City } from '../lib/types'

interface Props {
  open: boolean
  plans: AiPlan[]
  favoriteCities: City[]
  onClose: () => void
  onOpenPlan: (plan: AiPlan) => void
  onDeletePlan: (id: string) => void
  onSelectCity: (city: City) => void
  onRemoveFavorite: (cityId: string) => void
}

export default function ProfileDrawer({
  open,
  plans,
  favoriteCities,
  onClose,
  onOpenPlan,
  onDeletePlan,
  onSelectCity,
  onRemoveFavorite,
}: Props) {
  const [tab, setTab] = useState<'plans' | 'cities'>('plans')
  if (!open) return null

  return (
    <div className="profile-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <aside className="profile-drawer" role="dialog" aria-modal="true" aria-label="我的旅行">
        <header className="profile-head">
          <div>
            <span>MY TRAVEL SPACE</span>
            <h2>我的旅行</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭我的旅行"><X size={18} /></button>
        </header>

        <div className="profile-tabs">
          <button type="button" className={tab === 'plans' ? 'active' : ''} onClick={() => setTab('plans')}>
            <Route size={15} /> 我的行程 <small>{plans.length}</small>
          </button>
          <button type="button" className={tab === 'cities' ? 'active' : ''} onClick={() => setTab('cities')}>
            <Heart size={15} /> 收藏城市 <small>{favoriteCities.length}</small>
          </button>
        </div>

        <div className="profile-content">
          {tab === 'plans' && (
            plans.length > 0 ? (
              <div className="profile-plan-list">
                {plans.map((plan) => (
                  <article className="profile-plan" key={plan.id || plan.title}>
                    <button type="button" className="profile-plan-main" onClick={() => onOpenPlan(plan)}>
                      <span><CalendarDays size={14} /> {plan.days.length} 天 · {plan.cities.join(' / ') || '未标注城市'}</span>
                      <h3>{plan.title}</h3>
                      <p>{plan.summary}</p>
                    </button>
                    <button type="button" className="profile-delete" onClick={() => plan.id && onDeletePlan(plan.id)} aria-label="删除行程">
                      <Trash2 size={14} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="profile-empty">
                <Route size={30} />
                <h3>还没有保存的行程</h3>
                <p>在 AI 问答里生成行程卡后，点击“保存行程”就会出现在这里。</p>
              </div>
            )
          )}

          {tab === 'cities' && (
            favoriteCities.length > 0 ? (
              <div className="profile-city-list">
                {favoriteCities.map((city) => (
                  <article className="profile-city" key={city.id} style={{ background: `linear-gradient(145deg, ${city.palette.from}, ${city.palette.to})` }}>
                    <button type="button" className="profile-city-main" onClick={() => onSelectCity(city)}>
                      <MapPin size={14} />
                      <strong>{city.name}</strong>
                      <small>{city.tagline}</small>
                    </button>
                    <button type="button" onClick={() => onRemoveFavorite(city.id)} aria-label={`取消收藏${city.name}`}>
                      <Heart size={14} fill="currentColor" />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="profile-empty">
                <Heart size={30} />
                <h3>还没有收藏城市</h3>
                <p>打开城市详情，点击心形按钮即可收藏。</p>
              </div>
            )
          )}
        </div>
      </aside>
    </div>
  )
}
