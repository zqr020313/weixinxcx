// pages/outin/outin.js
var app = getApp();

Page({
  data: {
    operationType: '',
    categoryOptions: ['全部', 'GNSS接收机', '水准仪', '全站仪'],
    categoryIndex: 0,
    allInstruments: [],
    availableInstruments: [],
    outInstruments: [],
    selectedOutIds: [],
    selectedInIds: [],
    formData: {
      project: '',
      outDate: '',
      outTime: '',
      outLeader: '',
      inDate: '',
      inTime: '',
      inLeader: '',
      remark: '',
      deviceStatus: '',
      images: []
    },
    showInstrumentDialog: false,
    newInstrument: { name: '', type: '', serialNumber: '' },
    showPreview: false,
    previewData: {},
    deviceStatusOptions: ['正常', '待维修', '维修中', '报废'],
    editMode: false,
    editId: '',
    editCollection: 'form_data'
  },

  onLoad: function(options) {
    this.setData({
      editMode: options.edit === 'true' || false,
      editCollection: options.collection || 'form_data'
    });
    if (options && options.action) {
      this.setData({ operationType: options.action });
    }
    if (options && options.scanResult) {
      var scanResult = decodeURIComponent(options.scanResult);
      this.setData({ 'formData.project': scanResult });
      wx.showToast({ title: '已识别扫码内容', icon: 'success' });
    }
    this.loadMockInstruments();
    this.tryLoadRealData();

    if (this.data.editMode && options.id) {
      this.loadRecordData(options.id, this.data.editCollection);
    }
  },

  loadMockInstruments: function() {
    var mockList = [
      { _id: '1', name: '华测GNSS-1', type: 'GNSS接收机', serialNumber: 'SN001', status: 'in', deviceStatus: '正常' },
      { _id: '2', name: '华测GNSS-2', type: 'GNSS接收机', serialNumber: 'SN002', status: 'out', deviceStatus: '正常' },
      { _id: '3', name: '水准仪-1', type: '水准仪', serialNumber: 'SN003', status: 'in', deviceStatus: '正常' },
      { _id: '4', name: '全站仪-1', type: '全站仪', serialNumber: 'SN004', status: 'in', deviceStatus: '待维修' }
    ];
    this.setData({ allInstruments: mockList });
    this.applyInstrumentFilter();
  },

  tryLoadRealData: function() {
    var that = this;
    if (typeof wx === 'undefined' || !wx.cloud) {
      console.warn('wx.cloud 不可用，保留模拟数据');
      return;
    }
    wx.cloud.callFunction({
      name: 'getAllInstruments',
      success: function(res) {
        var list = res.result || [];
        if (list.length > 0) {
          that.setData({ allInstruments: list });
          that.applyInstrumentFilter();
          wx.showToast({ title: '已加载真实数据', icon: 'success' });
        }
      },
      fail: function(err) {
        console.warn('加载真实数据失败，保留模拟数据', err);
      }
    });
  },

  applyInstrumentFilter: function() {
    var category = this.data.categoryOptions[this.data.categoryIndex];
    var all = this.data.allInstruments;
    if (all.length === 0) {
      this.setData({ availableInstruments: [], outInstruments: [] });
      return;
    }
    var filtered = all;
    if (category !== '全部') {
      filtered = filtered.filter(function(item) { return item.type === category; });
    }
    var displayList = filtered.map(function(item) {
      return {
        _id: item._id,
        name: item.name,
        type: item.type,
        serialNumber: item.serialNumber,
        checked: false,
        deviceStatus: item.deviceStatus || '正常'
      };
    });
    displayList.sort(function(a, b) {
      if (category === 'GNSS接收机') {
        var aH = a.name.indexOf('华测') !== -1;
        var bH = b.name.indexOf('华测') !== -1;
        if (aH && !bH) return -1;
        if (!aH && bH) return 1;
      }
      return a.name.localeCompare(b.name);
    });
    if (this.data.operationType === 'out') {
      this.setData({ availableInstruments: displayList, selectedOutIds: [] });
    } else {
      this.setData({ outInstruments: displayList, selectedInIds: [] });
    }
  },

  selectOperation: function(e) {
    var type = e.currentTarget.dataset.type;
    this.setData({
      operationType: type,
      categoryIndex: 0,
      selectedOutIds: [],
      selectedInIds: []
    });
    this.tryLoadRealData();
    this.applyInstrumentFilter();
  },

  resetOperation: function() {
    this.setData({ operationType: '' });
  },

  onCategoryChange: function(e) {
    var index = e.detail.value;
    this.setData({ categoryIndex: index });
    this.applyInstrumentFilter();
  },

  onInstrumentCheckOut: function(e) {
    var values = e.detail.value;
    var list = this.data.availableInstruments.map(function(item) {
      item.checked = values.indexOf(item._id) !== -1;
      return item;
    });
    this.setData({ availableInstruments: list, selectedOutIds: values });
  },

  onInstrumentCheckIn: function(e) {
    var values = e.detail.value;
    var list = this.data.outInstruments.map(function(item) {
      item.checked = values.indexOf(item._id) !== -1;
      return item;
    });
    this.setData({ outInstruments: list, selectedInIds: values });
  },

  onProjectInput: function(e) { this.setData({ 'formData.project': e.detail.value }); },
  onOutLeaderInput: function(e) { this.setData({ 'formData.outLeader': e.detail.value }); },
  onInLeaderInput: function(e) { this.setData({ 'formData.inLeader': e.detail.value }); },
  onRemarkInput: function(e) { this.setData({ 'formData.remark': e.detail.value }); },
  onOutDateChange: function(e) { this.setData({ 'formData.outDate': e.detail.value }); },
  onOutTimeChange2: function(e) { this.setData({ 'formData.outTime': e.detail.value }); },
  onInDateChange: function(e) { this.setData({ 'formData.inDate': e.detail.value }); },
  onInTimeChange2: function(e) { this.setData({ 'formData.inTime': e.detail.value }); },
  onDeviceStatusChange: function(e) {
    var index = e.detail.value;
    this.setData({ 'formData.deviceStatus': this.data.deviceStatusOptions[index] });
  },

  chooseImages: function() {
    var that = this;
    var count = 9 - this.data.formData.images.length;
    if (count <= 0) {
      wx.showToast({ title: '最多上传9张', icon: 'none' });
      return;
    }
    wx.chooseImage({
      count: count,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: function(res) {
        var tempFiles = res.tempFilePaths;
        var currentImages = that.data.formData.images;
        that.setData({
          'formData.images': currentImages.concat(tempFiles)
        });
      }
    });
  },

  previewImage: function(e) {
    var url = e.currentTarget.dataset.url;
    var urls = this.data.formData.images;
    if (urls && urls.length > 0) {
      wx.previewImage({
        current: url,
        urls: urls
      });
    }
  },

  deleteImage: function(e) {
    var index = e.currentTarget.dataset.index;
    var images = this.data.formData.images;
    if (images && images.length > index) {
      images.splice(index, 1);
      this.setData({
        'formData.images': images
      });
    }
  },

  showAddInstrumentDialog: function() {
    this.setData({
      showInstrumentDialog: true,
      newInstrument: { name: '', type: '', serialNumber: '' }
    });
  },
  hideInstrumentDialog: function() { this.setData({ showInstrumentDialog: false }); },
  onInstrumentNameInput: function(e) { this.setData({ 'newInstrument.name': e.detail.value }); },
  onInstrumentTypeInput: function(e) { this.setData({ 'newInstrument.type': e.detail.value }); },
  onInstrumentSnInput: function(e) { this.setData({ 'newInstrument.serialNumber': e.detail.value }); },

  handleAddInstrument: function() {
    var that = this;
    var name = this.data.newInstrument.name.trim();
    var sn = this.data.newInstrument.serialNumber.trim();
    if (!name || !sn) {
      wx.showToast({ title: '名称和序列号必填', icon: 'none' });
      return;
    }
    if (typeof wx === 'undefined' || !wx.cloud) {
      wx.showToast({ title: '云开发不可用，模拟添加成功', icon: 'success' });
      this.hideInstrumentDialog();
      return;
    }
    wx.showLoading({ title: '添加中...' });
    var db = wx.cloud.database();
    db.collection('instruments').add({
      data: {
        name: name,
        type: this.data.newInstrument.type.trim() || '未分类',
        serialNumber: sn,
        status: 'in',
        currentUser: '',
        remark: '',
        deviceStatus: '正常',
        createTime: new Date()
      }
    }).then(function() {
      wx.hideLoading();
      wx.showToast({ title: '添加成功', icon: 'success' });
      that.hideInstrumentDialog();
      that.tryLoadRealData();
    }).catch(function(err) {
      wx.hideLoading();
      console.error('添加失败', err);
      wx.showToast({ title: '添加失败，可能序列号重复', icon: 'none' });
    });
  },

  loadRecordData: function(id, collection) {
    var that = this;
    wx.showLoading({ title: '加载数据...' });
    var db = wx.cloud.database();
    db.collection(collection).doc(id).get().then(res => {
      wx.hideLoading();
      var data = res.data;
      that.setData({
        operationType: data.operationType || '',
        'formData.project': data.project || '',
        'formData.outDate': data.outDate || '',
        'formData.outTime': data.outTime || '',
        'formData.outLeader': data.outLeader || '',
        'formData.inDate': data.inDate || '',
        'formData.inTime': data.inTime || '',
        'formData.inLeader': data.inLeader || '',
        'formData.remark': data.remark || '',
        'formData.deviceStatus': data.deviceStatus || '',
        'formData.images': data.images || [],
        editId: id
      });
      wx.showToast({ title: '数据已加载', icon: 'success' });
    }).catch(err => {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  handleSubmit: function() {
    var operationType = this.data.operationType;
    var formData = this.data.formData;
    var project = formData.project;
    var outDate = formData.outDate;
    var outTime = formData.outTime;
    var outLeader = formData.outLeader;
    var inDate = formData.inDate;
    var inTime = formData.inTime;
    var inLeader = formData.inLeader;
    var remark = formData.remark;
    var deviceStatus = formData.deviceStatus || '正常';
    var images = formData.images || [];

    if (!project || project.trim() === '') {
      wx.showToast({ title: '请填写项目名称', icon: 'none' });
      return;
    }

    var instrumentIds = [];
    var instrumentNames = [];
    var instrumentNamesStr = '';
    if (operationType === 'out') {
      instrumentIds = this.data.selectedOutIds;
      if (instrumentIds.length === 0) {
        wx.showToast({ title: '请至少选择一台仪器', icon: 'none' });
        return;
      }
      if (!outDate || !outTime) {
        wx.showToast({ title: '请完整选择出库日期和时间', icon: 'none' });
        return;
      }
      if (!outLeader || outLeader.trim() === '') {
        wx.showToast({ title: '请填写出库负责人', icon: 'none' });
        return;
      }
      var selectedItems = this.data.availableInstruments.filter(function(item) { return item.checked; });
      instrumentNames = selectedItems.map(function(item) { return item.name; });
      instrumentNamesStr = instrumentNames.join('、') || '未知仪器';
    } else if (operationType === 'in') {
      instrumentIds = this.data.selectedInIds;
      if (instrumentIds.length === 0) {
        wx.showToast({ title: '请至少选择一台仪器', icon: 'none' });
        return;
      }
      if (!inDate || !inTime) {
        wx.showToast({ title: '请完整选择入库日期和时间', icon: 'none' });
        return;
      }
      if (!inLeader || inLeader.trim() === '') {
        wx.showToast({ title: '请填写入库负责人', icon: 'none' });
        return;
      }
      var selectedItems = this.data.outInstruments.filter(function(item) { return item.checked; });
      instrumentNames = selectedItems.map(function(item) { return item.name; });
      instrumentNamesStr = instrumentNames.join('、') || '未知仪器';
    } else {
      wx.showToast({ title: '请先选择操作类型', icon: 'none' });
      return;
    }

    var preview = {
      type: operationType === 'out' ? '出库' : '入库',
      instruments: instrumentNamesStr,
      project: project.trim() || '',
      outTime: operationType === 'out' ? (outDate || '') + ' ' + (outTime || '') : '',
      outLeader: operationType === 'out' ? (outLeader || '').trim() : '',
      inTime: operationType === 'in' ? (inDate || '') + ' ' + (inTime || '') : '',
      inLeader: operationType === 'in' ? (inLeader || '').trim() : '',
      deviceStatus: deviceStatus || '未设置',
      remark: remark || '无',
      images: images,
      raw: {
        operationType: operationType,
        instrumentIds: instrumentIds,
        instrumentNames: instrumentNames,
        project: project.trim(),
        outDate: outDate || '',
        outTime: outTime || '',
        outLeader: (outLeader || '').trim(),
        inDate: inDate || '',
        inTime: inTime || '',
        inLeader: (inLeader || '').trim(),
        remark: remark || '',
        deviceStatus: deviceStatus || '正常',
        images: images
      }
    };

    this.setData({ showPreview: true, previewData: preview });
  },

  closePreview: function() {
    this.setData({ showPreview: false });
  },

  // ================== 核心：提交（含更新库存） ==================
  doSubmit: function() {
    var that = this;
    var raw = this.data.previewData.raw;
    var images = raw.images || [];

    if (!raw.operationType || !raw.instrumentIds || raw.instrumentIds.length === 0) {
      wx.showToast({ title: '数据不完整，请重新填写', icon: 'none' });
      return;
    }

    if (typeof wx === 'undefined' || !wx.cloud) {
      wx.showToast({ title: '云开发不可用，模拟提交成功', icon: 'success' });
      this.setData({ showPreview: false });
      setTimeout(function() { wx.navigateBack(); }, 1500);
      return;
    }

    var recordData = {
      operationType: raw.operationType,
      instrumentIds: raw.instrumentIds,
      instrumentNames: raw.instrumentNames || [],
      project: raw.project,
      outDate: raw.outDate,
      outTime: raw.outTime,
      outLeader: raw.outLeader || '',
      inDate: raw.inDate,
      inTime: raw.inTime,
      inLeader: raw.inLeader || '',
      remark: raw.remark || '',
      deviceStatus: raw.deviceStatus || '正常',
      images: [],
      status: '待确认'
    };

    var newStatus = (raw.operationType === 'out') ? 'out' : 'in';

    wx.showLoading({ title: this.data.editMode ? '更新中...' : '提交中...' });
    var db = wx.cloud.database();
    var collection = this.data.editCollection || 'form_data';
    var collectionRef = db.collection(collection);

    if (this.data.editMode && this.data.editId) {
      // 编辑模式不更新库存（简化）
      collectionRef.doc(this.data.editId).update({
        data: recordData
      }).then(function(res) {
        wx.hideLoading();
        wx.showToast({ title: '更新成功', icon: 'success' });
        that.setData({ showPreview: false });
        if (images && images.length > 0) {
          that.uploadImagesAsync(that.data.editId, images);
        }
        setTimeout(function() { wx.navigateBack(); }, 1500);
      }).catch(function(err) {
        wx.hideLoading();
        console.error('更新失败', err);
        wx.showToast({ title: '更新失败，请重试', icon: 'none' });
      });
    } else {
      // 新增模式
      collectionRef.add({
        data: recordData
      }).then(function(res) {
        var recordId = res._id;
        wx.showLoading({ title: '更新库存...' });
        wx.cloud.callFunction({
          name: 'updateInstrumentStatus',
          data: {
            instrumentIds: raw.instrumentIds,
            status: newStatus
          }
        }).then(function(updateRes) {
          wx.hideLoading();
          if (updateRes.result && updateRes.result.success) {
            wx.showToast({ title: '提交成功，库存已更新', icon: 'success' });
          } else {
            wx.showToast({ title: '提交成功，但库存更新失败，请手动检查', icon: 'none' });
          }
          that.setData({ showPreview: false });
          if (images && images.length > 0) {
            that.uploadImagesAsync(recordId, images);
          }
          setTimeout(function() { wx.navigateBack(); }, 1500);
        }).catch(function(err) {
          wx.hideLoading();
          console.error('库存更新失败', err);
          wx.showToast({ title: '提交成功，但库存更新失败，请手动检查', icon: 'none' });
          that.setData({ showPreview: false });
          if (images && images.length > 0) {
            that.uploadImagesAsync(recordId, images);
          }
          setTimeout(function() { wx.navigateBack(); }, 1500);
        });
      }).catch(function(err) {
        wx.hideLoading();
        console.error('提交失败', err);
        wx.showToast({ title: '提交失败，请重试', icon: 'none' });
      });
    }
  },

  uploadImagesAsync: function(recordId, imagePaths) {
    var validPaths = imagePaths.filter(function(path) {
      return path && typeof path === 'string' && path.startsWith('wxfile://');
    });
    if (validPaths.length === 0) return;

    validPaths.forEach(function(filePath) {
      var cloudPath = 'instrument_images/' + Date.now() + '_' + Math.random().toString(36).slice(-6) + '.jpg';
      wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: filePath,
        success: function(res) {
          wx.cloud.callFunction({
            name: 'updateRecordImages',
            data: {
              recordId: recordId,
              fileId: res.fileID,
              collection: 'form_data'
            }
          }).then(function(updateRes) {
            console.log('图片更新成功', updateRes);
          }).catch(function(err) {
            console.error('更新记录图片失败', err);
          });
        },
        fail: function(err) {
          console.error('图片上传失败:', err);
        }
      });
    });
  },

  onShareAppMessage: function() {
    return {
      title: '📊 仪器流转登记',
      path: '/pages/outin/outin'
    };
  }
});