App({
  globalData: {
    userRole: '普通用户'
  },
  onLaunch() {
    wx.cloud.init({
      env: 'cloud1-d3gow41je634ff481', // 🔴 替换为你的环境ID
      traceUser: true
    })
    this.getUserRole()
  },
  getUserRole() {
    wx.cloud.callFunction({
      name: 'getUserRole'
    }).then(res => {
      if (res.result) {
        this.globalData.userRole = res.result.role
        wx.setStorageSync('userRole', res.result.role)
      }
    }).catch(err => {
      console.error('获取角色失败', err)
    })
  },
  getRole() {
    return wx.getStorageSync('userRole') || '普通用户'
  }
})