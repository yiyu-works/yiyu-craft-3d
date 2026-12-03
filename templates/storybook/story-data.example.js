// Example story-data.js — replace with your approved storyboard pages & measured audio timestamps
export const BOOK_META = {
  title: '示例故事',
  seal: '故',
  footnote: '本故事根据经典典故改编，部分细节为适合儿童绘本阅读而增添。',
};

export const BOOK_PAGES = [
  {
    page: 1,
    chapter: '第一篇',
    groundId: 0,      // 0..3 matching createSpread1..4GroundCanvas in paints-craft.js
    lighting: 'day',  // 'day' | 'warm' | 'morning' | 'twilight'
    title: '故事的开始',
    paragraphs: [
      '第一段正文……',
      '第二段正文……',
      '第三段正文……',
    ],
    paraStartsSec: [1.8, 10.5, 20.2], // Copied from assets/audio/manifest.json
    audio: './assets/audio/page01.mp3', // Set to null for silent storybook mode
  },
];
