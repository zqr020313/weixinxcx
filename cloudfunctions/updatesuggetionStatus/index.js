const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { suggestionId, status } = event;
  if (!suggestionId || !status) {
    return { success: false, message: '缺少必要参数' };
  }

  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    // 仅允许开发者操作（硬编码）
    const developerOpenid = 'o_DFa3c2Rf0WNFRAuexb-fxq9y5g'; // 🔴 替换为你的openid
    if (openid !== developerOpenid) {
      return { success: false, message: '无权限操作' };
    }

    await db.collection('suggestions').doc(suggestionId).update({
      data: {
        status: status,
        updateTime: new Date()
      }
    });
    return { success: true, message: '状态更新成功' };
  } catch (err) {
    console.error(err);
    return { success: false, message: err.message };
  }
};