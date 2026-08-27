const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// 时间格式化函数（输出 yyyy-MM-dd HH:mm:ss）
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
  const { openid, record } = event;
  const tmplId = '8z8vd2c7XX5ai07ZcPtqYlSQ86ZsovOuJ_S6C2PhjNQ';

  // 使用格式化函数生成标准时间字符串
  const currentTime = formatTime(new Date());

  const data = {
    thing1: { value: `仪器${record.type}通知` },
    thing3: { value: record.instrument || '未知仪器' },
    thing4: { value: record.project || '未命名项目' },
    time8: { value: currentTime },                     // 格式：2026-07-10 11:07:39
    thing6: { value: '库管员' }
  };

  try {
    const result = await cloud.openapi.subscribeMessage.send({
      touser: openid,
      page: 'pages/list/list',
      lang: 'zh_CN',
      data: data,
      templateId: tmplId,
      miniprogramState: 'trial'
    });
    return { success: true, result };
  } catch (err) {
    console.error('发送订阅消息失败:', err);
    return { success: false, error: err };
  }
};