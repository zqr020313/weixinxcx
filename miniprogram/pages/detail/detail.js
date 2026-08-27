var app = getApp();

Page({
  data: {
    record: null,
    recordId: '',
    collection: 'form_data',
    role: '普通用户',
    canEdit: false,
    canDelete: false,
    canConfirm: false,
    isOwner: false
  },
  onLoad: function(options) {
    var id = options.id;
    var collection = options.collection || 'form_data';
    var role = app.getRole();
    this.setData({ recordId: id, collection: collection, role: role });
    if (id) {
      this.loadDetail(id, collection);
    } else {
      wx.showToast({ title: '参数错误', icon: 'none' });
    }
  },
  loadDetail: function(id, collection) {
    var that = this;
    wx.showLoading({ title: '加载中...' });
    var db = wx.cloud.database();
    db.collection(collection).doc(id).get().then(res => {
      wx.hideLoading();
      var data = res.data;
      if (data.createTime) {
        var date = new Date(data.createTime);
        data.createTimeStr = date.toLocaleString('zh-CN', { hour12: false });
      } else {
        data.createTimeStr = '无';
      }
      if (data.instrumentNames && data.instrumentNames.length > 0) {
        data.instrumentName = data.instrumentNames.join('、');
      } else if (data.instrumentIds && data.instrumentIds.length > 0) {
        data.instrumentName = data.instrumentIds.join('、');
      } else {
        data.instrumentName = '无';
      }
      var openId = wx.getStorageSync('openId') || '';
      var isOwner = data._openid === openId;
      var role = that.data.role;
      that.setData({
        record: data,
        isOwner: isOwner,
        canEdit: isOwner || role === '库管' || role === '开发者',
        canDelete: isOwner || role === '库管' || role === '开发者',
        canConfirm: role === '库管' || role === '开发者'
      });
    }).catch(err => {
      wx.hideLoading();
      console.error('加载失败', err);
      wx.showModal({
        title: '提示',
        content: '该记录不存在或已被删除，将返回列表',
        showCancel: false,
        success: function() { wx.navigateBack(); }
      });
    });
  },
  previewImg: function(e) {
    var url = e.currentTarget.dataset.url;
    var urls = this.data.record.images || [];
    wx.previewImage({ current: url, urls: urls });
  },
  confirmRecord: function() {
    var that = this;
    var id = this.data.recordId;
    var collection = this.data.collection;
    wx.showModal({
      title: '确认核对',
      content: '确定要将此记录标记为"已确认"吗？',
      success: function(res) {
        if (res.confirm) {
          wx.showLoading({ title: '确认中...' });
          wx.cloud.callFunction({
            name: 'confirmRecord',
            data: { id: id, collection: collection }
          }).then(function(result) {
            wx.hideLoading();
            if (result.result && result.result.success) {
              wx.showToast({ title: '已确认', icon: 'success' });
              that.loadDetail(id, collection);
            } else {
              wx.showToast({ title: result.result.message || '确认失败', icon: 'none' });
            }
          }).catch(function(err) {
            wx.hideLoading();
            console.error(err);
            wx.showToast({ title: '确认失败', icon: 'none' });
          });
        }
      }
    });
  },
  editRecord: function() {
    var id = this.data.recordId;
    var collection = this.data.collection;
    if (id) {
      wx.navigateTo({
        url: '/pages/outin/outin?edit=true&id=' + id + '&collection=' + collection
      });
    }
  },
  deleteRecord: function() {
    var that = this;
    var id = this.data.recordId;
    var collection = this.data.collection;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除此记录吗？此操作不可撤销。',
      success: function(res) {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' });
          wx.cloud.callFunction({
            name: 'deleteRecord',
            data: { id: id, collection: collection }
          }).then(function(result) {
            wx.hideLoading();
            if (result.result && result.result.success) {
              wx.showToast({ title: '删除成功', icon: 'success' });
              setTimeout(function() { wx.navigateBack(); }, 1000);
            } else {
              wx.showToast({ title: result.result.message || '删除失败', icon: 'none' });
            }
          }).catch(function(err) {
            wx.hideLoading();
            console.error(err);
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  },
  goBack: function() { wx.navigateBack(); },
  onShareAppMessage: function() {
    return {
      title: '📋 记录详情',
      path: '/pages/detail/detail?id=' + this.data.recordId
    };
  }
});