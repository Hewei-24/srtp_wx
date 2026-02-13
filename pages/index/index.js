// pages/index/index.js
import api from '../../utils/api';
import config from '../../utils/config';
import { formatTime, getEmotionColor } from '../../utils/utils';

const app = getApp();

Page({
  data: {
    inputText: '',
    messages: [
      {
        role: 'assistant',
        content: '您好！我是AI心理助手，请问有什么可以帮助您的吗？',
        time: formatTime(new Date())
      }
    ],
    scrollTop: 0,
    isLoading: false,
    isRecording: false,
    avatarImage: '',
    currentEmotion: 'neutral',
    emotionIcon: config.emotionMap.neutral.icon,
    emotionText: config.emotionMap.neutral.name,
    emotionColor: getEmotionColor('neutral'),
    isConnected: false,
    recorderManager: null
  },

  onLoad: function() {
    console.log('index页面加载');
    this.updateAvatar();
    this.initRecorder();
    this.loadHistory();
    this.checkServerConnection();
  },

  onShow: function() {
    console.log('index页面显示');
    this.updateAvatar();
    this.checkServerConnection();
  },

  // 更新头像显示
  updateAvatar() {
    let avatarUrl = app.globalData.selectedAvatarUrl || '/images/avatars/avatar1.png';
    
    if (avatarUrl && !avatarUrl.startsWith('http') && !avatarUrl.startsWith('/')) {
      avatarUrl = '/' + avatarUrl;
    }
    
    console.log('更新头像:', avatarUrl);
    this.setData({
      avatarImage: avatarUrl
    });
  },

  async checkServerConnection() {
    try {
      const res = await api.healthCheck();
      if (res && res.status === 'healthy') {
        this.setData({ isConnected: true });
        console.log('服务器连接成功');
      }
    } catch (error) {
      console.error('服务器连接失败:', error);
      this.setData({ isConnected: false });
    }
  },

  initRecorder() {
    const recorderManager = wx.getRecorderManager();
    
    recorderManager.onStart(() => {
      this.setData({ isRecording: true });
    });
    
    recorderManager.onStop((res) => {
      this.setData({ isRecording: false });
      this.handleRecordingResult(res);
    });
    
    recorderManager.onError((err) => {
      console.error('录音错误:', err);
      this.setData({ isRecording: false });
      wx.showToast({
        title: '录音失败',
        icon: 'none'
      });
    });
    
    this.setData({ recorderManager });
  },

  loadHistory() {
    const history = wx.getStorageSync('conversationHistory') || [];
    if (history.length > 0) {
      this.setData({ messages: history });
    }
  },

  saveHistory() {
    wx.setStorageSync('conversationHistory', this.data.messages);
  },

  onInput(e) {
    this.setData({ inputText: e.detail.value });
  },

  onImageError() {
    console.log('图片加载失败，使用默认头像');
    this.setData({
      avatarImage: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ai&backgroundColor=6a11cb'
    });
  },

  async sendMessage() {
    const text = this.data.inputText.trim();
    if (!text) return;
    
    this.addMessage('user', text);
    this.setData({ inputText: '', isLoading: true });
    
    try {
      const result = await api.analyzePsychology(
        text,
        this.data.currentEmotion,
        app.globalData.selectedAvatar || '1'
      );
      
      if (result.success) {
        this.addMessage('assistant', result.response);
        
        if (result.detected_emotion) {
          this.updateEmotionDisplay(result.detected_emotion);
        }
        
        this.saveHistory();
      } else {
        wx.showToast({
          title: result.error || '分析失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('发送消息失败:', error);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ isLoading: false });
    }
  },

  addMessage(role, content) {
    const message = {
      role: role === 'user' ? 'user' : 'assistant',
      content: content,
      time: formatTime(new Date())
    };
    
    const messages = [...this.data.messages, message];
    this.setData({ messages });
    
    setTimeout(() => {
      wx.createSelectorQuery()
        .select('.chat-area')
        .boundingClientRect((rect) => {
          if (rect) {
            this.setData({
              scrollTop: rect.height
            });
          }
        })
        .exec();
    }, 100);
  },

  updateEmotionDisplay(emotion) {
    const emotionData = config.emotionMap[emotion] || config.emotionMap.neutral;
    this.setData({
      currentEmotion: emotion,
      emotionIcon: emotionData.icon,
      emotionText: emotionData.name,
      emotionColor: getEmotionColor(emotion)
    });
  },

  startRecording() {
    if (!this.data.recorderManager) return;
    
    wx.authorize({
      scope: 'scope.record',
      success: () => {
        this.data.recorderManager.start({
          duration: 60000,
          sampleRate: 16000,
          numberOfChannels: 1,
          encodeBitRate: 48000,
          format: 'mp3'
        });
      },
      fail: () => {
        wx.showToast({
          title: '需要麦克风权限',
          icon: 'none'
        });
      }
    });
  },

  stopRecording() {
    if (this.data.recorderManager) {
      this.data.recorderManager.stop();
    }
  },

  async handleRecordingResult(res) {
    const { tempFilePath } = res;
    
    wx.showLoading({ title: '识别中...', mask: true });
    
    try {
      const result = await api.recognizeSpeech(tempFilePath);
      
      if (result.success && result.text) {
        this.setData({ inputText: result.text });
        setTimeout(() => {
          this.sendMessage();
        }, 500);
      } else {
        wx.showToast({
          title: result.error || '识别失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('语音识别失败:', error);
      wx.showToast({
        title: '识别失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  clearHistory() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有对话记录吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            messages: [{
              role: 'assistant',
              content: '您好！我是AI心理助手，请问有什么可以帮助您的吗？',
              time: formatTime(new Date())
            }]
          });
          wx.removeStorageSync('conversationHistory');
          wx.showToast({
            title: '已清空',
            icon: 'success'
          });
        }
      }
    });
  },

  switchAvatar() {
    wx.switchTab({
      url: '/pages/select/select'
    });
  },

  onUnload() {
    this.saveHistory();
  }
});