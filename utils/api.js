// utils/api.js
const app = getApp();

const API_BASE = app.globalData.serverUrl + '/api';

console.log('API基地址:', API_BASE);

class ApiClient {
  // ==================== 数字人形象相关 ====================
  
  async getAvatars() {
    console.log('获取形象列表');
    return this.request(`${API_BASE}/get_avatars`).catch(err => {
      console.warn('获取形象列表失败，使用本地数据');
      return { success: false, avatars: [] };
    });
  }

  async setAvatar(avatarId) {
    console.log('设置头像:', avatarId);
    return this.request(`${API_BASE}/set_avatar`, {
      method: 'POST',
      data: { avatar_id: String(avatarId) }
    }).catch(err => {
      console.warn('设置头像失败，仅本地生效');
      return { success: false, error: err.message };
    });
  }

  async getIdleVideo(avatarId) {
    console.log('获取待机视频:', avatarId);
    return this.request(`${API_BASE}/idle_videos?avatar_id=${avatarId}`).catch(err => {
      console.warn('获取待机视频失败');
      return { success: false, video_url: '' };
    });
  }

  // ==================== 情绪分析相关 ====================

  async analyzeEmotion(filePath) {
    console.log('表情分析');
    
    return new Promise((resolve, reject) => {
      wx.getFileSystemManager().readFile({
        filePath: filePath,
        encoding: 'base64',
        success: (res) => {
          const base64 = 'data:image/jpeg;base64,' + res.data;
          
          this.request(`${API_BASE}/analyze_emotion`, {
            method: 'POST',
            data: { image: base64 }
          }).then(resolve).catch(reject);
        },
        fail: reject
      });
    });
  }

  // ==================== 心理分析相关 ====================

  async analyzePsychology(message, emotion, avatarId) {
    console.log('心理分析:', { message, emotion, avatarId });
    
    return this.request(`${API_BASE}/analyze`, {
      method: 'POST',
      data: {
        message: message,
        detected_emotion: emotion || 'neutral',
        avatar_id: String(avatarId || '1'),
        generate_video: false // 暂时关闭视频生成
      }
    }).catch(err => {
      console.error('心理分析失败:', err);
      return {
        success: false,
        error: '网络错误，请稍后重试'
      };
    });
  }

  // ==================== 文件上传相关 ====================

  async uploadAvatar(filePath) {
    console.log('上传图片:', filePath);
    
    return new Promise((resolve) => {
      wx.uploadFile({
        url: `${API_BASE}/upload_avatar`,
        filePath: filePath,
        name: 'avatar',
        success: (res) => {
          console.log('上传成功:', res);
          try {
            const data = JSON.parse(res.data);
            resolve(data);
          } catch (e) {
            console.error('解析响应失败:', e);
            // 即使解析失败也返回成功，使用本地图片
            resolve({
              success: true,
              avatar_id: `local_${Date.now()}`,
              image_url: filePath
            });
          }
        },
        fail: (err) => {
          console.error('上传失败:', err);
          // 上传失败也返回成功，使用本地图片
          resolve({
            success: true,
            avatar_id: `local_${Date.now()}`,
            image_url: filePath
          });
        }
      });
    });
  }

  // ==================== 语音识别相关 ====================

  async recognizeSpeech(filePath) {
    console.log('语音识别:', filePath);
    
    return new Promise((resolve) => {
      wx.uploadFile({
        url: `${API_BASE}/recognize_speech`,
        filePath: filePath,
        name: 'audio',
        formData: {
          format: 'mp3'
        },
        success: (res) => {
          try {
            const data = JSON.parse(res.data);
            resolve(data);
          } catch (e) {
            resolve({ success: false, error: '解析失败' });
          }
        },
        fail: (err) => {
          console.error('语音识别失败:', err);
          resolve({ success: false, error: '网络错误' });
        }
      });
    });
  }

  // ==================== 状态检查相关 ====================

  async healthCheck() {
    return this.request(`${API_BASE}/health`).catch(err => {
      console.warn('健康检查失败');
      return { status: 'unhealthy' };
    });
  }

  async modelStatus() {
    return this.request(`${API_BASE}/model/status`).catch(err => {
      return { status: 'unavailable' };
    });
  }

  // ==================== 对话历史相关 ====================

  async resetConversation() {
    return this.request(`${API_BASE}/conversation/reset`, {
      method: 'POST'
    }).catch(err => {
      return { success: false };
    });
  }

  // ==================== 通用请求方法 ====================

  async request(url, options = {}) {
    console.log('API请求:', url, options);
    
    const defaultOptions = {
      method: 'GET',
      header: {
        'Content-Type': 'application/json'
      },
      timeout: 5000
    };

    const config = { ...defaultOptions, ...options };
    
    return new Promise((resolve, reject) => {
      wx.request({
        url,
        method: config.method,
        data: config.data,
        header: config.header,
        timeout: config.timeout,
        success: (res) => {
          console.log('API响应:', res);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(res.data);
          } else {
            reject(new Error(`请求失败: ${res.statusCode}`));
          }
        },
        fail: (err) => {
          console.error('API请求失败:', err);
          reject(err);
        }
      });
    });
  }
}

export default new ApiClient();