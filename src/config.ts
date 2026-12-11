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

export interface Category {
  name: string
  links: Link[]
}

export const ENGINES: Engine[] = [
  { key: 'baidu', name: '百度', url: 'https://www.baidu.com/s?wd=' },
  { key: 'bing', name: '必应', url: 'https://www.bing.com/search?q=' },
  { key: 'google', name: '谷歌', url: 'https://www.google.com/search?q=' }
]

export const DEFAULT_CATEGORIES: Category[] = [
  {
    name: '影音娱乐', links: [
      { name: '哔哩哔哩', url: 'https://www.bilibili.com' },
      { name: '虎牙直播', url: 'https://www.huya.com' },
      { name: '腾讯视频', url: 'https://v.qq.com' },
      { name: '爱奇艺', url: 'https://www.iqiyi.com' },
      { name: '抖音', url: 'https://www.douyin.com' }
    ]
  },
  {
    name: '购物', links: [
      { name: '淘宝', url: 'https://www.taobao.com' },
      { name: '京东', url: 'https://www.jd.com' }
    ]
  },
  {
    name: '社交', links: [
      { name: '微博', url: 'https://weibo.com' },
      { name: '小红书', url: 'https://www.xiaohongshu.com' }
    ]
  },
  {
    name: '开发', links: [
      { name: 'github', url: 'https://github.com' },
      { name: 'gitee', url: 'https://gitee.com' }
    ]
  },
  {
    name: 'AI', links: [
      { name: 'deepseek', url: 'https://www.deepseek.com' },
      { name: '豆包', url: 'https://www.doubao.com' }
    ]
  },
  {
    name: '社区', links: [
      { name: '豆瓣', url: 'https://www.douban.com' },
      { name: '知乎', url: 'https://www.zhihu.com' }
    ]
  }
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
  categories: 'via_home_categories',
  engine: 'via_home_engine',
  nolabel: 'via_home_nolabel',
  compact: 'via_home_compact',
  cols: 'via_home_cols'
} as const
