const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { id, collection = 'form_data' } = event
  const openId = cloud.getWXContext().OPENID
  const admin = await db.collection('admins').where({ _openId: openId }).get()
  const role = admin.data[0]?.role || '普通用户'
  if (role !== '库管' && role !== '开发者') {
    return { success: false, message: '无权限确认' }
  }
  await db.collection(collection).doc(id).update({ data: { status: '已确认' } })
  return { success: true, message: '已确认' }
}