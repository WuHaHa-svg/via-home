/* 默认配置 */

export interface Engine {
  key: string
  name: string
  url: string
}

export interface Link {
  name: string
  url: string
}

export const ENGINES: Engine[] = [
  { key: 'baidu', name: '百度', url: 'https://www.baidu.com/s?wd=' },
  { key: 'bing', name: '必应', url: 'https://www.bing.com/search?q=' },
  { key: 'google', name: '谷歌', url: 'https://www.google.com/search?q=' }
]

export const DEFAULT_LINKS: Link[] = [
  { name: '哔哩哔哩', url: 'https://www.bilibili.com' },
  { name: '知乎', url: 'https://www.zhihu.com' },
  { name: 'GitHub', url: 'https://github.com' },
  { name: '微博', url: 'https://weibo.com' },
  { name: '淘宝', url: 'https://www.taobao.com' },
  { name: '网易云音乐', url: 'https://music.163.com' },
  { name: '少数派', url: 'https://sspai.com' },
  { name: '豆瓣', url: 'https://www.douban.com' }
]

/* favicon 获取源：依次尝试，全部失败则显示名字首字 */
export const ICON_APIS: Array<(host: string) => string> = [
  (d) => 'https://favicon.im/' + d + '?larger=true',
  (d) => 'https://api.iowen.cn/favicon/' + d + '.png'
]

/* localStorage 键（与原版完全一致） */
export const KEYS = {
  theme: 'via_home_theme',
  iconmode: 'via_home_iconmode',
  bg: 'via_home_bg',
  radius: 'via_home_radius',
  gap: 'via_home_gap',
  links: 'via_home_links',
  engine: 'via_home_engine',
  nolabel: 'via_home_nolabel',
  compact: 'via_home_compact'
} as const
