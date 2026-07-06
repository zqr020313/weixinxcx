Page({
  data: {
    list: [],
    showDialog: false,
    deviceId: '',
    deviceName: ''
  },

  onShow() {
    this.loadDevices();
  },

  loadDevices() {
    const db = wx.cloud.database();
    db.collection('devices').orderBy('createTime', 'desc').get().then(res => {
      this.setData({ list: res.data });
    }).catch(err => console.error(err));
  },

  showAddDialog() { this.setData({ showDialog: true, deviceId: '', deviceName: '' }); },
  hideDialog() { this.setData({ showDialog: false }); },
  stopPropagation() {},
  onIdInput(e) { this.setData({ deviceId: e.detail.value }); },
  onNameInput(e) { this.setData({ deviceName: e.detail.value }); },

  handleAddDevice() {
    const { deviceId, deviceName } = this.data;
    if (!deviceId) {
      wx.showToast({ title: '请输入编号', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '添加中...' });
    const db = wx.cloud.database();
    db.collection('devices').add({
      data: {
        deviceId: deviceId.trim(),
        deviceName: deviceName.trim() || '未命名',
        createTime: new Date()
      }
    }).then(() => {
      wx.hideLoading();
      wx.showToast({ title: '添加成功' });
      this.hideDialog();
      this.loadDevices();
    }).catch(err => {
      wx.hideLoading();
      wx.showToast({ title: '添加失败，编号可能重复', icon: 'none' });
    });
  },

  deleteDevice(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '删除后不影响已提交的历史记录',
      success: (res) => {
        if (res.confirm) {
          const db = wx.cloud.database();
          db.collection('devices').doc(id).remove().then(() => {
            wx.showToast({ title: '已删除' });
            this.loadDevices();
          });
        }
      }
    });
  },

  generateQR(e) {
    const deviceId = e.currentTarget.dataset.id;
    if (!deviceId) return;
    wx.showLoading({ title: '生成中...' });
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(deviceId)}`;
    wx.downloadFile({
      url: qrUrl,
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => {
            wx.hideLoading();
            wx.showToast({ title: '已保存到相册，可打印' });
          },
          fail: () => {
            wx.hideLoading();
            wx.showToast({ title: '保存失败，请授权相册权限', icon: 'none' });
          }
        });
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '生成失败，请检查网络', icon: 'none' });
      }
    });
  }
});