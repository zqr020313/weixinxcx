Page({
  data: {
    list: [],
    total: 0,
    loading: true,
    filterStatus: 'all',
    allData: []
  },

  onShow: function() {
    this.loadData();
  },

  loadData: function() {
    var that = this;
    this.setData({ loading: true });

    wx.cloud.callFunction({
      name: 'getOpenid',
      success: function(res) {
        var openid = res.result.openid;
        var db = wx.cloud.database();
        db.collection('suggestions')
          .where({ _openid: openid })
          .orderBy('createTime', 'desc')
          .get()
          .then(function(res) {
            var list = res.data.map(function(item) {
              var d = new Date(item.createTime);
              item.createTime = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0') + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
              if (item.updateTime) {
                var u = new Date(item.updateTime);
                item.updateTime = u.getFullYear() + '-' + String(u.getMonth()+1).padStart(2,'0') + '-' + String(u.getDate()).padStart(2,'0') + ' ' + String(u.getHours()).padStart(2,'0') + ':' + String(u.getMinutes()).padStart(2,'0');
              }
              return item;
            });
            that.setData({
              allData: list,
              total: list.length,
              loading: false
            });
            that.applyFilter();
          })
          .catch(function(err) {
            console.error('加载建议失败', err);
            that.setData({ loading: false });
            wx.showToast({ title: '加载失败', icon: 'none' });
          });
      },
      fail: function() {
        wx.showToast({ title: '获取用户信息失败', icon: 'none' });
        that.setData({ loading: false });
      }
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
  }
});