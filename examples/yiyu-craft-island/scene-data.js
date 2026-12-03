// Scene Metadata & Camera Presets for 《一鱼海岛工坊 · Yiyu Craft Island》
export const SCENE_META = {
  badge: 'YIYU CRAFT 3D',
  title: '一鱼海岛工坊 · Yiyu Craft Island',
  subtitle: '右上角可实时切换 4 种手工材质工艺与 9 套展馆色板 · 点击建筑或帆船查看工艺细节',
  craftStyle: 'woodblock',
  defaultTheme: 'yiyu-paper',
};

export const CAMERA_VIEWS = [
  { id: 'overview', label: '全景海岛', pos: [0.6, 12.4, 19.2], target: [0.4, 1.3, 0.0], fov: 34 },
  { id: 'studio', label: '一鱼工坊', pos: [-4.4, 5.2, 7.8], target: [-1.1, 1.9, -0.7], fov: 33 },
  { id: 'lighthouse', label: '灯塔帆船', pos: [9.4, 5.8, 8.8], target: [2.4, 1.9, -0.3], fov: 34 },
  { id: 'topdown', label: '沙盘俯瞰', pos: [0.2, 17.2, 10.8], target: [0.2, 0.5, 0.0], fov: 35 },
];
