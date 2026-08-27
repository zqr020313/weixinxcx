var app = getApp();

Page({
  data: {
    currentStatus: '全部',
    list: [],
    searchKeyword: '',
    allData: [],
    role: '普通用户',
    stats: { total: 0, inStock: 0, outStock: 0 }
  },

  onLoad: function() {
    this.setData({ role: app.getRole() });
    this.loadInstruments('全部');
  },

  onShow: function() {
    this.setData({ role: app.getRole() });
    var status = this.data.currentStatus || '全部';
    this.loadInstruments(status);
  },

  loadInstruments: function(status) {
    var that = this;
    wx.showLoading({ title: '加载中...' });

    var db = wx.cloud.database();
    var query = db.collection('instruments');

    if (status === '在库') {
      query = query.where({ status: 'in' });
    } else if (status === '已出库') {
      query = query.where({ status: 'out' });
    }

    query = query.orderBy('createTime', 'desc');

    query.get().then(res => {
      wx.hideLoading();
      var data = res.data || [];
      that.setData({ allData: data, list: data });
      that.calcStats(data);
      if (data.length === 0) {
        wx.showToast({ title: '暂无仪器', icon: 'none' });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('加载失败', err);
      wx.showToast({ title: '加载失败，请重试', icon: 'none' });
    });
  },

  calcStats: function(data) {
    var total = data.length;
    var inStock = data.filter(function(item) { return item.status === 'in'; }).length;
    var outStock = data.filter(function(item) { return item.status === 'out'; }).length;
    this.setData({ stats: { total: total, inStock: inStock, outStock: outStock } });
  },

  switchTab: function(e) {
    var status = e.currentTarget.dataset.status;
    this.setData({ currentStatus: status });
    this.loadInstruments(status);
  },

  onSearchInput: function(e) {
    this.setData({ searchKeyword: e.detail.value });
  },

  doSearch: function() {
    var keyword = this.data.searchKeyword.trim();
    if (!keyword) {
      this.setData({ list: this.data.allData });
      return;
    }
    var filtered = this.data.allData.filter(function(item) {
      var name = item.name || '';
      var type = item.type || '';
      var sn = item.serialNumber || '';
      return name.includes(keyword) || type.includes(keyword) || sn.includes(keyword);
    });
    this.setData({ list: filtered });
  },

  resetSearch: function() {
    this.setData({ searchKeyword: '', list: this.data.allData });
  },

  goDetail: function(e) {
    var id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '仪器详情',
      content: '点击查看完整信息（可扩展）',
      showCancel: false
    });
  },

  onShareAppMessage: function() {
    return { title: '📦 库存管理', path: '/pages/inventory/inventory' };
  }
});