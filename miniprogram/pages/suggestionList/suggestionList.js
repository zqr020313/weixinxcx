Page({
  data: {
    list: [],
    total: 0,
    loading: true,
    filterStatus: 'all',
    statusOptions: ['待处理', '处理中', '已整改'],
    allData: []
  },

  onShow: function() {
    this.checkDeveloper();
    this.loadData();
  },

  checkDeveloper: function() {
    var that = this;
    wx.cloud.callFunction({
      name: 'getOpenid',
      success: function(res) {
        var developerOpenid = 'o_DFa3c2Rf0WNFRAuexb-fxq9y5g'; // 替换为真实值
        if (res.result.openid !== developerOpenid) {
          wx.showToast({ title: '无权限访问', icon: 'none' });
          setTimeout(function() {
            wx.navigateBack();
          }, 1500);
        }
      },
      fail: function() {
        wx.showToast({ title: '权限校验失败', icon: 'none' });
      }
    });
  },

  loadData: function() {
    var that = this;
    this.setData({ loading: true });
    var db = wx.cloud.database();
    db.collection('suggestions')
      .orderBy('createTime', 'desc')
      .get()
      .then(function(res) {
        var list = res.data.map(function(item) {
          var d = new Date(item.createTime);
          item.createTime = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0') + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
          return item;
        });
        that.setData({ allData: list, total: list.length, loading: false });
        that.applyFilter();
      })
      .catch(function(err) {
        console.error(err);
        that.setData({ loading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      });
  },

  setFilter: function(e) {
    var status = e.currentTarget.dataset.status;
    this.setData({ filterStatus: status });
    this.applyFilter();
  },

  applyFilter: function() {
    var filter = this.data.filterStatus;
    var allData = this.data.allData || [];
    if (filter === 'all') {
      this.setData({ list: allData, total: allData.length });
    } else {
      var filtered = allData.filter(function(item) {
        return item.status === filter;
      });
      this.setData({ list: filtered, total: filtered.length });
    }
  },

  onStatusChange: function(e) {
    var index = e.detail.value;
    var newStatus = this.data.statusOptions[index];
    var id = e.currentTarget.dataset.id;
    var that = this;

    wx.showLoading({ title: '更新中...' });
    wx.cloud.callFunction({
      name: 'updateSuggestionStatus',
      data: {
        suggestionId: id,
        status: newStatus
      }
    }).then(function(res) {
      wx.hideLoading();
      if (res.result && res.result.success) {
        wx.showToast({ title: '状态已更新', icon: 'success' });
        that.loadData();
      } else {
        wx.showToast({ title: res.result.message || '更新失败', icon: 'none' });
      }
    }).catch(function(err) {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '更新失败', icon: 'none' });
    });
  },

  deleteSuggestion: function(e) {
    var id = e.currentTarget.dataset.id;
    var that = this;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条建议吗？',
      success: function(res) {
        if (res.confirm) {
          var db = wx.cloud.database();
          db.collection('suggestions').doc(id).remove().then(function() {
            wx.showToast({ title: '已删除', icon: 'success' });
            that.loadData();
          }).catch(function(err) {
            console.error(err);
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  }
});