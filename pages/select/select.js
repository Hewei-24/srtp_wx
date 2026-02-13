// pages/select/select.js
import api from '../../utils/api';

const app = getApp();

Page({
  data: {
    // 预设的三个形象
    avatars: [
      {
        id: '1',
        name: '温柔学姐',
        type: 'preset',
        image_url: '/images/avatars/avatar1.png',
        desc: '温柔知性姐姐',
        tags: ['耐心', '专业']
      },
      {
        id: '2',
        name: '阳光学长',
        type: 'preset',
        image_url: '/images/avatars/avatar2.png',
        desc: '阳光开朗学长',
        tags: ['幽默', '活力']
      },
      {
        id: '3',
        name: '知性导师',
        type: 'preset',
        image_url: '/images/avatars/avatar3.png',
        desc: '知性优雅导师',
        tags: ['智慧', '沉稳']
      }
    ],
    // 自定义形象列表
    customAvatars: [],
    selectedId: '1',
    uploading: false,
    isConnected: true
  },

  onLoad() {
    console.log('select页面加载');
    const currentId = app.globalData.selectedAvatar || '1';
    this.setData({ selectedId: currentId });
    
    // 加载自定义形象
    this.loadCustomAvatars();
    // 从服务器加载形象
    this.loadAvatarsFromServer();
    // 检查连接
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

  // 从服务器加载形象
  async loadAvatarsFromServer() {
    if (!this.data.isConnected) return;
    
    try {
      const result = await api.getAvatars();
      console.log('获取形象列表结果:', result);
      
      if (result && result.success) {
        const serverAvatars = result.avatars || [];
        
        // 处理自定义形象
        const customList = serverAvatars.filter(av => av.type === 'uploaded');
        
        // 确保图片URL完整
        customList.forEach(avatar => {
          if (avatar.image_url) {
            if (!avatar.image_url.startsWith('http') && !avatar.image_url.startsWith('/')) {
              avatar.image_url = app.globalData.serverUrl + '/' + avatar.image_url;
            }
          }
        });
        
        this.setData({ 
          customAvatars: customList
        });
      }
    } catch (error) {
      console.error('加载形象列表失败:', error);
    }
  },

  // 加载本地存储的自定义形象
  loadCustomAvatars() {
    const customAvatars = wx.getStorageSync('customAvatars') || [];
    this.setData({ customAvatars });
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
    const avatarType = e.currentTarget.dataset.type;
    console.log('图片加载失败:', avatarId, avatarType);
    
    if (avatarType === 'preset') {
      // 预设形象使用emoji后备
      const avatars = this.data.avatars.map(avatar => {
        if (avatar.id === avatarId) {
          avatar.image_url = `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarId}&backgroundColor=6a11cb`;
        }
        return avatar;
      });
      this.setData({ avatars });
    } else {
      // 自定义形象使用默认图标
      const customAvatars = this.data.customAvatars.map(avatar => {
        if (avatar.id === avatarId) {
          avatar.image_url = 'https://api.dicebear.com/7.x/avataaars/svg?seed=custom&backgroundColor=6a11cb';
        }
        return avatar;
      });
      this.setData({ customAvatars });
    }
  },

  // 选择图片上传
  chooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.uploadImage(res.tempFilePaths[0]);
      }
    });
  },

  // 上传图片
  async uploadImage(filePath) {
    this.setData({ uploading: true });
    
    try {
      const result = await api.uploadAvatar(filePath);
      
      if (result.success) {
        wx.showToast({
          title: '上传成功',
          icon: 'success',
          duration: 1500
        });
        
        // 创建新的自定义形象
        const newAvatar = {
          id: result.avatar_id || `upload_${Date.now()}`,
          name: '我的形象',
          type: 'uploaded',
          image_url: filePath, // 先使用本地路径
          desc: '自定义形象',
          tags: ['专属', '个性']
        };
        
        // 更新自定义形象列表
        const customAvatars = [newAvatar, ...this.data.customAvatars];
        
        this.setData({
          customAvatars,
          selectedId: newAvatar.id,
          uploading: false
        });
        
        // 保存到本地
        wx.setStorageSync('customAvatars', customAvatars);
        
        // 自动选择刚上传的形象
        this.confirmSelection();
      } else {
        wx.showToast({
          title: result.error || '上传失败',
          icon: 'none'
        });
        this.setData({ uploading: false });
      }
    } catch (error) {
      console.error('上传失败:', error);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
      this.setData({ uploading: false });
    }
  },

  // 删除自定义形象
  deleteAvatar(e) {
    const avatarId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个形象吗？',
      success: (res) => {
        if (res.confirm) {
          const customAvatars = this.data.customAvatars.filter(
            avatar => avatar.id !== avatarId
          );
          
          // 如果删除的是当前选中的形象，切换到默认形象
          let selectedId = this.data.selectedId;
          if (selectedId === avatarId) {
            selectedId = this.data.avatars[0].id;
          }
          
          this.setData({
            customAvatars,
            selectedId
          });
          
          wx.setStorageSync('customAvatars', customAvatars);
          
          wx.showToast({
            title: '已删除',
            icon: 'success'
          });
        }
      }
    });
    
    // 阻止事件冒泡
    e.stopPropagation();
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
      // 查找选中的形象
      let selectedAvatar = this.data.avatars.find(
        avatar => avatar.id === this.data.selectedId
      );
      
      if (!selectedAvatar) {
        selectedAvatar = this.data.customAvatars.find(
          avatar => avatar.id === this.data.selectedId
        );
      }
      
      if (selectedAvatar) {
        let avatarUrl = selectedAvatar.image_url;
        
        // 如果是预设形象，使用本地路径
        if (selectedAvatar.type === 'preset') {
          avatarUrl = selectedAvatar.image_url;
        }
        
        console.log('设置形象:', selectedAvatar.id, avatarUrl);
        
        // 先更新全局数据（即使后端失败也允许本地使用）
        app.setAvatar(
          selectedAvatar.id,
          avatarUrl
        );
        
        // 尝试同步到后端
        if (this.data.isConnected) {
          try {
            const result = await api.setAvatar(selectedAvatar.id);
            console.log('后端设置结果:', result);
          } catch (error) {
            console.error('后端设置失败:', error);
            // 不中断流程，继续使用本地设置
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
        title: '设置成功（本地）',
        icon: 'success',
        duration: 1500
      });
      
      // 即使出错也返回主页
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }, 1500);
    }
  },

  // 返回
  goBack() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});