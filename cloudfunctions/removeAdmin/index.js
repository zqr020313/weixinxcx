const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { adminId } = event;
  if (!adminId) return { success: false, message: 'adminId不能为空' };

  try {
    const wxContext = cloud.getWXContext();
    const operatorOpenid = wxContext.OPENID;
    const adminRes = await db.collection('admins').where({ openid: operatorOpenid }).get();
    if (adminRes.data.length === 0) {
      return { success: false, message: '无权限操作' };
    }

    const target = await db.collection('admins').doc(adminId).get();
    if (target.data && target.data.openid === operatorOpenid) {
      return { success: false, message: '不能删除自己' };
    }

    await db.collection('admins').doc(adminId).remove();
    return { success: true, message: '移除成功' };
  } catch (err) {
    console.error(err);
    return { success: false, message: err.message };
  }
};