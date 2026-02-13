// app.js
App({
  globalData: {
    serverUrl: "http://localhost:5000",
    selectedAvatar: '1',
    selectedAvatarUrl: '/images/avatars/avatar1.png',
    conversationHistory: [],
    userInfo: null
  },

  onLaunch: function() {
    console.log('小程序启动');
    
    // 从缓存加载头像
    const avatar = wx.getStorageSync('selectedAvatar') || '1';
    let avatarUrl = wx.getStorageSync('selectedAvatarUrl') || '/images/avatars/avatar1.png';
    
    // 确保头像URL格式正确
    if (avatarUrl && !avatarUrl.startsWith('http') && !avatarUrl.startsWith('/')) {
      avatarUrl = '/' + avatarUrl;
    }
    
    this.globalData.selectedAvatar = avatar;
    this.globalData.selectedAvatarUrl = avatarUrl;
    
    console.log('加载的头像:', avatar, avatarUrl);
  },

  setAvatar: function(avatarId, avatarUrl) {
    console.log('设置头像:', avatarId, avatarUrl);
    
    // 确保头像URL格式正确
    let finalUrl = avatarUrl;
    if (finalUrl && !finalUrl.startsWith('http') && !finalUrl.startsWith('/')) {
      finalUrl = '/' + finalUrl;
    }
    
    this.globalData.selectedAvatar = String(avatarId);
    this.globalData.selectedAvatarUrl = finalUrl;
    
    // 保存到缓存
    wx.setStorageSync('selectedAvatar', String(avatarId));
    wx.setStorageSync('selectedAvatarUrl', finalUrl);
    
    console.log('头像设置完成:', this.globalData.selectedAvatar, this.globalData.selectedAvatarUrl);
  }
});