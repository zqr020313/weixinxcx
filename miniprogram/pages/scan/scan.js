// const jsQR = require('jsQR');  // 暂时注释

Page({
  data: {
    showForm: false,
    operationType: '',
    deviceList: [],
    formData: {
      devices: [''],
      project: '',
      outDate: '',
      outTime: '',
      outLeader: '',
      inDate: '',
      inTime: '',
      inLeader: '',
      remark: ''
    }
  },
	// 显示扫描选项（摄像头 / 相册）
showScanOptions() {
  wx.showActionSheet({
    itemList: ['📷 摄像头扫码', '🖼️ 从相册选择二维码'],
    success: (res) => {
      if (res.tapIndex === 0) {
        this.handleScan();  // 调用摄像头扫码
      } else if (res.tapIndex === 1) {
        this.chooseImage(); // 调用相册识别
      }
    },
    fail: (res) => {
      if (res.errMsg !== 'showActionSheet:fail cancel') {
        console.error(res);
      }
    }
  });
},

  onLoad() {
    this.loadDeviceList();
  },

  loadDeviceList() {
    const db = wx.cloud.database();
    db.collection('devices')
      .field({ deviceId: true })
      .limit(50)
      .get()
      .then(res => {
        this.setData({ deviceList: res.data });
      })
      .catch(err => {
				console.warn('读取设备列表失败(可忽略)', err);
				this.setData({ deviceList:{}});
			});
  },

  // 扫码
  handleScan() {
    wx.scanCode({
      onlyFromCamera: true,
      scanType: ['qrCode'],
      success: (res) => {
        this.setData({
          showForm: true,
          operationType: '',
          formData: {
            devices: [''],
            project: '',
            outDate: '',
            outTime: '',
            outLeader: '',
            inDate: '',
            inTime: '',
            inLeader: '',
            remark: ''
          }
        });
        wx.showToast({ title: '扫码成功，请选择操作', icon: 'success' });
      },
      fail: () => {
        wx.showToast({ title: '取消扫码', icon: 'none' });
      }
    });
  },

  // 选择操作类型
  selectOperation(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ operationType: type });
  },

  resetOperation() {
    this.setData({ operationType: '' });
  },

  goToList() {
    wx.navigateTo({
      url: '/pages/list/list'
    });
  },

  // 动态仪器
  addDevice() {
    const devices = this.data.formData.devices;
    devices.push('');
    this.setData({ 'formData.devices': devices });
  },
  removeDevice(e) {
    const index = e.currentTarget.dataset.index;
    const devices = this.data.formData.devices;
    if (devices.length > 1) {
      devices.splice(index, 1);
      this.setData({ 'formData.devices': devices });
    } else {
      wx.showToast({ title: '至少保留一个仪器', icon: 'none' });
    }
  },
  onDeviceItemInput(e) {
    const index = e.currentTarget.dataset.index;
    const value = e.detail.value;
    const devices = this.data.formData.devices;
    devices[index] = value;
    this.setData({ 'formData.devices': devices });
  },
  quickAddDevice(e) {
    const id = e.currentTarget.dataset.id;
    const devices = this.data.formData.devices;
    let emptyIndex = devices.findIndex(item => item.trim() === '');
    if (emptyIndex === -1) {
      devices.push(id);
      this.setData({ 'formData.devices': devices });
    } else {
      devices[emptyIndex] = id;
      this.setData({ 'formData.devices': devices });
    }
    wx.showToast({ title: '已添加 ' + id, icon: 'success' });
  },

  // 其他输入
  onProjectInput(e) { this.setData({ 'formData.project': e.detail.value }); },
  onOutLeaderInput(e) { this.setData({ 'formData.outLeader': e.detail.value }); },
  onInLeaderInput(e) { this.setData({ 'formData.inLeader': e.detail.value }); },
  onRemarkInput(e) { this.setData({ 'formData.remark': e.detail.value }); },

  // 时间选择
  onOutDateChange(e) { this.setData({ 'formData.outDate': e.detail.value }); },
  onOutTimeChange2(e) { this.setData({ 'formData.outTime': e.detail.value }); },
  onInDateChange(e) { this.setData({ 'formData.inDate': e.detail.value }); },
  onInTimeChange2(e) { this.setData({ 'formData.inTime': e.detail.value }); },

  // 提交
  handleSubmit() {
		const { operationType, formData } = this.data;
		const { devices, project, outDate, outTime, outLeader, inDate, inTime, inLeader, remark } = formData;
	
		// 1. 校验设备
		const validDevices = devices.filter(d => d && d.trim() !== '');
		if (validDevices.length === 0) {
			wx.showToast({ title: '请至少填写一个仪器', icon: 'none' });
			return;
		}
		if (!project || project.trim() === '') {
			wx.showToast({ title: '请填写项目名称', icon: 'none' });
			return;
		}
	
		// 2. 校验操作类型及对应字段
		if (operationType === 'out') {
			if (!outDate || !outTime) {
				wx.showToast({ title: '请完整选择出库日期和时间', icon: 'none' });
				return;
			}
			if (!outLeader || outLeader.trim() === '') {
				wx.showToast({ title: '请填写出库负责人', icon: 'none' });
				return;
			}
		} else if (operationType === 'in') {
			if (!inDate || !inTime) {
				wx.showToast({ title: '请完整选择入库日期和时间', icon: 'none' });
				return;
			}
			if (!inLeader || inLeader.trim() === '') {
				wx.showToast({ title: '请填写入库负责人', icon: 'none' });
				return;
			}
		} else {
			wx.showToast({ title: '请先选择操作类型', icon: 'none' });
			return;
		}
	
		// 3. 组装数据，确保日期有效
		const dataToSubmit = {
			devices: validDevices,
			project: project.trim(),
			type: operationType,
			outTime: null,
			outLeader: '',
			inTime: null,
			inLeader: '',
			remark: (remark || '').trim(),
			createTime: new Date()
		};
	
		try {
			if (operationType === 'out') {
				const outDateTime = new Date(outDate + ' ' + outTime);
				if (isNaN(outDateTime.getTime())) {
					wx.showToast({ title: '出库时间无效，请重新选择', icon: 'none' });
					return;
				}
				dataToSubmit.outTime = outDateTime;
				dataToSubmit.outLeader = outLeader.trim();
			} else {
				const inDateTime = new Date(inDate + ' ' + inTime);
				if (isNaN(inDateTime.getTime())) {
					wx.showToast({ title: '入库时间无效，请重新选择', icon: 'none' });
					return;
				}
				dataToSubmit.inTime = inDateTime;
				dataToSubmit.inLeader = inLeader.trim();
			}
		} catch (e) {
			wx.showToast({ title: '时间格式错误', icon: 'none' });
			console.error(e);
			return;
		}
	
		// 4. 提交
		wx.showLoading({ title: '提交中...' });
		const db = wx.cloud.database();
		db.collection('form_data').add({
			data: dataToSubmit
		}).then(res => {
			wx.hideLoading();
			wx.showToast({ title: '提交成功', icon: 'success' });
			// 重置表单
			this.setData({
				showForm: false,
				operationType: '',
				formData: {
					devices: [''],
					project: '',
					outDate: '',
					outTime: '',
					outLeader: '',
					inDate: '',
					inTime: '',
					inLeader: '',
					remark: ''
				}
			});
		}).catch(err => {
			wx.hideLoading();
			console.error('===== 提交失败详情 =====');
			console.error('错误对象：', err);
			console.error('错误码：', err.errCode);
			console.error('错误信息：', err.errMsg);
			console.error('提交的数据：', dataToSubmit);
			// 显示更友好的提示
			let msg = '提交失败';
			if (err.errMsg) {
				msg += '：' + err.errMsg;
			}
			wx.showToast({ title: msg, icon: 'none', duration: 3000 });
		});
	},

  // ========== 相册识别（暂未启用，仅保留按钮事件） ==========
  chooseImage() {
    wx.showToast({ title: '相册识别功能开发中', icon: 'none' });
    // 后续在这里添加 wx.chooseImage 和 jsQR 解码逻辑
  }
});