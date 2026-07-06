App({
  onLaunch: function () {
    wx.cloud.init({
      env: 'cloud1-d3gow41je634ff481',   // 🔴 替换为你的云开发环境ID
      traceUser: true
    });
  }
});