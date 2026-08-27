Page({
  onLoad: function() {
    var hasShown = wx.getStorageSync('hasShownGuide');
    if (hasShown) {
      wx.reLaunch({ url: '/pages/scan/scan' });
    }
  },
  enterApp: function() {
    wx.setStorageSync('hasShownGuide', true);
    wx.setStorageSync('hasShownBubble', false);
    wx.reLaunch({ url: '/pages/scan/scan' });
  }
});