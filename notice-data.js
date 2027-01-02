window.NOTICE_LIST = [
  { text: '【管理器构建更新】BakaSU 与 FinaSU 的 33 机型构建已更新。' },
  { text: '【6.18 系列更新】一加 16 / 16 AOSP（6.18.21）构建已更新，AOSP 清单回退可用。' },
  { text: '【6.12 系列恢复更新】一加 15 / 15t / Pad 3 Pro / Pad 4 / Ace 6t / Ace 6 至尊版（6.12.69）已恢复更新。' },
  { text: '【2027-01-01 内核更新】Android 17 适配扩到 36 款机型：新增一加 Pad 3（6.6.118）、Pad 4（6.12.69）与 Pad 2 天玑版（6.6.118），Pad 2 骁龙版也恢复 17 适配（按骁龙源码 6.1.141）。' },
  { text: '各机型 17 系统 boot 模板、原厂内核号对齐（版本串与原厂 17 一致）、17 配置增量与 stock-exports 导出符号基线已同步。' },
  { text: '【Ace 5 风驰更新】Ace 5 不再把风驰编进内核，改为走原厂 oplus_bsp_sched_ext.ko：内核只打接口补丁/符号壳，按原厂模块 __versions 全量对齐 CRC 槽位与 vermagic；修掉内置风驰一进游戏就关机重启的问题（HMBIRD_MODE=patch 已下线，另加 HMBIRD_GUARD 防裸指针/越界加固）。' },
  { text: '【管理器更新】SukiSU Nova 管理器更新为构建版 35207（v3.0.1）；BakaSU（35253）、FinaSU（33212）维持原版本不变。' },
  { text: '撤回会破坏编译的 17 源码子级稳定补丁，改回只对齐内核 SUBLEVEL；OnePlus 16 的 AOSP 清单回退保持可用。' },
  { text: 'SukiSU Nova、BakaSU、FinaSU 的 123 云盘下载链接已全部换成新地址。' }
];
window.NOTICE_TEXT = {
  badge: '✦ 满天星 · 公告',
  title: '站内公告',
  sub: '版本与更新记录'
};
