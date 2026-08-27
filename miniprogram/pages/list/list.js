var app = getApp();

Page({
  data: {
    currentStatus: '全部',
    list: [],
    searchKeyword: '',
    allData: [],
    role: '普通用户',
    selectMode: false,
    selectedIds: [],
    allChecked: false,
    selectedCount: 0
  },
  onLoad: function(options) {
    this.setData({ role: app.getRole() });
    if (options && options.status) {
      this.setData({ currentStatus: options.status });
    }
    this.loadRecords(this.data.currentStatus);
  },
  onShow: function() {
    this.setData({ role: app.getRole() });
    var status = this.data.currentStatus || '全部';
    this.loadRecords(status);
    if (this.data.selectMode) {
      this.setData({ selectMode: false, selectedIds: [], allChecked: false, selectedCount: 0 });
    }
  },
  loadRecords: function(status) {
    var that = this;
    wx.showLoading({ title: '加载中...' });
    var db = wx.cloud.database();
    var query = db.collection('form_data');
    if (status !== '全部') {
      query = query.where({ status: status });
    }
    query = query.orderBy('createTime', 'desc');
    query.get().then(res => {
      var data = res.data || [];
      var needQueryIds = [];
      data.forEach(function(item) {
        if ((!item.instrumentNames || item.instrumentNames.length === 0) && item.instrumentIds && item.instrumentIds.length > 0) {
          item.instrumentIds.forEach(function(id) {
            if (needQueryIds.indexOf(id) === -1) needQueryIds.push(id);
          });
        }
      });
      if (needQueryIds.length > 0) {
        var db2 = wx.cloud.database();
        db2.collection('instruments').where({ _id: db2.command.in(needQueryIds) }).get().then(function(instRes) {
          var instList = instRes.data || [];
          var nameMap = {};
          instList.forEach(function(inst) {
            nameMap[inst._id] = inst.name || inst._id;
          });
          data.forEach(function(item) {
            if ((!item.instrumentNames || item.instrumentNames.length === 0) && item.instrumentIds && item.instrumentIds.length > 0) {
              var names = item.instrumentIds.map(function(id) { return nameMap[id] || id; });
              item.instrumentNames = names;
            }
          });
          that.processData(data);
        }).catch(function(err) {
          console.warn('查询仪器名称失败', err);
          that.processData(data);
        });
      } else {
        that.processData(data);
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('加载失败', err);
      wx.showToast({ title: '加载失败，请重试', icon: 'none' });
    });
  },
  processData: function(data) {
    var that = this;
    data.forEach(function(item) {
      if (item.createTime) {
        var date = new Date(item.createTime);
        var year = date.getFullYear();
        var month = String(date.getMonth() + 1).padStart(2, '0');
        var day = String(date.getDate()).padStart(2, '0');
        var hours = String(date.getHours()).padStart(2, '0');
        var minutes = String(date.getMinutes()).padStart(2, '0');
        item.createTimeStr = year + '-' + month + '-' + day + ' ' + hours + ':' + minutes;
      } else {
        item.createTimeStr = '';
      }
      if (item.instrumentNames && item.instrumentNames.length > 0) {
        item.instrumentName = item.instrumentNames.join('、');
      } else if (item.instrumentIds && item.instrumentIds.length > 0) {
        item.instrumentName = item.instrumentIds.join('、');
      } else {
        item.instrumentName = '未命名仪器';
      }
      item._checked = that.data.selectedIds.indexOf(item._id) !== -1;
    });
    that.setData({ allData: data, list: data });
    wx.hideLoading();
    if (data.length === 0) {
      wx.showToast({ title: '暂无记录', icon: 'none' });
    }
    that.updateSelectedCount();
  },
  switchTab: function(e) {
    var status = e.currentTarget.dataset.status;
    this.setData({ currentStatus: status });
    this.loadRecords(status);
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
      var instrumentName = item.instrumentName || '';
      var project = item.project || '';
      var leader = item.outLeader || item.inLeader || '';
      return instrumentName.includes(keyword) || project.includes(keyword) || leader.includes(keyword);
    });
    this.setData({ list: filtered });
  },
  resetSearch: function() {
    this.setData({ searchKeyword: '', list: this.data.allData });
  },
  goDetail: function(e) {
    if (this.data.selectMode) return;
    var id = e.currentTarget.dataset.id;
    if (id) {
      wx.navigateTo({ url: '/pages/detail/detail?id=' + id + '&collection=form_data' });
    }
  },
  toggleSelectMode: function() {
    var newMode = !this.data.selectMode;
    var list = this.data.list;
    list.forEach(function(item) { item._checked = false; });
    this.setData({
      selectMode: newMode,
      selectedIds: [],
      allChecked: false,
      selectedCount: 0,
      list: list
    });
  },
  toggleItem: function(e) {
    var index = e.currentTarget.dataset.index;
    var list = this.data.list;
    var item = list[index];
    if (item) {
      var checked = !item._checked;
      item._checked = checked;
      var selectedIds = this.data.selectedIds;
      if (checked) {
        selectedIds.push(item._id);
      } else {
        var pos = selectedIds.indexOf(item._id);
        if (pos !== -1) selectedIds.splice(pos, 1);
      }
      var allChecked = selectedIds.length === list.length;
      this.setData({
        list: list,
        selectedIds: selectedIds,
        allChecked: allChecked,
        selectedCount: selectedIds.length
      });
    }
  },
  toggleAll: function() {
    var allChecked = !this.data.allChecked;
    var list = this.data.list;
    var selectedIds = [];
    list.forEach(function(item) {
      item._checked = allChecked;
      if (allChecked) selectedIds.push(item._id);
    });
    this.setData({
      list: list,
      selectedIds: selectedIds,
      allChecked: allChecked,
      selectedCount: selectedIds.length
    });
  },
  updateSelectedCount: function() {
    var selectedIds = this.data.selectedIds || [];
    var count = 0;
    this.data.list.forEach(function(item) {
      if (selectedIds.indexOf(item._id) !== -1) count++;
    });
    this.setData({ selectedCount: count });
  },
  exportSelected: function() {
    var that = this;
    var selectedIds = this.data.selectedIds;
    if (selectedIds.length === 0) {
      wx.showToast({ title: '请至少选择一条记录', icon: 'none' });
      return;
    }
    var selectedRecords = this.data.allData.filter(function(item) {
      return selectedIds.indexOf(item._id) !== -1;
    });
    if (selectedRecords.length === 0) {
      wx.showToast({ title: '未找到选中记录', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '确认导出',
      content: '即将导出 ' + selectedRecords.length + ' 条记录，确定继续？',
      success: function(res) {
        if (res.confirm) {
          that.doExport(selectedRecords);
        }
      }
    });
  },
  doExport: function(records) {
    var that = this;
    wx.showLoading({ title: '导出中...', mask: true });
    wx.cloud.callFunction({
      name: 'exportRecords',
      data: { records: records }
    }).then(function(res) {
      wx.hideLoading();
      if (res.result && res.result.fileID) {
        wx.showToast({ title: '导出成功（' + (res.result.count || records.length) + '条）', icon: 'success' });
        that.downloadAndShare(res.result.fileID, res.result.fileName || '仪器流转记录.xlsx');
      } else {
        wx.showToast({ title: res.result.message || '导出失败', icon: 'none' });
      }
    }).catch(function(err) {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '导出失败，请重试', icon: 'none' });
    });
  },
  downloadAndShare: function(fileID, fileName) {
    wx.cloud.getTempFileURL({
      fileList: [fileID]
    }).then(function(urlRes) {
      var tempFileURL = urlRes.fileList[0].tempFileURL;
      return wx.downloadFile({ url: tempFileURL });
    }).then(function(downloadRes) {
      return wx.saveFile({ tempFilePath: downloadRes.tempFilePath });
    }).then(function(saveRes) {
      wx.showModal({
        title: '分享文件',
        content: '是否将此文件分享给好友？',
        success: function(modalRes) {
          if (modalRes.confirm) {
            wx.shareFileMessage({
              filePath: saveRes.savedFilePath,
              fileName: fileName || '仪器流转记录.xlsx'
            }).then(function() {
              console.log('分享成功');
            }).catch(function(err) {
              console.error('分享失败', err);
              wx.showToast({ title: '分享失败', icon: 'none' });
            });
          }
        }
      });
    }).catch(function(err) {
      console.error(err);
      wx.showToast({ title: '下载或保存失败', icon: 'none' });
    });
  },
  deleteSelected: function() {
    var that = this;
    var selectedIds = this.data.selectedIds;
    if (selectedIds.length === 0) {
      wx.showToast({ title: '请至少选择一条记录', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '确认删除',
      content: '确定要删除选中的 ' + selectedIds.length + ' 条记录吗？此操作不可撤销！',
      success: function(res) {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' });
          var deletedCount = 0;
          var total = selectedIds.length;
          selectedIds.forEach(function(id) {
            wx.cloud.callFunction({
              name: 'deleteRecord',
              data: { id: id, collection: 'form_data' }
            }).then(function() {
              deletedCount++;
              if (deletedCount === total) {
                wx.hideLoading();
                wx.showToast({ title: '成功删除 ' + deletedCount + ' 条', icon: 'success' });
                that.loadRecords(that.data.currentStatus);
                that.setData({ selectMode: false, selectedIds: [], allChecked: false, selectedCount: 0 });
              }
            }).catch(function(err) {
              console.error('删除失败', err);
              wx.hideLoading();
              wx.showToast({ title: '部分记录删除失败', icon: 'none' });
            });
          });
        }
      }
    });
  },
  onShareAppMessage: function() {
    return {
      title: '📋 所有记录',
      path: '/pages/list/list'
    };
  }
});