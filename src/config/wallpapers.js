/**
 * 壁纸库扩展数据：动态壁纸（纯 CSS 动画渐变）与 Deepin 官方壁纸清单。
 * 内置渐变 / 纯色仍定义在 config/defaults.js（WALLPAPERS / SOLID_COLORS）。
 */

/** 动态壁纸：配合 Background 的 .bg-layer.is-animated 做背景位移动画 */
export const DYNAMIC_WALLPAPERS = [
  {
    key: 'aurora-flow',
    name: '极光流动',
    css: 'linear-gradient(120deg,#06131f 0%,#0e3b4a 18%,#1d7a6e 36%,#6fd0b0 50%,#16324f 68%,#0b2136 84%,#06131f 100%)',
  },
  {
    key: 'sunset-flow',
    name: '流金日落',
    css: 'linear-gradient(120deg,#1a0b2e 0%,#4b1f52 20%,#a63d63 40%,#f0a05a 55%,#c4506b 72%,#4b1f52 88%,#1a0b2e 100%)',
  },
  {
    key: 'ocean-flow',
    name: '深海涌动',
    css: 'linear-gradient(130deg,#02101f 0%,#073b5c 22%,#0f7f9e 42%,#57c6d6 55%,#0b5c7a 74%,#04283f 88%,#02101f 100%)',
  },
  {
    key: 'neon-flow',
    name: '霓虹夜幕',
    css: 'linear-gradient(120deg,#12082b 0%,#2c1a5e 22%,#7a3b9e 42%,#d76d77 58%,#ffaf7b 68%,#5a2a7a 84%,#12082b 100%)',
  },
  {
    key: 'forest-flow',
    name: '林间晨雾',
    css: 'linear-gradient(140deg,#06170f 0%,#123a28 24%,#2f6b4c 44%,#9cc79a 58%,#2a5c42 76%,#0e2c1f 90%,#06170f 100%)',
  },
  {
    key: 'sakura-flow',
    name: '樱霞流彩',
    css: 'linear-gradient(120deg,#2a1224 0%,#5c2346 22%,#b85a83 42%,#ffc2cf 56%,#d4779a 72%,#5c2346 88%,#2a1224 100%)',
  },
]

/** Deepin 官方壁纸仓库（linuxdeepin/deepin-wallpapers）经 jsDelivr 分发，缩略图走 weserv 裁剪 */
const DEEPIN_CDN = 'https://cdn.jsdelivr.net/gh/linuxdeepin/deepin-wallpapers@master/'
const DEEPIN_RAW_PATHS = [
  { id: 'deepin-colorful-01', name: '彩色抽象 01', path: 'deepin/Colorful-Abstraction01.jpg' },
  { id: 'deepin-colorful-02', name: '彩色抽象 02', path: 'deepin/Colorful-Abstraction02.jpg' },
  { id: 'deepin-colorful-03', name: '彩色抽象 03', path: 'deepin/Colorful-Abstraction03.jpg' },
  { id: 'deepin-glossy', name: '光泽渐变', path: 'deepin/Glossy-Gradient.jpg' },
  { id: 'deepin-theme-3', name: 'Deepin 主题', path: 'deepin/deepin-theme-3.jpg' },
  { id: 'deepin-hazy-dark', name: '朦胧夜色', path: 'deepin/hazy-color-dark.jpg' },
  { id: 'deepin-hazy-light', name: '朦胧晨光', path: 'deepin/hazy-color-light.jpg' },
  { id: 'deepin-glass-dark', name: '有机玻璃·夜', path: 'deepin/organic-glass-dark.jpg' },
  { id: 'deepin-glass-light', name: '有机玻璃·昼', path: 'deepin/organic-glass-light.jpg' },
  { id: 'deepin-flow-light', name: '流体·昼', path: 'deepin/flow-light.png' },
  { id: 'deepin-square-dark', name: '几何方块·夜', path: 'deepin/square-dark.jpg' },
  { id: 'deepin-square-light', name: '几何方块·昼', path: 'deepin/square-light.jpg' },
  { id: 'deepin-unsplash-ice', name: '幽蓝冰岩', path: 'nonfree/unsplash.com/kyaw-tun-k6BHLfw_jUg-unsplash.jpg' },
  { id: 'deepin-unsplash-jelly', name: '水母秘境', path: 'nonfree/unsplash.com/willian-justen-de-vasconcellos-ASKGjAeIY_U-unsplash.jpg' },
  { id: 'deepin-unsplash-peak', name: '云巅山峰', path: 'nonfree/unsplash.com/marian-kroell-qElMHWePpok-unsplash.jpg' },
  { id: 'deepin-unsplash-pyramid', name: '几何建筑', path: 'nonfree/unsplash.com/joshua-coleman-KzPefInJW58-unsplash.jpg' },
]

export const DEEPIN_WALLPAPERS = DEEPIN_RAW_PATHS.map((item) => ({
  ...item,
  source: 'deepin',
  full: `${DEEPIN_CDN}${item.path}`,
  thumb: `https://images.weserv.nl/?url=${DEEPIN_CDN.replace('https://', '')}${item.path}&w=480&h=270&fit=cover&output=jpg`,
}))
