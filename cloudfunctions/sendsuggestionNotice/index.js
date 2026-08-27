const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function formatTime(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

exports.main = async (event, context) => {
  const { openid, suggestion } = event;
  const tmplId = '8z8vd2c7XX5ai07ZcPtqYISQ86ZsovOuJ_S6C2PhjNQ'; // 你的模板ID

  const data = {
    thing1: { value: `新建议：${suggestion.title}` },
    thing3: { value: suggestion.urgency || '中' },
    thing4: { value: suggestion.content.substring(0, 20) + (suggestion.content.length > 20 ? '...' : '') },
    time8: { value: formatTime(new Date()) },
    thing6: { value: suggestion.contact || '匿名' }
  };

  try {
    const result = await cloud.openapi.subscribeMessage.send({
      touser: openid,
      page: 'pages/suggestionList/suggestionList',
      lang: 'zh_CN',
      data: data,
      templateId: tmplId,
      miniprogramState: 'trial'
    });
    return { success: true, result };
  } catch (err) {
    console.error('发送建议通知失败:', err);
    return { success: false, error: err };
  }
};