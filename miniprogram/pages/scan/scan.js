const jsQR = require('jsqr');

Page({
  data: {
    showForm: false,
    operationType: '',
    totalInstruments: 0,
    inCount: 0,
    outCount: 0,
    pendingCount: 0,
    isAdmin: false,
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
    showActionSheet: false,
    showBubble: false
  },

  onLoad: function() {
    this.loadStats();
    this.checkAdmin();
    this.showGuideBubble();
  },

  loadStats: function() {
    var that = this;
    var db = wx.cloud.database();
    Promise.all([
      db.collection('instruments').count(),
      db.collection('instruments').where({ status: 'in' }).count(),
      db.collection('instruments').where({ status: 'out' }).count(),
      db.collection('form_data').where({ confirmStatus: 'pending' }).count()
    ]).then(function(results) {
      that.setData({
        totalInstruments: results[0].total,
        inCount: results[1].total,
        outCount: results[2].total,
        pendingCount: results[3].total
      });
    }).catch(function(err) {
      console.error('加载统计数据失败', err);
    });
  },

  checkAdmin: function() {
    var that = this;
    wx.cloud.callFunction({
      name: 'checkAdmin',
      success: function(res) {
        that.setData({ isAdmin: res.result.isAdmin });
      },
      fail: function() {
        that.setData({ isAdmin: false });
      }
    });
  },

  showGuideBubble: function() {
    var hasShownGuide = wx.getStorageSync('hasShownGuide');
    var hasShownBubble = wx.getStorageSync('hasShownBubble');
    if (hasShownGuide && !hasShownBubble) {
      this.setData({ showBubble: true });
      wx.setStorageSync('hasShownBubble', true);
    }
  },
  hideBubble: function() {
    this.setData({ showBubble: false });
  },

  showScanOptions: function() {
    this.setData({ showActionSheet: true });
  },
  hideActionSheet: function() {
    this.setData({ showActionSheet: false });
  },
  stopPropagation: function() {},

  handleScan: function() {
    var that = this;
    this.setData({ showActionSheet: false });
    wx.scanCode({
      onlyFromCamera: true,
      scanType: ['qrCode'],
      success: function(res) {
        wx.navigateTo({ url: '/pages/outin/outin' });
      },
      fail: function() {
        wx.showToast({ title: '取消扫码', icon: 'none' });
      }
    });
  },

  chooseImage: function() {
    var that = this;
    this.setData({ showActionSheet: false });
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album'],
      success: function(res) {
        that.decodeQRFromImage(res.tempFilePaths[0]);
      },
      fail: function() {
        wx.showToast({ title: '取消选择', icon: 'none' });
      }
    });
  },

  decodeQRFromImage: function(filePath) {
    var that = this;
    wx.showLoading({ title: '识别中...' });
    wx.getImageInfo({
      src: filePath,
      success: function(imgInfo) {
        var query = wx.createSelectorQuery().in(that);
        query.select('#qrCanvas').node().exec(function(res) {
          if (!res || !res[0]) {
            wx.hideLoading();
            wx.showToast({ title: 'Canvas 初始化失败，请使用摄像头扫码', icon: 'none' });
            return;
          }
          var canvas = res[0].node;
          var ctx = canvas.getContext('2d');
          canvas.width = imgInfo.width;
          canvas.height = imgInfo.height;
          var image = canvas.createImage();
          image.onload = function() {
            ctx.drawImage(image, 0, 0);
            var imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            var code = jsQR(imageData.data, canvas.width, canvas.height, {
              inversionAttempts: "dontInvert"
            });
            wx.hideLoading();
            if (code && code.data) {
              wx.navigateTo({ url: '/pages/outin/outin' });
            } else {
              wx.showToast({ title: '未识别到二维码', icon: 'none' });
            }
          };
          image.onerror = function() {
            wx.hideLoading();
            wx.showToast({ title: '图片加载失败', icon: 'none' });
          };
          image.src = filePath;
        });
      },
      fail: function() {
        wx.hideLoading();
        wx.showToast({ title: '读取图片失败', icon: 'none' });
      }
    });
  },

  goToList: function() { wx.switchTab({ url: '/pages/list/list' }); },
  goToInventory: function() { wx.switchTab({ url: '/pages/inventory/inventory' }); },
  goToSuggestion: function() { wx.navigateTo({ url: '/pages/suggestion/suggestion' }); },

  onShareAppMessage: function() {
    return {
      title: '📊 仪器流转登记',
      path: '/pages/scan/scan',
      imageUrl: ''
    };
  }
});