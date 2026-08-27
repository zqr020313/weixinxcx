Page({
  data: {
    targetOpenId: '',
    adminList: []
  },

  onLoad: function() {
    this.loadAdmins();
  },

  loadAdmins: function() {
    var that = this;
    var db = wx.cloud.database();
    db.collection('admin').get().then(res => {
      that.setData({ adminList: res.data || [] });
    }).catch(console.error);
  },

  onOpenIdInput: function(e) {
    this.setData({ targetOpenId: e.detail.value });
  },

  addAdmin: function() {
    var that = this;
    var openId = this.data.targetOpenId.trim();
    if (!openId) {
      wx.showToast({ title: '请输入OpenId', icon: 'none' });
      return;
    }
    wx.cloud.callFunction({
      name: 'manageAdmin',
      data: { action: 'add', targetOpenId: openId, role: '库管' }
    }).then(res => {
      if (res.result && res.result.success) {
        wx.showToast({ title: '添加成功', icon: 'success' });
        that.loadAdmins();
        that.setData({ targetOpenId: '' });
      } else {
        wx.showToast({ title: res.result.message || '添加失败', icon: 'none' });
      }
    }).catch(console.error);
  },

  removeAdmin: function() {
    var that = this;
    var openId = this.data.targetOpenId.trim();
    if (!openId) {
      wx.showToast({ title: '请输入OpenId', icon: 'none' });
      return;
    }
    wx.cloud.callFunction({
      name: 'manageAdmin',
      data: { action: 'remove', targetOpenId: openId }
    }).then(res => {
      if (res.result && res.result.success) {
        wx.showToast({ title: '移除成功', icon: 'success' });
        that.loadAdmins();
        that.setData({ targetOpenId: '' });
      } else {
        wx.showToast({ title: res.result.message || '移除失败', icon: 'none' });
      }
    }).catch(console.error);
  }
});