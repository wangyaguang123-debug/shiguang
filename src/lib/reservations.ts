export interface ReservationPortal {
  name: string
  url: string
}

export const RESERVATION_PORTALS: Record<string, ReservationPortal> = {
  beijing: { name: '北京文旅官方入口', url: 'https://whlyj.beijing.gov.cn/' },
  shanghai: { name: '上海文旅官方入口', url: 'https://whlyj.sh.gov.cn/' },
  chengdu: { name: '成都文旅官方入口', url: 'https://cdwglj.chengdu.gov.cn/' },
  xian: { name: '西安文旅官方入口', url: 'https://wlj.xa.gov.cn/' },
  hangzhou: { name: '杭州文旅官方入口', url: 'https://wgly.hangzhou.gov.cn/' },
  chongqing: { name: '重庆文旅官方入口', url: 'https://whlyw.cq.gov.cn/' },
  guangzhou: { name: '广州文旅官方入口', url: 'https://wglj.gz.gov.cn/' },
  nanjing: { name: '南京文旅官方入口', url: 'https://wlj.nanjing.gov.cn/' },
  shenzhen: { name: '深圳文旅官方入口', url: 'https://wtl.sz.gov.cn/' },
  suzhou: { name: '苏州文旅官方入口', url: 'https://wglj.suzhou.gov.cn/' },
  wuhan: { name: '武汉文旅官方入口', url: 'https://wlj.wuhan.gov.cn/' },
  changsha: { name: '长沙市政府官方入口', url: 'https://www.changsha.gov.cn/' },
  xiamen: { name: '厦门文旅官方入口', url: 'https://wlj.xm.gov.cn/' },
  qingdao: { name: '青岛市政府官方入口', url: 'https://www.qingdao.gov.cn/' },
  dalian: { name: '大连文旅官方入口', url: 'https://wlj.dl.gov.cn/' },
  kunming: { name: '昆明市政府官方入口', url: 'https://www.km.gov.cn/' },
  dali: { name: '大理州政府官方入口', url: 'https://www.dali.gov.cn/' },
  lijiang: { name: '丽江市政府官方入口', url: 'https://www.lijiang.gov.cn/' },
  guilin: { name: '桂林文旅官方入口', url: 'https://wglj.guilin.gov.cn/' },
  sanya: { name: '三亚市政府官方入口', url: 'https://www.sanya.gov.cn/' },
  harbin: { name: '哈尔滨市政府官方入口', url: 'https://www.harbin.gov.cn/' },
  luoyang: { name: '洛阳市政府官方入口', url: 'https://www.ly.gov.cn/' },
  zhangjiajie: { name: '张家界市政府官方入口', url: 'https://www.zjj.gov.cn/' },
  lhasa: { name: '拉萨文旅官方入口', url: 'https://wlj.lasa.gov.cn/' },
}

export const ATTRACTION_OFFICIAL_SITES: Record<string, ReservationPortal> = {
  'bj-a1': { name: '故宫博物院官网', url: 'https://www.dpm.org.cn/' },
  'bj-a6': { name: '中国国家博物馆官网', url: 'https://www.chnmuseum.cn/' },
  'sh-a4': { name: '上海博物馆官网', url: 'https://www.shanghaimuseum.net/' },
  'sh-a7': { name: '上海迪士尼度假区官网', url: 'https://www.shanghaidisneyresort.com/' },
  'cd-a5': { name: '成都大熊猫繁育研究基地官网', url: 'https://www.panda.org.cn/' },
  'xa-a1': { name: '秦始皇帝陵博物院官网', url: 'https://www.bmy.com.cn/' },
  'xa-a4': { name: '陕西历史博物馆官网', url: 'https://www.sxhm.com/' },
  'hz-a2': { name: '灵隐寺官网', url: 'https://www.lingyinsi.org/' },
  'cq-a6': { name: '重庆中国三峡博物馆官网', url: 'https://www.3gmuseum.cn/' },
  'gz-a1': { name: '广州塔官网', url: 'https://www.cantontower.com/' },
  'gz-a7': { name: '长隆旅游官网', url: 'https://www.chimelong.com/' },
  'gz-a9': { name: '广东省博物馆官网', url: 'https://www.gdmuseum.com/' },
  'nj-a3': { name: '南京博物院官网', url: 'https://www.njmuseum.com/' },
  'nj-a9': { name: '南京红山森林动物园官网', url: 'https://www.njzoo.com/' },
}

export function getReservationLink(cityId: string, attractionId: string) {
  const direct = ATTRACTION_OFFICIAL_SITES[attractionId]
  if (direct) {
    return {
      ...direct,
      label: direct.name,
      direct: true,
      note: '官方入口可能要求实名预约，请核对域名和最新公告。',
    }
  }

  const portal = RESERVATION_PORTALS[cityId]
  return {
    name: portal?.name || '官方文旅入口',
    label: portal?.name || '官方文旅入口',
    url: portal?.url || 'https://www.mct.gov.cn/',
    direct: false,
    note: '未收录该景区独立官网。这里打开当地文旅官方入口，请在其中查找景区预约信息。',
  }
}

