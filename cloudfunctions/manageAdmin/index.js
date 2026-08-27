const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, targetOpenId, role = '库管' } = event
  const openId = cloud.getWXContext().OPENID
  const admin = await db.collection('admins').where({ _openId: openId }).get()
  const operatorRole = admin.data[0]?.role || '普通用户'
  if (operatorRole !== '库管' && operatorRole !== '开发者') {
    return { success: false, message: '无权限管理库管' }
  }
  if (action === 'add') {
    const exist = await db.collection('admins').where({ _openId: targetOpenId }).get()
    if (exist.data.length > 0) {
      await db.collection('admins').where({ _openId: targetOpenId }).update({ data: { role } })
    } else {
      await db.collection('admins').add({ data: { _openId: targetOpenId, role } })
    }
    return { success: true, message: '添加成功' }
  } else if (action === 'remove') {
    await db.collection('admins').where({ _openId: targetOpenId }).remove()
    return { success: true, message: '移除成功' }
  }
  return { success: false, message: '无效操作' }
}