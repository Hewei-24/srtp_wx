// utils/utils.js
export function formatTime(date) {
  if (!date) date = new Date();
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();
  const minute = date.getMinutes();
  
  return `${year}/${month}/${day} ${hour}:${minute < 10 ? '0' + minute : minute}`;
}

export function getEmotionColor(emotion) {
  const emotionColors = {
    'angry': '#ff4757',
    'disgust': '#ff9f43',
    'fear': '#576574',
    'happy': '#2ed573',
    'sad': '#1e90ff',
    'surprise': '#ffa502',
    'neutral': '#a4b0be'
  };
  return emotionColors[emotion] || '#a4b0be';
}

export function debounce(func, wait) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

export function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}