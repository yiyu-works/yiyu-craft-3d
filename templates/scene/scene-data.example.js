// Mode A (Interactive 3D Miniature Scene) Data Template
// Customize craftStyle, camera bookmarks, hotspots, and diorama metadata for your topic.
export const SCENE_META = {
  title: '3D 手工微缩展台',
  subtitle: '自由旋转缩放 · 点击场景中的角色与建筑探索细节',
  badge: '手作微缩',
  craftStyle: 'cardstock', // 'cardstock' | 'papercut' | 'clay'
  defaultTheme: 'xuan-classic',       // Optional atmosphere preset from themes.js
};

// Camera bookmarks shown as quick-switch pills at the bottom of the stage
export const CAMERA_VIEWS = [
  { id: 'overview', label: '全景俯瞰', pos: [0, 14.5, 21.5], target: [0, 1.4, 0], fov: 35 },
  { id: 'hero',     label: '核心特写', pos: [5.5, 8.2, 13.5], target: [0, 1.6, 0.5], fov: 33 },
  { id: 'side',     label: '侧光景深', pos: [-11.5, 9.8, 15.0], target: [0, 1.4, 0], fov: 36 },
];

// Optional buildDiorama({ paper, craftStyle }) — import your sprites & craft primitives here
export const SCENE_HOTSPOTS_HINT = '点击任意带星光反馈的主体，可展开图文介绍卡片';
