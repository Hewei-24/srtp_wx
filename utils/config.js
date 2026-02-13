// utils/config.js
export default {
  emotionMap: {
    'angry': { icon: '😠', name: '生气', color: '#ff4757' },
    'disgust': { icon: '🤢', name: '厌恶', color: '#ff9f43' },
    'fear': { icon: '😨', name: '恐惧', color: '#576574' },
    'happy': { icon: '😊', name: '开心', color: '#2ed573' },
    'sad': { icon: '😢', name: '悲伤', color: '#1e90ff' },
    'surprise': { icon: '😲', name: '惊讶', color: '#ffa502' },
    'neutral': { icon: '😐', name: '平静', color: '#a4b0be' }
  },
  
  defaultMessages: [
    {
      role: 'assistant',
      content: '您好！我是心理助手，请问有什么可以帮助您的吗？'
    }
  ]
};