import {
  ArrowRight,
  Baby,
  CalendarDays,
  Camera,
  Check,
  Clock3,
  CloudSun,
  Compass,
  Copy,
  ExternalLink,
  Gauge,
  Heart,
  Landmark,
  MapPin,
  PawPrint,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Trees,
  UserRound,
  UtensilsCrossed,
  WalletCards,
  Zap,
} from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react'
import AiConcierge from './components/AiConcierge'
import CityWeather from './components/CityWeather'
import ProfileDrawer from './components/ProfileDrawer'
import { CITIES } from './lib/data'
import { decodeSharedPlan, type AiPlan } from './lib/itinerary'
import { getReservationLink } from './lib/reservations'
import {
  filterAttractions,
  filterFoods,
  generateItinerary,
  getAttractionCategories,
  getFoodCategories,
  planToText,
  searchCities,
} from './lib/travel'
import type {
  Attraction,
  City,
  Food,
  GeneratedPlan,
  Interest,
  Pace,
} from './lib/types'

const ItineraryCard = lazy(() => import('./components/ItineraryCard'))

const INTEREST_OPTIONS: Array<{ value: Interest; icon: ReactNode }> = [
  { value: '人文', icon: <Landmark size={16} /> },
  { value: '自然', icon: <Trees size={16} /> },
  { value: '拍照', icon: <Camera size={16} /> },
  { value: '亲子', icon: <Baby size={16} /> },
  { value: '美食', icon: <UtensilsCrossed size={16} /> },
]

const PACE_OPTIONS: Array<{ value: Pace; icon: ReactNode; hint: string }> = [
  { value: '轻松', icon: <PawPrint size={16} />, hint: '少走路' },
  { value: '适中', icon: <Gauge size={16} />, hint: '刚刚好' },
  { value: '紧凑', icon: <Zap size={16} />, hint: '多打卡' },
]

function cityStyle(city: City): CSSProperties {
  return {
    '--city-from': city.palette.from,
    '--city-to': city.palette.to,
    '--city-accent': city.palette.accent,
    '--city-ink': city.palette.ink,
  } as CSSProperties
}

function CityPoster({ city, compact = false }: { city: City; compact?: boolean }) {
  return (
    <div className={`city-poster${compact ? ' city-poster--compact' : ''}`} style={cityStyle(city)}>
      <div className="poster-topline">
        <span>CITY NOTE · {city.englishName}</span>
        <span>NO. {String(CITIES.indexOf(city) + 1).padStart(2, '0')}</span>
      </div>
      <div className="poster-sun" />
      <div className="poster-landscape" aria-hidden="true">
        <span className="landscape-arch landscape-arch--one" />
        <span className="landscape-arch landscape-arch--two" />
        <span className="landscape-hill landscape-hill--one" />
        <span className="landscape-hill landscape-hill--two" />
        <span className="landscape-route">
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className="poster-title">
        <span>{city.name.slice(0, 1)}</span>
        <span>{city.name.slice(1)}</span>
      </div>
      <p>{city.tagline}</p>
      <div className="poster-footer">
        <span>{city.province} · CHINA</span>
        <span className="poster-stamp">LOCAL<br />FLAVOR</span>
      </div>
    </div>
  )
}

function BrandMark() {
  return (
    <a className="brand" href="#top" aria-label="漫游食光首页">
      <span className="brand-mark">漫</span>
      <span className="brand-copy">
        <strong>漫游食光</strong>
        <small>EAT · WANDER · REPEAT</small>
      </span>
    </a>
  )
}

function SearchExperience({
  onSelect,
  compact = false,
}: {
  onSelect: (city: City) => void
  compact?: boolean
}) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const results = useMemo(() => searchCities(query), [query])
  const suggestions = results.slice(0, 5)

  const choose = (city: City) => {
    setQuery(city.name)
    setIsOpen(false)
    setError('')
    onSelect(city)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (results[0]) {
      choose(results[0])
      return
    }
    setError(query.trim() ? `暂时还没收录「${query.trim()}」，首版先试试北京、成都或杭州。` : '先输入一个想去的城市。')
    setIsOpen(false)
  }

  return (
    <div className={`search-experience${compact ? ' search-experience--compact' : ''}`}>
      <form className="search-form" onSubmit={submit} role="search">
        <MapPin size={19} aria-hidden="true" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setIsOpen(true)
            setError('')
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setIsOpen(false)
          }}
          placeholder="输入城市，例如：成都"
          aria-label="搜索旅行目的地"
          aria-expanded={isOpen && suggestions.length > 0}
          aria-controls="city-suggestions"
          autoComplete="off"
        />
        <button type="submit">
          开始探索
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </form>

      {isOpen && query.trim() && suggestions.length > 0 && (
        <div className="search-suggestions" id="city-suggestions" role="listbox">
          {suggestions.map((city) => (
            <button key={city.id} type="button" role="option" onClick={() => choose(city)}>
              <span className="suggestion-dot" style={{ background: city.palette.from }} />
              <span>
                <strong>{city.name}</strong>
                <small>{city.province} · {city.tags.slice(0, 2).join(' / ')}</small>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {error && <p className="search-error" role="status">{error}</p>}

      <div className="quick-cities" aria-label="热门城市">
        <span>热门目的地</span>
        {CITIES.slice(0, 4).map((city) => (
          <button key={city.id} type="button" onClick={() => choose(city)}>
            {city.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function FoodCard({ food, index }: { food: Food; index: number }) {
  return (
    <article className="recommend-card food-card">
      <div className="recommend-card-top">
        <span className="card-number">{String(index + 1).padStart(2, '0')}</span>
        <span className="card-category">{food.category}</span>
      </div>
      <h4>{food.name}</h4>
      <p>{food.description}</p>
      <div className="card-tags">
        {food.tags.slice(0, 2).map((tag) => <span key={tag}>{tag}</span>)}
      </div>
      <footer>
        <strong>¥{food.price}</strong>
        <span>人均 · {food.area}</span>
      </footer>
    </article>
  )
}

function AttractionCard({ attraction, index, cityId }: { attraction: Attraction; index: number; cityId: string }) {
  const reservation = getReservationLink(cityId, attraction.id)
  return (
    <article className="recommend-card attraction-card">
      <div className="recommend-card-top">
        <span className="card-number">{String(index + 1).padStart(2, '0')}</span>
        <span className="card-category">{attraction.category}</span>
      </div>
      <h4>{attraction.name}</h4>
      <p>{attraction.description}</p>
      <div className="attraction-meta">
        <span><Clock3 size={14} /> {attraction.duration}</span>
        <span><WalletCards size={14} /> {attraction.ticket}</span>
      </div>
      <footer>
        <div className="attraction-footer-copy">
          <strong>{attraction.bestTime}</strong>
          <span>{attraction.area}</span>
        </div>
        <a className="attraction-reserve" href={reservation.url} target="_blank" rel="noopener noreferrer" title={reservation.note}>
          <ExternalLink size={12} /> {reservation.direct ? '景区官网' : '官方入口'}
        </a>
      </footer>
    </article>
  )
}

function CityDetail({ city, onPlanRequest, isFavorite, onToggleFavorite }: { city: City; onPlanRequest: () => void; isFavorite: boolean; onToggleFavorite: () => void }) {
  const [foodCategory, setFoodCategory] = useState('全部')
  const [attractionCategory, setAttractionCategory] = useState('全部')
  const foods = filterFoods(city, foodCategory)
  const attractions = filterAttractions(city, attractionCategory)

  return (
    <section className="city-detail section-shell" id="city-detail" style={cityStyle(city)}>
      <div className="city-profile">
        <div className="city-profile-copy">
          <span className="eyebrow light"><Compass size={15} /> SELECTED DESTINATION</span>
          <div className="city-title-row">
            <h2>{city.name}</h2>
            <span>{city.englishName}</span>
          </div>
          <p className="city-tagline">{city.tagline}</p>
          <p className="city-description">{city.description}</p>
          <div className="city-tags">
            {city.tags.map((tag) => <span key={tag}>{tag}</span>)}
            <button type="button" className="city-favorite-button" onClick={onToggleFavorite}>
              <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} /> {isFavorite ? '已收藏' : '收藏城市'}
            </button>
          </div>
        </div>
        <CityPoster city={city} compact />
      </div>

      <div className="city-facts">
        <div><span>最佳季节</span><strong>{city.bestSeason}</strong></div>
        <div><span>建议停留</span><strong>{city.suggestedDays}</strong></div>
        <div><span>每日预算</span><strong>¥{city.dailyBudget.min}–{city.dailyBudget.max}</strong></div>
        <div><span>旅行气质</span><strong>{city.tags[0]} · {city.tags[1]}</strong></div>
      </div>

      <CityWeather cityId={city.id} />

      <div className="content-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">01 / LOCAL FLAVOR</span>
            <h3>先吃为敬</h3>
          </div>
          <p>从招牌菜到街边小吃，把当地人的日常吃进旅行里。</p>
        </div>
        <div className="filter-row" aria-label="美食分类">
          {getFoodCategories(city).map((category) => (
            <button
              key={category}
              type="button"
              className={foodCategory === category ? 'active' : ''}
              onClick={() => setFoodCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="recommend-grid">
          {foods.map((food, index) => <FoodCard key={food.id} food={food} index={index} />)}
        </div>
      </div>

      <div className="content-section attractions-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">02 / PLACES TO WANDER</span>
            <h3>边走边看</h3>
          </div>
          <p>按人文、自然、拍照与亲子分类挑选，不把时间浪费在赶路上。</p>
        </div>
        <div className="reservation-notice">
          <ShieldCheck size={16} />
          <span>预约请优先使用景区官网或当地文旅官方入口。涉及身份证、支付或验证码时，请先核对网址，不要向 AI 输入敏感信息。</span>
        </div>
        <div className="filter-row" aria-label="景点分类">
          {getAttractionCategories(city).map((category) => (
            <button
              key={category}
              type="button"
              className={attractionCategory === category ? 'active' : ''}
              onClick={() => setAttractionCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="recommend-grid">
          {attractions.map((attraction, index) => (
            <AttractionCard key={attraction.id} attraction={attraction} index={index} cityId={city.id} />
          ))}
        </div>
      </div>

      <div className="planner-cta">
        <div className="planner-cta-icon"><Sparkles size={26} /></div>
        <div>
          <span>READY FOR THE ROUTE?</span>
          <h3>不用再拼攻略，让路线替你决定下一站。</h3>
          <p>选择天数与偏好，30 秒生成一份可复制、可打印的 {city.name} 行程。</p>
        </div>
        <button type="button" onClick={onPlanRequest}>
          一键生成攻略
          <ArrowRight size={18} />
        </button>
      </div>
    </section>
  )
}

function Planner({ city }: { city: City }) {
  const [days, setDays] = useState<1 | 2 | 3>(2)
  const [pace, setPace] = useState<Pace>('适中')
  const [interest, setInterest] = useState<Interest>('人文')
  const [plan, setPlan] = useState<GeneratedPlan | null>(null)
  const [activeDay, setActiveDay] = useState(0)
  const [copied, setCopied] = useState(false)

  const createPlan = (variant = 0) => {
    const nextPlan = generateItinerary(city, { days, pace, interest, variant })
    setPlan(nextPlan)
    setActiveDay(0)
    setCopied(false)
  }

  const copyPlan = async () => {
    if (!plan) return
    await navigator.clipboard.writeText(planToText(plan))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2200)
  }

  return (
    <section className="planner-section" id="planner">
      <div className="section-shell">
        <div className="planner-heading">
          <span className="section-kicker">03 / BUILD YOUR TRIP</span>
          <h2>把灵感，排成一条<br /><em>刚刚好的路线。</em></h2>
          <p>选好节奏和兴趣，我们会从当地美食与景点中组合出逐日行程。</p>
        </div>

        <div className="planner-layout">
          <aside className="planner-controls">
            <span className="control-label">旅行天数</span>
            <div className="segmented days-segmented">
              {([1, 2, 3] as const).map((value) => (
                <button key={value} type="button" className={days === value ? 'active' : ''} onClick={() => setDays(value)}>
                  {value}<small>天</small>
                </button>
              ))}
            </div>

            <span className="control-label">旅行节奏</span>
            <div className="pace-options">
              {PACE_OPTIONS.map((option) => (
                <button key={option.value} type="button" className={pace === option.value ? 'active' : ''} onClick={() => setPace(option.value)}>
                  {option.icon}
                  <span><strong>{option.value}</strong><small>{option.hint}</small></span>
                </button>
              ))}
            </div>

            <span className="control-label">我更想要</span>
            <div className="interest-options">
              {INTEREST_OPTIONS.map((option) => (
                <button key={option.value} type="button" className={interest === option.value ? 'active' : ''} onClick={() => setInterest(option.value)}>
                  {option.icon}
                  {option.value}
                </button>
              ))}
            </div>

            <button className="generate-button" type="button" onClick={() => createPlan(0)}>
              <Sparkles size={18} />
              生成 {city.name} 攻略
            </button>
            <p className="control-note">精选示例数据 · 票价与营业时间请以官方为准</p>
          </aside>

          <div className={`plan-panel${plan ? ' has-plan' : ''}`} aria-live="polite">
            {!plan ? (
              <div className="plan-empty">
                <div className="empty-compass"><Compass size={44} /></div>
                <span>YOUR JOURNEY STARTS HERE</span>
                <h3>下一站，<br />等你来定。</h3>
                <p>选好左侧偏好，点击生成，就能得到一份按时间排列的美食与景点路线。</p>
                <div className="empty-route" aria-hidden="true">
                  <i /><i /><i /><i />
                </div>
              </div>
            ) : (
              <>
                <div className="plan-top">
                  <div>
                    <span>YOUR ROUTE · {city.englishName}</span>
                    <h3>{city.name} · {plan.preferences.days} 日 {plan.preferences.interest}线</h3>
                  </div>
                  <div className="plan-actions">
                    <button type="button" onClick={copyPlan} aria-label="复制攻略">
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      <span>{copied ? '已复制' : '复制'}</span>
                    </button>
                    <button type="button" onClick={() => window.print()} aria-label="打印攻略">
                      <Printer size={16} />
                      <span>打印</span>
                    </button>
                    <button type="button" onClick={() => createPlan((plan.preferences.variant ?? 0) + 1)} aria-label="重新生成攻略">
                      <RefreshCw size={16} />
                      <span>换一组</span>
                    </button>
                  </div>
                </div>

                <p className="plan-summary">{plan.summary}</p>

                <div className="plan-overview">
                  <div><WalletCards size={18} /><span>预算参考<strong>¥{plan.budget.min}–{plan.budget.max}/人</strong></span></div>
                  <div><TrainFront size={18} /><span>移动方式<strong>地铁 + 步行</strong></span></div>
                  <div><Clock3 size={18} /><span>每日安排<strong>{pace === '轻松' ? '2 个景点' : '3 个景点'}</strong></span></div>
                </div>

                <div className="day-tabs" role="tablist" aria-label="行程日期">
                  {plan.days.map((day, index) => (
                    <button
                      key={day.day}
                      type="button"
                      role="tab"
                      aria-selected={activeDay === index}
                      className={activeDay === index ? 'active' : ''}
                      onClick={() => setActiveDay(index)}
                    >
                      DAY {String(day.day).padStart(2, '0')}
                    </button>
                  ))}
                </div>

                <div className="timeline">
                  <div className="timeline-head">
                    <div>
                      <span>{plan.days[activeDay].theme}</span>
                      <small>{plan.days[activeDay].area}</small>
                    </div>
                    <span className="timeline-transport"><TrainFront size={14} /> {plan.days[activeDay].transportTip}</span>
                  </div>
                  <div className="timeline-list">
                    {plan.days[activeDay].stops.map((stop, index) => (
                      <div className={`timeline-item ${stop.type === '美食' ? 'is-food' : ''}`} key={`${stop.time}-${stop.name}-${index}`}>
                        <time>{stop.time}</time>
                        <span className="timeline-node">{stop.type === '美食' ? <UtensilsCrossed size={15} /> : <MapPin size={15} />}</span>
                        <div className="timeline-card">
                          <span>{stop.type}{stop.category ? ` · ${stop.category}` : ''}</span>
                          <h4>{stop.name}</h4>
                          <p>{stop.description}</p>
                          <small>{stop.meta}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="plan-tips">
                  <h4>出发前，记住这几件事</h4>
                  <ul>{plan.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}


const AI_HERO_PROMPTS = [
  '第一次去成都怎么玩？',
  '周末两天一夜去哪？',
  '下雨天适合逛什么？',
  '带爸妈旅行怎么安排？',
]

function AiLaunchPad() {
  const [prompt, setPrompt] = useState('')

  const ask = (value: string) => {
    const text = value.trim()
    if (!text) return
    window.dispatchEvent(new CustomEvent('open-ai-chat', { detail: { prompt: text } }))
  }

  return (
    <div className="ai-launchpad">
      <form
        className="ai-launch-form"
        onSubmit={(event) => {
          event.preventDefault()
          ask(prompt)
        }}
      >
        <span className="ai-launch-icon"><Sparkles size={20} /></span>
        <input
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="问 AI：第一次去成都怎么玩？"
          aria-label="向 AI 旅行搭子提问"
        />
        <button type="submit" disabled={!prompt.trim()}>
          问 AI <ArrowRight size={17} />
        </button>
      </form>
      <div className="ai-launch-prompts" aria-label="AI 快捷问题">
        <span>快速提问</span>
        {AI_HERO_PROMPTS.map((item) => (
          <button key={item} type="button" onClick={() => ask(item)}>{item}</button>
        ))}
      </div>
      <p className="ai-launch-note">
        <i /> DeepSeek V4.1 Flash · 已接入实时天气与当前城市语境
      </p>
    </div>
  )
}


function readStored<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) as T : fallback
  } catch {
    return fallback
  }
}

export default function App() {
  const [selectedCity, setSelectedCity] = useState<City | null>(null)
  const [favoriteCityIds, setFavoriteCityIds] = useState<string[]>(() => readStored('manman-favorite-cities', []))
  const [savedPlans, setSavedPlans] = useState<AiPlan[]>(() => readStored('manman-saved-plans', []))
  const [activePlan, setActivePlan] = useState<AiPlan | null>(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const citySectionRef = useRef<HTMLDivElement>(null)
  const plannerRef = useRef<HTMLDivElement>(null)

  useEffect(() => { localStorage.setItem('manman-favorite-cities', JSON.stringify(favoriteCityIds)) }, [favoriteCityIds])
  useEffect(() => { localStorage.setItem('manman-saved-plans', JSON.stringify(savedPlans)) }, [savedPlans])
  useEffect(() => {
    if (!window.location.hash.startsWith('#plan=')) return
    const shared = decodeSharedPlan(window.location.hash.slice(6))
    if (shared) setActivePlan(shared)
  }, [])

  const toggleFavorite = (cityId: string) => {
    setFavoriteCityIds((current) => current.includes(cityId) ? current.filter((id) => id !== cityId) : [...current, cityId])
  }

  const savePlan = (plan: AiPlan) => {
    setSavedPlans((current) => {
      if (!plan.id) return [plan, ...current]
      const exists = current.some((item) => item.id === plan.id)
      return exists ? current.map((item) => item.id === plan.id ? plan : item) : [plan, ...current]
    })
  }

  const deletePlan = (id: string) => setSavedPlans((current) => current.filter((plan) => plan.id !== id))

  const selectCity = (city: City) => {
    setSelectedCity(city)
    window.setTimeout(() => citySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  const goToPlanner = () => {
    plannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="app" id="top">
      <header className="site-header">
        <BrandMark />
        <nav aria-label="主要导航">
          <a href="#destinations">发现城市</a>
          <a href="#city-detail">当地味道</a>
          <a href="#planner">生成攻略</a>
          <button
            type="button"
            className="nav-ai-link"
            onClick={() => { document.getElementById('ai-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); window.dispatchEvent(new CustomEvent('open-ai-chat')) }}
          >
            AI 问答
          </button>
          <button type="button" className="nav-ai-link" onClick={() => setProfileOpen(true)}>
            <UserRound size={14} /> 我的旅行
          </button>
        </nav>
        <button type="button" className="mobile-profile-trigger" onClick={() => setProfileOpen(true)} aria-label="打开我的旅行">
          <UserRound size={18} />
        </button>
        <button type="button" className="nav-cta" onClick={goToPlanner}>
          <Sparkles size={15} /> 去旅行
        </button>
      </header>

      <main>
        <section className="hero ai-hero section-shell" id="ai-studio">
          <div className="ai-hero-copy">
            <span className="eyebrow"><span /> AI TRAVEL STUDIO</span>
            <h1>想去哪里，<br /><em>直接问 AI。</em></h1>
            <p className="hero-intro">一座城市的美食、景点、天气、交通、预约和联游计划，都可以从一句话开始。当前城市只作为参考，你可以问任何地方。</p>
            <div className="ai-hero-capabilities" aria-label="AI 能力">
              <span><Sparkles size={14} /> 任意城市问答</span>
              <span><CloudSun size={14} /> 实时天气</span>
              <span><TrainFront size={14} /> 交通路线</span>
              <span><CalendarDays size={14} /> AI 行程卡</span>
              <span><ShieldCheck size={14} /> 官方预约</span>
            </div>
          </div>

          <AiConcierge city={selectedCity} onPlanReady={setActivePlan} embedded />

          <div className="ai-hero-searchcard">
            <div>
              <span>选一座城市开始浏览</span>
              <small>AI 会自动带入当地美食、景点、天气、交通和预约信息。</small>
            </div>
            <SearchExperience onSelect={selectCity} compact />
          </div>

          <div className="hero-proof hero-proof--centered">
            <div><strong>{String(CITIES.length).padStart(2, '0')}</strong><span>热门目的地</span></div>
            <div><strong>{CITIES.length * 5}+</strong><span>当地风味</span></div>
            <div><strong>5</strong><span>实时旅行工具</span></div>
          </div>
        </section>

        <section className="destinations-section" id="destinations">
          <div className="section-shell">
            <div className="section-heading destinations-heading">
              <div>
                <span className="section-kicker">CURATED DESTINATIONS</span>
                <h2>从这 {CITIES.length} 座城市<br /><em>开始漫游。</em></h2>
              </div>
              <p>每座城市都准备了有当地气质的味道与路线。点击卡片，立刻打开目的地。</p>
            </div>
            <div className="destination-grid">
              {CITIES.map((city, index) => (
                <button
                  key={city.id}
                  type="button"
                  className="destination-card"
                  style={cityStyle(city)}
                  onClick={() => selectCity(city)}
                >
                  <span className="destination-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="destination-art" aria-hidden="true"><i /><i /><i /></span>
                  <span className="destination-english">{city.englishName}</span>
                  <strong>{city.name}</strong>
                  <small>{city.tagline}</small>
                  <span className="destination-tags">{city.tags.slice(0, 2).map((tag) => <i key={tag}>{tag}</i>)}</span>
                  {favoriteCityIds.includes(city.id) && <span className="destination-favorite" aria-label="已收藏"><Heart size={13} fill="currentColor" /></span>}
                  <ArrowRight className="destination-arrow" size={20} />
                </button>
              ))}
            </div>
          </div>
        </section>

        <div ref={citySectionRef}>
          {selectedCity ? (
            <CityDetail
              key={selectedCity.id}
              city={selectedCity}
              onPlanRequest={goToPlanner}
              isFavorite={favoriteCityIds.includes(selectedCity.id)}
              onToggleFavorite={() => toggleFavorite(selectedCity.id)}
            />
          ) : (
            <section className="city-placeholder section-shell">
              <Compass size={28} />
              <p>选择一座城市，打开它的美食与景点清单。</p>
            </section>
          )}
        </div>

        <div ref={plannerRef}>
          {selectedCity ? (
            <Planner key={selectedCity.id} city={selectedCity} />
          ) : (
            <section className="planner-section planner-section--waiting" id="planner">
              <div className="section-shell waiting-card">
                <Sparkles size={28} />
                <h2>先选一座城市</h2>
                <p>选好目的地后，这里会变成你的专属攻略生成器。</p>
                <button type="button" onClick={() => document.getElementById('destinations')?.scrollIntoView({ behavior: 'smooth' })}>
                  去选城市 <ArrowRight size={16} />
                </button>
              </div>
            </section>
          )}
        </div>
      </main>

      <ProfileDrawer
        open={profileOpen}
        plans={savedPlans}
        favoriteCities={CITIES.filter((city) => favoriteCityIds.includes(city.id))}
        onClose={() => setProfileOpen(false)}
        onOpenPlan={(plan) => { setProfileOpen(false); setActivePlan(plan) }}
        onDeletePlan={deletePlan}
        onSelectCity={(city) => { setProfileOpen(false); selectCity(city) }}
        onRemoveFavorite={(cityId) => toggleFavorite(cityId)}
      />

      {activePlan && (
        <ItineraryCard
          plan={activePlan}
          saved={Boolean(activePlan.id && savedPlans.some((plan) => plan.id === activePlan.id))}
          onClose={() => setActivePlan(null)}
          onSave={savePlan}
        />
      )}

      <footer className="site-footer">
        <div className="section-shell footer-inner">
          <BrandMark />
          <p>把一座城市，吃成一段记忆。</p>
          <span>精选示例数据 · 旅行前请核对官方信息</span>
        </div>
      </footer>
    </div>
  )
}





