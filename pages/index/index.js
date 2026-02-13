// pages/index/index.js
import api from '../../utils/api';
import config from '../../utils/config';
import { formatTime, getEmotionColor, debounce } from '../../utils/utils';

const app = getApp();

Page({
  data: {
    inputText: '',
    messages: [
      {
        role: 'assistant',
        content: '您好！我是心理助手，请问有什么可以帮助您的吗？',
        time: formatTime(new Date())
      }
    ],
    scrollTop: 0,
    isLoading: false,
    isRecording: false,
    avatarImage: '',
    videoUrl: '',
    currentEmotion: 'neutral',
    emotionIcon: config.emotionMap.neutral.icon,
    emotionText: config.emotionMap.neutral.name,
    emotionColor: getEmotionColor('neutral'),
    isConnected: false,
    recorderManager: null
  },

  onLoad: function() {
    console.log('index页面加载');
    
    // 初始化头像
    this.updateAvatar();
    
    this.initRecorder();
    this.loadHistory();
    this.checkServerConnection();
  },

  onShow: function() {
    console.log('index页面显示');
    // 每次显示页面时更新头像（当从选择页面返回时）
    this.updateAvatar();
    this.checkServerConnection();
  },

  // 更新头像显示
  updateAvatar() {
    let avatarUrl = app.globalData.selectedAvatarUrl || '/images/avatars/avatar1.png';
    
    // 确保本地图片路径正确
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
      wx.showToast({
        title: '服务器连接失败',
        icon: 'none',
        duration: 2000
      });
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

  onImageError(e) {
    console.log('图片加载失败，使用默认头像');
    // 使用emoji作为后备
    this.setData({
      avatarImage: 'https://via.placeholder.com/100x100/6a11cb/ffffff?text=AI'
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
        
        if (result.video_generated && result.video_url) {
          let videoUrl = result.video_url;
          if (!videoUrl.startsWith('http')) {
            videoUrl = app.globalData.serverUrl + videoUrl;
          }
          this.setData({ videoUrl });
          
          if (result.audio_url) {
            let audioUrl = result.audio_url;
            if (!audioUrl.startsWith('http')) {
              audioUrl = app.globalData.serverUrl + audioUrl;
            }
            
            const audio = wx.createInnerAudioContext();
            audio.src = audioUrl;
            audio.play();
            
            audio.onEnded(() => {
              this.setData({ videoUrl: '' });
            });
          } else {
            setTimeout(() => {
              this.setData({ videoUrl: '' });
            }, 3000);
          }
        }
        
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
      role: role,
      content: content,
      time: formatTime(new Date())
    };
    
    const messages = [...this.data.messages, message];
    this.setData({ messages });
    
    setTimeout(() => {
      wx.createSelectorQuery()
        .select('.chat-messages')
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
              content: '您好！我是心理助手，请问有什么可以帮助您的吗？',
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