// pages/profile/profile.js
var app = getApp();

Page({
  data: {
    userInfo: {
      avatarUrl: '',
      nickName: '',
      openId: ''
    },
    role: '普通用户'
  },

  onLoad: function() {
    this.setData({ role: app.getRole() });
    this.getUserInfo();
  },

  onShow: function() {
    this.setData({ role: app.getRole() });
  },

  // 获取用户信息
  getUserInfo: function() {
    var that = this;
    // 获取用户头像和昵称
    wx.getUserProfile({
      desc: '用于展示用户信息',
      success: function(res) {
        var userInfo = res.userInfo;
        that.setData({
          'userInfo.avatarUrl': userInfo.avatarUrl,
          'userInfo.nickName': userInfo.nickName
        });
        // 保存到本地
        wx.setStorageSync('userInfo', userInfo);
      },
      fail: function() {
        // 尝试从缓存读取
        var cached = wx.getStorageSync('userInfo');
        if (cached) {
          that.setData({
            'userInfo.avatarUrl': cached.avatarUrl,
            'userInfo.nickName': cached.nickName
          });
        }
      }
    });

    // 获取 openId（通过云函数）
    wx.cloud.callFunction({
      name: 'getUserRole',
      success: function(res) {
        if (res.result) {
          var openId = res.result.openId || '';
          that.setData({
            'userInfo.openId': openId || '未获取'
          });
        }
      }
    });
  },

  // 跳转我的记录（仅显示自己提交的）
  goMyRecords: function() {
    wx.navigateTo({
      url: '/pages/list/list?filter=my'
    });
  },

  // 跳转我的建议
  goMySuggestions: function() {
    wx.navigateTo({
      url: '/pages/suggestion/suggestion?filter=my'
    });
  },

  // 跳转库管管理
  goAdmin: function() {
    wx.navigateTo({
      url: '/pages/admin/admin'
    });
  },

  // 跳转建议管理
  goSuggestionManage: function() {
    wx.navigateTo({
      url: '/pages/suggestion/list?filter=all'
    });
  },

  // 关于
  goAbout: function() {
    wx.showModal({
      title: '关于',
      content: '📊 仪器流转登记系统\n\n版本：v1.0.0\n\n功能：出入库登记、记录管理、库存查看、多选导出\n\n数据存储于微信云开发',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  onShareAppMessage: function() {
    return {
      title: '📊 仪器流转登记系统',
      path: '/pages/index/index'
    };
  }
});