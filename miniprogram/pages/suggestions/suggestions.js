Page({
  data: {
    title: '',
    content: '',
    urgency: '',
    contact: '',
    urgencyOptions: ['低', '中', '高', '紧急']
  },

  onTitleInput: function(e) {
    this.setData({ title: e.detail.value });
  },

  onContentInput: function(e) {
    this.setData({ content: e.detail.value });
  },

  onContactInput: function(e) {
    this.setData({ contact: e.detail.value });
  },

  onUrgencyChange: function(e) {
    var index = e.detail.value;
    this.setData({ urgency: this.data.urgencyOptions[index] });
  },

  handleSubmit: function() {
    var that = this;
    var title = this.data.title.trim();
    var content = this.data.content.trim();
    if (!title) {
      wx.showToast({ title: '请输入建议标题', icon: 'none' });
      return;
    }
    if (!content) {
      wx.showToast({ title: '请输入详细描述', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '提交中...' });
    var db = wx.cloud.database();
    db.collection('suggestions').add({
      data: {
        title: title,
        content: content,
        urgency: this.data.urgency || '中',
        contact: this.data.contact.trim() || '',
        status: '待处理',
        createTime: new Date(),
        _openid: wx.cloud.CloudID('$wxopenid')
      }
    }).then(function(res) {
      wx.hideLoading();
      wx.showToast({ title: '提交成功，感谢您的反馈', icon: 'success' });
      
      // 向开发者发送通知（请将 '你的开发者openid' 替换为真实值）
      var developerOpenid = 'o_DFa3c2Rf0WNFRAuexb-fxq9y5g';
      var msgData = {
        title: title,
        content: content,
        urgency: that.data.urgency || '中',
        contact: that.data.contact.trim() || '未提供',
        time: new Date().toLocaleString('zh-CN')
      };
      wx.cloud.callFunction({
        name: 'sendSuggestionNotice',
        data: {
          openid: developerOpenid,
          suggestion: msgData
        }
      }).then(function() {
        console.log('开发者通知已发送');
      }).catch(function(err) {
        console.error('发送通知失败', err);
      });

      setTimeout(function() {
        wx.navigateBack();
      }, 1500);
    }).catch(function(err) {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '提交失败，请重试', icon: 'none' });
    });
  }
});