var app = getApp();

Page({
  data: {
    stats: { total: 0, inStock: 0, outStock: 0, pending: 0 }
  },
  onLoad() {
    this.loadStats();
  },
  onShow() {
    this.loadStats();
  },
  loadStats() {
    wx.cloud.callFunction({
      name: 'getStats'
    }).then(res => {
      if (res.result) {
        this.setData({ stats: res.result });
      }
    }).catch(err => {
      console.error('加载统计失败', err);
    });
  },
  scanCode() {
    wx.scanCode({
      success: res => {
        wx.showModal({
          title: '扫码结果',
          content: '识别到：' + res.result + '\n跳转登记？',
          success: modal => {
            if (modal.confirm) {
              wx.navigateTo({
                url: '/pages/outin/outin?action=out&scanResult=' + encodeURIComponent(res.result)
              });
            }
          }
        });
      }
    });
  },
  goOutin(e) {
    wx.navigateTo({
      url: '/pages/outin/outin?action=' + e.currentTarget.dataset.type
    });
  },
  goSuggestion() {
    wx.showToast({ title: '建议功能开发中', icon: 'none' });
  },
  goFeedback() {
    wx.showToast({ title: '反馈功能开发中', icon: 'none' });
  },
  onShareAppMessage() {
    return {
      title: '📊 仪器流转登记系统',
      path: '/pages/index/index'
    };
  }
});