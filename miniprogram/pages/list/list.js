Page({
  data: {
    list: [],
    total: 0,
    loading: true,
    keyword: '',
    allData: []
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    this.setData({ loading: true });
    const db = wx.cloud.database();
    db.collection('form_data')
      .orderBy('createTime', 'desc')
      .get()
      .then(res => {
        const list = this.formatData(res.data);
        this.setData({
          allData: list,
          list: list,
          total: list.length,
          loading: false
        });
      })
      .catch(err => {
        console.error('加载失败', err);
        this.setData({ loading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      });
  },

  formatData(data) {
    return data.map(item => {
      const format = (date) => {
        if (!date) return '';
        const d = new Date(date);
        return d.getFullYear() + '-' + 
               String(d.getMonth()+1).padStart(2,'0') + '-' + 
               String(d.getDate()).padStart(2,'0') + ' ' +
               String(d.getHours()).padStart(2,'0') + ':' +
               String(d.getMinutes()).padStart(2,'0');
      };
      item.createTime = format(item.createTime);
      item.outTime = format(item.outTime);
      item.inTime = format(item.inTime);
      return item;
    });
  },

  onSearchInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  handleSearch() {
    const keyword = this.data.keyword.trim();
    if (!keyword) {
      this.setData({ list: this.data.allData, total: this.data.allData.length });
      return;
    }
    const filtered = this.data.allData.filter(item => 
      item.device && item.device.includes(keyword)
    );
    this.setData({ list: filtered, total: filtered.length });
  },

  handleReset() {
    this.setData({ 
      keyword: '',
      list: this.data.allData,
      total: this.data.allData.length
    });
  },

  handleExport() {
    wx.showLoading({ title: '生成中...' });
    wx.cloud.callFunction({
      name: 'exportExcel',
      data: {}
    }).then(res => {
      wx.hideLoading();
      const result = res.result;
      if (!result.success) {
        wx.showToast({ title: result.message || '导出失败', icon: 'none' });
        return;
      }
      wx.downloadFile({
        url: result.tempFileURL,
        success: (downloadRes) => {
          wx.openDocument({
            filePath: downloadRes.tempFilePath,
            success: () => {
              wx.showToast({ title: '导出成功，请查看', icon: 'success' });
            },
            fail: () => {
              wx.showToast({ title: '打开失败，请重试', icon: 'none' });
            }
          });
        },
        fail: () => {
          wx.showToast({ title: '下载失败，请重试', icon: 'none' });
        }
      });
    }).catch(err => {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '调用失败，请检查网络', icon: 'none' });
    });
  },
	onShareAppMessage: function () {
    return {
      title: '仪器流转登记',     // 分享标题[reference:6]
      path: '/pages/scan/scan',  // 分享后打开的页面路径[reference:7]
      // imageUrl: '/images/share.jpg', // 可选：自定义分享图片，不设置则用页面截图
    };
  },

  onPullDownRefresh() {
    this.loadData();
    wx.stopPullDownRefresh();
  }
});