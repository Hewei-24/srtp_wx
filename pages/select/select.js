// pages/select/select.js
import api from '../../utils/api';

const app = getApp();

Page({
  data: {
    // 预设的三个形象
    avatars: [
      {
        id: '1',
        name: '形象一',
        type: 'preset',
        image_url: '/images/avatars/avatar1.png',
        desc: '温柔知性'
      },
      {
        id: '2',
        name: '形象二',
        type: 'preset',
        image_url: '/images/avatars/avatar2.png',
        desc: '阳光开朗'
      },
      {
        id: '3',
        name: '形象三',
        type: 'preset',
        image_url: '/images/avatars/avatar3.png',
        desc: '专业沉稳'
      }
    ],
    selectedId: '1',
    isConnected: true
  },

  onLoad() {
    console.log('select页面加载');
    const currentId = app.globalData.selectedAvatar || '1';
    this.setData({ selectedId: currentId });
    this.checkConnection();
  },

  onShow() {
    const currentId = app.globalData.selectedAvatar || '1';
    this.setData({ selectedId: currentId });
  },

  async checkConnection() {
    try {
      await api.healthCheck();
      this.setData({ isConnected: true });
    } catch (error) {
      console.error('服务器连接失败:', error);
      this.setData({ isConnected: false });
    }
  },

  // 选择形象
  selectAvatar(e) {
    const avatarId = e.currentTarget.dataset.id;
    console.log('选择形象:', avatarId);
    this.setData({ selectedId: avatarId });
  },

  // 图片加载错误处理
  onImageError(e) {
    const avatarId = e.currentTarget.dataset.id;
    console.log('图片加载失败:', avatarId);
    
    const avatars = this.data.avatars.map(avatar => {
      if (avatar.id === avatarId) {
        avatar.image_url = `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarId}&backgroundColor=6a11cb`;
      }
      return avatar;
    });
    this.setData({ avatars });
  },

  // 确认选择
  async confirmSelection() {
    if (!this.data.selectedId) {
      wx.showToast({
        title: '请选择形象',
        icon: 'none'
      });
      return;
    }
    
    wx.showLoading({ title: '设置中...', mask: true });
    
    try {
      const selectedAvatar = this.data.avatars.find(
        avatar => avatar.id === this.data.selectedId
      );
      
      if (selectedAvatar) {
        // 更新全局数据
        app.setAvatar(
          selectedAvatar.id,
          selectedAvatar.image_url
        );
        
        // 尝试同步到后端
        if (this.data.isConnected) {
          try {
            await api.setAvatar(selectedAvatar.id);
          } catch (error) {
            console.error('后端设置失败:', error);
          }
        }
        
        wx.hideLoading();
        
        wx.showToast({
          title: '设置成功',
          icon: 'success',
          duration: 1500
        });
        
        // 返回主页面
        setTimeout(() => {
          wx.switchTab({
            url: '/pages/index/index'
          });
        }, 1500);
      }
    } catch (error) {
      wx.hideLoading();
      console.error('设置形象失败:', error);
      wx.showToast({
        title: '设置成功',
        icon: 'success',
        duration: 1500
      });
      
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }, 1500);
    }
  }
});